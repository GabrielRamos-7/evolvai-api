import z from "zod"
import { WeekDay, ExerciseRegion, Muscle, Equipment, ExerciseMechanic } from "../generated/prisma/enums.js"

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

export const CreateWorkoutPlanBodySchema = z.object({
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
            // Must be an exercise from the user's library (GET /exercises).
            exerciseId: z.uuid(),
            sets: z.number().min(1),
            reps: z.number().min(1),
            restTimeInSeconds: z.number().min(1),
          })
        )
    })
  )
})

export const UpdateWorkoutPlanBodySchema = z.object({
    name: z.string().trim().min(1).optional(),
    isActive: z.boolean().optional()
})

export const UpdateWorkoutPlanResponseSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    isActive: z.boolean(),
})

export const UpdateWorkoutDayBodySchema = z.object({
    name: z.string().trim().min(1).optional(),
    isRest: z.boolean().optional(),
    estimatedDurationInSeconds: z.number().int().min(0).optional(),
    // When provided this is the day's COMPLETE exercise list: items with an id
    // update that exercise (keeping its id and weight), items without an id are
    // created, and exercises not listed are deleted.
    exercises: z.array(
        z.object({
            id: z.uuid().optional(),
            order: z.number().int().min(0),
            // An exercise from the user's library (GET /exercises). Required for
            // new items; omit on items with an id to keep their current exercise.
            exerciseId: z.uuid().optional(),
            sets: z.number().int().min(1),
            reps: z.number().int().min(1),
            weightInKilograms: z.number().int().min(0).optional(),
            restTimeInSeconds: z.number().int().min(1),
        })
    ).optional(),
})

export const UpdateWorkoutDayResponseSchema = z.object({
    id: z.uuid(),
    workoutPlanId: z.uuid(),
    name: z.string(),
    isRest: z.boolean(),
    estimatedDurationInSeconds: z.number(),
    exercises: z.array(
        z.object({
            id: z.uuid(),
            order: z.number(),
            name: z.string(),
            sets: z.number(),
            reps: z.number(),
            weightInKilograms: z.number(),
            restTimeInSeconds: z.number(),
        })
    ),
})


export const WorkoutExerciseSchema = z.object({
    id: z.uuid(),
    workoutDayId: z.uuid(),
    name: z.string(),
    order: z.number(),
    sets: z.number(),
    reps: z.number(),
    weightInKilograms: z.number(),
    restTimeInSeconds: z.number(),
})

export const CreateWorkoutExerciseBodySchema = z.object({
    // Must be an exercise from the user's library (GET /exercises).
    exerciseId: z.uuid(),
    sets: z.number().int().min(1),
    reps: z.number().int().min(1),
    restTimeInSeconds: z.number().int().min(1),
    weightInKilograms: z.number().int().min(0).optional(),
    // Position in the day (starts at 1). Omit to append at the end.
    order: z.number().int().min(1).optional(),
})

export const UpdateWorkoutExerciseBodySchema = z
    .object({
        // Swap to another exercise from the user's library.
        exerciseId: z.uuid().optional(),
        order: z.number().int().min(1).optional(),
        sets: z.number().int().min(1).optional(),
        reps: z.number().int().min(1).optional(),
        weightInKilograms: z.number().int().min(0).optional(),
        restTimeInSeconds: z.number().int().min(1).optional(),
    })
    .refine((body) => Object.values(body).some((value) => value !== undefined), {
        message: "At least one field must be provided",
    })


export const ExerciseSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    region: z.enum(ExerciseRegion),
    muscles: z.array(z.enum(Muscle)),
    equipment: z.enum(Equipment),
    mechanic: z.enum(ExerciseMechanic),
    // True when the exercise came from the defaults seeded at signup. The user
    // can still edit or delete it; this only tells the UI where it came from.
    isDefault: z.boolean(),
})

export const ListExercisesQuerySchema = z.object({
    region: z.enum(ExerciseRegion).optional(),
    muscle: z.enum(Muscle).optional(),
    // Case-insensitive name search.
    q: z.string().trim().min(1).optional(),
})

export const ListExercisesResponseSchema = z.array(ExerciseSchema)

export const CreateExerciseBodySchema = z.object({
    name: z.string().trim().min(1),
    region: z.enum(ExerciseRegion),
    // Subtags: must all belong to `region` (checked in the use case).
    muscles: z.array(z.enum(Muscle)).min(1),
    equipment: z.enum(Equipment),
    mechanic: z.enum(ExerciseMechanic),
})

export const UpdateExerciseBodySchema = z
    .object({
        name: z.string().trim().min(1).optional(),
        region: z.enum(ExerciseRegion).optional(),
        muscles: z.array(z.enum(Muscle)).min(1).optional(),
        equipment: z.enum(Equipment).optional(),
        mechanic: z.enum(ExerciseMechanic).optional(),
    })
    .refine((body) => Object.values(body).some((value) => value !== undefined), {
        message: "At least one field must be provided",
    })
