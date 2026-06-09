import dayjs from "dayjs"
import utc from "dayjs/plugin/utc.js"
import { prisma } from "../lib/db.js"
import { WeekDay } from "../generated/prisma/enums.js"

dayjs.extend(utc)

const DAY_MAP: Record<number, WeekDay> = {
    0: WeekDay.SUNDAY,
    1: WeekDay.MONDAY,
    2: WeekDay.TUESDAY,
    3: WeekDay.WEDNESDAY,
    4: WeekDay.THURSDAY,
    5: WeekDay.FRIDAY,
    6: WeekDay.SATURDAY,
}

export interface InputDto {
    userId: string
    from: string // YYYY-MM-DD
    to: string   // YYYY-MM-DD
}

export interface OutputDto {
    workoutStreak: number
    consistencyByDay: Record<string, { workoutDayCompleted: boolean; workoutDayStarted: boolean }>
    completedWorkoutsCount: number
    conclusionRate: number
    totalTimeInSeconds: number
}

export class GetStats {
    async execute(dto: InputDto): Promise<OutputDto> {
        const fromDate = dayjs.utc(dto.from).startOf('day').toDate()
        const toDate = dayjs.utc(dto.to).endOf('day').toDate()

        const [sessions, activePlan] = await Promise.all([
            prisma.workoutSession.findMany({
                where: {
                    startedAt: { gte: fromDate, lte: toDate },
                    workoutDay: { workoutPlan: { userId: dto.userId } }
                }
            }),
            prisma.workoutPlan.findFirst({
                where: { userId: dto.userId, isActive: true },
                include: { workoutDays: { select: { weekDay: true, isRest: true } } }
            })
        ])

        // consistencyByDay — only days with sessions
        const consistencyByDay: OutputDto['consistencyByDay'] = {}
        for (const session of sessions) {
            const key = dayjs.utc(session.startedAt).format('YYYY-MM-DD')
            if (!consistencyByDay[key]) {
                consistencyByDay[key] = { workoutDayStarted: false, workoutDayCompleted: false }
            }
            consistencyByDay[key].workoutDayStarted = true
            if (session.completedAt != null) {
                consistencyByDay[key].workoutDayCompleted = true
            }
        }

        const completedWorkoutsCount = sessions.filter(s => s.completedAt != null).length

        // Days (in the window) that have at least one completed session.
        const completedDays = new Set(
            sessions
                .filter(s => s.completedAt != null)
                .map(s => dayjs.utc(s.startedAt).format('YYYY-MM-DD'))
        )

        // conclusionRate — of the scheduled days that were due, how many were completed.
        // Both sides are counted in scheduled-calendar-day units, so the ratio stays in [0, 1].
        let plannedDaysCount = 0
        let completedPlannedDaysCount = 0
        if (activePlan) {
            const planWeekDays = new Set(
                activePlan.workoutDays.filter(d => !d.isRest).map(d => d.weekDay)
            )
            // Don't count scheduled days that fell before the plan existed.
            const planStart = dayjs.utc(activePlan.createdAt).startOf('day')
            const from = dayjs.utc(dto.from)
            let cursor = from.isAfter(planStart) ? from : planStart
            const today = dayjs.utc()
            const end = dayjs.utc(dto.to).isBefore(today, 'day') ? dayjs.utc(dto.to) : today
            while (cursor.isBefore(end) || cursor.isSame(end, 'day')) {
                if (planWeekDays.has(DAY_MAP[cursor.day()])) {
                    plannedDaysCount++
                    if (completedDays.has(cursor.format('YYYY-MM-DD'))) completedPlannedDaysCount++
                }
                cursor = cursor.add(1, 'day')
            }
        }

        const conclusionRate = plannedDaysCount > 0 ? completedPlannedDaysCount / plannedDaysCount : 0

        const totalTimeInSeconds = sessions.reduce((sum, s) => {
            if (s.completedAt == null) return sum
            return sum + (s.completedAt.getTime() - s.startedAt.getTime()) / 1000
        }, 0)

        // workoutStreak — go backwards from `to` date using active plan's weekDays
        let workoutStreak = 0
        if (activePlan) {
            const planWeekDays = new Set(
                activePlan.workoutDays.filter(d => !d.isRest).map(d => d.weekDay)
            )

            const completedSessions = await prisma.workoutSession.findMany({
                where: {
                    completedAt: { not: null },
                    workoutDay: { workoutPlan: { userId: dto.userId } }
                },
                select: { startedAt: true }
            })

            const completedDates = new Set(
                completedSessions.map(s => dayjs.utc(s.startedAt).format('YYYY-MM-DD'))
            )

            let cursor = dayjs.utc(dto.to)
            for (let i = 0; i < 365; i++) {
                const cursorWeekDay = DAY_MAP[cursor.day()]
                if (planWeekDays.has(cursorWeekDay)) {
                    if (completedDates.has(cursor.format('YYYY-MM-DD'))) {
                        workoutStreak++
                    } else {
                        break
                    }
                }
                cursor = cursor.subtract(1, 'day')
            }
        }

        return {
            workoutStreak,
            consistencyByDay,
            completedWorkoutsCount,
            conclusionRate,
            totalTimeInSeconds,
        }
    }
}
