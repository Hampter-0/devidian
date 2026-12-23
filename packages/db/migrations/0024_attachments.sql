CREATE TYPE "public"."attachment_place" AS ENUM('task', 'inline', 'draft');--> statement-breakpoint
ALTER TYPE "public"."notification_kind" ADD VALUE 'attached';--> statement-breakpoint
ALTER TYPE "public"."story_kind" ADD VALUE 'attached';--> statement-breakpoint
CREATE TABLE "stored_file" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"size" bigint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "task_attachment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"task_id" uuid NOT NULL,
	"file_id" uuid NOT NULL,
	"story_id" uuid,
	"author_id" uuid,
	"name" text NOT NULL,
	"place" "attachment_place" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN "card_images" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "card_image" text DEFAULT 'board' NOT NULL;--> statement-breakpoint
ALTER TABLE "task_attachment" ADD CONSTRAINT "task_attachment_task_id_task_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."task"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_attachment" ADD CONSTRAINT "task_attachment_file_id_stored_file_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."stored_file"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_attachment" ADD CONSTRAINT "task_attachment_story_id_task_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."task_story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_attachment" ADD CONSTRAINT "task_attachment_author_id_user_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "task_attachment_task_id_index" ON "task_attachment" USING btree ("task_id");--> statement-breakpoint
CREATE INDEX "task_attachment_story_id_index" ON "task_attachment" USING btree ("story_id");--> statement-breakpoint
CREATE INDEX "task_attachment_file_id_index" ON "task_attachment" USING btree ("file_id");