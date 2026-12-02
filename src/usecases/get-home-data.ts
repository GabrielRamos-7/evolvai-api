import dayjs from "dayjs"
import utc from "dayjs/plugin/utc.js"
import { prisma } from "../lib/db.js"
import { NotFoundError } from "../errors/index.js"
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
    date: string // YYYY-MM-DD — the user's local calendar date ("today" for them)
}

export interface OutputDto {
    activeWorkoutPlanId: string | null
    todayWorkoutDay: {
        workoutPlanId: string
        id: string
        name: string
        isRest: boolean
        weekDay: string
        estimatedDurationInSeconds: number
        coverImageUrl?: string
        exercisesCount: number
    } | null
    workoutStreak: number
    consistencyByDay: Record<string, { workoutDayCompleted: boolean; workoutDayStarted: boolean }>
}

export class GetHomeData {
    async execute(dto: InputDto): Promise<OutputDto> {
        const parsedDate = dayjs.utc(dto.date)

        // 1. Find active workout plan
        const activePlan = await prisma.workoutPlan.findFirst({
            where: { userId: dto.userId, isActive: true },
            include: {
                workoutDays: {
                    include: {
                        _count: { select: { exercises: true } }
                    }
                }
            }
        })

        if (!activePlan) {
            throw new NotFoundError("No active workout plan found")
        }

        // 2. todayWorkoutDay
        const todayWeekDay = DAY_MAP[parsedDate.day()]
        const todayDay = activePlan.workoutDays.find(d => d.weekDay === todayWeekDay) ?? null
        const todayWorkoutDay = todayDay
            ? {
                workoutPlanId: activePlan.id,
                id: todayDay.id,
                name: todayDay.name,
                isRest: todayDay.isRest,
                weekDay: todayDay.weekDay,
                estimatedDurationInSeconds: todayDay.estimatedDurationInSeconds,
                coverImageUrl: todayDay.coverImageUrl ?? undefined,
                exercisesCount: todayDay._count.exercises,
            }
            : null

        // 3. consistencyByDay — Sunday..Saturday of the week containing `date`.
        // `date` is the user's local calendar date, and sessions carry the local
        // date they started on, so this is a plain string match (no timezone math).
        const weekStartKey = parsedDate.startOf('week').format('YYYY-MM-DD')
        const weekEndKey = parsedDate.endOf('week').format('YYYY-MM-DD')

        const weeklySessions = await prisma.workoutSession.findMany({
            where: {
                localDate: { gte: weekStartKey, lte: weekEndKey },
                workoutDay: { workoutPlan: { userId: dto.userId } }
            }
        })

        const consistencyByDay: OutputDto['consistencyByDay'] = {}
        for (let i = 0; i < 7; i++) {
            const day = parsedDate.startOf('week').add(i, 'day')
            const key = day.format('YYYY-MM-DD')

            const daySessions = weeklySessions.filter(s => s.localDate === key)

            consistencyByDay[key] = {
                workoutDayStarted: daySessions.length > 0,
                workoutDayCompleted: daySessions.some(s => s.completedAt != null),
            }
        }

        // 4. workoutStreak
        const planWeekDays = new Set(
            activePlan.workoutDays.filter(d => !d.isRest).map(d => d.weekDay)
        )

        const completedSessions = await prisma.workoutSession.findMany({
            where: {
                completedAt: { not: null },
                workoutDay: { workoutPlan: { userId: dto.userId } }
            },
            select: { localDate: true }
        })

        const completedDates = new Set(completedSessions.map(s => s.localDate))

        let streak = 0
        let cursor = parsedDate

        for (let i = 0; i < 365; i++) {
            const cursorWeekDay = DAY_MAP[cursor.day()]
            if (planWeekDays.has(cursorWeekDay)) {
                if (completedDates.has(cursor.format('YYYY-MM-DD'))) {
                    streak++
                } else {
                    break
                }
            }
            cursor = cursor.subtract(1, 'day')
        }

        return {
            activeWorkoutPlanId: activePlan.id,
            todayWorkoutDay,
            workoutStreak: streak,
            consistencyByDay,
        }
    }
}
