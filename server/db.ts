import { eq, and, gte, lte, inArray, desc, asc, sql, between, or, like, isNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  nfeXmls,
  nfeItems,
  skuMappings,
  productCosts,
  marketplaceCnpjs,
  dailyAggregations,
  billingCnpjs,
  shippingCosts,
  NfeXml,
  NfeItem,
  SkuMapping,
  ProductCost,
  MarketplaceCnpj,
  BillingCnpj,
  InsertBillingCnpj,
  ShippingCost,
  InsertShippingCost,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ============ NF-e XMLs ============

export async function createNfeXml(
  userId: number,
  data: Omit<typeof nfeXmls.$inferInsert, "userId">
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(nfeXmls).values({
    ...data,
    userId,
  });

  return result;
}

export async function getNfeXmlByKey(userId: number, nfeKey: string) {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(nfeXmls)
    .where(and(eq(nfeXmls.userId, userId), eq(nfeXmls.nfeKey, nfeKey)))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

export async function getNfeXmlsForUser(userId: number, limit = 100, offset = 0) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(nfeXmls)
    .where(eq(nfeXmls.userId, userId))
    .orderBy(desc(nfeXmls.createdAt))
    .limit(limit)
    .offset(offset);
}

// Listar XMLs com filtros avancados
export async function getNfeXmlsWithFilters(
  userId: number,
  filters?: {
    startDate?: Date;
    endDate?: Date;
    marketplace?: string | string[];
    cnpjs?: string[];
    status?: string;
    isDuplicate?: boolean;
  },
  limit = 100,
  offset = 0
) {
  const db = await getDb();
  if (!db) return { data: [], total: 0 };

  const conditions: any[] = [eq(nfeXmls.userId, userId)];

  if (filters?.startDate) {
    conditions.push(gte(nfeXmls.emissionDate, filters.startDate));
  }
  if (filters?.endDate) {
    conditions.push(lte(nfeXmls.emissionDate, filters.endDate));
  }
  if (filters?.marketplace) {
    const marketplaces = Array.isArray(filters.marketplace) ? filters.marketplace : [filters.marketplace];
    if (marketplaces.length > 0) {
      conditions.push(inArray(nfeXmls.marketplace, marketplaces));
    }
  }
  if (filters?.cnpjs && filters.cnpjs.length > 0) {
    conditions.push(inArray(nfeXmls.emitterCnpj, filters.cnpjs));
  }
  if (filters?.status) {
    conditions.push(eq(nfeXmls.status, filters.status as any));
  }
  if (filters?.isDuplicate !== undefined) {
    conditions.push(eq(nfeXmls.isDuplicate, filters.isDuplicate));
  }

  const data = await db
    .select()
    .from(nfeXmls)
    .where(and(...conditions))
    .orderBy(desc(nfeXmls.createdAt))
    .limit(limit)
    .offset(offset);

  // Contar total
  const countResult = await db
    .select({ count: sql`COUNT(*)` })
    .from(nfeXmls)
    .where(and(...conditions));

  const total = (countResult[0]?.count as number) || 0;

  return { data, total };
}

// Detectar duplicatas por conteúdo (hash)
export async function detectDuplicatesByContent(
  userId: number,
  nfeKey: string,
  emitterCnpj: string,
  totalValue: string
) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(nfeXmls)
    .where(
      and(
        eq(nfeXmls.userId, userId),
        eq(nfeXmls.emitterCnpj, emitterCnpj),
        eq(nfeXmls.totalValue, totalValue)
      )
    );
}

// Deletar XML e seus itens
export async function deleteNfeXml(userId: number, xmlId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Verificar propriedade do XML
  const xml = await db
    .select()
    .from(nfeXmls)
    .where(and(eq(nfeXmls.id, xmlId), eq(nfeXmls.userId, userId)))
    .limit(1);

  if (!xml || xml.length === 0) {
    throw new Error("XML not found or unauthorized");
  }

  // Deletar itens relacionados
  await db.delete(nfeItems).where(eq(nfeItems.nfeXmlId, xmlId));

  // Deletar XML
  await db.delete(nfeXmls).where(eq(nfeXmls.id, xmlId));

  return xml[0];
}

// Marcar como duplicado
export async function markAsDuplicate(
  userId: number,
  duplicateXmlId: number,
  originalXmlId: number
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .update(nfeXmls)
    .set({
      isDuplicate: true,
      duplicateOf: originalXmlId,
      status: "duplicate",
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(nfeXmls.id, duplicateXmlId),
        eq(nfeXmls.userId, userId)
      )
    );
}

// Listar duplicatas
export async function getDuplicates(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(nfeXmls)
    .where(
      and(
        eq(nfeXmls.userId, userId),
        eq(nfeXmls.isDuplicate, true)
      )
    )
    .orderBy(desc(nfeXmls.createdAt));
}

