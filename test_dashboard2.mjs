import mysql from 'mysql2/promise';

const connection = await mysql.createConnection(process.env.DATABASE_URL);

// Testar sem filtro de marketplace
const startDate = '2026-03-01';
const endDate = '2026-04-01';

console.log(`Testando getTotalRevenueMapped SEM filtro de marketplace em ${startDate} a ${endDate}...`);

const [rows] = await connection.execute(`
  SELECT 
    SUM(CAST(ni.total_price AS DECIMAL(10,2))) as totalRevenue,
    SUM(CAST(ni.quantity AS DECIMAL(10,2))) as totalQuantity,
    COUNT(DISTINCT ni.id) as totalItems
  FROM nfe_items ni
  INNER JOIN nfe_xmls nx ON ni.nfe_xml_id = nx.id
  WHERE nx.user_id = 1
    AND ni.emission_date >= ?
    AND ni.emission_date < ?
    AND nx.status = 'processed'
`, [startDate, endDate]);

console.log('Resultado:', rows[0]);

// Verificar por marketplace
const [byMarketplace] = await connection.execute(`
  SELECT 
    ni.marketplace,
    SUM(CAST(ni.total_price AS DECIMAL(10,2))) as totalRevenue,
    COUNT(DISTINCT ni.id) as totalItems
  FROM nfe_items ni
  INNER JOIN nfe_xmls nx ON ni.nfe_xml_id = nx.id
  WHERE nx.user_id = 1
    AND ni.emission_date >= ?
    AND ni.emission_date < ?
    AND nx.status = 'processed'
  GROUP BY ni.marketplace
`, [startDate, endDate]);

console.log('\nPor marketplace:');
console.log(byMarketplace);

await connection.end();
