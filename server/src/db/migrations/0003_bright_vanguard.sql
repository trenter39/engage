ALTER TABLE "workspace_members" ADD COLUMN "role" varchar(50) DEFAULT 'member' NOT NULL;
--> statement-breakpoint
INSERT INTO "workspace_members" ("workspace_id", "user_id", "role", "joined_at")
SELECT w."id", w."owner_id", 'owner', now()
FROM "workspaces" w
LEFT JOIN "workspace_members" wm
    ON wm."workspace_id" = w."id"
    AND wm."user_id" = w."owner_id"
WHERE wm."id" IS NULL;
--> statement-breakpoint
DELETE FROM "workspace_members" a
USING "workspace_members" b
WHERE a."id" > b."id"
  AND a."workspace_id" = b."workspace_id"
  AND a."user_id" = b."user_id";
--> statement-breakpoint
UPDATE "workspace_members" wm
SET "role" = 'owner'
FROM "workspaces" w
WHERE wm."workspace_id" = w."id"
  AND wm."user_id" = w."owner_id";
--> statement-breakpoint
CREATE UNIQUE INDEX "workspace_members_workspace_user_unique" ON "workspace_members" ("workspace_id", "user_id");
--> statement-breakpoint
CREATE INDEX "workspace_members_workspace_role_idx" ON "workspace_members" ("workspace_id", "role");
