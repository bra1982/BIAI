import mysql from 'mysql2/promise';

const connection = await mysql.createConnection(process.env.DATABASE_URL);

// Verificar colunas da tabela nfe_xmls
const [columns] = await connection.execute(
  "SELECT COLUMN_NAME, COLUMN_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'nfe_xmls' AND TABLE_SCHEMA = DATABASE()"
);

console.log('=== Colunas da tabela nfe_xmls ===');
columns.forEach(col => {
  console.log(`${col.COLUMN_NAME}: ${col.COLUMN_TYPE}`);
});

await connection.end();
