ALTER TABLE "task_events"
ADD COLUMN "updated_at" timestamp DEFAULT now() NOT NULL;
