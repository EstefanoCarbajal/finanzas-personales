ALTER TABLE personal_tasks
  ADD COLUMN in_progress BOOLEAN NOT NULL DEFAULT FALSE,
  ADD CONSTRAINT chk_task_progress CHECK (in_progress IN (0, 1) AND NOT (done AND in_progress));
