import { prisma } from "../lib/db.js"
import { NotFoundError } from "../errors/index.js"

export interface InputDto {
    userId: string
    exerciseId: string
}

export class DeleteExercise {
    async execute(dto: InputDto): Promise<void> {
        const exercise = await prisma.exercise.findFirst({
            where: { id: dto.exerciseId, userId: dto.userId },
            select: { id: true },
        })

        if (!exercise) {
            throw new NotFoundError("Exercise not found")
        }

        // Plans that used it keep their copied name; exerciseId is set to null.
        await prisma.exercise.delete({ where: { id: exercise.id } })
    }
}
