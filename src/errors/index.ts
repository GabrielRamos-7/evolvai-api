export class NotFoundError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "NotFoundError"
    }
}

export class WorkoutPlanNotActiveError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "WorkoutPlanNotActiveError"
    }
}

export class InvalidWorkoutPlanError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "InvalidWorkoutPlanError"
    }
}

export class ConflictError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "ConflictError"
    }
}