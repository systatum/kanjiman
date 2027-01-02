CREATE TABLE `example_translations` (
	`example_id` integer NOT NULL,
	`language` text NOT NULL,
	`text` text NOT NULL,
	PRIMARY KEY(`example_id`, `language`),
	FOREIGN KEY (`example_id`) REFERENCES `examples`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `examples` (
	`id` integer PRIMARY KEY NOT NULL,
	`text` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `examples_text_unique` ON `examples` (`text`);--> statement-breakpoint
CREATE TABLE `kanji` (
	`id` integer PRIMARY KEY NOT NULL,
	`literal` text NOT NULL,
	`position` integer NOT NULL,
	`stroke_count` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `kanji_literal_unique` ON `kanji` (`literal`);--> statement-breakpoint
CREATE UNIQUE INDEX `kanji_position_unique` ON `kanji` (`position`);--> statement-breakpoint
CREATE TABLE `kanji_levels` (
	`level` integer NOT NULL,
	`kanji_id` integer NOT NULL,
	PRIMARY KEY(`level`, `kanji_id`),
	FOREIGN KEY (`kanji_id`) REFERENCES `kanji`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `kanji_levels_by_kanji` ON `kanji_levels` (`kanji_id`);--> statement-breakpoint
CREATE TABLE `kanji_meanings` (
	`kanji_id` integer NOT NULL,
	`language` text NOT NULL,
	`position` integer NOT NULL,
	`text` text NOT NULL,
	PRIMARY KEY(`kanji_id`, `language`, `position`),
	FOREIGN KEY (`kanji_id`) REFERENCES `kanji`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `kanji_words` (
	`kanji_id` integer NOT NULL,
	`position` integer NOT NULL,
	`word_id` integer NOT NULL,
	PRIMARY KEY(`kanji_id`, `position`),
	FOREIGN KEY (`kanji_id`) REFERENCES `kanji`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`word_id`) REFERENCES `words`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `kanji_words_wordId_kanjiId_unique` ON `kanji_words` (`word_id`,`kanji_id`);--> statement-breakpoint
CREATE TABLE `meaning_examples` (
	`meaning_id` integer NOT NULL,
	`position` integer NOT NULL,
	`example_id` integer NOT NULL,
	PRIMARY KEY(`meaning_id`, `position`),
	FOREIGN KEY (`meaning_id`) REFERENCES `meanings`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`example_id`) REFERENCES `examples`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `meaning_examples_meaningId_exampleId_unique` ON `meaning_examples` (`meaning_id`,`example_id`);--> statement-breakpoint
CREATE TABLE `meaning_glosses` (
	`meaning_id` integer NOT NULL,
	`language` text NOT NULL,
	`position` integer NOT NULL,
	`text` text NOT NULL,
	PRIMARY KEY(`meaning_id`, `language`, `position`),
	FOREIGN KEY (`meaning_id`) REFERENCES `meanings`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `meanings` (
	`id` integer PRIMARY KEY NOT NULL,
	`reading_id` integer NOT NULL,
	`position` integer NOT NULL,
	FOREIGN KEY (`reading_id`) REFERENCES `word_readings`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `meanings_readingId_position_unique` ON `meanings` (`reading_id`,`position`);--> statement-breakpoint
CREATE TABLE `reading_furigana` (
	`reading_id` integer NOT NULL,
	`position` integer NOT NULL,
	`text` text NOT NULL,
	`kana` text,
	PRIMARY KEY(`reading_id`, `position`),
	FOREIGN KEY (`reading_id`) REFERENCES `word_readings`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `reading_kana` (
	`reading_id` integer NOT NULL,
	`position` integer NOT NULL,
	`text` text NOT NULL,
	PRIMARY KEY(`reading_id`, `position`),
	FOREIGN KEY (`reading_id`) REFERENCES `word_readings`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `reading_levels` (
	`level` integer NOT NULL,
	`reading_id` integer NOT NULL,
	PRIMARY KEY(`level`, `reading_id`),
	FOREIGN KEY (`reading_id`) REFERENCES `word_readings`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `reading_levels_by_reading` ON `reading_levels` (`reading_id`);--> statement-breakpoint
CREATE TABLE `reading_spellings` (
	`reading_id` integer NOT NULL,
	`position` integer NOT NULL,
	`text` text NOT NULL,
	PRIMARY KEY(`reading_id`, `position`),
	FOREIGN KEY (`reading_id`) REFERENCES `word_readings`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `registry` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `word_readings` (
	`id` integer PRIMARY KEY NOT NULL,
	`word_id` integer NOT NULL,
	`position` integer NOT NULL,
	`is_core` integer NOT NULL,
	`is_usually_kana` integer NOT NULL,
	FOREIGN KEY (`word_id`) REFERENCES `words`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `word_readings_wordId_position_unique` ON `word_readings` (`word_id`,`position`);--> statement-breakpoint
CREATE TABLE `words` (
	`id` integer PRIMARY KEY NOT NULL,
	`text` text NOT NULL,
	`position` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `words_text_unique` ON `words` (`text`);--> statement-breakpoint
CREATE UNIQUE INDEX `words_position_unique` ON `words` (`position`);