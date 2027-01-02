CREATE TABLE `grammar` (
	`id` integer PRIMARY KEY NOT NULL,
	`pattern` text NOT NULL,
	`position` integer NOT NULL,
	`level` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `grammar_pattern_unique` ON `grammar` (`pattern`);--> statement-breakpoint
CREATE UNIQUE INDEX `grammar_position_unique` ON `grammar` (`position`);--> statement-breakpoint
CREATE INDEX `grammar_by_level` ON `grammar` (`level`,`position`);--> statement-breakpoint
CREATE TABLE `grammar_forms` (
	`grammar_id` integer NOT NULL,
	`position` integer NOT NULL,
	`text` text NOT NULL,
	PRIMARY KEY(`grammar_id`, `position`),
	FOREIGN KEY (`grammar_id`) REFERENCES `grammar`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
-- Empties the dictionary, which the app fills again from the bundled dataset.
DELETE FROM `registry` WHERE "key" = 'dict_stage';--> statement-breakpoint
DROP TABLE `meaning_examples`;--> statement-breakpoint
DROP TABLE `meaning_glosses`;--> statement-breakpoint
DROP TABLE `meanings`;--> statement-breakpoint
CREATE TABLE `meanings` (
	`id` integer PRIMARY KEY NOT NULL,
	`reading_id` integer,
	`grammar_id` integer,
	`position` integer NOT NULL,
	`note` text,
	FOREIGN KEY (`reading_id`) REFERENCES `word_readings`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`grammar_id`) REFERENCES `grammar`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "meanings_has_one_owner" CHECK(("meanings"."reading_id" IS NULL) <> ("meanings"."grammar_id" IS NULL))
);
--> statement-breakpoint
CREATE TABLE `meaning_glosses` (
	`meaning_id` integer NOT NULL,
	`language` text NOT NULL,
	`position` integer NOT NULL,
	`text` text NOT NULL,
	PRIMARY KEY(`meaning_id`, `language`, `position`),
	FOREIGN KEY (`meaning_id`) REFERENCES `meanings`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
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
CREATE UNIQUE INDEX `meanings_readingId_position_unique` ON `meanings` (`reading_id`,`position`);--> statement-breakpoint
CREATE UNIQUE INDEX `meanings_grammarId_position_unique` ON `meanings` (`grammar_id`,`position`);