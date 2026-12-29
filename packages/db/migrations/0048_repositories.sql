CREATE TYPE "public"."pull_review" AS ENUM('approved', 'changes_requested', 'needed');--> statement-breakpoint
CREATE TYPE "public"."pull_state" AS ENUM('draft', 'open', 'merged', 'closed');--> statement-breakpoint
CREATE TYPE "public"."repo_checks" AS ENUM('passed', 'failed', 'running');--> statement-breakpoint
CREATE TYPE "public"."repo_provider" AS ENUM('github', 'gitlab');--> statement-breakpoint
ALTER TYPE "public"."story_kind" ADD VALUE 'pull_opened';--> statement-breakpoint
ALTER TYPE "public"."story_kind" ADD VALUE 'pull_merged';--> statement-breakpoint
CREATE TABLE "github_app" (
	"id" bigint PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"url" text NOT NULL,
	"client_id" text NOT NULL,
	"client_secret" text NOT NULL,
	"private_key" text NOT NULL,
	"webhook_secret" text,
	"created_by_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "repo_branch" (
	"repository_id" uuid NOT NULL,
	"name" text NOT NULL,
	"url" text NOT NULL,
	"checks" "repo_checks",
	"title" text NOT NULL,
	"author" text NOT NULL,
	"committed_at" timestamp with time zone NOT NULL,
	"tasks" text[] NOT NULL,
	CONSTRAINT "repo_branch_repository_id_name_pk" PRIMARY KEY("repository_id","name")
);
--> statement-breakpoint
CREATE TABLE "repo_pull" (
	"repository_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"title" text NOT NULL,
	"url" text NOT NULL,
	"state" "pull_state" NOT NULL,
	"branch" text NOT NULL,
	"target" text NOT NULL,
	"author" jsonb,
	"checks" "repo_checks",
	"review" "pull_review",
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"tasks" text[] NOT NULL,
	CONSTRAINT "repo_pull_repository_id_number_pk" PRIMARY KEY("repository_id","number")
);
--> statement-breakpoint
CREATE TABLE "repository" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"provider" "repo_provider" NOT NULL,
	"host" text NOT NULL,
	"external_id" text NOT NULL,
	"path" text NOT NULL,
	"url" text NOT NULL,
	"default_branch" text,
	"installation_id" bigint,
	"token" text,
	"hook_secret" text,
	"hook_id" bigint,
	"started_section_id" uuid,
	"opened_section_id" uuid,
	"merged_section_id" uuid,
	"completes_tasks" boolean DEFAULT true NOT NULL,
	"created_by_id" uuid,
	"synced_at" timestamp with time zone,
	"tried_at" timestamp with time zone,
	"problem" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "repository_projectId_provider_host_externalId_unique" UNIQUE("project_id","provider","host","external_id")
);
--> statement-breakpoint
ALTER TABLE "github_app" ADD CONSTRAINT "github_app_created_by_id_user_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repo_branch" ADD CONSTRAINT "repo_branch_repository_id_repository_id_fk" FOREIGN KEY ("repository_id") REFERENCES "public"."repository"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repo_pull" ADD CONSTRAINT "repo_pull_repository_id_repository_id_fk" FOREIGN KEY ("repository_id") REFERENCES "public"."repository"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repository" ADD CONSTRAINT "repository_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repository" ADD CONSTRAINT "repository_started_section_id_section_id_fk" FOREIGN KEY ("started_section_id") REFERENCES "public"."section"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repository" ADD CONSTRAINT "repository_opened_section_id_section_id_fk" FOREIGN KEY ("opened_section_id") REFERENCES "public"."section"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repository" ADD CONSTRAINT "repository_merged_section_id_section_id_fk" FOREIGN KEY ("merged_section_id") REFERENCES "public"."section"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repository" ADD CONSTRAINT "repository_created_by_id_user_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "repository_external_id_index" ON "repository" USING btree ("external_id");