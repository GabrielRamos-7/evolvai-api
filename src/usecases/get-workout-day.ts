import dayjs from "dayjs"
import utc from "dayjs/plugin/utc.js"
import { prisma } from "../lib/db.js"
import { NotFoundError } from "../errors/index.js"

dayjs.extend(utc)

export interface InputDto {
    userId: string
    workoutPlanId: string
    workoutDayId: string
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
                exercises: true,
                sessions: true,
            }
        })

        if (!day) {
            throw new NotFoundError("Workout day not found")
        }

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
                startedAt: dayjs.utc(s.startedAt).format('YYYY-MM-DD'),
                completedAt: s.completedAt ? dayjs.utc(s.completedAt).format('YYYY-MM-DD') : undefined,
            })),
        }
    }
}
