CREATE TYPE "public"."pricing_type" AS ENUM('fixed', 'hourly', 'per_sqm');--> statement-breakpoint
CREATE TYPE "public"."verification_status" AS ENUM('pending', 'verified', 'rejected', 'suspended');--> statement-breakpoint
CREATE TYPE "public"."booking_type" AS ENUM('instant', 'scheduled');--> statement-breakpoint
CREATE TYPE "public"."plan_frequency" AS ENUM('weekly', 'biweekly', 'monthly');--> statement-breakpoint
CREATE TYPE "public"."discount_type" AS ENUM('percentage', 'fixed');--> statement-breakpoint
CREATE TYPE "public"."notification_type" AS ENUM('booking', 'payment', 'promotion', 'system', 'chat');--> statement-breakpoint
ALTER TYPE "public"."service_category" ADD VALUE 'kitchen' BEFORE 'combined';--> statement-breakpoint
ALTER TYPE "public"."service_category" ADD VALUE 'bathroom' BEFORE 'combined';--> statement-breakpoint
ALTER TYPE "public"."service_category" ADD VALUE 'coffee' BEFORE 'combined';--> statement-breakpoint
ALTER TYPE "public"."service_category" ADD VALUE 'glass' BEFORE 'combined';--> statement-breakpoint
ALTER TYPE "public"."booking_status" ADD VALUE 'assigned' BEFORE 'in_progress';--> statement-breakpoint
ALTER TYPE "public"."booking_status" ADD VALUE 'disputed';--> statement-breakpoint
CREATE TABLE "coupons" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"discount_type" "discount_type" NOT NULL,
	"discount_value" real NOT NULL,
	"max_discount" real,
	"min_order_amount" real DEFAULT 0 NOT NULL,
	"usage_limit" integer,
	"used_count" integer DEFAULT 0 NOT NULL,
	"valid_from" timestamp DEFAULT now() NOT NULL,
	"valid_until" timestamp NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"applicable_services" jsonb DEFAULT '[]'::jsonb NOT NULL,
	CONSTRAINT "coupons_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"type" "notification_type" DEFAULT 'system' NOT NULL,
	"booking_id" integer,
	"action_url" text,
	"is_read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "name_am" text;--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "description_am" text;--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "image_url" text;--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "pricing_type" "pricing_type" DEFAULT 'hourly' NOT NULL;--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "base_price" real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "estimated_duration_minutes" integer DEFAULT 120 NOT NULL;--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "min_hours" integer DEFAULT 2 NOT NULL;--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "is_active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "sort_order" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "workers" ADD COLUMN "user_id" integer;--> statement-breakpoint
ALTER TABLE "workers" ADD COLUMN "email" text;--> statement-breakpoint
ALTER TABLE "workers" ADD COLUMN "area" text;--> statement-breakpoint
ALTER TABLE "workers" ADD COLUMN "id_document_url" text;--> statement-breakpoint
ALTER TABLE "workers" ADD COLUMN "business_license_url" text;--> statement-breakpoint
ALTER TABLE "workers" ADD COLUMN "verification_status" "verification_status" DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "workers" ADD COLUMN "is_available" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "workers" ADD COLUMN "total_earnings" real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "workers" ADD COLUMN "available_balance" real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "booking_number" text;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "customer_name" text;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "customer_phone" text;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "provider_name" text;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "service_name" text;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "service_category" text;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "scheduled_time" text;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "booking_type" "booking_type" DEFAULT 'scheduled' NOT NULL;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "area" text;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "latitude" real;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "longitude" real;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "base_amount" real;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "discount_amount" real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "coupon_code" text;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "started_at" timestamp;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "completed_at" timestamp;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "cancelled_at" timestamp;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "cancellation_reason" text;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "rating" integer;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "review" text;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "customer_id" integer;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "provider_id" integer;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "service_name" text;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "is_flagged" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "subscription_plans" ADD COLUMN "frequency" "plan_frequency" DEFAULT 'monthly' NOT NULL;--> statement-breakpoint
ALTER TABLE "subscription_plans" ADD COLUMN "hours_per_visit" integer DEFAULT 2 NOT NULL;--> statement-breakpoint
ALTER TABLE "subscription_plans" ADD COLUMN "is_active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "IDX_coupons_active" ON "coupons" USING btree ("is_active","valid_until");--> statement-breakpoint
CREATE INDEX "IDX_notifications_user_created" ON "notifications" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "IDX_notifications_user_unread" ON "notifications" USING btree ("user_id","is_read");--> statement-breakpoint
ALTER TABLE "workers" ADD CONSTRAINT "workers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_customer_id_users_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_provider_id_workers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."workers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "IDX_workers_user" ON "workers" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "IDX_workers_verification" ON "workers" USING btree ("verification_status");--> statement-breakpoint
CREATE INDEX "IDX_bookings_number" ON "bookings" USING btree ("booking_number");