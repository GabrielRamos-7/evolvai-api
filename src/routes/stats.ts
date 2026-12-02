import { FastifyInstance } from "fastify"
import { ZodTypeProvider } from "fastify-type-provider-zod"
import { z } from "zod/v4"
import { ErrorSchema, GetStatsSchema } from "../schemas/index.js"
import { GetStats } from "../usecases/get-stats.js"
import { fromNodeHeaders } from "better-auth/node"
import { auth } from "../lib/auth.js"
import { getRequestTimeZone } from "../lib/timezone.js"

export const statsRoutes = async (app: FastifyInstance) => {
    app.withTypeProvider<ZodTypeProvider>().route({
        method: 'GET',
        url: '/',
        schema: {
            operationId: 'getStats',
            tags: ['Stats'],
            summary: 'Get user workout stats',
            querystring: z.object({ from: z.iso.date(), to: z.iso.date() }),
            response: {
                200: GetStatsSchema,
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
                const result = await new GetStats().execute({
                    userId: session.user.id,
                    from: request.query.from,
                    to: request.query.to,
                    timeZone: getRequestTimeZone(request),
                })
                return reply.status(200).send(result)
            } catch (error) {
                app.log.error(error)
                return reply.status(500).send({ error: "internal_server_error", code: "INTERNAL_SERVER_ERROR" })
            }
        }
    })
}
