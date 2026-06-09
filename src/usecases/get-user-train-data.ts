import { prisma } from "../lib/db.js"

export interface InputDto {
    userId: string
}

export interface OutputDto {
    userId: string
    userName: string
    weightInGrams: number | null
    heightInCentimeters: number | null
    age: number | null
    bodyFatPercentage: number | null
}

export class GetUserTrainData {
    async execute(dto: InputDto): Promise<OutputDto | null> {
        const user = await prisma.user.findUnique({
            where: { id: dto.userId }
        })
        if (!user) {
            return null
        }
        return {
            userId: user.id,
            userName: user.name,
            weightInGrams: user.weightInGrams,
            heightInCentimeters: user.heightInCentimeters,
            age: user.age,
            bodyFatPercentage: user.bodyFatPercentage,
        }
    }
}
