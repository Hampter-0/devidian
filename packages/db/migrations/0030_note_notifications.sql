ALTER TYPE "public"."notification_kind" ADD VALUE 'shared';--> statement-breakpoint
ALTER TABLE "notification" ADD COLUMN "vault_id" uuid;--> statement-breakpoint
ALTER TABLE "notification" ADD COLUMN "folder_id" uuid;--> statement-breakpoint
ALTER TABLE "notification" ADD COLUMN "note_id" uuid;--> statement-breakpoint
ALTER TABLE "notification" ADD COLUMN "note_comment_id" uuid;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_vault_id_vault_id_fk" FOREIGN KEY ("vault_id") REFERENCES "public"."vault"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_folder_id_vault_folder_id_fk" FOREIGN KEY ("folder_id") REFERENCES "public"."vault_folder"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_note_id_note_id_fk" FOREIGN KEY ("note_id") REFERENCES "public"."note"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_note_comment_id_note_comment_id_fk" FOREIGN KEY ("note_comment_id") REFERENCES "public"."note_comment"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notification_vault_id_index" ON "notification" USING btree ("vault_id");--> statement-breakpoint
CREATE INDEX "notification_note_id_index" ON "notification" USING btree ("note_id");