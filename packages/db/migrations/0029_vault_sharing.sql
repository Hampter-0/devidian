CREATE TYPE "public"."share_level" AS ENUM('viewer', 'commenter', 'editor');--> statement-breakpoint
CREATE TABLE "note_comment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"note_id" uuid NOT NULL,
	"author_id" uuid,
	"text" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"edited_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "vault_share" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"vault_id" uuid NOT NULL,
	"folder_id" uuid,
	"note_id" uuid,
	"user_id" uuid,
	"team_id" uuid,
	"level" "share_level" NOT NULL,
	"created_by_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vault_share_once" UNIQUE NULLS NOT DISTINCT("vault_id","folder_id","note_id","user_id","team_id"),
	CONSTRAINT "vault_share_one_target" CHECK (num_nonnulls("vault_share"."folder_id", "vault_share"."note_id") <= 1),
	CONSTRAINT "vault_share_one_reader" CHECK (num_nonnulls("vault_share"."user_id", "vault_share"."team_id") = 1)
);
--> statement-breakpoint
ALTER TABLE "note_comment" ADD CONSTRAINT "note_comment_note_id_note_id_fk" FOREIGN KEY ("note_id") REFERENCES "public"."note"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_comment" ADD CONSTRAINT "note_comment_author_id_user_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vault_share" ADD CONSTRAINT "vault_share_vault_id_vault_id_fk" FOREIGN KEY ("vault_id") REFERENCES "public"."vault"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vault_share" ADD CONSTRAINT "vault_share_folder_id_vault_folder_id_fk" FOREIGN KEY ("folder_id") REFERENCES "public"."vault_folder"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vault_share" ADD CONSTRAINT "vault_share_note_id_note_id_fk" FOREIGN KEY ("note_id") REFERENCES "public"."note"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vault_share" ADD CONSTRAINT "vault_share_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vault_share" ADD CONSTRAINT "vault_share_team_id_team_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."team"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vault_share" ADD CONSTRAINT "vault_share_created_by_id_user_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "note_comment_note_id_created_at_index" ON "note_comment" USING btree ("note_id","created_at");--> statement-breakpoint
CREATE INDEX "vault_share_user_id_index" ON "vault_share" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "vault_share_team_id_index" ON "vault_share" USING btree ("team_id");