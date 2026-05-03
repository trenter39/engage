-- Add new event_type enum values for more granular task events
ALTER TYPE "public"."event_type" ADD VALUE 'title_changed';
ALTER TYPE "public"."event_type" ADD VALUE 'description_changed';
ALTER TYPE "public"."event_type" ADD VALUE 'status_changed';
ALTER TYPE "public"."event_type" ADD VALUE 'due_date_changed';
