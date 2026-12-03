import { prisma } from "../lib/db.js"
import { NotFoundError } from "../errors/index.js"

export interface InputDto {
    userId: string
    workoutPlanId: string
    workoutDayId: string
    exerciseId: string
    // Every field is optional; only the ones provided are changed.
    name?: string
    // New position in the day (starts at 1). The other exercises shift to make room.
    order?: number
    sets?: number
    reps?: number
    weightInKilograms?: number
    restTimeInSeconds?: number
}

export interface OutputDto {
    id: string
    workoutDayId: string
    name: string
    order: number
    sets: number
    reps: number
    weightInKilograms: number
    restTimeInSeconds: number
}

export class UpdateWorkoutExercise {
    async execute(dto: InputDto): Promise<OutputDto> {
        // One query checks the whole ownership chain: exercise -> day -> plan -> user.
        const current = await prisma.workoutExercise.findFirst({
            where: {
                id: dto.exerciseId,
                workoutDayId: dto.workoutDayId,
                workoutDay: {
                    workoutPlanId: dto.workoutPlanId,
                    workoutPlan: { userId: dto.userId },
                },
            },
        })

        if (!current) {
            throw new NotFoundError("Workout exercise not found")
        }

        return prisma.$transaction(async (tx) => {
            let order = current.order

            if (dto.order !== undefined && dto.order !== current.order) {
                const last = await tx.workoutExercise.aggregate({
                    where: { workoutDayId: current.workoutDayId },
                    _max: { order: true },
                })
                // Clamp so the sequence never gets a gap.
                order = Math.min(dto.order, last._max.order ?? current.order)

                if (order > current.order) {
                    // Moving down the list: whatever sat in between moves up one.
                    await tx.workoutExercise.updateMany({
                        where: {
                            workoutDayId: current.workoutDayId,
                            id: { not: current.id },
                            order: { gt: current.order, lte: order },
                        },
                        data: { order: { decrement: 1 } },
                    })
                } else if (order < current.order) {
                    // Moving up the list: whatever sat in between moves down one.
                    await tx.workoutExercise.updateMany({
                        where: {
                            workoutDayId: current.workoutDayId,
                            id: { not: current.id },
                            order: { gte: order, lt: current.order },
                        },
                        data: { order: { increment: 1 } },
                    })
                }
            }

            const exercise = await tx.workoutExercise.update({
                where: { id: current.id },
                data: {
                    order,
                    ...(dto.name !== undefined && { name: dto.name }),
                    ...(dto.sets !== undefined && { sets: dto.sets }),
                    ...(dto.reps !== undefined && { reps: dto.reps }),
                    ...(dto.weightInKilograms !== undefined && { weightInKilograms: dto.weightInKilograms }),
                    ...(dto.restTimeInSeconds !== undefined && { restTimeInSeconds: dto.restTimeInSeconds }),
                },
            })

            return {
                id: exercise.id,
                workoutDayId: exercise.workoutDayId,
                name: exercise.name,
                order: exercise.order,
                sets: exercise.sets,
                reps: exercise.reps,
                weightInKilograms: exercise.weightInKilograms,
                restTimeInSeconds: exercise.restTimeInSeconds,
            }
        })
    }
}
