ALTER TABLE "task" ADD COLUMN "due_time" text;--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "start_time" text;--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "repeat" jsonb;