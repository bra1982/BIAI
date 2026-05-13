CREATE TABLE `daily_aggregations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`date` date NOT NULL,
	`marketplace` varchar(50),
	`total_sales` decimal(15,2),
	`total_cost` decimal(15,2),
	`total_margin` decimal(15,2),
	`item_count` int,
	`nfe_count` int,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `daily_aggregations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `marketplace_cnpjs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`cnpj` varchar(14) NOT NULL,
	`marketplace_name` varchar(50) NOT NULL,
	`is_active` boolean DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `marketplace_cnpjs_id` PRIMARY KEY(`id`),
	CONSTRAINT `marketplace_cnpjs_cnpj_unique` UNIQUE(`cnpj`)
);
--> statement-breakpoint
CREATE TABLE `nfe_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nfe_xml_id` int NOT NULL,
	`nfe_key` varchar(44),
	`sequence` int,
	`raw_sku` varchar(100),
	`canonical_sku` varchar(50),
	`product_name` text,
	`quantity` decimal(15,4),
	`unit_price` decimal(15,4),
	`total_price` decimal(15,2),
	`unit_cost` decimal(15,4),
	`total_cost` decimal(15,2),
	`margin` decimal(5,2),
	`emission_date` date,
	`marketplace` varchar(50),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `nfe_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `nfe_xmls` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`file_name` varchar(255) NOT NULL,
	`file_key` varchar(512) NOT NULL,
	`file_url` text,
	`nfe_key` varchar(44),
	`nfe_id` varchar(100),
	`emitter_cnpj` varchar(14),
	`destiny_cnpj` varchar(14),
	`emission_date` date,
	`total_value` decimal(15,2),
	`marketplace` varchar(50),
	`status` enum('pending','processed','error','duplicate') DEFAULT 'pending',
	`error_message` text,
	`is_duplicate` boolean DEFAULT false,
	`duplicate_of` int,
	`raw_data` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `nfe_xmls_id` PRIMARY KEY(`id`),
	CONSTRAINT `nfe_xmls_nfe_key_unique` UNIQUE(`nfe_key`)
);
--> statement-breakpoint
CREATE TABLE `product_costs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`canonical_sku` varchar(50) NOT NULL,
	`product_name` text,
	`unit_cost` decimal(15,4) NOT NULL,
	`effective_date` date NOT NULL,
	`notes` text,
	`is_active` boolean DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `product_costs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sku_mappings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`canonical_sku` varchar(50) NOT NULL,
	`raw_sku` varchar(100) NOT NULL,
	`multiplier` decimal(10,4) DEFAULT '1',
	`product_name` text,
	`marketplace` varchar(50),
	`is_active` boolean DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `sku_mappings_id` PRIMARY KEY(`id`),
	CONSTRAINT `unique_sku_mapping` UNIQUE(`user_id`,`canonical_sku`,`raw_sku`)
);
--> statement-breakpoint
CREATE INDEX `daily_aggregations_user_id_idx` ON `daily_aggregations` (`user_id`);--> statement-breakpoint
CREATE INDEX `daily_aggregations_date_idx` ON `daily_aggregations` (`date`);--> statement-breakpoint
CREATE INDEX `daily_aggregations_user_date_idx` ON `daily_aggregations` (`user_id`,`date`);--> statement-breakpoint
CREATE INDEX `marketplace_cnpjs_user_id_idx` ON `marketplace_cnpjs` (`user_id`);--> statement-breakpoint
CREATE INDEX `marketplace_cnpjs_cnpj_idx` ON `marketplace_cnpjs` (`cnpj`);--> statement-breakpoint
CREATE INDEX `nfe_items_nfe_xml_id_idx` ON `nfe_items` (`nfe_xml_id`);--> statement-breakpoint
CREATE INDEX `nfe_items_canonical_sku_idx` ON `nfe_items` (`canonical_sku`);--> statement-breakpoint
CREATE INDEX `nfe_items_emission_date_idx` ON `nfe_items` (`emission_date`);--> statement-breakpoint
CREATE INDEX `nfe_xmls_user_id_idx` ON `nfe_xmls` (`user_id`);--> statement-breakpoint
CREATE INDEX `nfe_xmls_nfe_key_idx` ON `nfe_xmls` (`nfe_key`);--> statement-breakpoint
CREATE INDEX `nfe_xmls_emitter_cnpj_idx` ON `nfe_xmls` (`emitter_cnpj`);--> statement-breakpoint
CREATE INDEX `nfe_xmls_destiny_cnpj_idx` ON `nfe_xmls` (`destiny_cnpj`);--> statement-breakpoint
CREATE INDEX `nfe_xmls_emission_date_idx` ON `nfe_xmls` (`emission_date`);--> statement-breakpoint
CREATE INDEX `nfe_xmls_marketplace_idx` ON `nfe_xmls` (`marketplace`);--> statement-breakpoint
CREATE INDEX `product_costs_user_id_idx` ON `product_costs` (`user_id`);--> statement-breakpoint
CREATE INDEX `product_costs_canonical_sku_idx` ON `product_costs` (`canonical_sku`);--> statement-breakpoint
CREATE INDEX `product_costs_effective_date_idx` ON `product_costs` (`effective_date`);--> statement-breakpoint
CREATE INDEX `sku_mappings_user_id_idx` ON `sku_mappings` (`user_id`);--> statement-breakpoint
CREATE INDEX `sku_mappings_canonical_sku_idx` ON `sku_mappings` (`canonical_sku`);--> statement-breakpoint
CREATE INDEX `sku_mappings_raw_sku_idx` ON `sku_mappings` (`raw_sku`);