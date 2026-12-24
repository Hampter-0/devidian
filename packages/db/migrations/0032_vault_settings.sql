ALTER TABLE "vault" ADD COLUMN "templates_folder_id" uuid;--> statement-breakpoint
ALTER TABLE "vault" ADD COLUMN "daily_folder_id" uuid;--> statement-breakpoint
ALTER TABLE "vault" ADD COLUMN "daily_template_id" uuid;--> statement-breakpoint
ALTER TABLE "vault" ADD CONSTRAINT "vault_templates_folder_id_vault_folder_id_fk" FOREIGN KEY ("templates_folder_id") REFERENCES "public"."vault_folder"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vault" ADD CONSTRAINT "vault_daily_folder_id_vault_folder_id_fk" FOREIGN KEY ("daily_folder_id") REFERENCES "public"."vault_folder"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vault" ADD CONSTRAINT "vault_daily_template_id_note_id_fk" FOREIGN KEY ("daily_template_id") REFERENCES "public"."note"("id") ON DELETE set null ON UPDATE no action;