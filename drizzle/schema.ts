import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  decimal,
  date,
  json,
  boolean,
  unique,
  index,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Tabela de compartilhamento de dados entre usuarios
 */
export const dataSharing = mysqlTable(
  "data_sharing",
  {
    id: int("id").autoincrement().primaryKey(),
    ownerId: int("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    sharedWithEmail: varchar("shared_with_email", { length: 320 }).notNull(),
    sharedWithUserId: int("shared_with_user_id").references(() => users.id, { onDelete: "cascade" }),
    permission: mysqlEnum("permission", ["view", "edit", "admin"]).default("view").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    ownerIdx: index("owner_id_idx").on(table.ownerId),
    emailIdx: index("shared_with_email_idx").on(table.sharedWithEmail),
  })
);

export type DataSharing = typeof dataSharing.$inferSelect;
export type InsertDataSharing = typeof dataSharing.$inferInsert;

/**
 * Tabela de XMLs de NF-e processados
 */
export const nfeXmls = mysqlTable(
  "nfe_xmls",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id").notNull(),
    fileName: varchar("file_name", { length: 255 }).notNull(),
    fileKey: varchar("file_key", { length: 512 }).notNull(), // S3 key
    fileUrl: text("file_url"), // S3 URL
    nfeKey: varchar("nfe_key", { length: 44 }).unique(), // Chave da NF-e
    nfeId: varchar("nfe_id", { length: 100 }), // Id do infNFe
    emitterCnpj: varchar("emitter_cnpj", { length: 14 }),
    destinyCnpj: varchar("destiny_cnpj", { length: 14 }),
    destinyUf: varchar("destiny_uf", { length: 2 }), // UF do destinatário
    emissionDate: date("emission_date"),
    totalValue: decimal("total_value", { precision: 15, scale: 2 }),
    marketplace: varchar("marketplace", { length: 50 }), // AMAZON, ML, SHOPEE, OUTROS
    status: mysqlEnum("status", ["pending", "processed", "error", "duplicate"]).default("pending"),
    errorMessage: text("error_message"),
    isDuplicate: boolean("is_duplicate").default(false),
    duplicateOf: int("duplicate_of"), // ID do XML original se for duplicado
    rawData: json("raw_data"), // Dados extraídos do XML
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    userIdx: index("nfe_xmls_user_id_idx").on(table.userId),
    nfeKeyIdx: index("nfe_xmls_nfe_key_idx").on(table.nfeKey),
    emitterCnpjIdx: index("nfe_xmls_emitter_cnpj_idx").on(table.emitterCnpj),
    destinyCnpjIdx: index("nfe_xmls_destiny_cnpj_idx").on(table.destinyCnpj),
    emissionDateIdx: index("nfe_xmls_emission_date_idx").on(table.emissionDate),
    marketplaceIdx: index("nfe_xmls_marketplace_idx").on(table.marketplace),
  })
);

export type NfeXml = typeof nfeXmls.$inferSelect;
export type InsertNfeXml = typeof nfeXmls.$inferInsert;

/**
 * Tabela de itens de NF-e (produtos)
 */
export const nfeItems = mysqlTable(
  "nfe_items",
  {
    id: int("id").autoincrement().primaryKey(),
    nfeXmlId: int("nfe_xml_id").notNull(),
    nfeKey: varchar("nfe_key", { length: 44 }),
    sequence: int("sequence"), // Sequência do item na NF-e
    rawSku: varchar("raw_sku", { length: 100 }), // SKU do marketplace
    canonicalSku: varchar("canonical_sku", { length: 50 }), // SKU canônico mapeado
    productName: text("product_name"),
    quantity: decimal("quantity", { precision: 15, scale: 4 }),
    unitPrice: decimal("unit_price", { precision: 15, scale: 4 }),
    totalPrice: decimal("total_price", { precision: 15, scale: 2 }),
    unitCost: decimal("unit_cost", { precision: 15, scale: 4 }), // Custo unitário
    totalCost: decimal("total_cost", { precision: 15, scale: 2 }), // Custo total
    margin: decimal("margin", { precision: 5, scale: 2 }), // Margem em %
    emissionDate: date("emission_date"),
    marketplace: varchar("marketplace", { length: 50 }),
    cfop: varchar("cfop", { length: 4 }), // Código Fiscal de Operação (ex: 5100, 5101, etc)
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    nfeXmlIdIdx: index("nfe_items_nfe_xml_id_idx").on(table.nfeXmlId),
    canonicalSkuIdx: index("nfe_items_canonical_sku_idx").on(table.canonicalSku),
    emissionDateIdx: index("nfe_items_emission_date_idx").on(table.emissionDate),
  })
);

export type NfeItem = typeof nfeItems.$inferSelect;
export type InsertNfeItem = typeof nfeItems.$inferInsert;

/**
 * Tabela de mapeamento SKU canônico ↔ SKU de marketplace
 */
export const skuMappings = mysqlTable(
  "sku_mappings",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id").notNull(),
    canonicalSku: varchar("canonical_sku", { length: 50 }).notNull(),
    rawSku: varchar("raw_sku", { length: 100 }).notNull(),
    multiplier: decimal("multiplier", { precision: 10, scale: 4 }).default("1"),
    productName: text("product_name"),
    marketplace: varchar("marketplace", { length: 50 }),
    isActive: boolean("is_active").default(true),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    userIdx: index("sku_mappings_user_id_idx").on(table.userId),
    canonicalSkuIdx: index("sku_mappings_canonical_sku_idx").on(table.canonicalSku),
    rawSkuIdx: index("sku_mappings_raw_sku_idx").on(table.rawSku),
    uniqueMapping: unique("unique_sku_mapping").on(table.userId, table.canonicalSku, table.rawSku),
  })
);

