CREATE TABLE `stories` (
	`id` text PRIMARY KEY NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`tag_en` text,
	`tag_de` text,
	`title_en` text NOT NULL,
	`title_de` text NOT NULL,
	`excerpt_en` text,
	`excerpt_de` text,
	`date_en` text,
	`date_de` text,
	`read_time` integer,
	`image` text,
	`alt_en` text,
	`alt_de` text,
	`gradient` text,
	`lead_en` text,
	`lead_de` text,
	`sections_en` text,
	`sections_de` text,
	`takeaway_en` text,
	`takeaway_de` text,
	`author` text,
	`related_journey_id` text,
	`sample` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`related_journey_id`) REFERENCES `expeditions`(`id`)
);
--> statement-breakpoint
CREATE INDEX `stories_status_idx` ON `stories` (`status`);--> statement-breakpoint
CREATE INDEX `stories_deleted_idx` ON `stories` (`deleted_at`);--> statement-breakpoint
CREATE TABLE `expeditions` (
	`id` text PRIMARY KEY NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`region` text NOT NULL,
	`title` text NOT NULL,
	`days` integer,
	`difficulty` text,
	`image` text,
	`alt_en` text,
	`alt_de` text,
	`gradient` text,
	`dates_en` text,
	`dates_de` text,
	`event_title` text,
	`theme` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`deleted_at` text
);
--> statement-breakpoint
CREATE INDEX `expeditions_status_idx` ON `expeditions` (`status`);--> statement-breakpoint
CREATE INDEX `expeditions_region_idx` ON `expeditions` (`region`);--> statement-breakpoint
CREATE TABLE `journey_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`lead_en` text,
	`lead_de` text,
	`facts_en` text,
	`facts_de` text,
	`sections_en` text,
	`sections_de` text,
	`takeaway_en` text,
	`takeaway_de` text,
	`author` text,
	`related_story_id` text,
	`sample` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`related_story_id`) REFERENCES `stories`(`id`)
);
--> statement-breakpoint
CREATE INDEX `journey_reports_status_idx` ON `journey_reports` (`status`);--> statement-breakpoint
CREATE INDEX `journey_reports_story_idx` ON `journey_reports` (`related_story_id`);
