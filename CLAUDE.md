# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Start dev server with hot reload
npm run dev

# Prisma: generate client after schema changes
npx prisma generate

# Prisma: create and apply migrations
npx prisma migrate dev --name <migration-name>

# Prisma: apply migrations in production
npx prisma migrate deploy
```

There is no build, lint, or test script configured in package.json yet.

## Architecture

This is a **Fastify + TypeScript** REST API for workout plan management, using ESM modules (`"type": "module"`).

### Tech Stack
- **Fastify 5** with `fastify-type-provider-zod` for request/response validation
- **Prisma 7** with PostgreSQL via `@prisma/adapter-pg` (driver adapter pattern, not the default Prisma client)
- **better-auth** for authentication (email/password), mounted at `/api/auth/*`
- **Zod v4** (`zod/v4` import) for schemas
- **Scalar** (`@scalar/fastify-api-reference`) for API docs at `/docs`, serving both the app's OpenAPI spec and better-auth's generated schema

### Key Patterns

**Route structure**: Each resource gets its own file in `src/routes/`, registered with a prefix in `src/index.ts`. Routes use `app.withTypeProvider<ZodTypeProvider>()` for type-safe request/response. Every route schema must include `tags` and `summary` fields for OpenAPI docs, e.g.:
```ts
schema: {
  tags: ['Workout Plan'],
  summary: 'Start Workout Session',
  ...
}
```

**Use case pattern**: Business logic lives in `src/usecases/` as classes with an `execute(dto)` method. Routes instantiate and call these directly.

**Schemas**: Zod schemas in `src/schemas/index.ts` are shared between route validation and response serialization.

**Auth**: Session validation in route handlers calls `auth.api.getSession({ headers: fromNodeHeaders(request.headers) })` from better-auth. Returns `null` if unauthenticated.

**Prisma client**: Generated into `src/generated/prisma/` (not the default `node_modules/.prisma`). Import from `../generated/prisma/client.js`. The singleton is in `src/lib/db.ts`.

**Error handling**: Custom error classes in `src/errors/index.ts` (e.g., `NotFoundError`). Routes catch these and map to HTTP status codes.

### Data Model
- `User` owns many `WorkoutPlan`s
- `WorkoutPlan` has many `WorkoutDay`s (with `isActive` flag — only one plan active at a time per user)
- `WorkoutDay` has many `WorkoutExercise`s and `WorkoutSession`s
- All cascade on delete

### Environment Variables
- `DATABASE_URL` — PostgreSQL connection string
- `port` — server port (note: lowercase)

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
