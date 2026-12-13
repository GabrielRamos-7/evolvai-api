import { prisma } from "../lib/db.js"
import { toExerciseDto, type ExerciseDto } from "../lib/exercise-dto.js"
import type { ExerciseRegion, Muscle } from "../generated/prisma/enums.js"

export interface InputDto {
    userId: string
    region?: ExerciseRegion
    muscle?: Muscle
    q?: string
}

export type OutputDto = ExerciseDto[]

export class ListExercises {
    async execute(dto: InputDto): Promise<OutputDto> {
        const exercises = await prisma.exercise.findMany({
            where: {
                userId: dto.userId,
                ...(dto.region && { region: dto.region }),
                ...(dto.muscle && { muscles: { has: dto.muscle } }),
                ...(dto.q && { name: { contains: dto.q, mode: "insensitive" } }),
            },
            orderBy: [{ region: "asc" }, { name: "asc" }],
        })
        return exercises.map(toExerciseDto)
    }
}
