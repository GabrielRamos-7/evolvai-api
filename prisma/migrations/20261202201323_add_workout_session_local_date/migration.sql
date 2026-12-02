-- AlterTable: add as nullable first so existing rows can be backfilled
ALTER TABLE "WorkoutSession" ADD COLUMN "localDate" TEXT;

-- Backfill: the user's timezone was never recorded for past sessions, so the
-- best available local date is the UTC calendar date of startedAt.
UPDATE "WorkoutSession"
SET "localDate" = to_char("startedAt" AT TIME ZONE 'UTC', 'YYYY-MM-DD');

-- Now require it
ALTER TABLE "WorkoutSession" ALTER COLUMN "localDate" SET NOT NULL;
