import { prisma } from "../lib/db.js"
import { NotFoundError, InvalidWorkoutPlanError } from "../errors/index.js"
import { lockDay, currentOrderIds, writeOrder } from "../lib/exercise-order.js"
import { resolveLibraryExercises } from "../lib/library-exercises.js"

export interface InputDto {
    userId: string
    workoutPlanId: string
    workoutDayId: string
    // Library exercise to add; its name is copied onto the plan row.
    exerciseId: string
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

        const library = await resolveLibraryExercises(dto.userId, [dto.exerciseId])

        return prisma.$transaction(async (tx) => {
            await lockDay(tx, dto.workoutDayId)
            const ids = await currentOrderIds(tx, dto.workoutDayId)

            // Never leave a gap: a position past the end just appends.
            const position = Math.min(Math.max(dto.order ?? ids.length + 1, 1), ids.length + 1)

            const created = await tx.workoutExercise.create({
                data: {
                    workoutDayId: dto.workoutDayId,
                    name: library.get(dto.exerciseId)!.name,
                    exerciseId: dto.exerciseId,
                    order: ids.length + 1,
                    sets: dto.sets,
                    reps: dto.reps,
                    restTimeInSeconds: dto.restTimeInSeconds,
                    ...(dto.weightInKilograms !== undefined && { weightInKilograms: dto.weightInKilograms }),
                },
            })

            // Insert at the requested position; everything after it moves down.
            ids.splice(position - 1, 0, created.id)
            await writeOrder(tx, dto.workoutDayId, ids)
            const exercise = { ...created, order: position }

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