export type SkuMapping = typeof skuMappings.$inferSelect;
export type InsertSkuMapping = typeof skuMappings.$inferInsert;

/**
 * Tabela de custos unitários por SKU canônico
 */
export const productCosts = mysqlTable(
  "product_costs",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id").notNull(),
    canonicalSku: varchar("canonical_sku", { length: 50 }).notNull(),
    productName: text("product_name"),
    unitCost: decimal("unit_cost", { precision: 15, scale: 4 }).notNull(),
    effectiveDate: date("effective_date").notNull(),
    notes: text("notes"),
    isActive: boolean("is_active").default(true),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    userIdx: index("product_costs_user_id_idx").on(table.userId),
    canonicalSkuIdx: index("product_costs_canonical_sku_idx").on(table.canonicalSku),
    effectiveDateIdx: index("product_costs_effective_date_idx").on(table.effectiveDate),
  })
);

export type ProductCost = typeof productCosts.$inferSelect;
export type InsertProductCost = typeof productCosts.$inferInsert;

/**
 * Tabela de CNPJs de faturamento
 */
export const billingCnpjs = mysqlTable(
  "billing_cnpjs",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id").notNull(),
    cnpj: varchar("cnpj", { length: 14 }).notNull(),
    alias: varchar("alias", { length: 50 }).notNull(), // TV, MV, TVN, AX, AXS, AXGS
    companyName: varchar("company_name", { length: 255 }), // Nome completo da empresa
    hint: text("hint"), // Tooltip ao passar mouse
    logoUrl: text("logo_url"), // URL do logo
    description: text("description"),
    isActive: boolean("is_active").default(true),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    userIdx: index("billing_cnpjs_user_id_idx").on(table.userId),
    cnpjIdx: index("billing_cnpjs_cnpj_idx").on(table.cnpj),
    aliasIdx: index("billing_cnpjs_alias_idx").on(table.alias),
    uniqueCnpj: unique("unique_billing_cnpj").on(table.userId, table.cnpj),
  })
);

export type BillingCnpj = typeof billingCnpjs.$inferSelect;
export type InsertBillingCnpj = typeof billingCnpjs.$inferInsert;

/**
 * Tabela de CNPJs intermediadores (marketplaces)
 */
export const marketplaceCnpjs = mysqlTable(
  "marketplace_cnpjs",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id").notNull(),
    cnpj: varchar("cnpj", { length: 14 }).notNull().unique(),
    marketplaceName: varchar("marketplace_name", { length: 50 }).notNull(),
    isActive: boolean("is_active").default(true),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    userIdx: index("marketplace_cnpjs_user_id_idx").on(table.userId),
    cnpjIdx: index("marketplace_cnpjs_cnpj_idx").on(table.cnpj),
  })
);

export type MarketplaceCnpj = typeof marketplaceCnpjs.$inferSelect;
export type InsertMarketplaceCnpj = typeof marketplaceCnpjs.$inferInsert;

/**
 * Tabela de agregações diárias para melhor performance
 */
export const dailyAggregations = mysqlTable(
  "daily_aggregations",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id").notNull(),
    date: date("date").notNull(),
    marketplace: varchar("marketplace", { length: 50 }),
    totalSales: decimal("total_sales", { precision: 15, scale: 2 }),
    totalCost: decimal("total_cost", { precision: 15, scale: 2 }),
    totalMargin: decimal("total_margin", { precision: 15, scale: 2 }),
    itemCount: int("item_count"),
    nfeCount: int("nfe_count"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    userIdx: index("daily_aggregations_user_id_idx").on(table.userId),
    dateIdx: index("daily_aggregations_date_idx").on(table.date),
    userDateIdx: index("daily_aggregations_user_date_idx").on(table.userId, table.date),
  })
);

export type DailyAggregation = typeof dailyAggregations.$inferSelect;
export type InsertDailyAggregation = typeof dailyAggregations.$inferInsert;

/**
 * Tabela de custos de frete
 */
export const shippingCosts = mysqlTable(
  "shipping_costs",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id").notNull(),
    nfeXmlId: int("nfe_xml_id").notNull(),
    marketplace: varchar("marketplace", { length: 50 }),
    destinationUf: varchar("destination_uf", { length: 2 }),
    shippingCost: decimal("shipping_cost", { precision: 15, scale: 2 }).notNull(),
    trackingNumber: varchar("tracking_number", { length: 100 }),
    carrier: varchar("carrier", { length: 50 }), // CORREIOS, SEDEX, LOGGI, etc
    status: mysqlEnum("status", ["pending", "shipped", "delivered", "returned", "cancelled"]).default("pending"),
    shippingDate: date("shipping_date"),
    deliveryDate: date("delivery_date"),
    notes: text("notes"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    userIdx: index("shipping_costs_user_id_idx").on(table.userId),
    nfeXmlIdIdx: index("shipping_costs_nfe_xml_id_idx").on(table.nfeXmlId),
    marketplaceIdx: index("shipping_costs_marketplace_idx").on(table.marketplace),
    destinationUfIdx: index("shipping_costs_destination_uf_idx").on(table.destinationUf),
  })
);

export type ShippingCost = typeof shippingCosts.$inferSelect;
export type InsertShippingCost = typeof shippingCosts.$inferInsert;
