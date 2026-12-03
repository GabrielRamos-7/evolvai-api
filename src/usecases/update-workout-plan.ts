import { prisma } from "../lib/db.js"
import { NotFoundError } from "../errors/index.js"

export interface InputDto {
    userId: string
    workoutPlanId: string
    name?: string
    isActive?: boolean
}

export interface OutputDto {
    id: string
    name: string
    isActive: boolean
}

export class UpdateWorkoutPlan {
    async execute(dto: InputDto): Promise<OutputDto> {
        // Prisma's update() throws when the row is missing, so look it up first
        // to turn "not yours / doesn't exist" into a 404 instead of a 500.
        const plan = await prisma.workoutPlan.findFirst({
            where: { id: dto.workoutPlanId, userId: dto.userId },
            select: { id: true },
        })

        if (!plan) {
            throw new NotFoundError("Workout plan not found")
        }

        return prisma.$transaction(async (tx) => {
            // The app assumes one active plan per user, so activating this one
            // deactivates the user's others.
            if (dto.isActive === true) {
                await tx.workoutPlan.updateMany({
                    where: { userId: dto.userId, isActive: true, id: { not: plan.id } },
                    data: { isActive: false },
                })
            }

            const updated = await tx.workoutPlan.update({
                where: { id: plan.id },
                data: {
                    ...(dto.name !== undefined && { name: dto.name }),
                    ...(dto.isActive !== undefined && { isActive: dto.isActive }),
                },
            })

            return { id: updated.id, name: updated.name, isActive: updated.isActive }
        })
    }
}
