CREATE TABLE "story_reaction" (
	"story_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"emoji" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "story_reaction_story_id_user_id_emoji_pk" PRIMARY KEY("story_id","user_id","emoji")
);
--> statement-breakpoint
ALTER TABLE "task_story" ADD COLUMN "parent_id" uuid;--> statement-breakpoint
ALTER TABLE "task_story" ADD COLUMN "pinned" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "story_reaction" ADD CONSTRAINT "story_reaction_story_id_task_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."task_story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_reaction" ADD CONSTRAINT "story_reaction_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_story" ADD CONSTRAINT "task_story_parent_id_task_story_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."task_story"("id") ON DELETE cascade ON UPDATE no action;