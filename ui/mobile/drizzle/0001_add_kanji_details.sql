CREATE TABLE `kanji_parts` (
	`kanji_id` integer NOT NULL,
	`position` integer NOT NULL,
	`text` text NOT NULL,
	PRIMARY KEY(`kanji_id`, `position`),
	FOREIGN KEY (`kanji_id`) REFERENCES `kanji`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `kanji_parts_by_text` ON `kanji_parts` (`text`);--> statement-breakpoint
CREATE TABLE `kanji_strokes` (
	`kanji_id` integer NOT NULL,
	`position` integer NOT NULL,
	`path` text NOT NULL,
	PRIMARY KEY(`kanji_id`, `position`),
	FOREIGN KEY (`kanji_id`) REFERENCES `kanji`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `sound_families` (
	`kanji_id` integer PRIMARY KEY NOT NULL,
	`sound` text NOT NULL,
	FOREIGN KEY (`kanji_id`) REFERENCES `kanji`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `sound_family_members` (
	`family_id` integer NOT NULL,
	`position` integer NOT NULL,
	`kanji_id` integer NOT NULL,
	`is_main` integer NOT NULL,
	PRIMARY KEY(`family_id`, `position`),
	FOREIGN KEY (`family_id`) REFERENCES `sound_families`(`kanji_id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`kanji_id`) REFERENCES `kanji`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `sound_family_members_by_kanji` ON `sound_family_members` (`kanji_id`);