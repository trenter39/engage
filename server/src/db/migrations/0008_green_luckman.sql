CREATE TYPE "public"."event_type" AS ENUM('task_created', 'task_resolved', 'task_reopened', 'priority_changed', 'assignee_changed', 'field_updated');--> statement-breakpoint
ALTER TABLE "task_events" DROP CONSTRAINT "task_events_from_assignee_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "task_events" DROP CONSTRAINT "task_events_to_assignee_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "task_events" DROP CONSTRAINT "task_events_task_id_tasks_id_fk";
--> statement-breakpoint
ALTER TABLE "task_events" DROP CONSTRAINT "task_events_actor_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "key_prefix" varchar(4);--> statement-breakpoint
ALTER TABLE "task_events" ADD COLUMN "changes" jsonb;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "task_number" integer;--> statement-breakpoint
ALTER TABLE "task_events" ADD CONSTRAINT "task_events_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_events" ADD CONSTRAINT "task_events_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "projects_workspace_key_prefix_unique" ON "projects" USING btree ("workspace_id","key_prefix");--> statement-breakpoint
ALTER TABLE "task_events" DROP COLUMN "from_status";--> statement-breakpoint
ALTER TABLE "task_events" DROP COLUMN "to_status";--> statement-breakpoint
ALTER TABLE "task_events" DROP COLUMN "from_assignee_id";--> statement-breakpoint
ALTER TABLE "task_events" DROP COLUMN "to_assignee_id";