export async function updateNfeXmlStatus(
  xmlId: number,
  status: "pending" | "processed" | "error" | "duplicate",
  errorMessage?: string
) {
  const db = await getDb();
  if (!db) return;

  await db
    .update(nfeXmls)
    .set({
      status,
      errorMessage: errorMessage || null,
      updatedAt: new Date(),
    })
    .where(eq(nfeXmls.id, xmlId));
}

// ============ NF-e Items ============

export async function createNfeItems(items: typeof nfeItems.$inferInsert[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  if (items.length === 0) return;

  await db.insert(nfeItems).values(items);
}

export async function getNfeItemsForXml(nfeXmlId: number) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(nfeItems)
    .where(eq(nfeItems.nfeXmlId, nfeXmlId));
}

export async function getNfeItemsByDateRange(
  userId: number,
  startDate: Date,
  endDate: Date,
  filters?: {
    marketplace?: string;
    canonicalSku?: string;
    destinyCnpj?: string;
  }
) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [
    eq(nfeXmls.userId, userId),
    between(nfeItems.emissionDate, startDate, endDate),
    eq(nfeXmls.status, "processed"),
  ];

  if (filters?.marketplace) {
    conditions.push(eq(nfeItems.marketplace, filters.marketplace));
  }
  if (filters?.canonicalSku) {
    conditions.push(eq(nfeItems.canonicalSku, filters.canonicalSku));
  }

  return db
    .select({
      id: nfeItems.id,
      nfeKey: nfeItems.nfeKey,
      canonicalSku: nfeItems.canonicalSku,
      rawSku: nfeItems.rawSku,
      productName: nfeItems.productName,
      quantity: nfeItems.quantity,
      unitPrice: nfeItems.unitPrice,
      totalPrice: nfeItems.totalPrice,
      unitCost: nfeItems.unitCost,
      totalCost: nfeItems.totalCost,
      margin: nfeItems.margin,
      emissionDate: nfeItems.emissionDate,
      marketplace: nfeItems.marketplace,
    })
    .from(nfeItems)
    .innerJoin(nfeXmls, eq(nfeItems.nfeXmlId, nfeXmls.id))
    .where(and(...conditions));
}

// ============ SKU Mappings ============

export async function createSkuMapping(
  userId: number,
  mapping: Omit<typeof skuMappings.$inferInsert, "userId">
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Validar que o rawSku não está duplicado em outro canonicalSku
  const existingMapping = await db
    .select()
    .from(skuMappings)
    .where(
      and(
        eq(skuMappings.userId, userId),
        eq(skuMappings.rawSku, mapping.rawSku),
        eq(skuMappings.isActive, true)
      )
    )
    .limit(1);

  if (existingMapping.length > 0) {
    const existing = existingMapping[0];
    if (existing.canonicalSku !== mapping.canonicalSku) {
      throw new Error(
        `SKU alternativo ${mapping.rawSku} já está mapeado para o SKU Real ${existing.canonicalSku}. Um SKU alternativo não pode estar em dois SKUs Reais diferentes.`
      );
    }
  }

  await db.insert(skuMappings).values({
    ...mapping,
    userId,
  });
}

