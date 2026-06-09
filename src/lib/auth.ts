
import { betterAuth } from "better-auth";
import { openAPI } from "better-auth/plugins";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "./db.js";
import { env } from "./env.js";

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
    plugins: [openAPI()],
    advanced:{
        crossSubDomainCookies: {
            enabled: false
        }
    }
})