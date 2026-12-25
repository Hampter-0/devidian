CREATE TABLE "sticky_board" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"name" text NOT NULL,
	"layout" text DEFAULT 'blank' NOT NULL,
	"handwriting" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sticky_note" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"board_id" uuid NOT NULL,
	"text" text DEFAULT '' NOT NULL,
	"color" text NOT NULL,
	"x" double precision NOT NULL,
	"y" double precision NOT NULL,
	"z" integer DEFAULT 0 NOT NULL,
	"author_id" uuid,
	"task_id" uuid,
	"removed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sticky_palette" (
	"project_id" uuid PRIMARY KEY NOT NULL,
	"colors" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sticky_section" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"board_id" uuid NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"x" double precision NOT NULL,
	"y" double precision NOT NULL,
	"width" double precision NOT NULL,
	"height" double precision NOT NULL,
	"actions" boolean DEFAULT false NOT NULL,
	"removed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sticky_board" ADD CONSTRAINT "sticky_board_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sticky_note" ADD CONSTRAINT "sticky_note_board_id_sticky_board_id_fk" FOREIGN KEY ("board_id") REFERENCES "public"."sticky_board"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sticky_note" ADD CONSTRAINT "sticky_note_author_id_user_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sticky_note" ADD CONSTRAINT "sticky_note_task_id_task_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."task"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sticky_palette" ADD CONSTRAINT "sticky_palette_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sticky_section" ADD CONSTRAINT "sticky_section_board_id_sticky_board_id_fk" FOREIGN KEY ("board_id") REFERENCES "public"."sticky_board"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sticky_board_project_id_index" ON "sticky_board" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "sticky_note_board_id_index" ON "sticky_note" USING btree ("board_id");--> statement-breakpoint
CREATE INDEX "sticky_note_task_id_index" ON "sticky_note" USING btree ("task_id");--> statement-breakpoint
CREATE INDEX "sticky_section_board_id_index" ON "sticky_section" USING btree ("board_id");