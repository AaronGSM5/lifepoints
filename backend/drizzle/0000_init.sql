-- Teilwortsuche für Namen und Benutzernamen
CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE TYPE "public"."media_purpose" AS ENUM('avatar', 'post');--> statement-breakpoint
CREATE TYPE "public"."media_status" AS ENUM('pending', 'processing', 'ready', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."point_kind" AS ENUM('task_completed', 'quest_reward', 'spend', 'adjustment');--> statement-breakpoint
CREATE TYPE "public"."run_status" AS ENUM('active', 'done', 'abandoned', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."post_status" AS ENUM('processing', 'published', 'hidden');--> statement-breakpoint
CREATE TYPE "public"."task_tier" AS ENUM('easy', 'middle', 'hard');--> statement-breakpoint
CREATE TABLE "accounts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" uuid NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessions_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"username" text,
	"display_username" text,
	"bio" text DEFAULT '' NOT NULL,
	"timezone" text DEFAULT 'Europe/Berlin' NOT NULL,
	"language" text DEFAULT 'de' NOT NULL,
	"avatar_media_id" uuid,
	"lifepoints" integer DEFAULT 0 NOT NULL,
	"total_earned_lifepoints" integer DEFAULT 0 NOT NULL,
	"season_lifepoints" integer DEFAULT 0 NOT NULL,
	"streak_count" integer DEFAULT 0 NOT NULL,
	"last_streak_day" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_username_unique" UNIQUE("username"),
	CONSTRAINT "users_lifepoints_non_negative" CHECK ("users"."lifepoints" >= 0),
	CONSTRAINT "users_total_earned_non_negative" CHECK ("users"."total_earned_lifepoints" >= 0),
	CONSTRAINT "users_season_non_negative" CHECK ("users"."season_lifepoints" >= 0),
	CONSTRAINT "users_streak_non_negative" CHECK ("users"."streak_count" >= 0),
	CONSTRAINT "users_language_valid" CHECK ("users"."language" in ('de', 'en')),
	CONSTRAINT "users_bio_length" CHECK (char_length("users"."bio") <= 300)
);
--> statement-breakpoint
CREATE TABLE "verifications" (
	"id" uuid PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "media" (
	"id" uuid PRIMARY KEY NOT NULL,
	"owner_id" uuid NOT NULL,
	"purpose" "media_purpose" NOT NULL,
	"status" "media_status" DEFAULT 'pending' NOT NULL,
	"upload_key" text NOT NULL,
	"content_type" text NOT NULL,
	"display_key" text,
	"thumb_key" text,
	"width" integer,
	"height" integer,
	"reject_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_uploadKey_unique" UNIQUE("upload_key"),
	CONSTRAINT "media_ready_has_keys" CHECK ("media"."status" <> 'ready' or ("media"."display_key" is not null and "media"."thumb_key" is not null))
);
--> statement-breakpoint
CREATE TABLE "point_transactions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"amount" integer NOT NULL,
	"kind" "point_kind" NOT NULL,
	"ref_id" text,
	"idempotency_key" text NOT NULL,
	"breakdown" jsonb,
	"occurred_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "point_transactions_idempotencyKey_unique" UNIQUE("idempotency_key"),
	CONSTRAINT "point_transactions_amount_not_zero" CHECK ("point_transactions"."amount" <> 0)
);
--> statement-breakpoint
CREATE TABLE "task_runs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"task_id" uuid NOT NULL,
	"tier" "task_tier" NOT NULL,
	"status" "run_status" DEFAULT 'active' NOT NULL,
	"input_value" integer,
	"started_at" timestamp with time zone NOT NULL,
	"completed_at" timestamp with time zone,
	"completed_on" date,
	"lifepoints_awarded" integer,
	"reject_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "task_runs_done_complete" CHECK ("task_runs"."status" <> 'done' or ("task_runs"."completed_at" is not null and "task_runs"."completed_on" is not null and "task_runs"."lifepoints_awarded" is not null)),
	CONSTRAINT "task_runs_completed_after_start" CHECK ("task_runs"."completed_at" is null or "task_runs"."completed_at" >= "task_runs"."started_at")
);
--> statement-breakpoint
CREATE TABLE "post_likes" (
	"post_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "post_likes_post_id_user_id_pk" PRIMARY KEY("post_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "posts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"author_id" uuid NOT NULL,
	"task_run_id" uuid NOT NULL,
	"media_id" uuid NOT NULL,
	"caption" text DEFAULT '' NOT NULL,
	"status" "post_status" DEFAULT 'processing' NOT NULL,
	"like_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "posts_taskRunId_unique" UNIQUE("task_run_id"),
	CONSTRAINT "posts_caption_length" CHECK (char_length("posts"."caption") <= 500),
	CONSTRAINT "posts_like_count_non_negative" CHECK ("posts"."like_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "tasks" (
	"id" uuid PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"categories" text[] NOT NULL,
	"icon" text DEFAULT '' NOT NULL,
	"image" text,
	"substeps" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"input_unit" text,
	"estimated_minutes" integer,
	"default_tier" "task_tier" DEFAULT 'middle' NOT NULL,
	"points_easy" integer NOT NULL,
	"points_middle" integer NOT NULL,
	"points_hard" integer NOT NULL,
	"factors" jsonb,
	"scalable" boolean DEFAULT false NOT NULL,
	"translations" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tasks_slug_unique" UNIQUE("slug"),
	CONSTRAINT "tasks_points_min" CHECK ("tasks"."points_easy" >= 10 and "tasks"."points_middle" >= 10 and "tasks"."points_hard" >= 10),
	CONSTRAINT "tasks_categories_not_empty" CHECK (cardinality("tasks"."categories") >= 1)
);
--> statement-breakpoint
CREATE TABLE "follows" (
	"follower_id" uuid NOT NULL,
	"followee_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "follows_follower_id_followee_id_pk" PRIMARY KEY("follower_id","followee_id"),
	CONSTRAINT "follows_not_self" CHECK ("follows"."follower_id" <> "follows"."followee_id")
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media" ADD CONSTRAINT "media_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "point_transactions" ADD CONSTRAINT "point_transactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_runs" ADD CONSTRAINT "task_runs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_runs" ADD CONSTRAINT "task_runs_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_likes" ADD CONSTRAINT "post_likes_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_likes" ADD CONSTRAINT "post_likes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_task_run_id_task_runs_id_fk" FOREIGN KEY ("task_run_id") REFERENCES "public"."task_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "follows" ADD CONSTRAINT "follows_follower_id_users_id_fk" FOREIGN KEY ("follower_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "follows" ADD CONSTRAINT "follows_followee_id_users_id_fk" FOREIGN KEY ("followee_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "accounts_user_id_idx" ON "accounts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sessions_user_id_idx" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "users_username_trgm_idx" ON "users" USING gin ("username" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "users_name_trgm_idx" ON "users" USING gin ("name" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "verifications_identifier_idx" ON "verifications" USING btree ("identifier");--> statement-breakpoint
CREATE INDEX "media_owner_idx" ON "media" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "point_transactions_user_idx" ON "point_transactions" USING btree ("user_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "task_runs_one_active_idx" ON "task_runs" USING btree ("user_id","task_id") WHERE "task_runs"."status" = 'active';--> statement-breakpoint
CREATE INDEX "task_runs_user_updated_idx" ON "task_runs" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "task_runs_user_completed_on_idx" ON "task_runs" USING btree ("user_id","completed_on") WHERE "task_runs"."status" = 'done';--> statement-breakpoint
CREATE INDEX "task_runs_user_task_idx" ON "task_runs" USING btree ("user_id","task_id","id");--> statement-breakpoint
CREATE INDEX "post_likes_user_idx" ON "post_likes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "posts_author_idx" ON "posts" USING btree ("author_id","id");--> statement-breakpoint
CREATE INDEX "posts_published_idx" ON "posts" USING btree ("id") WHERE "posts"."status" = 'published';--> statement-breakpoint
CREATE INDEX "tasks_updated_at_idx" ON "tasks" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "follows_followee_idx" ON "follows" USING btree ("followee_id","follower_id");--> statement-breakpoint
-- Das Punkte-Ledger ist unveränderlich: Zeilen werden nur angefügt (Löschen nur über die Kontolöschung).
CREATE FUNCTION point_transactions_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'point_transactions ist unveränderlich';
END;
$$;--> statement-breakpoint
CREATE TRIGGER point_transactions_no_update BEFORE UPDATE ON "point_transactions" FOR EACH ROW EXECUTE FUNCTION point_transactions_immutable();
