import { WeekDay } from "../generated/prisma/enums.js"
import { prisma } from "../lib/db.js"
import { NotFoundError, InvalidWorkoutPlanError } from "../errors/index.js"
import { assertDayIsConsistent } from "../lib/workout-day-rules.js"
import { normalizeOrder } from "../lib/exercise-order.js"
import { resolveLibraryExercises } from "../lib/library-exercises.js"

export interface InputDto {
    userId: string
    name: string
    workoutDays: Array<{
        name: string
        isRest: boolean
        weekDay: WeekDay
        estimatedDurationInSeconds: number
        coverImageUrl?: string
        exercises: Array<{
            order: number
            exerciseId: string
            sets: number
            reps: number
            restTimeInSeconds: number
        }>
    }>
}

export interface OutputDto {
    id: string
    name: string
    workoutDays: Array<{
        name: string
        weekDay: WeekDay
        isRest: boolean
        estimatedDurationInSeconds: number
        coverImageUrl?: string
        exercises: Array<{
            order: number
            name: string
            sets: number
            reps: number
            restTimeInSeconds: number
        }>
    }>
}

// A plan covers the whole week: exactly one day per weekday. Home and stats
// look days up by weekday, so duplicates make the lookup ambiguous and
// missing weekdays leave gaps in the week.
function assertEveryWeekDayExactlyOnce(days: InputDto["workoutDays"]) {
    const seen = new Set<WeekDay>()
    for (const day of days) {
        if (seen.has(day.weekDay)) {
            throw new InvalidWorkoutPlanError(`Weekday ${day.weekDay} appears more than once`)
        }
        seen.add(day.weekDay)
    }
    const missing = Object.values(WeekDay).filter((weekDay) => !seen.has(weekDay))
    if (missing.length > 0) {
        throw new InvalidWorkoutPlanError(`Workout plan must have one day for every weekday; missing: ${missing.join(", ")}`)
    }
}

function assertWorkoutDaysAreConsistent(days: InputDto["workoutDays"]) {
    for (const day of days) {
        assertDayIsConsistent({ ...day, exerciseCount: day.exercises.length })
    }
}

export class CreateWorkoutPlan {
    async execute(dto: InputDto): Promise<OutputDto> {
        assertEveryWeekDayExactlyOnce(dto.workoutDays)
        assertWorkoutDaysAreConsistent(dto.workoutDays)
        const library = await resolveLibraryExercises(
            dto.userId,
            dto.workoutDays.flatMap((day) => day.exercises.map((exercise) => exercise.exerciseId)),
        )
        return prisma.$transaction(async (tx) => {
            await tx.workoutPlan.updateMany({
                where: { userId: dto.userId, isActive: true },
                data: { isActive: false },
            })

            const workoutPlan = await tx.workoutPlan.create({
                data: {
                    userId: dto.userId,
                    name: dto.name,
                    isActive: true,
                    workoutDays: {
                        create: dto.workoutDays.map(workoutDay => ({
                            name: workoutDay.name,
                            weekDay: workoutDay.weekDay,
                            isRest: workoutDay.isRest,
                            estimatedDurationInSeconds: workoutDay.estimatedDurationInSeconds,
                            coverImageUrl: workoutDay.coverImageUrl,
                            exercises: {
                                create: normalizeOrder(workoutDay.exercises).map(exercise => ({
                                    name: library.get(exercise.exerciseId)!.name,
                                    exerciseId: exercise.exerciseId,
                                    order: exercise.order,
                                    sets: exercise.sets,
                                    reps: exercise.reps,
                                    restTimeInSeconds: exercise.restTimeInSeconds
                            }))
                        }
                    }))
                }
            }
        })
        const result = await tx.workoutPlan.findUnique({
            where: { id: workoutPlan.id },
            include: {
                workoutDays: {
                    include: {
                        exercises: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
                    }
                }
            }
        })
        if (!result) {
            throw new NotFoundError("Workout plan not found")
        }
        return {
            id: result.id,
            name: result.name,
            workoutDays: result.workoutDays.map(day => ({
                name: day.name,
                weekDay: day.weekDay,
                isRest: day.isRest,
                estimatedDurationInSeconds: day.estimatedDurationInSeconds,
                coverImageUrl: day.coverImageUrl ?? undefined,
                exercises: day.exercises.map(exercise => ({
                    order: exercise.order,
                    name: exercise.name,
                    sets: exercise.sets,
                    reps: exercise.reps,
                    restTimeInSeconds: exercise.restTimeInSeconds,
                }))
            }))
        }
    })
        
    }
}