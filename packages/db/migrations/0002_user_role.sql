CREATE TYPE "public"."user_role" AS ENUM('owner', 'admin', 'member', 'guest');--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "role" "user_role" DEFAULT 'member' NOT NULL;