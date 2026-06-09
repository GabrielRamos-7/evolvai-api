import z from "zod"
import { WeekDay } from "../generated/prisma/enums.js"

export const GetStatsSchema = z.object({
    workoutStreak: z.number(),
    consistencyByDay: z.record(z.string(), z.object({
        workoutDayCompleted: z.boolean(),
        workoutDayStarted: z.boolean(),
    })),
    completedWorkoutsCount: z.number(),
    conclusionRate: z.number(),
    totalTimeInSeconds: z.number(),
})

export const GetWorkoutDaySchema = z.object({
    id: z.uuid(),
    name: z.string(),
    isRest: z.boolean(),
    coverImageUrl: z.string().optional(),
    estimatedDurationInSeconds: z.number(),
    weekDay: z.string(),
    exercises: z.array(z.object({
        id: z.uuid(),
        name: z.string(),
        order: z.number(),
        workoutDayId: z.uuid(),
        sets: z.number(),
        reps: z.number(),
        restTimeInSeconds: z.number(),
    })),
    sessions: z.array(z.object({
        id: z.uuid(),
        workoutDayId: z.uuid(),
        startedAt: z.string().optional(),
        completedAt: z.string().optional(),
    })),
})

export const StartWorkoutSessionSchema = z.object({
    userWorkoutSessionId: z.uuid(),
})

export const UpdateWorkoutSessionBodySchema = z.object({
    completedAt: z.iso.datetime(),
})

export const UpdateWorkoutSessionSchema = z.object({
    id: z.uuid(),
    completedAt: z.iso.datetime(),
    startedAt: z.iso.datetime(),
})

export const GetHomeDataSchema = z.object({
    activeWorkoutPlanId: z.uuid().nullable(),
    todayWorkoutDay: z.object({
        workoutPlanId: z.uuid(),
        id: z.uuid(),
        name: z.string(),
        isRest: z.boolean(),
        weekDay: z.string(),
        estimatedDurationInSeconds: z.number(),
        coverImageUrl: z.string().optional(),
        exercisesCount: z.number(),
    }).nullable(),
    workoutStreak: z.number(),
    consistencyByDay: z.record(z.string(), z.object({
        workoutDayCompleted: z.boolean(),
        workoutDayStarted: z.boolean(),
    })),
})

export const ListWorkoutPlansSchema = z.object({
    plans: z.array(z.object({
        id: z.uuid(),
        name: z.string(),
        isActive: z.boolean(),
        workoutDays: z.array(z.object({
            id: z.uuid(),
            name: z.string(),
            weekDay: z.string(),
            isRest: z.boolean(),
            estimatedDurationInSeconds: z.number(),
            coverImageUrl: z.string().optional(),
            exercises: z.array(z.object({
                id: z.uuid(),
                name: z.string(),
                order: z.number(),
                sets: z.number(),
                reps: z.number(),
                restTimeInSeconds: z.number(),
            })),
        })),
    })),
})

export const GetWorkoutPlanSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    workoutDays: z.array(z.object({
        id: z.uuid(),
        weekDay: z.string(),
        name: z.string(),
        isRest: z.boolean(),
        coverImageUrl: z.string().optional(),
        estimatedDurationInSeconds: z.number(),
        exercisesCount: z.number(),
    }))
})

export const UserTrainDataSchema = z.object({
    userId: z.string(),
    userName: z.string(),
    weightInGrams: z.number().nullable(),
    heightInCentimeters: z.number().nullable(),
    age: z.number().nullable(),
    bodyFatPercentage: z.number().nullable(),
}).nullable()

export const UpsertUserTrainDataBodySchema = z.object({
    weightInGrams: z.number().optional(),
    heightInCentimeters: z.number().optional(),
    age: z.number().optional(),
    bodyFatPercentage: z.number().optional(),
})

export const UpsertUserTrainDataResponseSchema = z.object({
    userId: z.string(),
    weightInGrams: z.number().nullable(),
    heightInCentimeters: z.number().nullable(),
    age: z.number().nullable(),
    bodyFatPercentage: z.number().nullable(),
})

export const ErrorSchema = z.object({
    error: z.string(),
    code: z.string(),
})

export const WorkoutPlanSchema = z.object({
    id: z.uuid(),
    name: z.string().trim().min(1),
    workoutDays: z.array(
      z.object({
        name: z.string().trim().min(1),
        weekDay: z.enum(WeekDay),
        isRest: z.boolean().default(false),
        estimatedDurationInSeconds: z.number().min(0),
        coverImageUrl: z.url().optional(),
        exercises: z.array(
          z.object({
            order: z.number().min(0),
            name: z.string().trim().min(1),
            sets: z.number().min(1),
            reps: z.number().min(1),
            restTimeInSeconds: z.number().min(1),
          })
        )
    })
  )
  })