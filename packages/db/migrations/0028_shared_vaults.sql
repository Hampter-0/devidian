ALTER TABLE "vault" DROP CONSTRAINT "vault_one_home";--> statement-breakpoint
ALTER TABLE "vault" ADD COLUMN "team_id" uuid;--> statement-breakpoint
ALTER TABLE "vault" ADD COLUMN "is_company" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "vault" ADD CONSTRAINT "vault_team_id_team_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."team"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "vault_one_company" ON "vault" USING btree ("is_company") WHERE "vault"."is_company";--> statement-breakpoint
ALTER TABLE "vault" ADD CONSTRAINT "vault_teamId_unique" UNIQUE("team_id");--> statement-breakpoint
ALTER TABLE "vault" ADD CONSTRAINT "vault_one_home" CHECK (num_nonnulls("vault"."owner_id", "vault"."project_id", "vault"."team_id") + "vault"."is_company"::int = 1);