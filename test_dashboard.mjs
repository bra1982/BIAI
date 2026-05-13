import mysql from 'mysql2/promise';

const connection = await mysql.createConnection(process.env.DATABASE_URL);

// Simular a query do Dashboard para março
const startDate = '2026-03-01';
const endDate = '2026-04-01';
const marketplace = 'MERCADO LIVRE';

console.log(`Testando getTotalRevenueMapped para ${marketplace} em ${startDate} a ${endDate}...`);

// Query similar à getTotalRevenueMapped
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
    AND ni.marketplace = ?
`, [startDate, endDate, marketplace]);

console.log('Resultado:', rows[0]);

// Verificar dados brutos
const [rawData] = await connection.execute(`
  SELECT COUNT(*) as count, SUM(CAST(ni.total_price AS DECIMAL(10,2))) as total
  FROM nfe_items ni
  INNER JOIN nfe_xmls nx ON ni.nfe_xml_id = nx.id
  WHERE nx.user_id = 1
    AND ni.emission_date >= ?
    AND ni.emission_date < ?
    AND nx.status = 'processed'
    AND ni.marketplace = ?
`, [startDate, endDate, marketplace]);

console.log('\nDados brutos:', rawData[0]);

await connection.end();
