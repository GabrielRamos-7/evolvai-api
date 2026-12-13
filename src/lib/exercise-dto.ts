import type { Exercise } from "../generated/prisma/client.js"
import type { Equipment, ExerciseMechanic, ExerciseRegion, Muscle } from "../generated/prisma/enums.js"

export interface ExerciseDto {
    id: string
    name: string
    region: ExerciseRegion
    muscles: Muscle[]
    equipment: Equipment
    mechanic: ExerciseMechanic
    isDefault: boolean
}

export function toExerciseDto(exercise: Exercise): ExerciseDto {
    return {
        id: exercise.id,
        name: exercise.name,
        region: exercise.region,
        muscles: exercise.muscles,
        equipment: exercise.equipment,
        mechanic: exercise.mechanic,
        isDefault: exercise.slug !== null,
    }
}
