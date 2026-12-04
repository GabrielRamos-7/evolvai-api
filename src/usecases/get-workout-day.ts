import { prisma } from "../lib/db.js"
import { NotFoundError } from "../errors/index.js"
import { DEFAULT_TIME_ZONE, localDateOf } from "../lib/timezone.js"

export interface InputDto {
    userId: string
    workoutPlanId: string
    workoutDayId: string
    timeZone?: string // IANA timezone used to format session dates
}

export interface OutputDto {
    id: string
    name: string
    isRest: boolean
    coverImageUrl?: string
    estimatedDurationInSeconds: number
    weekDay: string
    exercises: Array<{
        id: string
        name: string
        order: number
        workoutDayId: string
        sets: number
        reps: number
        restTimeInSeconds: number
    }>
    sessions: Array<{
        id: string
        workoutDayId: string
        startedAt?: string
        completedAt?: string
    }>
}

export class GetWorkoutDay {
    async execute(dto: InputDto): Promise<OutputDto> {
        const plan = await prisma.workoutPlan.findUnique({
            where: { id: dto.workoutPlanId }
        })

        if (!plan || plan.userId !== dto.userId) {
            throw new NotFoundError("Workout plan not found")
        }

        const day = await prisma.workoutDay.findFirst({
            where: { id: dto.workoutDayId, workoutPlanId: dto.workoutPlanId },
            include: {
                exercises: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
                sessions: true,
            }
        })

        if (!day) {
            throw new NotFoundError("Workout day not found")
        }

        const timeZone = dto.timeZone ?? DEFAULT_TIME_ZONE

        return {
            id: day.id,
            name: day.name,
            isRest: day.isRest,
            coverImageUrl: day.coverImageUrl ?? undefined,
            estimatedDurationInSeconds: day.estimatedDurationInSeconds,
            weekDay: day.weekDay,
            exercises: day.exercises.map(ex => ({
                id: ex.id,
                name: ex.name,
                order: ex.order,
                workoutDayId: ex.workoutDayId,
                sets: ex.sets,
                reps: ex.reps,
                restTimeInSeconds: ex.restTimeInSeconds,
            })),
            sessions: day.sessions.map(s => ({
                id: s.id,
                workoutDayId: s.workoutDayId,
                // The stored local date is authoritative for when it started.
                startedAt: s.localDate,
                completedAt: s.completedAt ? localDateOf(s.completedAt, timeZone) : undefined,
            })),
        }
    }
}
