-- Admin error logs (2026-12-01): copyable record of admin-area failures
-- (code, message, detail JSON, admin, time). Kept to the newest 500 rows;
-- pruning happens on insert in src/lib/error-log.ts, not here.
CREATE TABLE "admin_error_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" varchar(50) NOT NULL,
	"message" text NOT NULL,
	"detail" text,
	"admin_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "admin_error_logs_created_idx" ON "admin_error_logs" ("created_at" DESC);
--> statement-breakpoint
-- Browser roles never access admin error logs (same deny convention as 0006).
ALTER TABLE public.admin_error_logs ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY deny_admin_error_logs_browser ON public.admin_error_logs FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
--> statement-breakpoint
ALTER TABLE "admin_error_logs" ADD CONSTRAINT "admin_error_logs_admin_id_admins_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admins"("id") ON DELETE set null ON UPDATE no action;
