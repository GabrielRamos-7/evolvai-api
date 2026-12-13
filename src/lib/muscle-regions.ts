import type { ExerciseRegion, Muscle } from "../generated/prisma/enums.js"

// Single source of truth for which muscles (subtags) belong to which region.
// Used to validate that an exercise's muscles all sit inside its region.
export const REGION_MUSCLES: Record<ExerciseRegion, Muscle[]> = {
    CHEST: ["UPPER_CHEST", "MID_CHEST", "LOWER_CHEST"],
    BACK: ["LATS", "UPPER_BACK", "TRAPS", "LOWER_BACK"],
    SHOULDERS: ["FRONT_DELTS", "SIDE_DELTS", "REAR_DELTS"],
    ARMS: ["BICEPS", "TRICEPS", "FOREARMS"],
    LEGS: ["QUADS", "HAMSTRINGS", "GLUTES", "CALVES", "ADDUCTORS", "ABDUCTORS"],
    CORE: ["ABS", "OBLIQUES"],
}

/** True when every muscle belongs to the region. */
export function musclesFitRegion(region: ExerciseRegion, muscles: Muscle[]) {
    const allowed = REGION_MUSCLES[region]
    return muscles.every((muscle) => allowed.includes(muscle))
}
