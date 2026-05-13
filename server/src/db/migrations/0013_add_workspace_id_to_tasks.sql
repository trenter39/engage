-- Add workspace_id and created_by_id columns to tasks table
ALTER TABLE "tasks" ADD COLUMN "workspace_id" integer;
ALTER TABLE "tasks" ADD COLUMN "created_by_id" integer;

-- Backfill workspace_id from the associated project
UPDATE "tasks" 
SET "workspace_id" = (
  SELECT "workspace_id" FROM "projects" 
  WHERE "projects"."id" = "tasks"."project_id"
);

-- Make workspace_id NOT NULL after backfill
ALTER TABLE "tasks" ALTER COLUMN "workspace_id" SET NOT NULL;

-- Add foreign key constraints
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_workspace_id_workspaces_id_fk" 
FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "tasks" ADD CONSTRAINT "tasks_created_by_id_users_id_fk" 
FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;

-- Create index for efficient workspace filtering
CREATE INDEX "tasks_workspace_id_idx" ON "tasks" ("workspace_id");
