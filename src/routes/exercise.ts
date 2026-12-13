import { FastifyInstance } from "fastify";
import { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod/v4";
import { ErrorSchema, ExerciseSchema, ListExercisesQuerySchema, ListExercisesResponseSchema, CreateExerciseBodySchema, UpdateExerciseBodySchema } from "../schemas/index.js";
import { fromNodeHeaders } from "better-auth/node";
import { NotFoundError, InvalidWorkoutPlanError } from "../errors/index.js";
import { auth } from "../lib/auth.js";
import { ListExercises } from "../usecases/list-exercises.js";
import { CreateExercise } from "../usecases/create-exercise.js";
import { UpdateExercise } from "../usecases/update-exercise.js";
import { DeleteExercise } from "../usecases/delete-exercise.js";

export const exerciseRoutes = async (app: FastifyInstance) => {
    app.withTypeProvider<ZodTypeProvider>().route({
        method: 'GET',
        url: '/',
        schema: {
            operationId: 'listExercises',
            tags: ['Exercise'],
            summary: 'List the user\'s exercise library',
            querystring: ListExercisesQuerySchema,
            response: {
                200: ListExercisesResponseSchema,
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
                const result = await new ListExercises().execute({
                    userId: session.user.id,
                    ...request.query,
                })
                return reply.status(200).send(result)
            } catch (error) {
                app.log.error(error)
                return reply.status(500).send({ error: "internal_server_error", code: "INTERNAL_SERVER_ERROR" })
            }
        }
    })

    app.withTypeProvider<ZodTypeProvider>().route({
        method: 'POST',
        url: '/',
        schema: {
            operationId: 'createExercise',
            tags: ['Exercise'],
            summary: 'Create a custom exercise',
            body: CreateExerciseBodySchema,
            response: {
                201: ExerciseSchema,
                400: ErrorSchema,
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
                const result = await new CreateExercise().execute({
                    userId: session.user.id,
                    ...request.body,
                })
                return reply.status(201).send(result)
            } catch (error) {
                app.log.error(error)
                if (error instanceof InvalidWorkoutPlanError) {
                    return reply.status(400).send({ error: error.message, code: "INVALID_WORKOUT_PLAN" })
                }
                return reply.status(500).send({ error: "internal_server_error", code: "INTERNAL_SERVER_ERROR" })
            }
        }
    })

    app.withTypeProvider<ZodTypeProvider>().route({
        method: 'PATCH',
        url: '/:exerciseId',
        schema: {
            operationId: 'updateExercise',
            tags: ['Exercise'],
            summary: 'Update an exercise',
            params: z.object({ exerciseId: z.uuid() }),
            body: UpdateExerciseBodySchema,
            response: {
                200: ExerciseSchema,
                400: ErrorSchema,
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
                const result = await new UpdateExercise().execute({
                    userId: session.user.id,
                    exerciseId: request.params.exerciseId,
                    ...request.body,
                })
                return reply.status(200).send(result)
            } catch (error) {
                app.log.error(error)
                if (error instanceof InvalidWorkoutPlanError) {
                    return reply.status(400).send({ error: error.message, code: "INVALID_WORKOUT_PLAN" })
                }
                if (error instanceof NotFoundError) {
                    return reply.status(404).send({ error: error.message, code: "NOT_FOUND_ERROR" })
                }
                return reply.status(500).send({ error: "internal_server_error", code: "INTERNAL_SERVER_ERROR" })
            }
        }
    })

    app.withTypeProvider<ZodTypeProvider>().route({
        method: 'DELETE',
        url: '/:exerciseId',
        schema: {
            operationId: 'deleteExercise',
            tags: ['Exercise'],
            summary: 'Delete an exercise',
            params: z.object({ exerciseId: z.uuid() }),
            response: {
                204: z.void(),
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
                await new DeleteExercise().execute({
                    userId: session.user.id,
                    exerciseId: request.params.exerciseId,
                })
                return reply.status(204).send()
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
