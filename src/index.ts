// Import the framework and instantiate it
import "dotenv/config";
import { env } from "./lib/env.js";
import Fastify from 'fastify'
import { ZodTypeProvider, jsonSchemaTransform, serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';  
import fastifySwagger from '@fastify/swagger'  
import { z } from 'zod/v4';
import { auth } from "./lib/auth.js";
import fastifyCors from "@fastify/cors";
import  fastifyApiReference  from "@scalar/fastify-api-reference"
import { workoutPlanRoutes } from "./routes/workout-plan.js";
import { homeRoutes } from "./routes/home.js";
import { statsRoutes } from "./routes/stats.js";
import { userRoutes } from "./routes/user.js";
import { aiRoutes } from "./routes/ai.js";
import { exerciseRoutes } from "./routes/exercise.js";

const app = Fastify({
  logger: true
})

app.setValidatorCompiler(validatorCompiler);
app.setSerializerCompiler(serializerCompiler);

await app.register(fastifySwagger, {
    openapi: {
      info: {
        title: 'Gestao de Treinos API',
        description: 'API parao app de gestao de treinos ',
        version: '1.0.0',
      },
      servers: [
        {
            description: "API Base URL",
            url: env.BETTER_AUTH_URL,
        }
      ],
    },
    transform: jsonSchemaTransform,
  
    // You can also create transform with custom skiplist of endpoints that should not be included in the specification:
    //
    // transform: createJsonSchemaTransform({
    //   skipList: [ '/documentation/static/*' ]
    // })
  });       

 
await app.register(fastifyCors,{
  origin: ["http://localhost:3001", ...(env.FRONTEND_URL ? [env.FRONTEND_URL] : [])],
  credentials: true,
})

await app.register(fastifyApiReference,{
  routePrefix: "/docs",
  configuration: {
    sources: [
      {
        title: "Gestao Treinos Api",
        slug: "bootcamp-treinos-api",
        url: "/swagger.json"
      },
      {
        title: "Auth Api",
        slug: "auth-api",
        url: "/api/auth/open-api/generate-schema"
      },
    ],
  },
})

await app.register(workoutPlanRoutes, {prefix: '/workout-plans'})
await app.register(homeRoutes, { prefix: '/home' })
await app.register(statsRoutes, { prefix: '/stats' })
await app.register(userRoutes, { prefix: '/users' })
await app.register(aiRoutes, { prefix: '/ai' })
await app.register(exerciseRoutes, { prefix: "/exercises" })

// Declare a route



app.withTypeProvider<ZodTypeProvider>().route({
  method: 'GET',
  url: "/swagger.json",
  schema:{
      hide: true
  },
  handler: async () => {
      return app.swagger()
  }
});

app.withTypeProvider<ZodTypeProvider>().route({
    method: 'GET',
    url: "/",
    schema:{
        description:"Hello World",
        tags:["Hello"],
        response: {
            200: z.object({
                message: z.string()
            }),
        },
    },
    handler: () => {
        return{
            message: "Hello World",
        }
    }
  });

app.route({
  method: ["GET", "POST"],
  url: "/api/auth/*",
  schema: {
    hide: true,
  },
  async handler(request, reply) {
    try {
      // Construct request URL
      const protocol = (request.headers['x-forwarded-proto'] as string) ?? 'http';
      const url = new URL(request.url, `${protocol}://${request.headers.host}`);
      
      // Convert Fastify headers to standard Headers object
      const headers = new Headers();
      Object.entries(request.headers).forEach(([key, value]) => {
        if (value) headers.append(key, value.toString());
      });

      // Create Fetch API-compatible request
      const req = new Request(url.toString(), {
        method: request.method,
        headers,
        ...(request.body ? { body: JSON.stringify(request.body) } : {}),
      });

      // Process authentication request
      const response = await auth.handler(req);

      // Forward all headers. Set-Cookie must be handled separately: Headers
      // collapses multiple Set-Cookie values into one comma-joined string,
      // which corrupts the session cookie. getSetCookie() preserves them as
      // a proper array so Fastify emits one Set-Cookie header per cookie.
      const setCookies = response.headers.getSetCookie();
      response.headers.forEach((value, key) => {
        if (key.toLowerCase() === "set-cookie") return;
        reply.header(key, value);
      });
      if (setCookies.length > 0) reply.header("set-cookie", setCookies);

      // For OAuth redirects the response is a 3xx that ALSO carries the session
      // Set-Cookie above — keep those cookies, then redirect.
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (location) return reply.redirect(location, response.status);
      }

      reply.status(response.status);
      reply.send(response.body ? await response.text() : null);

    } catch (error) {
      app.log.error(error);
      reply.status(500).send({ 
        error: "Internal authentication error",
        code: "AUTH_FAILURE"
      });
    }
  }
});

// Run the server!
try {
  await app.listen({ port: env.PORT, host: "0.0.0.0" })
} catch (err) {
    app.log.error(err)
  process.exit(1)
}