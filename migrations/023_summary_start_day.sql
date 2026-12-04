ALTER TABLE user_preferences
  ADD COLUMN summary_start_day TINYINT UNSIGNED NOT NULL DEFAULT 1,
  ADD CONSTRAINT chk_summary_start_day CHECK (summary_start_day BETWEEN 1 AND 31);
