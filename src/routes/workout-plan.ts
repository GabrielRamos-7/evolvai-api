import { FastifyInstance } from "fastify";
import { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod/v4";
import { ErrorSchema, WorkoutPlanSchema, StartWorkoutSessionSchema, UpdateWorkoutSessionBodySchema, UpdateWorkoutSessionSchema, GetWorkoutPlanSchema, GetWorkoutDaySchema, ListWorkoutPlansSchema } from "../schemas/index.js";
import { CreateWorkoutPlan, OutputDto } from "../usecases/create-workout-plans.js";
import { StartWorkoutSession } from "../usecases/start-workout-session.js";
import { UpdateWorkoutSession } from "../usecases/update-workout-session.js";
import { GetWorkoutPlan } from "../usecases/get-workout-plan.js";
import { GetWorkoutDay } from "../usecases/get-workout-day.js";
import { ListWorkoutPlans } from "../usecases/list-workout-plans.js";
import { fromNodeHeaders } from "better-auth/node";
import { NotFoundError, WorkoutPlanNotActiveError, ConflictError, InvalidWorkoutPlanError } from "../errors/index.js";
import { auth } from "../lib/auth.js";
import { getRequestTimeZone } from "../lib/timezone.js";

export const workoutPlanRoutes = async (app: FastifyInstance) => {
    app.withTypeProvider<ZodTypeProvider>().route({
        method: 'GET',
        url: '/',
        schema: {
            operationId: 'listWorkoutPlans',
            tags: ['Workout Plan'],
            summary: 'List workout plans',
            querystring: z.object({ filter: z.string().optional() }),
            response: {
                200: ListWorkoutPlansSchema,
                401: ErrorSchema,
                500: ErrorSchema,
            }
        },
        handler: async (request, reply) => {
            try {
                const session = await auth.api.getSession({
                    headers: fromNodeHeaders(request.headers)
                })
                if (!session) {
                    return reply.status(401).send({ error: "Unauthorized", code: "UNAUTHORIZED" })
                }
                const result = await new ListWorkoutPlans().execute({
                    userId: session.user.id,
                    filter: request.query.filter,
                })
                return reply.status(200).send(result)
            } catch (error) {
                app.log.error(error)
                return reply.status(500).send({ error: "internal_server_error", code: "INTERNAL_SERVER_ERROR" })
            }
        }
    })

    app.withTypeProvider<ZodTypeProvider>().route({
        method: 'GET',
        url: '/:id',
        schema: {
            operationId: 'getWorkoutPlan',
            tags: ['Workout Plan'],
            summary: 'Get workout plan by id',
            params: z.object({ id: z.uuid() }),
            response: {
                200: GetWorkoutPlanSchema,
                401: ErrorSchema,
                404: ErrorSchema,
                500: ErrorSchema,
            }
        },
        handler: async (request, reply) => {
            try {
                const session = await auth.api.getSession({
                    headers: fromNodeHeaders(request.headers)
                })
                if (!session) {
                    return reply.status(401).send({ error: "Unauthorized", code: "UNAUTHORIZED" })
                }
                const result = await new GetWorkoutPlan().execute({
                    userId: session.user.id,
                    workoutPlanId: request.params.id,
                })
                return reply.status(200).send(result)
            } catch (error) {
                app.log.error(error)
                if (error instanceof NotFoundError) {
                    return reply.status(404).send({ error: error.message, code: "NOT_FOUND_ERROR" })
                }
                return reply.status(500).send({ error: "internal_server_error", code: "INTERNAL_SERVER_ERROR" })
            }
        }
    })

    app.withTypeProvider<ZodTypeProvider>().route({
        method:'POST',
        url: '/',
        schema: {
          operationId: 'createWorkoutPlan',
          tags: ['Workout Plan'],
          summary: "Start Workout Plan",
          body: WorkoutPlanSchema.omit({id: true}),
          response: {
            201: WorkoutPlanSchema,
            400:  ErrorSchema,
            401:  ErrorSchema,
            500:  ErrorSchema,
            404:  ErrorSchema
          }
        },
        handler: async (request,reply) => {
         try {
          const session = await auth.api.getSession({
            headers: fromNodeHeaders(request.headers)
          })
          if (!session) {
            return reply.status(401).send({
              error: "Unauthorized",
              code: "UNAUTHORIZED"
            })
          }
          const createWorkoutPlan = new CreateWorkoutPlan()
          const result: OutputDto = await createWorkoutPlan.execute({
            userId: session.user.id,
            name: request.body.name,
            workoutDays: request.body.workoutDays
          })
          return reply.status(201).send(result)
         } catch (error) {
          app.log.error(error)
          if (error instanceof InvalidWorkoutPlanError) {
            return reply.status(400).send({
              error: error.message,
              code: "INVALID_WORKOUT_PLAN"
            })
          }
          if (error instanceof NotFoundError) {
            return reply.status(404).send({
              error: error.message,
              code: "NOT_FOUND_ERROR"
            })
          }
          return reply.status(500).send({
          error: "internal_server_error",
          code: "INTERNAL_SERVER_ERROR"
          })
         }
        }

      })

    app.withTypeProvider<ZodTypeProvider>().route({
        method: 'POST',
        url: '/:workoutPlanId/days/:workoutDayId/sessions',
        schema: {
            operationId: 'startWorkoutSession',
            tags: ['Workout Plan'],
            summary: "Start Workout Session",
            params: z.object({ workoutPlanId: z.uuid(), workoutDayId: z.uuid() }),
            response: {
                201: StartWorkoutSessionSchema,
                401: ErrorSchema,
                404: ErrorSchema,
                409: ErrorSchema,
                422: ErrorSchema,
                500: ErrorSchema,
            }
        },
        handler: async (request, reply) => {
            try {
                const session = await auth.api.getSession({
                    headers: fromNodeHeaders(request.headers)
                })
                if (!session) {
                    return reply.status(401).send({ error: "Unauthorized", code: "UNAUTHORIZED" })
                }
                const result = await new StartWorkoutSession().execute({
                    userId: session.user.id,
                    workoutPlanId: request.params.workoutPlanId,
                    workoutDayId: request.params.workoutDayId,
                    timeZone: getRequestTimeZone(request),
                })
                return reply.status(201).send(result)
            } catch (error) {
                app.log.error(error)
                if (error instanceof NotFoundError) {
                    return reply.status(404).send({ error: error.message, code: "NOT_FOUND_ERROR" })
                }
                if (error instanceof WorkoutPlanNotActiveError) {
                    return reply.status(422).send({ error: error.message, code: "WORKOUT_PLAN_NOT_ACTIVE" })
                }
                if (error instanceof ConflictError) {
                    return reply.status(409).send({ error: error.message, code: "SESSION_ALREADY_STARTED" })
                }
                return reply.status(500).send({ error: "internal_server_error", code: "INTERNAL_SERVER_ERROR" })
            }
        }
    })

    app.withTypeProvider<ZodTypeProvider>().route({
        method: 'PATCH',
        url: '/:workoutPlanId/days/:workoutDayId/sessions/:sessionId',
        schema: {
            operationId: 'updateWorkoutSession',
            tags: ['Workout Plan'],
            summary: 'Update Workout Session',
            params: z.object({
                workoutPlanId: z.uuid(),
                workoutDayId: z.uuid(),
                sessionId: z.uuid(),
            }),
            body: UpdateWorkoutSessionBodySchema,
            response: {
                200: UpdateWorkoutSessionSchema,
                401: ErrorSchema,
                404: ErrorSchema,
                500: ErrorSchema,
            }
        }, 
        handler: async (request, reply) => {
            try {
                const session = await auth.api.getSession({
                    headers: fromNodeHeaders(request.headers)
                })
                if (!session) {
                    return reply.status(401).send({ error: "Unauthorized", code: "UNAUTHORIZED" })
                }
                const result = await new UpdateWorkoutSession().execute({
                    userId: session.user.id,
                    workoutPlanId: request.params.workoutPlanId,
                    workoutDayId: request.params.workoutDayId,
                    sessionId: request.params.sessionId,
                    completedAt: new Date(request.body.completedAt),
                }) 
                return reply.status(200).send(result)
            } catch (error) {
                app.log.error(error)
                if (error instanceof NotFoundError) {
                    return reply.status(404).send({ error: error.message, code: "NOT_FOUND_ERROR" })
                }
                return reply.status(500).send({ error: "internal_server_error", code: "INTERNAL_SERVER_ERROR" })
            }
        }
    })

    app.withTypeProvider<ZodTypeProvider>().route({
        method: 'GET',
        url: '/:workoutPlanId/days/:workoutDayId',
        schema: {
            operationId: 'getWorkoutDay',
            tags: ['Workout Plan'],
            summary: 'Get workout day by id',
            params: z.object({ workoutPlanId: z.uuid(), workoutDayId: z.uuid() }),
            response: {
                200: GetWorkoutDaySchema,
                401: ErrorSchema,
                404: ErrorSchema,
                500: ErrorSchema,
            }
        },
        handler: async (request, reply) => {
            try {
                const session = await auth.api.getSession({
                    headers: fromNodeHeaders(request.headers)
                })
                if (!session) {
                    return reply.status(401).send({ error: "Unauthorized", code: "UNAUTHORIZED" })
                }
                const result = await new GetWorkoutDay().execute({
                    userId: session.user.id,
                    workoutPlanId: request.params.workoutPlanId,
                    workoutDayId: request.params.workoutDayId,
                    timeZone: getRequestTimeZone(request),
                })
                return reply.status(200).send(result)
            } catch (error) {
                app.log.error(error)
                if (error instanceof NotFoundError) {
                    return reply.status(404).send({ error: error.message, code: "NOT_FOUND_ERROR" })
                }
                return reply.status(500).send({ error: "internal_server_error", code: "INTERNAL_SERVER_ERROR" })
            }
        }
    })
} 