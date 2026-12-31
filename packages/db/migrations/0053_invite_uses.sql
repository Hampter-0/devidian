ALTER TABLE "invitation" ADD COLUMN "max_uses" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "invitation" ADD COLUMN "uses" integer DEFAULT 0 NOT NULL;