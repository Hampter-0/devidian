CREATE TABLE "poker_seat" (
	"project_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"card" text,
	"seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "poker_seat_project_id_user_id_pk" PRIMARY KEY("project_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "poker_table" (
	"project_id" uuid PRIMARY KEY NOT NULL,
	"task_id" uuid,
	"deck" text DEFAULT 'points' NOT NULL,
	"revealed" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sprint" ADD COLUMN "planned_tasks" integer;--> statement-breakpoint
ALTER TABLE "sprint" ADD COLUMN "planned_points" integer;--> statement-breakpoint
ALTER TABLE "poker_seat" ADD CONSTRAINT "poker_seat_project_id_poker_table_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."poker_table"("project_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "poker_seat" ADD CONSTRAINT "poker_seat_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "poker_table" ADD CONSTRAINT "poker_table_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "poker_table" ADD CONSTRAINT "poker_table_task_id_task_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."task"("id") ON DELETE set null ON UPDATE no action;