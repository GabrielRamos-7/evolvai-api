import { prisma } from "../lib/db.js"
import { NotFoundError, InvalidWorkoutPlanError } from "../errors/index.js"

export interface InputDto {
    userId: string
    workoutPlanId: string
    workoutDayId: string
    name: string
    sets: number
    reps: number
    restTimeInSeconds: number
    weightInKilograms?: number
    // Position in the day (starts at 1). Omit to append at the end. Exercises at
    // or after this position are shifted down by one.
    order?: number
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

export class CreateWorkoutExercise {
    async execute(dto: InputDto): Promise<OutputDto> {
        // One query checks the whole ownership chain: day -> plan -> user.
        const workoutDay = await prisma.workoutDay.findFirst({
            where: {
                id: dto.workoutDayId,
                workoutPlanId: dto.workoutPlanId,
                workoutPlan: { userId: dto.userId },
            },
        })

        if (!workoutDay) {
            throw new NotFoundError("Workout day not found")
        }

        // Rest days must stay empty; stats and the UI rely on isRest alone.
        if (workoutDay.isRest) {
            throw new InvalidWorkoutPlanError(
                `Cannot add an exercise to rest day "${workoutDay.name}" (${workoutDay.weekDay})`
            )
        }

        return prisma.$transaction(async (tx) => {
            const last = await tx.workoutExercise.aggregate({
                where: { workoutDayId: dto.workoutDayId },
                _max: { order: true },
            })
            const nextOrder = (last._max.order ?? 0) + 1
            // Never leave a gap: a position past the end just appends.
            const order = dto.order === undefined ? nextOrder : Math.min(dto.order, nextOrder)

            await tx.workoutExercise.updateMany({
                where: { workoutDayId: dto.workoutDayId, order: { gte: order } },
                data: { order: { increment: 1 } },
            })

            const exercise = await tx.workoutExercise.create({
                data: {
                    workoutDayId: dto.workoutDayId,
                    name: dto.name,
                    order,
                    sets: dto.sets,
                    reps: dto.reps,
                    restTimeInSeconds: dto.restTimeInSeconds,
                    ...(dto.weightInKilograms !== undefined && { weightInKilograms: dto.weightInKilograms }),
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
