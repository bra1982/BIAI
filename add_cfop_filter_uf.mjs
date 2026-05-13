import fs from 'fs';

const file = '/home/ubuntu/biai-project/server/db.ts';
let content = fs.readFileSync(file, 'utf-8');

// Padrão para getRevenueByUfMapped
const pattern = `export async function getRevenueByUfMapped(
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
  }`;

const replacement = `export async function getRevenueByUfMapped(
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
  }`;

content = content.replace(pattern, replacement);

fs.writeFileSync(file, content);
console.log('✅ Filtro de CFOP adicionado a getRevenueByUfMapped');
