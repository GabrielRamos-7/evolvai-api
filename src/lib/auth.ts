
import { betterAuth } from "better-auth";
import { openAPI } from "better-auth/plugins";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "./db.js";
import { env } from "./env.js";
import { seedUserExercises } from "./seed-user-exercises.js";

export const auth = betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: ["http://localhost:3001", ...(env.FRONTEND_URL ? [env.FRONTEND_URL] : [])],
    emailAndPassword: {
        enabled: true,
    },
    socialProviders: {
        google: {
            prompt: "select_account",
            clientId: env.GOOGLE_CLIENT_ID,
            clientSecret: env.GOOGLE_CLIENT_SECRET,
        }
    },
    database: prismaAdapter(prisma, {
        provider: "postgresql"
    }),
    databaseHooks: {
        user: {
            create: {
                // Covers email and Google signups. A failure must not block
                // signup; the backfill script can top up anyone who is missed.
                after: async (user) => {
                    try {
                        await seedUserExercises(user.id)
                    } catch (error) {
                        console.error("Failed to seed default exercises for user", user.id, error)
                    }
                },
            },
        },
    },
    plugins: [openAPI()],
    advanced: {
        // When frontend and API share a parent domain (e.g. app.evolv.app +
        // api.evolv.app), set COOKIE_DOMAIN=".evolv.app" so the OAuth state and
        // session cookies are shared across subdomains. Without a shared parent
        // (e.g. *.onrender.com — a public suffix) browsers refuse to share them.
        ...(env.COOKIE_DOMAIN
            ? {
                  crossSubDomainCookies: {
                      enabled: true,
                      domain: env.COOKIE_DOMAIN,
                  },
              }
            : {}),
    },
})