import dayjs from "dayjs"
import utc from "dayjs/plugin/utc.js"
import { prisma } from "../lib/db.js"
import { NotFoundError, WorkoutPlanNotActiveError, ConflictError } from "../errors/index.js"

dayjs.extend(utc)

export interface InputDto {
    userId: string
    workoutPlanId: string
    workoutDayId: string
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
        // day, not once ever. Only a session started today blocks a new one;
        // sessions from earlier weeks must not. Dates are UTC, same as stats.
        const now = dayjs.utc()
        const existingSession = await prisma.workoutSession.findFirst({
            where: {
                workoutDayId: dto.workoutDayId,
                startedAt: {
                    gte: now.startOf("day").toDate(),
                    lte: now.endOf("day").toDate(),
                },
            }
        })

        if (existingSession) {
            throw new ConflictError("A session for this day has already been started")
        }

        const session = await prisma.workoutSession.create({
            data: {
                workoutDayId: dto.workoutDayId,
                startedAt: new Date()
            }
        })

        return { userWorkoutSessionId: session.id }
    }
}
