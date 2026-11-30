CREATE TYPE "public"."order_project_type" AS ENUM('website', 'ai', 'other');--> statement-breakpoint
CREATE TYPE "public"."order_status" AS ENUM('invited', 'submitted', 'in_progress', 'delivered', 'completed');--> statement-breakpoint
CREATE TABLE "order_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"direction" varchar(20) NOT NULL,
	"kind" varchar(30) NOT NULL,
	"subject" varchar(200),
	"body" text,
	"email_sent" boolean DEFAULT false NOT NULL,
	"email_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"token_hash" text NOT NULL,
	"client_name" varchar(100) NOT NULL,
	"client_email" varchar(255) NOT NULL,
	"locale" varchar(10) DEFAULT 'zh-TW' NOT NULL,
	"project_type" "order_project_type" DEFAULT 'website' NOT NULL,
	"project_title" varchar(200),
	"description" text,
	"requirements" text,
	"reference_links" text,
	"desired_date" varchar(10),
	"status" "order_status" DEFAULT 'invited' NOT NULL,
	"start_date" varchar(10),
	"estimated_date" varchar(10),
	"internal_notes" text,
	"contact_message_id" uuid,
	"invite_email_sent_at" timestamp with time zone,
	"invite_email_status" varchar(40),
	"expires_at" timestamp with time zone NOT NULL,
	"submitted_at" timestamp with time zone,
	"delivered_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "orders_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "order_messages" ADD CONSTRAINT "order_messages_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_contact_message_id_contact_messages_id_fk" FOREIGN KEY ("contact_message_id") REFERENCES "public"."contact_messages"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "order_messages_order_idx" ON "order_messages" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "order_messages_created_idx" ON "order_messages" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "orders_status_idx" ON "orders" USING btree ("status");--> statement-breakpoint
CREATE INDEX "orders_email_idx" ON "orders" USING btree ("client_email");--> statement-breakpoint
CREATE INDEX "orders_expires_idx" ON "orders" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "orders_created_idx" ON "orders" USING btree ("created_at");