export async function getSkuMappingByRawSku(userId: number, rawSku: string) {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(skuMappings)
    .where(
      and(
        eq(skuMappings.userId, userId),
        eq(skuMappings.rawSku, rawSku),
        eq(skuMappings.isActive, true)
      )
    )
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

export async function getSkuMappingsForUser(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(skuMappings)
    .where(and(eq(skuMappings.userId, userId), eq(skuMappings.isActive, true)))
    .orderBy(asc(skuMappings.canonicalSku));
}

export async function updateSkuMapping(
  id: number,
  userId: number,
  mapping: Partial<Omit<typeof skuMappings.$inferInsert, "userId" | "id">>
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .update(skuMappings)
    .set({
      ...mapping,
      updatedAt: new Date(),
    })
    .where(and(eq(skuMappings.id, id), eq(skuMappings.userId, userId)));
}

export async function deleteSkuMapping(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .delete(skuMappings)
    .where(and(eq(skuMappings.id, id), eq(skuMappings.userId, userId)));
}

// ============ Product Costs ============

export async function createProductCost(
  userId: number,
  cost: Omit<typeof productCosts.$inferInsert, "userId">
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(productCosts).values({
    ...cost,
    userId,
  });
}

export async function getLatestProductCost(
  userId: number,
  canonicalSku: string,
  asOfDate?: Date
) {
  const db = await getDb();
  if (!db) return null;

  const targetDate = asOfDate || new Date();

  const result = await db
    .select()
    .from(productCosts)
    .where(
      and(
        eq(productCosts.userId, userId),
        eq(productCosts.canonicalSku, canonicalSku),
        lte(productCosts.effectiveDate, targetDate),
        eq(productCosts.isActive, true)
      )
    )
    .orderBy(desc(productCosts.effectiveDate))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

export async function getProductCostsForUser(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(productCosts)
    .where(and(eq(productCosts.userId, userId), eq(productCosts.isActive, true)))
    .orderBy(desc(productCosts.effectiveDate));
}

export async function updateProductCost(
  id: number,
  userId: number,
  cost: Partial<Omit<typeof productCosts.$inferInsert, "userId" | "id">>
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .update(productCosts)
    .set({
      ...cost,
      updatedAt: new Date(),
    })
    .where(and(eq(productCosts.id, id), eq(productCosts.userId, userId)));
}

export async function deleteProductCost(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .delete(productCosts)
    .where(and(eq(productCosts.id, id), eq(productCosts.userId, userId)));
}

// ============ Marketplace CNPJs ============

export async function createMarketplaceCnpj(
  userId: number,
  cnpj: string,
  marketplaceName: string
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(marketplaceCnpjs).values({
    userId,
    cnpj,
    marketplaceName,
  });
}

export async function getMarketplaceNameByCnpj(cnpj: string) {
  const db = await getDb();
  if (!db) return "OUTROS";

  const result = await db
    .select()
    .from(marketplaceCnpjs)
    .where(and(eq(marketplaceCnpjs.cnpj, cnpj), eq(marketplaceCnpjs.isActive, true)))
    .limit(1);

  return result.length > 0 ? result[0].marketplaceName : "OUTROS";
}

// ============ Daily Aggregations ============

export async function upsertDailyAggregation(
  userId: number,
  date: Date,
  marketplace: string | null,
  data: {
    totalSales: number;
    totalCost: number;
    totalMargin: number;
    itemCount: number;
    nfeCount: number;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const values = {
    userId,
    date,
    marketplace: marketplace as string | null,
    totalSales: data.totalSales.toString(),
    totalCost: data.totalCost.toString(),
    totalMargin: data.totalMargin.toString(),
    itemCount: data.itemCount,
    nfeCount: data.nfeCount,
  };

  await db
    .insert(dailyAggregations)
    .values(values)
    .onDuplicateKeyUpdate({
      set: {
        totalSales: data.totalSales.toString(),
        totalCost: data.totalCost.toString(),
        totalMargin: data.totalMargin.toString(),
        itemCount: data.itemCount,
        nfeCount: data.nfeCount,
        updatedAt: new Date(),
      },
    });
}

export async function getDailyAggregations(
  userId: number,
  startDate: Date,
  endDate: Date,
  marketplace?: string
) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [
    eq(dailyAggregations.userId, userId),
    between(dailyAggregations.date, startDate, endDate),
  ];

  if (marketplace) {
    conditions.push(eq(dailyAggregations.marketplace, marketplace));
  }

  return db
    .select()
    .from(dailyAggregations)
    .where(and(...conditions))
    .orderBy(asc(dailyAggregations.date));
}


// ============ Dashboard Aggregations ============

export async function getTotalRevenue(userId: number, startDate: Date, endDate: Date, marketplace?: string) {
  const db = await getDb();
  if (!db) return 0;

  const conditions = [
    eq(nfeXmls.userId, userId),
    between(nfeItems.emissionDate, startDate, endDate),
    eq(nfeXmls.status, "processed")
  ];
  
  if (marketplace) {
    conditions.push(eq(nfeItems.marketplace, marketplace));
  }

  const result = await db
    .select({
      total: sql<number>`SUM(CAST(${nfeItems.totalPrice} AS DECIMAL(15,2)))`,
    })
    .from(nfeItems)
    .innerJoin(nfeXmls, eq(nfeItems.nfeXmlId, nfeXmls.id))
    .where(and(...conditions));

  return result[0]?.total ? parseFloat(result[0].total.toString()) : 0;
}

export async function getRevenueByMarketplace(
  userId: number,
  startDate: Date,
  endDate: Date,
  marketplace?: string
) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [
    eq(nfeXmls.userId, userId),
    between(nfeItems.emissionDate, startDate, endDate),
    eq(nfeXmls.status, "processed")
  ];
  
  if (marketplace) {
    conditions.push(eq(nfeItems.marketplace, marketplace));
  }

  return db
    .select({
      marketplace: nfeItems.marketplace,
      total: sql<number>`SUM(CAST(${nfeItems.totalPrice} AS DECIMAL(15,2)))`,
      itemCount: sql<number>`COUNT(${nfeItems.id})`,
    })
    .from(nfeItems)
    .innerJoin(nfeXmls, eq(nfeItems.nfeXmlId, nfeXmls.id))
    .where(and(...conditions))
    .groupBy(nfeItems.marketplace)
    .orderBy(sql<number>`SUM(CAST(${nfeItems.totalPrice} AS DECIMAL(15,2))) DESC`);
}

export async function getDailyRevenue(userId: number, startDate: Date, endDate: Date, marketplace?: string) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [
    eq(nfeXmls.userId, userId),
    between(nfeItems.emissionDate, startDate, endDate),
    eq(nfeXmls.status, "processed")
  ];
  
  if (marketplace) {
    conditions.push(eq(nfeItems.marketplace, marketplace));
  }

  return db
    .select({
      date: sql<Date>`DATE(${nfeItems.emissionDate})`,
      total: sql<number>`SUM(CAST(${nfeItems.totalPrice} AS DECIMAL(15,2)))`,
      itemCount: sql<number>`COUNT(${nfeItems.id})`,
    })
    .from(nfeItems)
    .innerJoin(nfeXmls, eq(nfeItems.nfeXmlId, nfeXmls.id))
    .where(and(...conditions))
    .groupBy(sql<Date>`DATE(${nfeItems.emissionDate})`)
    .orderBy(sql<Date>`DATE(${nfeItems.emissionDate})`);
}

