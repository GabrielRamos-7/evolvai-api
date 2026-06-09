# Template for api route creation

Create route 'POST /workout-plans/{id}/days/{id}/sessions'

## Descrition

Initiates a session of training of a day of a specific work out plan

## Technical Requirements

 - A day initiaded represents a WorkoutSession created in the database
 - Use case must be called "StartWorkoutSession"
 - If WorkoutPlan is not active (isActive = true), the use case must throw an error "WorkoutPlanNotActiveError"

 ## Authentication 

 - Protected Route
    - only the owner of workout plan can start a workout session
 ## Request 

 ## Response 

```ts
interface StatusCode201 {
    userWorkoutSession.id: string;
}
```

## Business rules

   -  Caso o dia recebido ja tenha uma sessao iniciada (startedAt ), retorne 409
    - If the received day already has a session started, return 409
    - Must be possible to create a session for a rest day
    