CREATE TABLE "expeditions" (
	"id" text PRIMARY KEY NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"region" text NOT NULL,
	"title" text NOT NULL,
	"days" integer,
	"difficulty" text,
	"image" text,
	"alt_en" text,
	"alt_de" text,
	"gradient" text,
	"dates_en" text,
	"dates_de" text,
	"event_title" text,
	"theme" text,
	"created_at" text DEFAULT (to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" text DEFAULT (to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"deleted_at" text
);
--> statement-breakpoint
CREATE TABLE "journey_reports" (
	"id" text PRIMARY KEY NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"lead_en" text,
	"lead_de" text,
	"facts_en" jsonb,
	"facts_de" jsonb,
	"sections_en" jsonb,
	"sections_de" jsonb,
	"takeaway_en" text,
	"takeaway_de" text,
	"author" text,
	"related_story_id" text,
	"sample" boolean DEFAULT false NOT NULL,
	"created_at" text DEFAULT (to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" text DEFAULT (to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"deleted_at" text
);
--> statement-breakpoint
CREATE TABLE "stories" (
	"id" text PRIMARY KEY NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"tag_en" text,
	"tag_de" text,
	"title_en" text NOT NULL,
	"title_de" text NOT NULL,
	"excerpt_en" text,
	"excerpt_de" text,
	"date_en" text,
	"date_de" text,
	"read_time" integer,
	"image" text,
	"alt_en" text,
	"alt_de" text,
	"gradient" text,
	"lead_en" text,
	"lead_de" text,
	"sections_en" jsonb,
	"sections_de" jsonb,
	"takeaway_en" text,
	"takeaway_de" text,
	"author" text,
	"related_journey_id" text,
	"sample" boolean DEFAULT false NOT NULL,
	"created_at" text DEFAULT (to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" text DEFAULT (to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"deleted_at" text
);
--> statement-breakpoint
CREATE INDEX "expeditions_status_idx" ON "expeditions" USING btree ("status");--> statement-breakpoint
CREATE INDEX "expeditions_region_idx" ON "expeditions" USING btree ("region");--> statement-breakpoint
CREATE INDEX "journey_reports_status_idx" ON "journey_reports" USING btree ("status");--> statement-breakpoint
CREATE INDEX "journey_reports_story_idx" ON "journey_reports" USING btree ("related_story_id");--> statement-breakpoint
CREATE INDEX "stories_status_idx" ON "stories" USING btree ("status");--> statement-breakpoint
CREATE INDEX "stories_deleted_idx" ON "stories" USING btree ("deleted_at");--> statement-breakpoint
-- Carried over verbatim from the SQLite 0003 migration this replaces. Note
-- that src/db/schema.ts does not declare these with `.references()` and never
-- did, so they are deliberately absent from the Drizzle snapshot too — adding
-- them there would be a schema change rather than a dialect port.
ALTER TABLE "stories"
  ADD CONSTRAINT "stories_related_journey_id_expeditions_id_fk"
  FOREIGN KEY ("related_journey_id") REFERENCES "expeditions"("id");
--> statement-breakpoint
ALTER TABLE "journey_reports"
  ADD CONSTRAINT "journey_reports_related_story_id_stories_id_fk"
  FOREIGN KEY ("related_story_id") REFERENCES "stories"("id");
