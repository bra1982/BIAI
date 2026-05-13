import mysql from 'mysql2/promise';

const connection = await mysql.createConnection({
  host: process.env.DATABASE_URL?.split('@')[1]?.split('/')[0] || 'localhost',
  user: process.env.DATABASE_URL?.split('://')[1]?.split(':')[0] || 'root',
  password: process.env.DATABASE_URL?.split(':')[2]?.split('@')[0] || '',
  database: process.env.DATABASE_URL?.split('/')[3] || 'biai',
});

// Verificar CFOPs únicos no banco
const [cfops] = await connection.execute(`
  SELECT DISTINCT cfop, COUNT(*) as count
  FROM nfe_items
  GROUP BY cfop
  ORDER BY count DESC
`);

console.log('CFOPs no banco:');
console.table(cfops);

// Verificar totais por CFOP
const [totals] = await connection.execute(`
  SELECT 
    cfop,
    COUNT(*) as items,
    SUM(total_value) as revenue
  FROM nfe_items
  WHERE DATE(emission_date) >= DATE_SUB(NOW(), INTERVAL 30 DAY)
  GROUP BY cfop
  ORDER BY revenue DESC
`);

console.log('\nTotais por CFOP (últimos 30 dias):');
console.table(totals);

// Verificar se há filtro de CFOP nas queries do Dashboard
const [dashboardTotal] = await connection.execute(`
  SELECT 
    COUNT(*) as items,
    SUM(total_value) as revenue
  FROM nfe_items
  WHERE DATE(emission_date) >= DATE_SUB(NOW(), INTERVAL 30 DAY)
`);

console.log('\nTotal geral (últimos 30 dias):');
console.table(dashboardTotal);

await connection.end();
