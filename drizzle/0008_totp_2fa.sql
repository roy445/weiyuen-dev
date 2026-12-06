-- TOTP 2FA (redesign v7): second factor for the admin login.
-- admins gains a base32 TOTP secret (pending while enrolment is
-- unfinished) + an enabled flag; admin_sessions gains totp_verified
-- (false while the session is still waiting for the second factor);
-- admin_backup_codes stores ONLY SHA-256 hashes of single-use backup
-- codes (the plain code is shown to the admin once at generation).
-- Run via `npm run db:migrate` on Wei's PC against the live DB
-- (database "weiyuen-dev"); do NOT run against the pooler.
-- Idempotency: columns/table/index use IF NOT EXISTS (Postgres has no
-- IF NOT EXISTS for CREATE POLICY / ADD CONSTRAINT, so those two
-- statements are run-once; drizzle-kit records the migration as
-- applied and never re-runs it).
ALTER TABLE "admins" ADD COLUMN IF NOT EXISTS "totp_secret" text;
--> statement-breakpoint
ALTER TABLE "admins" ADD COLUMN IF NOT EXISTS "totp_enabled" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "admin_sessions" ADD COLUMN IF NOT EXISTS "totp_verified" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "admin_backup_codes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"admin_id" uuid NOT NULL,
	"code_hash" text NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "admin_backup_codes_admin_idx" ON "admin_backup_codes" ("admin_id");
--> statement-breakpoint
-- Browser roles never access backup codes or sessions (same deny
-- convention as 0006/0007): only the server (postgres role) reads them.
ALTER TABLE public.admin_backup_codes ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY deny_admin_backup_codes_browser ON public.admin_backup_codes FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
--> statement-breakpoint
ALTER TABLE "admin_backup_codes" ADD CONSTRAINT "admin_backup_codes_admin_id_admins_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