export async function getProductsByVolume(
  userId: number,
  startDate: Date,
  endDate: Date,
  limit = 20,
  marketplace?: string
) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [
    eq(nfeXmls.userId, userId),
    between(nfeItems.emissionDate, startDate, endDate),
    eq(nfeXmls.status, "processed")
  ];
  
  if (marketplace) {
    conditions.push(eq(nfeItems.marketplace, marketplace));
  }

  return db
    .select({
      canonicalSku: nfeItems.canonicalSku,
      productName: nfeItems.productName,
      totalQuantity: sql<number>`SUM(${nfeItems.quantity})`,
      totalRevenue: sql<number>`SUM(CAST(${nfeItems.totalPrice} AS DECIMAL(15,2)))`,
      avgUnitPrice: sql<number>`AVG(CAST(${nfeItems.unitPrice} AS DECIMAL(15,2)))`,
    })
    .from(nfeItems)
    .innerJoin(nfeXmls, eq(nfeItems.nfeXmlId, nfeXmls.id))
    .where(and(...conditions))
    .groupBy(nfeItems.canonicalSku, nfeItems.productName)
    .orderBy(sql<number>`SUM(${nfeItems.quantity}) DESC`)
    .limit(limit);
}

// ============ SKU Mappings ============


// Agregar produtos considerando mapeamento de SKUs
export async function getProductsByVolumeMapped(
  userId: number,
  startDate: Date,
  endDate: Date,
  limit = 20,
  marketplace?: string
) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [
    eq(nfeXmls.userId, userId),
    between(nfeItems.emissionDate, startDate, endDate),
    eq(nfeXmls.status, "processed")
  ];
  
  if (marketplace) {
    conditions.push(eq(nfeItems.marketplace, marketplace));
  }

  // Buscar todos os itens com seus mapeamentos
  const items = await db
    .select({
      canonicalSku: nfeItems.canonicalSku,
      rawSku: nfeItems.rawSku,
      productName: nfeItems.productName,
      quantity: nfeItems.quantity,
      totalPrice: nfeItems.totalPrice,
      unitPrice: nfeItems.unitPrice,
      mappingMultiplier: skuMappings.multiplier,
      mappingCanonicalSku: skuMappings.canonicalSku,
    })
    .from(nfeItems)
    .innerJoin(nfeXmls, eq(nfeItems.nfeXmlId, nfeXmls.id))
    .leftJoin(skuMappings, and(
      eq(skuMappings.rawSku, nfeItems.rawSku),
      eq(skuMappings.userId, userId)
    ))
    .where(and(...conditions));

  // Agrupar e somar considerando mapeamento
  const grouped = items.reduce((acc: any, item) => {
    // Usar SKU mapeado se existir, senão usar SKU original
    const finalSku = (item.mappingCanonicalSku || item.canonicalSku || item.rawSku || 'unknown') as string;
    const multiplier = item.mappingMultiplier ? parseFloat(item.mappingMultiplier as any) : 1;
    const adjustedQuantity = (((item.quantity as any) || 0) as number) * multiplier;

    if (!acc[finalSku]) {
      acc[finalSku] = {
        canonicalSku: finalSku,
        productName: item.productName,
        totalQuantity: 0,
        totalRevenue: 0,
        avgUnitPrice: 0,
      };
    }

    acc[finalSku].totalQuantity += ((item.quantity as any) || 0) * multiplier;
    acc[finalSku].totalRevenue += parseFloat((item.totalPrice as any)) || 0;

    return acc;
  }, {});

  // Converter para array e ordenar
  return Object.values(grouped)
    .map((item: any) => ({
      ...item,
      avgUnitPrice: item.totalQuantity > 0 ? item.totalRevenue / item.totalQuantity : 0,
    }))
    .sort((a: any, b: any) => (b.totalQuantity || 0) - (a.totalQuantity || 0))
    .slice(0, limit);
}

