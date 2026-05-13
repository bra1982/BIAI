CREATE TABLE `billing_cnpjs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`cnpj` varchar(14) NOT NULL,
	`alias` varchar(50) NOT NULL,
	`description` text,
	`is_active` boolean DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `billing_cnpjs_id` PRIMARY KEY(`id`),
	CONSTRAINT `unique_billing_cnpj` UNIQUE(`user_id`,`cnpj`)
);
--> statement-breakpoint
CREATE INDEX `billing_cnpjs_user_id_idx` ON `billing_cnpjs` (`user_id`);--> statement-breakpoint
CREATE INDEX `billing_cnpjs_cnpj_idx` ON `billing_cnpjs` (`cnpj`);--> statement-breakpoint
CREATE INDEX `billing_cnpjs_alias_idx` ON `billing_cnpjs` (`alias`);