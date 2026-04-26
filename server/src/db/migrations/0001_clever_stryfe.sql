ALTER TABLE "users" ADD COLUMN "role" varchar(100);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "bio" text;--> statement-breakpoint
ALTER TABLE "workspaces" ADD COLUMN "description" varchar(255);