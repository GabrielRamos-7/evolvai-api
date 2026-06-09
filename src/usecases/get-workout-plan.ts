import { prisma } from "../lib/db.js"
import { NotFoundError } from "../errors/index.js"

export interface InputDto {
    userId: string
    workoutPlanId: string
}

export interface OutputDto {
    id: string
    name: string
    workoutDays: Array<{
        id: string
        weekDay: string
        name: string
        isRest: boolean
        coverImageUrl?: string
        estimatedDurationInSeconds: number
        exercisesCount: number
    }>
}

export class GetWorkoutPlan {
    async execute(dto: InputDto): Promise<OutputDto> {
        const plan = await prisma.workoutPlan.findUnique({
            where: { id: dto.workoutPlanId },
            include: {
                workoutDays: {
                    include: {
                        _count: { select: { exercises: true } }
                    }
                }
            }
        })

        if (!plan || plan.userId !== dto.userId) {
            throw new NotFoundError("Workout plan not found")
        }

        return {
            id: plan.id,
            name: plan.name,
            workoutDays: plan.workoutDays.map(day => ({
                id: day.id,
                weekDay: day.weekDay,
                name: day.name,
                isRest: day.isRest,
                coverImageUrl: day.coverImageUrl ?? undefined,
                estimatedDurationInSeconds: day.estimatedDurationInSeconds,
                exercisesCount: day._count.exercises,
            }))
        }
    }
}
