import { db } from './server/db.ts';
import { nfeItems } from './drizzle/schema.ts';
import { sql } from 'drizzle-orm';

const today = new Date();
const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

console.log('Data de hoje:', today.toISOString());
console.log('30 dias atrás:', thirtyDaysAgo.toISOString());

// Contar todos os itens nos últimos 30 dias
const allItems = await db
  .select({
    count: sql`COUNT(*) as count`,
    totalValue: sql`SUM(CAST(value AS DECIMAL(15,2))) as total_value`,
  })
  .from(nfeItems)
  .where(sql`DATE(emission_date) >= DATE(${thirtyDaysAgo})`);

console.log('\nTodos os itens (últimos 30 dias):', allItems);

// Contar apenas itens com CFOP de venda
const salesItems = await db
  .select({
    count: sql`COUNT(*) as count`,
    totalValue: sql`SUM(CAST(value AS DECIMAL(15,2))) as total_value`,
  })
  .from(nfeItems)
  .where(sql`DATE(emission_date) >= DATE(${thirtyDaysAgo}) AND (cfop LIKE '5%' OR cfop LIKE '6%')`);

console.log('Apenas vendas (CFOP 5xxx/6xxx):', salesItems);

// Contar itens com CFOP NULL
const nullCfop = await db
  .select({
    count: sql`COUNT(*) as count`,
    totalValue: sql`SUM(CAST(value AS DECIMAL(15,2))) as total_value`,
  })
  .from(nfeItems)
  .where(sql`DATE(emission_date) >= DATE(${thirtyDaysAgo}) AND cfop IS NULL`);

console.log('Itens com CFOP NULL:', nullCfop);

// Ver distribuição de CFOP
const cfopDistribution = await db
  .select({
    cfop: nfeItems.cfop,
    count: sql`COUNT(*) as count`,
    totalValue: sql`SUM(CAST(value AS DECIMAL(15,2))) as total_value`,
  })
  .from(nfeItems)
  .where(sql`DATE(emission_date) >= DATE(${thirtyDaysAgo})`)
  .groupBy(nfeItems.cfop);

console.log('\nDistribuição de CFOP:', cfopDistribution);