// Agregar receita total considerando mapeamento de SKUs
export async function getTotalRevenueMapped(
  userId: number,
  startDate: Date,
  endDate: Date,
  marketplace?: string
) {
  const db = await getDb();
  if (!db) return { totalRevenue: 0, totalQuantity: 0, totalItems: 0 };

  const conditions = [
    eq(nfeXmls.userId, userId),
    between(nfeItems.emissionDate, startDate, endDate),
    eq(nfeXmls.status, "processed"),
    // Filtrar apenas vendas (CFOP que começa com 5 ou 6)
    or(
      like(nfeItems.cfop, "5%"),
      like(nfeItems.cfop, "6%"),
      isNull(nfeItems.cfop) // Manter dados antigos sem CFOP
    )
  ];
  
  if (marketplace) {
    conditions.push(eq(nfeItems.marketplace, marketplace));
  }

  const items = await db
    .select({
      quantity: nfeItems.quantity,
      totalPrice: nfeItems.totalPrice,
      mappingMultiplier: skuMappings.multiplier,
    })
    .from(nfeItems)
    .innerJoin(nfeXmls, eq(nfeItems.nfeXmlId, nfeXmls.id))
    .leftJoin(skuMappings, and(
      eq(skuMappings.rawSku, nfeItems.rawSku),
      eq(skuMappings.userId, userId)
    ))
    .where(and(...conditions));

  let totalRevenue = 0;
  let totalQuantity = 0;

  items.forEach(item => {
    const multiplier = item.mappingMultiplier ? parseFloat(item.mappingMultiplier as any) : 1;
    const qty = ((item.quantity as any) || 0) as number;
    const price = parseFloat((item.totalPrice as any)) || 0;
    totalQuantity += qty * multiplier;
    totalRevenue += price;
  });

  return {
    totalRevenue,
    totalQuantity,
    totalItems: items.length,
  };
}

// Agregar receita por marketplace considerando mapeamento
export async function getRevenueByMarketplaceMapped(
  userId: number,
  startDate: Date,
  endDate: Date
) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [
    eq(nfeXmls.userId, userId),
    between(nfeItems.emissionDate, startDate, endDate),
    eq(nfeXmls.status, "processed"),
    // Filtrar apenas vendas (CFOP que começa com 5 ou 6)
    or(
      like(nfeItems.cfop, "5%"),
      like(nfeItems.cfop, "6%"),
      isNull(nfeItems.cfop) // Manter dados antigos sem CFOP
    )
  ];

  const items = await db
    .select({
      marketplace: nfeItems.marketplace,
      quantity: nfeItems.quantity,
      totalPrice: nfeItems.totalPrice,
      mappingMultiplier: skuMappings.multiplier,
    })
    .from(nfeItems)
    .innerJoin(nfeXmls, eq(nfeItems.nfeXmlId, nfeXmls.id))
    .leftJoin(skuMappings, and(
      eq(skuMappings.rawSku, nfeItems.rawSku),
      eq(skuMappings.userId, userId)
    ))
    .where(and(...conditions));

  const grouped = items.reduce((acc: any, item) => {
    const marketplace = item.marketplace || "Outros";
    const multiplier = item.mappingMultiplier ? parseFloat(item.mappingMultiplier as any) : 1;

    if (!acc[marketplace]) {
      acc[marketplace] = {
        marketplace,
        totalRevenue: 0,
        totalQuantity: 0,
      };
    }

    acc[marketplace].totalRevenue += parseFloat((item.totalPrice as any)) || 0;
    acc[marketplace].totalQuantity += (((item.quantity as any) || 0) as number) * multiplier;

    return acc;
  }, {});

  return Object.values(grouped);
}

