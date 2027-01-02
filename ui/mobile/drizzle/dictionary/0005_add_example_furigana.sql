-- Starts over with the dictionary, since its sentences have no readings yet.
DELETE FROM `registry` WHERE "key" = 'dict_stage';--> statement-breakpoint
DROP INDEX `examples_text_unique`;--> statement-breakpoint
ALTER TABLE `examples` RENAME COLUMN `text` TO `furigana`;
