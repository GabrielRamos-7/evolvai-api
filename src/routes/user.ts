import { FastifyInstance } from "fastify";
import { ZodTypeProvider } from "fastify-type-provider-zod";
import { ErrorSchema, UserTrainDataSchema, UpsertUserTrainDataBodySchema, UpsertUserTrainDataResponseSchema } from "../schemas/index.js";
import { GetUserTrainData } from "../usecases/get-user-train-data.js";
import { UpsertUserTrainData } from "../usecases/upsert-user-train-data.js";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../lib/auth.js";

export const userRoutes = async (app: FastifyInstance) => {
    app.withTypeProvider<ZodTypeProvider>().route({
        method: 'GET',
        url: '/me',
        schema: {
            operationId: 'getUserTrainData',
            tags: ['User'],
            summary: 'Get user training data',
            response: {
                200: UserTrainDataSchema,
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
                const result = await new GetUserTrainData().execute({ userId: session.user.id })
                return reply.status(200).send(result)
            } catch (error) {
                app.log.error(error)
                return reply.status(500).send({ error: "internal_server_error", code: "INTERNAL_SERVER_ERROR" })
            }
        }
    })

    app.withTypeProvider<ZodTypeProvider>().route({
        method: 'PUT',
        url: '/me',
        schema: {
            operationId: 'upsertUserTrainData',
            tags: ['User'],
            summary: 'Upsert user training data',
            body: UpsertUserTrainDataBodySchema,
            response: {
                200: UpsertUserTrainDataResponseSchema,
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
                const result = await new UpsertUserTrainData().execute({
                    userId: session.user.id,
                    ...request.body,
                })
                return reply.status(200).send(result)
            } catch (error) {
                app.log.error(error)
                return reply.status(500).send({ error: "internal_server_error", code: "INTERNAL_SERVER_ERROR" })
            }
        }
    })
}
