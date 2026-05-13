import fs from 'fs';

const file = '/home/ubuntu/biai-project/server/db.ts';
let content = fs.readFileSync(file, 'utf-8');

// Padrão para getRevenueByMarketplaceMapped
const pattern1 = `export async function getRevenueByMarketplaceMapped(
  userId: number,
  startDate: Date,
  endDate: Date
) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [
    eq(nfeXmls.userId, userId),
    between(nfeItems.emissionDate, startDate, endDate),
    eq(nfeXmls.status, "processed")
  ];`;

const replacement1 = `export async function getRevenueByMarketplaceMapped(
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
  ];`;

content = content.replace(pattern1, replacement1);

fs.writeFileSync(file, content);
console.log('✅ Filtro de CFOP adicionado a getRevenueByMarketplaceMapped');
