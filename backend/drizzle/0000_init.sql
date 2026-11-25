CREATE TABLE "audit_log" (
	"id" text PRIMARY KEY NOT NULL,
	"at" text DEFAULT (to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"table_name" text NOT NULL,
	"record_id" text NOT NULL,
	"action" text NOT NULL,
	"actor" text NOT NULL,
	"reason" text
);
--> statement-breakpoint
CREATE TABLE "feedback_submissions" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" text DEFAULT (to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"submission_ip" text,
	"user_agent" text,
	"notification_sent_at" text,
	"autoresponse_sent_at" text,
	"email_error" text,
	"name" text,
	"email" text,
	"expedition" text,
	"rating" text,
	"positives" text,
	"improvements" text,
	"recommend" text,
	"testimonial_consent" boolean DEFAULT false NOT NULL,
	"published" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "registrations" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" text DEFAULT (to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"submission_ip" text,
	"user_agent" text,
	"notification_sent_at" text,
	"autoresponse_sent_at" text,
	"email_error" text,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text,
	"expedition" text,
	"preferred_dates" text,
	"group_size" text,
	"experience_level" text,
	"message" text,
	"contact_consent" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "skill_assessments" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" text DEFAULT (to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"submission_ip" text,
	"user_agent" text,
	"notification_sent_at" text,
	"autoresponse_sent_at" text,
	"email_error" text,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"ability" text,
	"years_experience" text,
	"avalanche_training" text,
	"max_elevation" text,
	"fitness" text,
	"skills" jsonb NOT NULL,
	"skills_labels" jsonb NOT NULL,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE "waivers" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" text DEFAULT (to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"submission_ip" text NOT NULL,
	"user_agent" text NOT NULL,
	"notification_sent_at" text,
	"autoresponse_sent_at" text,
	"email_error" text,
	"participant_name" text NOT NULL,
	"date_of_birth" text,
	"emergency_contact_name" text NOT NULL,
	"emergency_contact_phone" text NOT NULL,
	"medical_ciphertext" "bytea",
	"medical_iv" "bytea",
	"medical_tag" "bytea",
	"medical_key_id" text,
	"medical_present" boolean DEFAULT false NOT NULL,
	"acknowledgements" jsonb NOT NULL,
	"acknowledgement_texts" jsonb NOT NULL,
	"signature_typed" text NOT NULL,
	"signed_on" text NOT NULL,
	"signed_at" text DEFAULT (to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"document_version" text NOT NULL,
	"record_hash" text NOT NULL,
	"pdf_sha256" text NOT NULL,
	"pdf_bytes" "bytea",
	"retention_until" text NOT NULL,
	"erasure_requested_at" text,
	"erased_at" text
);
--> statement-breakpoint
CREATE INDEX "audit_log_at_idx" ON "audit_log" USING btree ("at");--> statement-breakpoint
CREATE INDEX "audit_log_record_idx" ON "audit_log" USING btree ("record_id");--> statement-breakpoint
CREATE INDEX "feedback_created_at_idx" ON "feedback_submissions" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "feedback_pending_testimonial_idx" ON "feedback_submissions" USING btree ("testimonial_consent","published");--> statement-breakpoint
CREATE INDEX "registrations_created_at_idx" ON "registrations" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "registrations_email_idx" ON "registrations" USING btree ("email");--> statement-breakpoint
CREATE INDEX "skill_assessments_created_at_idx" ON "skill_assessments" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "waivers_signed_at_idx" ON "waivers" USING btree ("signed_at");--> statement-breakpoint
CREATE INDEX "waivers_participant_idx" ON "waivers" USING btree ("participant_name");--> statement-breakpoint
CREATE INDEX "waivers_retention_idx" ON "waivers" USING btree ("retention_until");