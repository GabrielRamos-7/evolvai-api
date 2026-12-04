import { prisma } from "../lib/db.js"
import { NotFoundError } from "../errors/index.js"
import { lockDay, currentOrderIds, writeOrder } from "../lib/exercise-order.js"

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
            if (dto.order !== undefined) {
                await lockDay(tx, current.workoutDayId)
                // Re-read inside the lock: positions may have moved since the check above.
                const ids = (await currentOrderIds(tx, current.workoutDayId)).filter((id) => id !== current.id)
                // Clamp so the sequence never gets a gap.
                const position = Math.min(Math.max(dto.order, 1), ids.length + 1)
                ids.splice(position - 1, 0, current.id)
                await writeOrder(tx, current.workoutDayId, ids)
            }

            const exercise = await tx.workoutExercise.update({
                where: { id: current.id },
                data: {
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
