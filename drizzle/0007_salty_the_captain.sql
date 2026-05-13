CREATE TABLE `data_sharing` (
	`id` int AUTO_INCREMENT NOT NULL,
	`owner_id` int NOT NULL,
	`shared_with_email` varchar(320) NOT NULL,
	`shared_with_user_id` int,
	`permission` enum('view','edit','admin') NOT NULL DEFAULT 'view',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `data_sharing_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `data_sharing` ADD CONSTRAINT `data_sharing_owner_id_users_id_fk` FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `data_sharing` ADD CONSTRAINT `data_sharing_shared_with_user_id_users_id_fk` FOREIGN KEY (`shared_with_user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `owner_id_idx` ON `data_sharing` (`owner_id`);--> statement-breakpoint
CREATE INDEX `shared_with_email_idx` ON `data_sharing` (`shared_with_email`);