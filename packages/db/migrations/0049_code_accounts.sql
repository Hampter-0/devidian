CREATE TABLE "code_account" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"provider" "repo_provider" NOT NULL,
	"host" text NOT NULL,
	"external_id" text NOT NULL,
	"name" text NOT NULL,
	"token" text NOT NULL,
	"refresh_token" text,
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "code_account_userId_provider_host_unique" UNIQUE("user_id","provider","host")
);
--> statement-breakpoint
ALTER TABLE "code_account" ADD CONSTRAINT "code_account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "code_account_provider_host_external_id_index" ON "code_account" USING btree ("provider","host","external_id");