// Agregar receita diária considerando mapeamento
export async function getDailyRevenueMapped(
  userId: number,
  startDate: Date,
  endDate: Date,
  marketplace?: string
) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [
    eq(nfeXmls.userId, userId),
    between(nfeItems.emissionDate, startDate, endDate),
    eq(nfeXmls.status, "processed"),
    // Filtrar apenas vendas (CFOP que começa com 5 ou 6)
    or(
      like(nfeItems.cfop, "5%"),
      like(nfeItems.cfop, "6%"),
      isNull(nfeItems.cfop) // Manter dados antigos sem CFOP
    )
  ];
  
  if (marketplace) {
    conditions.push(eq(nfeItems.marketplace, marketplace));
  }

  const items = await db
    .select({
      emissionDate: nfeItems.emissionDate,
      quantity: nfeItems.quantity,
      totalPrice: nfeItems.totalPrice,
      mappingMultiplier: skuMappings.multiplier,
    })
    .from(nfeItems)
    .innerJoin(nfeXmls, eq(nfeItems.nfeXmlId, nfeXmls.id))
    .leftJoin(skuMappings, and(
      eq(skuMappings.rawSku, nfeItems.rawSku),
      eq(skuMappings.userId, userId)
    ))
    .where(and(...conditions));

  const grouped = items.reduce((acc: any, item) => {
    const date = item.emissionDate ? new Date(item.emissionDate).toISOString().split('T')[0] : '0000-00-00';
    const multiplier = item.mappingMultiplier ? parseFloat(item.mappingMultiplier as any) : 1;

    if (!acc[date]) {
      acc[date] = {
        date,
        total: 0,
        totalRevenue: 0,
        totalQuantity: 0,
        itemCount: 0,
      };
    }

    acc[date].totalRevenue += parseFloat((item.totalPrice as any)) || 0;
    acc[date].total += parseFloat((item.totalPrice as any)) || 0;
    acc[date].totalQuantity += (((item.quantity as any) || 0) as number) * multiplier;
    acc[date].itemCount += 1;

    return acc;
  }, {});

  return Object.values(grouped).sort((a: any, b: any) => 
    new Date(a.date).getTime() - new Date(b.date).getTime()
  );
}


/**
 * CRUD para CNPJs de Faturamento
 */
export async function getBillingCnpjs(userId: number): Promise<BillingCnpj[]> {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(billingCnpjs)
    .where(and(
      eq(billingCnpjs.userId, userId),
      eq(billingCnpjs.isActive, true)
    ))
    .orderBy(asc(billingCnpjs.alias));
}

export async function createBillingCnpj(userId: number, data: InsertBillingCnpj): Promise<BillingCnpj | null> {
  const db = await getDb();
  if (!db) return null;

  try {
    const result = await db.insert(billingCnpjs).values({
      ...data,
      userId,
    });
    
    const id = (result as any).insertId;
    return db
      .select()
      .from(billingCnpjs)
      .where(eq(billingCnpjs.id, id))
      .then(rows => rows[0] || null);
  } catch (error) {
    console.error("[Database] Failed to create billing CNPJ:", error);
    return null;
  }
}

export async function updateBillingCnpj(userId: number, id: number, data: Partial<InsertBillingCnpj>): Promise<BillingCnpj | null> {
  const db = await getDb();
  if (!db) return null;

  try {
    await db
      .update(billingCnpjs)
      .set(data)
      .where(and(
        eq(billingCnpjs.id, id),
        eq(billingCnpjs.userId, userId)
      ));
    
    return db
      .select()
      .from(billingCnpjs)
      .where(eq(billingCnpjs.id, id))
      .then(rows => rows[0] || null);
  } catch (error) {
    console.error("[Database] Failed to update billing CNPJ:", error);
    return null;
  }
}

export async function deleteBillingCnpj(userId: number, id: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  try {
    await db
      .update(billingCnpjs)
      .set({ isActive: false })
      .where(and(
        eq(billingCnpjs.id, id),
        eq(billingCnpjs.userId, userId)
      ));
    return true;
  } catch (error) {
    console.error("[Database] Failed to delete billing CNPJ:", error);
    return false;
  }
}

/**
 * Obter faturamento por período, marketplace e CNPJ de faturamento
 */
export async function getRevenueByPeriodAndCnpj(
  userId: number,
  startDate: Date,
  endDate: Date,
  cnpjs?: string[],
  marketplaces?: string[]
) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [
    eq(nfeXmls.userId, userId),
    between(nfeItems.emissionDate, startDate, endDate),
    eq(nfeXmls.status, "processed")
  ];

  if (cnpjs && cnpjs.length > 0) {
    conditions.push(inArray(nfeXmls.emitterCnpj, cnpjs));
  }

  if (marketplaces && marketplaces.length > 0) {
    conditions.push(inArray(nfeItems.marketplace, marketplaces));
  }

  const items = await db
    .select({
      emissionDate: nfeItems.emissionDate,
      marketplace: nfeItems.marketplace,
      emitterCnpj: nfeXmls.emitterCnpj,
      quantity: nfeItems.quantity,
      totalPrice: nfeItems.totalPrice,
      unitCost: nfeItems.unitCost,
      totalCost: nfeItems.totalCost,
      mappingMultiplier: skuMappings.multiplier,
    })
    .from(nfeItems)
    .innerJoin(nfeXmls, eq(nfeItems.nfeXmlId, nfeXmls.id))
    .leftJoin(skuMappings, and(
      eq(skuMappings.rawSku, nfeItems.rawSku),
      eq(skuMappings.userId, userId)
    ))
    .where(and(...conditions));

  const grouped = items.reduce((acc: any, item) => {
    const key = `${item.emissionDate}_${item.marketplace}_${item.emitterCnpj}`;
    const multiplier = item.mappingMultiplier ? parseFloat(item.mappingMultiplier as any) : 1;

    if (!acc[key]) {
      acc[key] = {
        date: item.emissionDate,
        marketplace: item.marketplace || 'UNKNOWN',
        cnpj: item.emitterCnpj || 'UNKNOWN',
        totalRevenue: 0,
        totalCost: 0,
        totalQuantity: 0,
        itemCount: 0,
      };
    }

    acc[key].totalRevenue += parseFloat((item.totalPrice as any)) || 0;
    acc[key].totalCost += parseFloat((item.totalCost as any)) || 0;
    acc[key].totalQuantity += (((item.quantity as any) || 0) as number) * multiplier;
    acc[key].itemCount += 1;

    return acc;
  }, {});

  return Object.values(grouped).sort((a: any, b: any) => 
    new Date(a.date).getTime() - new Date(b.date).getTime()
  );
}


