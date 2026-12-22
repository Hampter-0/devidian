CREATE TYPE "public"."notification_kind" AS ENUM('assigned', 'mentioned', 'commented', 'added', 'due', 'completed', 'unblocked', 'field', 'today');--> statement-breakpoint
CREATE TABLE "notification" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" "notification_kind" NOT NULL,
	"task_id" uuid,
	"actor_id" uuid,
	"story_id" uuid,
	"text" text DEFAULT '' NOT NULL,
	"day" date,
	"day_task_ids" uuid[],
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"read_at" timestamp with time zone,
	"archived_at" timestamp with time zone,
	"bookmarked" boolean DEFAULT false NOT NULL,
	CONSTRAINT "notification_userId_day_unique" UNIQUE("user_id","day")
);
--> statement-breakpoint
ALTER TABLE "task_collaborator" ADD COLUMN "grants_access" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_task_id_task_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."task"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_story_id_task_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."task_story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notification_user_id_created_at_index" ON "notification" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "notification_task_id_index" ON "notification" USING btree ("task_id");--> statement-breakpoint
INSERT INTO "task_collaborator" ("task_id", "user_id", "grants_access")
SELECT "id", "created_by_id", false FROM "task" WHERE "created_by_id" IS NOT NULL
UNION
SELECT "task_id", "user_id", false FROM "task_assignee"
ON CONFLICT DO NOTHING;
