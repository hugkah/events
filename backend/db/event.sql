SET FOREIGN_KEY_CHECKS=1;

-- -----------------------------------------------------
-- Table `users` (Version Autonome & Compatible MariaDB)
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(255) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `display_name` VARCHAR(255) NULL,
  `first_name` VARCHAR(255) NULL,
  `last_name` VARCHAR(255) NULL,
  `bio` TEXT NULL,
  `photo_url` TEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `language_preference` VARCHAR(10) NOT NULL DEFAULT 'en',
  PRIMARY KEY (`id`),
  UNIQUE INDEX `email_UNIQUE` (`email` ASC)
) 
ENGINE = InnoDB
COMMENT = 'Table pour les utilisateurs gérés localement';


-- -----------------------------------------------------
-- Table `events` (Compatible MariaDB)
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `events` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(255) NOT NULL,
  `description` TEXT NULL,
  `start_date` DATETIME NOT NULL,
  `end_date` DATETIME NULL,
  `location` VARCHAR(255) NULL,
  `image_url` TEXT NULL,
  `payment_methods` TEXT NULL,
  `payment_details` TEXT NULL,
  `category` VARCHAR(100) NOT NULL,
  `currency` VARCHAR(10) NULL DEFAULT 'XOF',
  `organizer_id` INT NOT NULL,
  `reminder_sent_30min` BOOLEAN NOT NULL DEFAULT FALSE, -- Nouvelle colonne pour les rappels de notification
  `live_notification_sent` BOOLEAN NOT NULL DEFAULT FALSE, -- Nouvelle colonne pour la notification "en direct"
  `status` VARCHAR(50) NOT NULL DEFAULT 'upcoming', -- Ajout du statut de l'événement
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `fk_events_users_organizer_idx` (`organizer_id` ASC),
  CONSTRAINT `fk_events_users_organizer`
    FOREIGN KEY (`organizer_id`)
    REFERENCES `users` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) 
ENGINE = InnoDB;


-- -----------------------------------------------------
-- Table `ticket_categories`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `ticket_categories` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `event_id` INT NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `price` DECIMAL(10, 2) NOT NULL,
  `quantity` INT NOT NULL,
  `model_id` VARCHAR(100) NULL,
  PRIMARY KEY (`id`),
  INDEX `fk_ticket_categories_events_idx` (`event_id` ASC),
  CONSTRAINT `fk_ticket_categories_events`
    FOREIGN KEY (`event_id`)
    REFERENCES `events` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
)
ENGINE = InnoDB;

-- -----------------------------------------------------
-- Table `user_notifications`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `user_notifications` (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    data JSON, -- Pour stocker des données structurées (ex: { screen: 'DetailsEvent', eventId: 1 })
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
)
ENGINE = InnoDB;


-- -----------------------------------------------------
-- Table `tickets` (Compatible MariaDB)
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `tickets` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `qr_code` VARCHAR(255) NOT NULL,
  `purchase_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `is_validated` BOOLEAN NOT NULL DEFAULT FALSE,
  `entry_scan_time` TIMESTAMP NULL, -- New column
  `exit_scan_time` TIMESTAMP NULL,  -- New column
  `current_status` VARCHAR(50) NULL DEFAULT 'pending', -- New column
  `event_id` INT NOT NULL,
  `owner_id` INT NOT NULL,
  `category_id` INT NOT NULL,
  `price` DECIMAL(10, 2) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `qr_code_UNIQUE` (`qr_code` ASC),
  INDEX `fk_tickets_events_idx` (`event_id` ASC),
  INDEX `fk_tickets_users_owner_idx` (`owner_id` ASC),
  INDEX `fk_tickets_ticket_categories_idx` (`category_id` ASC),
  CONSTRAINT `fk_tickets_events`
    FOREIGN KEY (`event_id`)
    REFERENCES `events` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_tickets_users_owner`
    FOREIGN KEY (`owner_id`)
    REFERENCES `users` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_tickets_ticket_categories`
    FOREIGN KEY (`category_id`)
    REFERENCES `ticket_categories` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) 
ENGINE = InnoDB;


-- -----------------------------------------------------
-- Table `event_scanners` (Compatible MariaDB)
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `event_scanners` (
  `event_id` INT NOT NULL,
  `user_id` INT NOT NULL,
  PRIMARY KEY (`event_id`, `user_id`),
  INDEX `fk_event_scanners_users_idx` (`user_id` ASC),
  CONSTRAINT `fk_event_scanners_events`
    FOREIGN KEY (`event_id`)
    REFERENCES `events` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_event_scanners_users`
    FOREIGN KEY (`user_id`)
    REFERENCES `users` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) 
ENGINE = InnoDB;


-- -----------------------------------------------------
-- Table `user_favorites` (Compatible MariaDB)
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `user_favorites` (
  `user_id` INT NOT NULL,
  `event_id` INT NOT NULL,
  PRIMARY KEY (`user_id`, `event_id`),
  INDEX `fk_user_favorites_events_idx` (`event_id` ASC),
  CONSTRAINT `fk_user_favorites_users`
    FOREIGN KEY (`user_id`)
    REFERENCES `users` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) 
ENGINE = InnoDB;
  
  -- -----------------------------------------------------
  -- Table `user_push_tokens`
  -- -----------------------------------------------------
  CREATE TABLE IF NOT EXISTS `user_push_tokens` (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      token VARCHAR(255) NOT NULL UNIQUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )
  ENGINE = InnoDB;
  
-- -----------------------------------------------------
-- Table `password_reset_tokens`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `password_reset_tokens` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `user_id` INT NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `token` VARCHAR(255) NOT NULL,
  `code` VARCHAR(10) NOT NULL,
  `expires_at` TIMESTAMP NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `fk_password_reset_tokens_users_idx` (`user_id` ASC),
  UNIQUE INDEX `token_UNIQUE` (`token` ASC),
  CONSTRAINT `fk_password_reset_tokens_users`
    FOREIGN KEY (`user_id`)
    REFERENCES `users` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
)
ENGINE = InnoDB;
      