/**
 * Contar XMLs carregados em um período (por data de emissão)
 */
export async function countNfeXmlsByPeriod(
  userId: number,
  startDate: Date,
  endDate: Date
) {
  const db = await getDb();
  if (!db) return 0;

  const result = await db
    .select({ count: sql<number>`count(*)` })
    .from(nfeXmls)
    .where(
      and(
        eq(nfeXmls.userId, userId),
        gte(nfeXmls.emissionDate, startDate),
        lte(nfeXmls.emissionDate, endDate),
        eq(nfeXmls.status, "processed")
      )
    );

  return result[0]?.count || 0;
}

// Agregar receita por UF do destinatário
export async function getRevenueByUfMapped(
  userId: number,
  startDate: Date,
  endDate: Date,
  marketplace?: string
) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [
    eq(nfeXmls.userId, userId),
    between(nfeXmls.emissionDate, startDate, endDate),
    eq(nfeXmls.status, "processed")
  ];
  
  if (marketplace) {
    conditions.push(eq(nfeXmls.marketplace, marketplace));
  }

  const items = await db
    .select({
      uf: nfeXmls.destinyUf,
      totalValue: nfeXmls.totalValue,
    })
    .from(nfeXmls)
    .where(and(...conditions));

  const grouped = items.reduce((acc: any, item) => {
    const uf = item.uf || "XX";
    const value = item.totalValue ? parseFloat(item.totalValue.toString()) : 0;

    if (!acc[uf]) {
      acc[uf] = {
        uf,
        total: 0,
      };
    }

    acc[uf].total += value;
    return acc;
  }, {});

  return Object.values(grouped).sort((a: any, b: any) => b.total - a.total);
}


// Criar custo de frete
export async function createShippingCost(
  userId: number,
  data: {
    nfeXmlId: number;
    marketplace?: string;
    destinationUf?: string;
    shippingCost: string;
    trackingNumber?: string;
    carrier?: string;
    status?: string;
    shippingDate?: Date;
    deliveryDate?: Date;
    notes?: string;
  }
) {
  const db = await getDb();
  if (!db) return null;

  try {
    const result = await db.insert(shippingCosts).values({
      userId,
      nfeXmlId: data.nfeXmlId,
      marketplace: data.marketplace,
      destinationUf: data.destinationUf,
      shippingCost: data.shippingCost,
      trackingNumber: data.trackingNumber,
      carrier: data.carrier,
      status: (data.status as any) || "pending",
      shippingDate: data.shippingDate,
      deliveryDate: data.deliveryDate,
      notes: data.notes,
    });

    return result;
  } catch (error) {
    console.error("[Database] Error creating shipping cost:", error);
    return null;
  }
}

// Obter custos de frete por período
export async function getShippingCostsByPeriod(
  userId: number,
  startDate: Date,
  endDate: Date
) {
  const db = await getDb();
  if (!db) return [];

  try {
    const costs = await db
      .select({
        id: shippingCosts.id,
        nfeXmlId: shippingCosts.nfeXmlId,
        marketplace: shippingCosts.marketplace,
        destinationUf: shippingCosts.destinationUf,
        shippingCost: shippingCosts.shippingCost,
        carrier: shippingCosts.carrier,
        status: shippingCosts.status,
        createdAt: shippingCosts.createdAt,
      })
      .from(shippingCosts)
      .where(
        and(
          eq(shippingCosts.userId, userId),
          between(shippingCosts.createdAt, startDate, endDate)
        )
      );

    return costs;
  } catch (error) {
    console.error("[Database] Error getting shipping costs:", error);
    return [];
  }
}

// Obter total de fretes por período
export async function getTotalShippingCost(
  userId: number,
  startDate: Date,
  endDate: Date
) {
  const db = await getDb();
  if (!db) return 0;

  try {
    const result = await db
      .select({
        total: sql<string>`SUM(${shippingCosts.shippingCost})`,
      })
      .from(shippingCosts)
      .where(
        and(
          eq(shippingCosts.userId, userId),
          between(shippingCosts.createdAt, startDate, endDate)
        )
      );

    const total = result[0]?.total ? parseFloat(result[0].total) : 0;
    return total;
  } catch (error) {
    console.error("[Database] Error getting total shipping cost:", error);
    return 0;
  }
}

