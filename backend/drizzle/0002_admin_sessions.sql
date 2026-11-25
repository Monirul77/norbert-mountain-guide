CREATE TABLE "admin_login_attempts" (
	"id" text PRIMARY KEY NOT NULL,
	"at" text DEFAULT (to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"ip" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admin_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"token_sha256" text NOT NULL,
	"password_fingerprint" text NOT NULL,
	"created_at" text DEFAULT (to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"expires_at" text NOT NULL,
	"last_seen_at" text DEFAULT (to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"revoked_at" text,
	"ip" text,
	"user_agent" text,
	CONSTRAINT "admin_sessions_tokenSha256_unique" UNIQUE("token_sha256")
);
--> statement-breakpoint
CREATE INDEX "admin_login_attempts_ip_at_idx" ON "admin_login_attempts" USING btree ("ip","at");--> statement-breakpoint
CREATE INDEX "admin_sessions_token_idx" ON "admin_sessions" USING btree ("token_sha256");--> statement-breakpoint
CREATE INDEX "admin_sessions_expires_idx" ON "admin_sessions" USING btree ("expires_at");