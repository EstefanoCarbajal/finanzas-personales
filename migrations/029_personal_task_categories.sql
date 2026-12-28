CREATE TABLE personal_task_categories (
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  name VARCHAR(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  icon VARCHAR(24) CHARACTER SET ascii NOT NULL,
  color VARCHAR(16) CHARACTER SET ascii NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (user_id, id),
  UNIQUE KEY uq_task_category_name (user_id, name),
  CONSTRAINT task_category_owner FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT chk_task_category_name CHECK (CHAR_LENGTH(TRIM(name)) > 0)
) ENGINE=InnoDB;

INSERT INTO personal_task_categories (user_id, id, name, icon, color)
SELECT id, UUID(), 'Personales', 'heart', 'pink' FROM users;

INSERT INTO personal_task_categories (user_id, id, name, icon, color)
SELECT id, UUID(), 'Trabajo', 'work', 'blue' FROM users;

INSERT INTO personal_task_categories (user_id, id, name, icon, color)
SELECT id, UUID(), 'Estudio', 'education', 'violet' FROM users;

INSERT INTO personal_task_categories (user_id, id, name, icon, color)
SELECT user_id, UUID(), name, 'tag', 'teal'
FROM (
  SELECT DISTINCT user_id, CONVERT(category USING utf8mb4) COLLATE utf8mb4_bin AS name
  FROM personal_tasks WHERE category IS NOT NULL
) AS previous
WHERE name NOT IN ('Personales', 'Trabajo', 'Estudio');

ALTER TABLE personal_tasks
  MODIFY category VARCHAR(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL,
  ADD CONSTRAINT fk_personal_task_category FOREIGN KEY (user_id, category)
    REFERENCES personal_task_categories (user_id, name) ON UPDATE CASCADE ON DELETE RESTRICT;