// Obter fretes por marketplace
export async function getShippingCostByMarketplace(
  userId: number,
  startDate: Date,
  endDate: Date
) {
  const db = await getDb();
  if (!db) return [];

  try {
    const costs = await db
      .select({
        marketplace: shippingCosts.marketplace,
        total: sql<string>`SUM(${shippingCosts.shippingCost})`,
        count: sql<number>`COUNT(*)`,
      })
      .from(shippingCosts)
      .where(
        and(
          eq(shippingCosts.userId, userId),
          between(shippingCosts.createdAt, startDate, endDate)
        )
      )
      .groupBy(shippingCosts.marketplace);

    return costs.map((item: any) => ({
      marketplace: item.marketplace || "OUTROS",
      total: item.total ? parseFloat(item.total) : 0,
      count: item.count || 0,
    }));
  } catch (error) {
    console.error("[Database] Error getting shipping costs by marketplace:", error);
    return [];
  }
}

// Obter fretes por UF
export async function getShippingCostByUf(
  userId: number,
  startDate: Date,
  endDate: Date
) {
  const db = await getDb();
  if (!db) return [];

  try {
    const costs = await db
      .select({
        uf: shippingCosts.destinationUf,
        total: sql<string>`SUM(${shippingCosts.shippingCost})`,
        count: sql<number>`COUNT(*)`,
      })
      .from(shippingCosts)
      .where(
        and(
          eq(shippingCosts.userId, userId),
          between(shippingCosts.createdAt, startDate, endDate)
        )
      )
      .groupBy(shippingCosts.destinationUf);

    return costs.map((item: any) => ({
      uf: item.uf || "XX",
      total: item.total ? parseFloat(item.total) : 0,
      count: item.count || 0,
    }));
  } catch (error) {
    console.error("[Database] Error getting shipping costs by UF:", error);
    return [];
  }
}

// Atualizar custo de frete
export async function updateShippingCost(
  userId: number,
  id: number,
  data: Partial<{
    shippingCost: string;
    trackingNumber: string;
    carrier: string;
    status: "pending" | "shipped" | "delivered" | "returned" | "cancelled";
    shippingDate: Date;
    deliveryDate: Date;
    notes: string;
  }>
) {
  const db = await getDb();
  if (!db) return null;

  try {
    const result = await db
      .update(shippingCosts)
      .set(data)
      .where(and(eq(shippingCosts.userId, userId), eq(shippingCosts.id, id)));

    return result;
  } catch (error) {
    console.error("[Database] Error updating shipping cost:", error);
    return null;
  }
}

// Deletar custo de frete
export async function deleteShippingCost(userId: number, id: number) {
  const db = await getDb();
  if (!db) return null;

  try {
    const result = await db
      .delete(shippingCosts)
      .where(and(eq(shippingCosts.userId, userId), eq(shippingCosts.id, id)));

    return result;
  } catch (error) {
    console.error("[Database] Error deleting shipping cost:", error);
    return null;
  }
}


// Obter CNPJs únicos no período
export async function getUniqueCnpjsByPeriod(
  userId: number,
  startDate?: Date,
  endDate?: Date
) {
  const db = await getDb();
  if (!db) return [];

  const conditions: any[] = [eq(nfeXmls.userId, userId)];

  if (startDate) {
    conditions.push(gte(nfeXmls.emissionDate, startDate));
  }
  if (endDate) {
    conditions.push(lte(nfeXmls.emissionDate, endDate));
  }

  const result = await db
    .selectDistinct({ cnpj: nfeXmls.emitterCnpj })
    .from(nfeXmls)
    .where(and(...conditions))
    .orderBy(nfeXmls.emitterCnpj);

  return result.map(r => r.cnpj).filter(Boolean) as string[];
}

// Obter Marketplaces únicos no período
export async function getUniqueMarketplacesByPeriod(
  userId: number,
  startDate?: Date,
  endDate?: Date
) {
  const db = await getDb();
  if (!db) return [];

  const conditions: any[] = [eq(nfeXmls.userId, userId)];

  if (startDate) {
    conditions.push(gte(nfeXmls.emissionDate, startDate));
  }
  if (endDate) {
    conditions.push(lte(nfeXmls.emissionDate, endDate));
  }

  const result = await db
    .selectDistinct({ marketplace: nfeXmls.marketplace })
    .from(nfeXmls)
    .where(and(...conditions))
    .orderBy(nfeXmls.marketplace);

  return result.map(r => r.marketplace).filter(Boolean) as string[];
}
