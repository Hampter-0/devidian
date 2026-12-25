ALTER TABLE "note_comment" ADD COLUMN "spot" jsonb;--> statement-breakpoint
ALTER TABLE "note_comment" ADD COLUMN "reply_to_id" uuid;--> statement-breakpoint
ALTER TABLE "note_comment" ADD COLUMN "resolved_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "note_comment" ADD CONSTRAINT "note_comment_reply_to_id_note_comment_id_fk" FOREIGN KEY ("reply_to_id") REFERENCES "public"."note_comment"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "note_comment_reply_to_id_index" ON "note_comment" USING btree ("reply_to_id");