CREATE TABLE `shipping_costs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`nfe_xml_id` int NOT NULL,
	`marketplace` varchar(50),
	`destination_uf` varchar(2),
	`shipping_cost` decimal(15,2) NOT NULL,
	`tracking_number` varchar(100),
	`carrier` varchar(50),
	`status` enum('pending','shipped','delivered','returned','cancelled') DEFAULT 'pending',
	`shipping_date` date,
	`delivery_date` date,
	`notes` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `shipping_costs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `shipping_costs_user_id_idx` ON `shipping_costs` (`user_id`);--> statement-breakpoint
CREATE INDEX `shipping_costs_nfe_xml_id_idx` ON `shipping_costs` (`nfe_xml_id`);--> statement-breakpoint
CREATE INDEX `shipping_costs_marketplace_idx` ON `shipping_costs` (`marketplace`);--> statement-breakpoint
CREATE INDEX `shipping_costs_destination_uf_idx` ON `shipping_costs` (`destination_uf`);