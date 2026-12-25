ALTER TABLE "note" ADD COLUMN "canvas" jsonb;--> statement-breakpoint
ALTER TABLE "note" ADD COLUMN "canvas_version" integer DEFAULT 1 NOT NULL;