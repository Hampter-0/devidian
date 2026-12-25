ALTER TYPE "public"."notification_kind" ADD VALUE 'sprint';--> statement-breakpoint
ALTER TABLE "notification" ADD COLUMN "sprint_id" uuid;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_sprint_id_sprint_id_fk" FOREIGN KEY ("sprint_id") REFERENCES "public"."sprint"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notification_sprint_id_index" ON "notification" USING btree ("sprint_id");