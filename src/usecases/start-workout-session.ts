import { prisma } from "../lib/db.js"
import { NotFoundError, WorkoutPlanNotActiveError, ConflictError } from "../errors/index.js"
import { DEFAULT_TIME_ZONE, localDateOf } from "../lib/timezone.js"

export interface InputDto {
    userId: string
    workoutPlanId: string
    workoutDayId: string
    timeZone?: string // IANA timezone of the user, e.g. "America/Sao_Paulo"
}

export interface OutputDto {
    userWorkoutSessionId: string
}

export class StartWorkoutSession {
    async execute(dto: InputDto): Promise<OutputDto> {
        const workoutPlan = await prisma.workoutPlan.findUnique({
            where: { id: dto.workoutPlanId }
        })

        if (!workoutPlan || workoutPlan.userId !== dto.userId) {
            throw new NotFoundError("Workout plan not found")
        }

        if (!workoutPlan.isActive) {
            throw new WorkoutPlanNotActiveError("Workout plan is not active")
        }

        const workoutDay = await prisma.workoutDay.findFirst({
            where: { id: dto.workoutDayId, workoutPlanId: dto.workoutPlanId }
        })

        if (!workoutDay) {
            throw new NotFoundError("Workout day not found")
        }

        // A plan day is a weekly template, so it is trained once per calendar
        // day (in the user's timezone), not once ever. Sessions from earlier
        // days must not block a new one.
        const now = new Date()
        const localDate = localDateOf(now, dto.timeZone ?? DEFAULT_TIME_ZONE)

        const existingSession = await prisma.workoutSession.findFirst({
            where: { workoutDayId: dto.workoutDayId, localDate }
        })

        if (existingSession) {
            throw new ConflictError("A session for this day has already been started")
        }

        const session = await prisma.workoutSession.create({
            data: {
                workoutDayId: dto.workoutDayId,
                startedAt: now,
                localDate,
            }
        })

        return { userWorkoutSessionId: session.id }
    }
}
