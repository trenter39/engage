ALTER TABLE "projects" ADD COLUMN "key_prefix" varchar(4);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "projects_workspace_key_prefix_unique" ON "projects" ("workspace_id", "key_prefix");
--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "task_number" integer;
--> statement-breakpoint
-- Backfill project key_prefix: take first 3 letters (letters only) uppercase, append digit for duplicates within workspace
WITH gen AS (
  SELECT id, workspace_id,
    UPPER(LEFT(regexp_replace(coalesce(name,''), '[^A-Za-z]', '', 'g'), 3)) AS gen3
  FROM projects
), with_rn AS (
  SELECT id, workspace_id, gen3,
    row_number() OVER (PARTITION BY workspace_id, gen3 ORDER BY id) AS rn
  FROM gen
)
UPDATE projects p
SET key_prefix = CASE WHEN wr.rn = 1 OR wr.gen3 = '' THEN wr.gen3 ELSE (wr.gen3 || (wr.rn::text)) END
FROM with_rn wr
WHERE p.id = wr.id;
--> statement-breakpoint
-- Backfill task_number per project ordered by created_at then id
WITH numbered AS (
  SELECT id, project_id,
    row_number() OVER (PARTITION BY project_id ORDER BY COALESCE(created_at, id)) AS rn
  FROM tasks
)
UPDATE tasks t
SET task_number = n.rn
FROM numbered n
WHERE t.id = n.id;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "tasks_project_task_number_unique" ON "tasks" ("project_id", "task_number");
--> statement-breakpoint
