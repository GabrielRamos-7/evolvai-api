import { prisma } from "../lib/db.js"
import { NotFoundError, InvalidWorkoutPlanError } from "../errors/index.js"
import { musclesFitRegion } from "../lib/muscle-regions.js"
import { toExerciseDto, type ExerciseDto } from "../lib/exercise-dto.js"
import type { Equipment, ExerciseMechanic, ExerciseRegion, Muscle } from "../generated/prisma/enums.js"

export interface InputDto {
    userId: string
    exerciseId: string
    // Every field is optional; only the ones provided are changed.
    name?: string
    region?: ExerciseRegion
    muscles?: Muscle[]
    equipment?: Equipment
    mechanic?: ExerciseMechanic
}

export type OutputDto = ExerciseDto

export class UpdateExercise {
    async execute(dto: InputDto): Promise<OutputDto> {
        const current = await prisma.exercise.findFirst({
            where: { id: dto.exerciseId, userId: dto.userId },
        })

        if (!current) {
            throw new NotFoundError("Exercise not found")
        }

        // Validate the final combination, so changing only the region (or only
        // the muscles) can't leave the exercise inconsistent.
        const region = dto.region ?? current.region
        const muscles = dto.muscles ? [...new Set(dto.muscles)] : current.muscles
        if (!musclesFitRegion(region, muscles)) {
            throw new InvalidWorkoutPlanError(`Muscles ${muscles.join(", ")} do not all belong to region ${region}`)
        }

        const exercise = await prisma.exercise.update({
            where: { id: current.id },
            data: {
                ...(dto.name !== undefined && { name: dto.name }),
                ...((dto.region !== undefined || dto.muscles !== undefined) && { region, muscles }),
                ...(dto.equipment !== undefined && { equipment: dto.equipment }),
                ...(dto.mechanic !== undefined && { mechanic: dto.mechanic }),
            },
        })
        return toExerciseDto(exercise)
    }
}
