CREATE TABLE account_balance_adjustments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  account_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  request_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  previous_balance DECIMAL(30,2) NOT NULL,
  new_balance DECIMAL(13,2) NOT NULL,
  reason VARCHAR(180) NULL,
  created_at DATETIME(6) NOT NULL,
  UNIQUE (user_id, request_id),
  INDEX (user_id, account_id, id),
  FOREIGN KEY (user_id, account_id) REFERENCES accounts(user_id, id),
  CHECK (previous_balance <> new_balance)
) ENGINE=InnoDB;
