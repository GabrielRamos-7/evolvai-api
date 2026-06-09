import { prisma } from "../lib/db.js"
import { NotFoundError } from "../errors/index.js"

export interface InputDto {
    userId: string
    workoutPlanId: string
    workoutDayId: string
    sessionId: string
    completedAt: Date
}

export interface OutputDto {
    id: string
    completedAt: string
    startedAt: string
}

export class UpdateWorkoutSession {
    async execute(dto: InputDto): Promise<OutputDto> {
        const workoutPlan = await prisma.workoutPlan.findUnique({
            where: { id: dto.workoutPlanId }
        })

        if (!workoutPlan || workoutPlan.userId !== dto.userId) {
            throw new NotFoundError("Workout plan not found")
        }

        const workoutDay = await prisma.workoutDay.findFirst({
            where: { id: dto.workoutDayId, workoutPlanId: dto.workoutPlanId }
        })

        if (!workoutDay) {
            throw new NotFoundError("Workout day not found")
        }

        const workoutSession = await prisma.workoutSession.findFirst({
            where: { id: dto.sessionId, workoutDayId: dto.workoutDayId }
        })

        if (!workoutSession) {
            throw new NotFoundError("Workout session not found")
        }

        const updated = await prisma.workoutSession.update({
            where: { id: dto.sessionId },
            data: { completedAt: dto.completedAt }
        })

        return {
            id: updated.id,
            completedAt: updated.completedAt!.toISOString(),
            startedAt: updated.startedAt.toISOString(),
        }
    }
}
