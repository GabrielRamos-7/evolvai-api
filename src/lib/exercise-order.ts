import type { Prisma } from "../generated/prisma/client.js"

// A day's exercises are positions 1..n with no gaps and no duplicates. Every
// write that touches `order` goes through these helpers so that invariant
// holds even if the stored data was already messy.

/**
 * Sorts by the order the client sent (ties keep their original position) and
 * renumbers 1..n. Used for payloads that carry a whole exercise list.
 */
export function normalizeOrder<T extends { order: number }>(items: T[]): T[] {
    return items
        .map((item, index) => ({ item, index }))
        .sort((a, b) => a.item.order - b.item.order || a.index - b.index)
        .map(({ item }, position) => ({ ...item, order: position + 1 }))
}

/**
 * Serialises concurrent reorders of the same day: two requests that read the
 * same positions would otherwise both write them and create duplicates.
 * Must be called inside a transaction, before reading the day's exercises.
 */
export async function lockDay(tx: Prisma.TransactionClient, workoutDayId: string) {
    await tx.$queryRaw`SELECT id FROM "WorkoutDay" WHERE id = ${workoutDayId} FOR UPDATE`
}

/** The day's exercise ids in their current order (createdAt breaks ties). */
export async function currentOrderIds(tx: Prisma.TransactionClient, workoutDayId: string) {
    const rows = await tx.workoutExercise.findMany({
        where: { workoutDayId },
        orderBy: [{ order: "asc" }, { createdAt: "asc" }],
        select: { id: true },
    })
    return rows.map((row) => row.id)
}

/** Writes positions 1..n for `ids`, touching only rows whose position changes. */
export async function writeOrder(tx: Prisma.TransactionClient, workoutDayId: string, ids: string[]) {
    const current = await tx.workoutExercise.findMany({
        where: { workoutDayId },
        select: { id: true, order: true },
    })
    const currentOrder = new Map(current.map((row) => [row.id, row.order]))
    for (const [index, id] of ids.entries()) {
        const order = index + 1
        if (currentOrder.get(id) !== order) {
            await tx.workoutExercise.update({ where: { id }, data: { order } })
        }
    }
}
