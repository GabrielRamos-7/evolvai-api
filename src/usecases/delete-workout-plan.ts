import { prisma } from "../lib/db.js"
import { NotFoundError } from "../errors/index.js"

export interface InputDto {
    userId: string
    workoutPlanId: string
}

export class DeleteWorkoutPlan {
    async execute(dto: InputDto): Promise<void> {
        // Prisma's delete() throws when the row is missing, so look it up first
        // to turn "not yours / doesn't exist" into a 404 instead of a 500.
        const plan = await prisma.workoutPlan.findFirst({
            where: { id: dto.workoutPlanId, userId: dto.userId },
            select: { id: true },
        })

        if (!plan) {
            throw new NotFoundError("Workout plan not found")
        }

        // Days, exercises and sessions are removed by the cascading relations.
        await prisma.workoutPlan.delete({ where: { id: plan.id } })
    }
}
