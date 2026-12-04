import { prisma } from "../lib/db.js"

export interface InputDto {
    userId: string
    filter?: string
}

export interface OutputDto {
    plans: Array<{
        id: string
        name: string
        isActive: boolean
        workoutDays: Array<{
            id: string
            name: string
            weekDay: string
            isRest: boolean
            estimatedDurationInSeconds: number
            coverImageUrl?: string
            exercises: Array<{
                id: string
                name: string
                order: number
                sets: number
                reps: number
                weightInKilograms: number
                restTimeInSeconds: number
            }>
        }>
    }>
}

export class ListWorkoutPlans {
    async execute(dto: InputDto): Promise<OutputDto> {
        const plans = await prisma.workoutPlan.findMany({
            where: {
                userId: dto.userId,
                ...(dto.filter ? { name: { contains: dto.filter, mode: 'insensitive' } } : {}),
            },
            include: {
                workoutDays: {
                    include: {
                        exercises: {
                            orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
                        },
                    },
                },
            },
        })

        return {
            plans: plans.map(plan => ({
                id: plan.id,
                name: plan.name,
                isActive: plan.isActive,
                workoutDays: plan.workoutDays.map(day => ({
                    id: day.id,
                    name: day.name,
                    weekDay: day.weekDay,
                    isRest: day.isRest,
                    estimatedDurationInSeconds: day.estimatedDurationInSeconds,
                    coverImageUrl: day.coverImageUrl ?? undefined,
                    exercises: day.exercises.map(ex => ({
                        id: ex.id,
                        name: ex.name,
                        order: ex.order,
                        sets: ex.sets,
                        reps: ex.reps,
                        weightInKilograms: ex.weightInKilograms,
                        restTimeInSeconds: ex.restTimeInSeconds,
                    })),
                })),
            })),
        }
    }
}
