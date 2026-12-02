import type { FastifyRequest } from "fastify"

export const DEFAULT_TIME_ZONE = "UTC"

/**
 * Returns `value` if it is a valid IANA timezone (e.g. "America/Sao_Paulo",
 * "Asia/Kolkata", "Pacific/Auckland"), otherwise "UTC". Validation goes through
 * Intl so any zone the runtime knows is accepted, nothing is hard-coded.
 */
export function resolveTimeZone(value: unknown): string {
    if (typeof value !== "string" || value.length === 0 || value.length > 64) {
        return DEFAULT_TIME_ZONE
    }
    try {
        new Intl.DateTimeFormat("en-CA", { timeZone: value })
        return value
    } catch {
        return DEFAULT_TIME_ZONE
    }
}

/** Reads the client's timezone from the `x-timezone` request header. */
export function getRequestTimeZone(request: FastifyRequest): string {
    return resolveTimeZone(request.headers["x-timezone"])
}

/** Calendar date (YYYY-MM-DD) of `instant` as seen in `timeZone`. */
export function localDateOf(instant: Date, timeZone: string): string {
    // The en-CA locale formats dates as YYYY-MM-DD.
    return new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(instant)
}

/** Today's calendar date (YYYY-MM-DD) in `timeZone`. */
export function todayIn(timeZone: string): string {
    return localDateOf(new Date(), timeZone)
}
