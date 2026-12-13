import { prisma } from "../lib/db.js"
import { InvalidWorkoutPlanError } from "../errors/index.js"
import { musclesFitRegion } from "../lib/muscle-regions.js"
import { toExerciseDto, type ExerciseDto } from "../lib/exercise-dto.js"
import type { Equipment, ExerciseMechanic, ExerciseRegion, Muscle } from "../generated/prisma/enums.js"

export interface InputDto {
    userId: string
    name: string
    region: ExerciseRegion
    muscles: Muscle[]
    equipment: Equipment
    mechanic: ExerciseMechanic
}

export type OutputDto = ExerciseDto

export class CreateExercise {
    async execute(dto: InputDto): Promise<OutputDto> {
        if (!musclesFitRegion(dto.region, dto.muscles)) {
            throw new InvalidWorkoutPlanError(`Muscles ${dto.muscles.join(", ")} do not all belong to region ${dto.region}`)
        }

        // slug stays null: it only marks exercises seeded from the defaults.
        const exercise = await prisma.exercise.create({
            data: {
                userId: dto.userId,
                name: dto.name,
                region: dto.region,
                // Drop repeated subtags.
                muscles: [...new Set(dto.muscles)],
                equipment: dto.equipment,
                mechanic: dto.mechanic,
            },
        })
        return toExerciseDto(exercise)
    }
}
