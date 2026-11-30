ALTER TABLE "projects" ADD COLUMN "demo_status" varchar(20) DEFAULT 'online' NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "demo_status_message_zh" text;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "demo_status_message_en" text;--> statement-breakpoint
CREATE INDEX "projects_demo_status_idx" ON "projects" USING btree ("demo_status");