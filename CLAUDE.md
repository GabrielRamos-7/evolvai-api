# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Local Postgres (docker-compose)
docker compose up -d

# Start dev server with hot reload (pino-pretty logs)
npm run dev

# Build (prisma generate + tsc → dist/) and run production build
npm run build
npm run start

# Type-check only
npx tsc --noEmit

# Prisma: generate client after schema changes
npx prisma generate

# Prisma: create and apply migrations (dev)
npx prisma migrate dev --name <migration-name>

# Prisma: apply migrations in production
npx prisma migrate deploy

# LOCAL-ONLY demo data (never against production)
npx tsx scripts/simulate-week.ts   # seed an active plan + session history
npx tsx scripts/cleanup-seed.ts    # delete the seeded user's plans
```

There is no test or lint script yet (an `eslint.config.js` exists; run `npx eslint .` manually). Node 24 is required (`engines`).

## Architecture

**Fastify 5 + TypeScript** REST API (ESM, `"type": "module"`) for the Evolv workout app. The frontend lives in the sibling repo `../gestao-treinos-frontend`.

### Tech Stack
- **Fastify 5** with `fastify-type-provider-zod` for request/response validation
- **Prisma 7** with PostgreSQL via `@prisma/adapter-pg` (driver adapter pattern)
- **better-auth** — email/password and **Google OAuth**, mounted at `/api/auth/*`
- **Zod v4** (`zod/v4` import) for schemas
- **Vercel AI SDK** (`ai` + `@ai-sdk/google`, Gemini) for the AI trainer chat
- **dayjs** for date handling
- **Scalar** (`@scalar/fastify-api-reference`) at `/docs`, serving the app's OpenAPI spec (`/swagger.json`) and better-auth's generated schema

### Routes (registered with prefixes in `src/index.ts`)
| Prefix | File | Purpose |
|--------|------|---------|
| `/workout-plans` | `routes/workout-plan.ts` | List/get/create/update/delete plans, get/update a workout day, create (POST) / update (PATCH) a single exercise under `/:planId/days/:dayId/exercises`, start (POST) / update (PATCH) sessions |
| `/home` | `routes/home.ts` | `GET /:date` — home screen data |
| `/stats` | `routes/stats.ts` | `GET /` — user workout stats |
| `/users` | `routes/user.ts` | `GET/PUT /me` — user training data (weight, height, age, body fat) |
| `/ai` | `routes/ai.ts` | `POST /` — streaming AI trainer chat |
| `/exercises` | `routes/exercise.ts` | List (filter by `region`, `muscle`, `q`) / create / update (PATCH) / delete the user's own exercise library |
| `/api/auth/*` | `src/index.ts` | Hand-written bridge to `auth.handler` |

### Key Patterns

**Route structure**: Routes use `app.withTypeProvider<ZodTypeProvider>()`. Every route schema must include `tags` and `summary` for the OpenAPI docs (the frontend generates its client from this spec, so response schemas matter):
```ts
schema: {
  tags: ['Workout Plan'],
  summary: 'Start Workout Session',
  ...
}
```

**Use case pattern**: Business logic lives in `src/usecases/` as classes with an `execute(dto)` method. Routes (and AI tools) instantiate and call them directly.

**Schemas**: Zod schemas in `src/schemas/index.ts` are shared between route validation and response serialization.

**Auth**: Route handlers validate the session with `auth.api.getSession({ headers: fromNodeHeaders(request.headers) })`; it returns `null` when unauthenticated → respond 401.

**Auth handler bridge** (`/api/auth/*` in `src/index.ts`): converts the Fastify request to a Fetch `Request` (protocol from `x-forwarded-proto`), and forwards the response. Set-Cookie headers must be forwarded via `response.headers.getSetCookie()` as an array (not `forEach`, which comma-joins them), and 3xx OAuth redirects must keep those cookies before `reply.redirect`. Be careful editing this — it was the source of several production login bugs.

**AI chat** (`src/routes/ai.ts`): `streamText` with a long Portuguese system prompt (persona, split rules, exercise library, cover image URLs) and tools that wrap use cases: `getUserTrainData`, `updateUserTrainData`, `getWorkoutPlans`, `createWorkoutPlan`, `updateWorkoutPlan`, `getExercises`, `createExercise`, `createWorkoutExercise`, `updateWorkoutExercise` (plan/day/`workoutExerciseId` come from `getWorkoutPlans`; the library `exerciseId` comes from `getExercises`). **Plan exercises can only come from the user's library**: every plan/day/exercise payload (REST and AI) takes an `exerciseId` instead of a `name` (in the day update, items that keep an existing row by `id` may omit it to keep their current exercise, which also covers pre-library rows); `resolveLibraryExercises` (`src/lib/library-exercises.ts`) rejects unknown or other users' ids with 404 and the plan row's `name` is copied from the library. Plans created by the AI must have exactly 7 days (MONDAY–SUNDAY; rest days use `isRest: true`, no exercises, duration 0). Tool names are mirrored in the frontend's chat UI labels — keep them in sync.

**Timezones**: Dates are always the *user's* calendar date, never the server's or UTC. The frontend sends the user's IANA timezone in an `x-timezone` header (read with `getRequestTimeZone(request)` from `src/lib/timezone.ts`; invalid/missing → UTC). `WorkoutSession.localDate` (YYYY-MM-DD) is stored when a session starts, computed in that timezone, and is what stats, streaks, the home week view and the "one session per plan day per day" rule use. Never derive a day from `startedAt` with UTC math. `dayjs.utc(dateString)` is fine only as calendar arithmetic on a date string. The `date`/`from`/`to` params of `/home` and `/stats` are the user's local dates, supplied by the client.

**Prisma client**: Generated into `src/generated/prisma/` (gitignored). Import from `../generated/prisma/client.js` / `enums.js`. Singleton in `src/lib/db.ts`.

**Error handling**: Custom error classes in `src/errors/index.ts` (`NotFoundError`, `WorkoutPlanNotActiveError`, `ConflictError`, `InvalidWorkoutPlanError`). Routes catch these and map them to HTTP status codes (404, 422, 409, 400) with a `{ error, code }` body; anything else is a 500. Unauthenticated requests get `401 { error: "Unauthorized", code: "UNAUTHORIZED" }`.

**Env**: `src/lib/env.ts` validates `process.env` with Zod at startup and exports `env`. URL vars are normalized (trimmed, trailing slashes stripped). Always read config through `env`, not `process.env`.

### Data Model
- `User` owns many `WorkoutPlan`s and has optional training data (`weightInGrams`, `heightInCentimeters`, `age`, `bodyFatPercentage`)
- `WorkoutPlan` has many `WorkoutDay`s (`isActive` flag — only one active plan per user)
- `WorkoutDay` (one per `WeekDay`, `isRest`, `estimatedDurationInSeconds`, `coverImageUrl`) has many `WorkoutExercise`s and `WorkoutSession`s
- `WorkoutSession` has `startedAt` / nullable `completedAt` (timestamptz) and `localDate` (the user's calendar date when it started, see Timezones)
- `Exercise` is the user's private library (`region` + `muscles` subtags, `equipment`, `mechanic`). Every user gets a copy of `DEFAULT_EXERCISES` (`src/lib/default-exercises.ts`) at signup via a better-auth hook; `slug` marks seeded rows (null = user-created). Muscles must belong to the region (`src/lib/muscle-regions.ts`). `WorkoutExercise.exerciseId` links to it (`SetNull` on delete; `name` stays a copy). Existing users: `npx tsx scripts/backfill-user-exercises.ts`
- `Session`, `Account`, `Verification` are better-auth tables
- All relations cascade on delete

### Environment Variables
See `.env.example`.
- `DATABASE_URL` — PostgreSQL connection string
- `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` — better-auth secret and the API's public base URL (also used as the OpenAPI server URL)
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` — Google OAuth
- `GOOGLE_GENERATIVE_AI_API_KEY` — Gemini
- `PORT` — server port (default 3000)
- `FRONTEND_URL` — added to CORS origins and better-auth `trustedOrigins` (`http://localhost:3001` is always allowed)
- `COOKIE_DOMAIN` — shared parent domain (e.g. `.tryevolvai.com`) enabling cross-subdomain cookies. **Required in production** for login to persist; leave unset locally
- `NODE_ENV`

### Deployment
Multi-stage `Dockerfile` (Node 24 alpine) builds to `dist/` and runs `node dist/index.js`. Run `npx prisma migrate deploy` against the production DB when adding migrations.

## Git Conventions

Always use **Conventional Commits** for commit messages:

```
<type>: <short description>

<optional body>
```

Common types: `feat`, `fix`, `chore`, `docs`, `refactor`, `test`

Examples:
- `feat: add start workout session endpoint`
- `fix: return 409 when session already exists`
- `chore: update prisma schema with coverImageUrl`
