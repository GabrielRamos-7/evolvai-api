import { WeekDay } from "../generated/prisma/enums.js"
import { prisma } from "../lib/db.js"
import { NotFoundError } from "../errors/index.js"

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
            name: string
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

export class CreateWorkoutPlan {
    async execute(dto: InputDto): Promise<OutputDto> {
        const exisitngWorkoutPlan = await prisma.workoutPlan.findFirst({
            where: {
                isActive: true,
            }
        })
        return prisma.$transaction(async (tx) => {if (exisitngWorkoutPlan) {
            await tx.workoutPlan.update({
                where: { id: exisitngWorkoutPlan.id },
                data: { isActive: false }
            })
        }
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
                                create: workoutDay.exercises.map(exercise => ({
                                    name: exercise.name,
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
                        exercises: true,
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