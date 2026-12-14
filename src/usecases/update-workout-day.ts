import { prisma } from "../lib/db.js"
import { NotFoundError, InvalidWorkoutPlanError } from "../errors/index.js"
import { assertDayIsConsistent } from "../lib/workout-day-rules.js"
import { normalizeOrder, lockDay } from "../lib/exercise-order.js"
import { resolveLibraryExercises } from "../lib/library-exercises.js"

export interface InputDto {
    userId: string
    workoutPlanId: string
    workoutDayId: string
    name?: string
    isRest?: boolean
    estimatedDurationInSeconds?: number
    // When provided this is the day's COMPLETE exercise list. Items with an `id`
    // update that existing exercise (keeping its id and, unless given, its
    // weight); items without an `id` are created; existing exercises that are
    // not listed are deleted.
    exercises?: Array<{
        id?: string
        order: number
        // Library exercise. Required for new items. Optional for existing ones:
        // omitted keeps the row's current name and link (including rows from
        // before the library, which have none); given relinks and re-copies the name.
        exerciseId?: string
        sets: number
        reps: number
        weightInKilograms?: number
        restTimeInSeconds: number
    }>
}

export interface OutputDto {
    id: string
    workoutPlanId: string
    name: string
    isRest: boolean
    estimatedDurationInSeconds: number
    exercises: Array<{
        id: string
        order: number
        name: string
        sets: number
        reps: number
        weightInKilograms: number
        restTimeInSeconds: number
    }>
}

export class UpdateWorkoutDay {
    async execute(dto: InputDto): Promise<OutputDto> {
        // One query checks the whole ownership chain: day -> plan -> user.
        const day = await prisma.workoutDay.findFirst({
            where: {
                id: dto.workoutDayId,
                workoutPlanId: dto.workoutPlanId,
                workoutPlan: { userId: dto.userId },
            },
            include: { exercises: { select: { id: true } } },
        })

        if (!day) {
            throw new NotFoundError("Workout day not found")
        }

        // Only re-check the rest/training rule when this update can change it, so
        // a plain rename of a day that was already inconsistent is not blocked.
        const touchesRestRule =
            dto.isRest !== undefined ||
            dto.estimatedDurationInSeconds !== undefined ||
            dto.exercises !== undefined
        if (touchesRestRule) {
            assertDayIsConsistent({
                name: dto.name ?? day.name,
                weekDay: day.weekDay,
                isRest: dto.isRest ?? day.isRest,
                estimatedDurationInSeconds: dto.estimatedDurationInSeconds ?? day.estimatedDurationInSeconds,
                exerciseCount: dto.exercises ? dto.exercises.length : day.exercises.length,
            })
        }

        if (dto.exercises) {
            const currentIds = new Set(day.exercises.map((e) => e.id))
            const seen = new Set<string>()
            for (const exercise of dto.exercises) {
                if (!exercise.id) continue
                if (!currentIds.has(exercise.id)) {
                    throw new NotFoundError(`Workout exercise ${exercise.id} not found in this day`)
                }
                if (seen.has(exercise.id)) {
                    throw new InvalidWorkoutPlanError(`Exercise ${exercise.id} is listed more than once`)
                }
                seen.add(exercise.id)
            }
            for (const exercise of dto.exercises) {
                if (!exercise.id && !exercise.exerciseId) {
                    throw new InvalidWorkoutPlanError("New exercises must have an exerciseId from your library")
                }
            }
        }

        // Exercises must come from the user's library; names are copied from it.
        const library = dto.exercises
            ? await resolveLibraryExercises(
                  dto.userId,
                  dto.exercises.flatMap((e) => (e.exerciseId ? [e.exerciseId] : [])),
              )
            : undefined

        // Positions are renumbered 1..n in the order the client sent them.
        const exercises = dto.exercises && normalizeOrder(dto.exercises)

        const updated = await prisma.$transaction(async (tx) => {
            if (exercises) {
                await lockDay(tx, day.id)
                const keepIds = exercises.flatMap((e) => (e.id ? [e.id] : []))
                await tx.workoutExercise.deleteMany({
                    where: { workoutDayId: day.id, id: { notIn: keepIds } },
                })
                for (const exercise of exercises) {
                    const fields = {
                        order: exercise.order,
                        ...(exercise.exerciseId !== undefined && {
                            name: library!.get(exercise.exerciseId)!.name,
                            exerciseId: exercise.exerciseId,
                        }),
                        sets: exercise.sets,
                        reps: exercise.reps,
                        restTimeInSeconds: exercise.restTimeInSeconds,
                        ...(exercise.weightInKilograms !== undefined && { weightInKilograms: exercise.weightInKilograms }),
                    }
                    if (exercise.id) {
                        await tx.workoutExercise.update({ where: { id: exercise.id }, data: fields })
                    } else {
                        // Checked above: new items always carry an exerciseId.
                        const exerciseId = exercise.exerciseId!
                        await tx.workoutExercise.create({
                            data: { ...fields, name: library!.get(exerciseId)!.name, exerciseId, workoutDayId: day.id },
                        })
                    }
                }
            }

            return tx.workoutDay.update({
                where: { id: day.id },
                data: {
                    ...(dto.name !== undefined && { name: dto.name }),
                    ...(dto.isRest !== undefined && { isRest: dto.isRest }),
                    ...(dto.estimatedDurationInSeconds !== undefined && { estimatedDurationInSeconds: dto.estimatedDurationInSeconds }),
                },
                include: { exercises: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] } },
            })
        })

        return {
            id: updated.id,
            workoutPlanId: updated.workoutPlanId,
            name: updated.name,
            isRest: updated.isRest,
            estimatedDurationInSeconds: updated.estimatedDurationInSeconds,
            exercises: updated.exercises.map((exercise) => ({
                id: exercise.id,
                order: exercise.order,
                name: exercise.name,
                sets: exercise.sets,
                reps: exercise.reps,
                weightInKilograms: exercise.weightInKilograms,
                restTimeInSeconds: exercise.restTimeInSeconds,
            })),
        }
    }
}
