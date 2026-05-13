import mysql from 'mysql2/promise';

const connection = await mysql.createConnection(process.env.DATABASE_URL);

// Verificar marketplace dos XMLs
const [rows] = await connection.execute(
  'SELECT DISTINCT marketplace, COUNT(*) as count FROM nfe_xmls WHERE user_id = 1 GROUP BY marketplace'
);

console.log('=== Marketplaces no banco ===');
console.log(rows);

// Verificar marketplace dos itens
const [itemRows] = await connection.execute(
  'SELECT DISTINCT marketplace, COUNT(*) as count FROM nfe_items WHERE nfe_xml_id IN (SELECT id FROM nfe_xmls WHERE user_id = 1) GROUP BY marketplace'
);

console.log('\n=== Marketplaces nos itens ===');
console.log(itemRows);

// Verificar dados de março
const [marchRows] = await connection.execute(
  'SELECT marketplace, COUNT(*) as count, SUM(CAST(total_value AS DECIMAL(10,2))) as total FROM nfe_xmls WHERE user_id = 1 AND DATE(emission_date) >= "2026-03-01" AND DATE(emission_date) < "2026-04-01" GROUP BY marketplace'
);

console.log('\n=== Dados de março ===');
console.log(marchRows);

await connection.end();
