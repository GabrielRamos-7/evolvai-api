import "dotenv/config"
import {z} from "zod"

// URLs from env may carry a trailing slash or stray whitespace. Origin headers
// never have a trailing slash, so normalize to avoid string-match failures in
// CORS and better-auth's callbackURL/trustedOrigins validation.
const url = () => z.string().transform((v) => v.trim().replace(/\/+$/, ""))

const envSchema = z.object({
    DATABASE_URL: z.string(),
    BETTER_AUTH_SECRET: z.string(),
    BETTER_AUTH_URL: url(),
    GOOGLE_GENERATIVE_AI_API_KEY: z.string(),
    GOOGLE_CLIENT_ID: z.string(),
    GOOGLE_CLIENT_SECRET: z.string(),
    PORT: z.coerce.number().default(3000),
    FRONTEND_URL: url().optional(),
    // Shared parent domain for cross-subdomain auth cookies, e.g. ".evolv.app".
    // Leave unset in local dev (cookies stay host-only on localhost).
    COOKIE_DOMAIN: z.string().optional(),
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
})

export const env = envSchema.parse(process.env)