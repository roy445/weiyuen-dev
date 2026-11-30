-- Adds the "planned" (規劃與研究) value to skill_level for skills that Wei
-- has explored/planned but not yet independently implemented (e.g. Prisma, Redis).
--
-- NOTE: `ALTER TYPE ... ADD VALUE` cannot run inside a transaction block, and
-- Drizzle wraps `npm run db:migrate` in one — so this migration instead creates
-- a new enum type with all four values, moves the `skills.level` column onto
-- it (dropping and restoring the 'using' default around the type change, so
-- the cast never trips on the default expression), then swaps the type names.
-- The end state is identical to the old approach: a `skill_level` enum with
-- using / learning / used_in_project / planned. `drizzle-kit generate`
-- reports no diff against the schema after this file.
-- (No live database has run the previous version of this file yet, so
-- rewriting it here is safe.)
CREATE TYPE "public"."skill_level_new" AS ENUM('using', 'learning', 'used_in_project', 'planned');
--> statement-breakpoint
ALTER TABLE "skills" ALTER COLUMN "level" DROP DEFAULT;
--> statement-breakpoint
ALTER TABLE "skills" ALTER COLUMN "level" TYPE "public"."skill_level_new" USING "level"::text::"public"."skill_level_new";
--> statement-breakpoint
ALTER TABLE "skills" ALTER COLUMN "level" SET DEFAULT 'using';
--> statement-breakpoint
DROP TYPE "public"."skill_level";
--> statement-breakpoint
ALTER TYPE "public"."skill_level_new" RENAME TO "skill_level";
