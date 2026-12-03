import { InvalidWorkoutPlanError } from "../errors/index.js"

// Rest days must be empty and training days must have something to do.
// Streak/consistency stats and the UI rely on `isRest` alone, so a day whose
// flag disagrees with its content silently corrupts them. Shared by plan
// creation and day updates so both enforce the same rule.
export function assertDayIsConsistent(day: {
    name: string
    weekDay: string
    isRest: boolean
    estimatedDurationInSeconds: number
    exerciseCount: number
}) {
    const label = `"${day.name}" (${day.weekDay})`
    if (day.isRest) {
        if (day.exerciseCount > 0) {
            throw new InvalidWorkoutPlanError(`Rest day ${label} must not have exercises`)
        }
        if (day.estimatedDurationInSeconds !== 0) {
            throw new InvalidWorkoutPlanError(`Rest day ${label} must have estimatedDurationInSeconds 0`)
        }
    } else {
        if (day.exerciseCount === 0) {
            throw new InvalidWorkoutPlanError(`Training day ${label} must have at least one exercise`)
        }
        if (day.estimatedDurationInSeconds < 1) {
            throw new InvalidWorkoutPlanError(`Training day ${label} must have estimatedDurationInSeconds of at least 1`)
        }
    }
}
