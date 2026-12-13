import type { Prisma } from "../generated/prisma/client.js"
import { prisma } from "./db.js"
import { NotFoundError } from "../errors/index.js"

/**
 * Looks up library exercises for a user and returns them by id. Plans may only
 * use exercises from the user's own library, so an unknown id and another
 * user's id are both rejected the same way. The returned `name` is what gets
 * copied onto the plan row.
 */
export async function resolveLibraryExercises(
    userId: string,
    ids: string[],
    client: Prisma.TransactionClient | typeof prisma = prisma,
) {
    const unique = [...new Set(ids)]
    const rows = await client.exercise.findMany({
        where: { userId, id: { in: unique } },
        select: { id: true, name: true },
    })
    const byId = new Map(rows.map((row) => [row.id, row]))
    const missing = unique.filter((id) => !byId.has(id))
    if (missing.length > 0) {
        throw new NotFoundError(`Exercise not found in your library: ${missing.join(", ")}`)
    }
    return byId
}
