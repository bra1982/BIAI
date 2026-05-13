import mysql from 'mysql2/promise';

const connection = await mysql.createConnection(process.env.DATABASE_URL);

// Verificar valores de UF
const [ufRows] = await connection.execute(
  "SELECT destiny_uf, COUNT(*) as count FROM nfe_xmls WHERE user_id = 1 GROUP BY destiny_uf"
);

console.log('=== UF Distribution ===');
console.log(ufRows);

// Verificar XMLs sem UF
const [noUfRows] = await connection.execute(
  "SELECT COUNT(*) as count FROM nfe_xmls WHERE user_id = 1 AND (destiny_uf IS NULL OR destiny_uf = '')"
);

console.log('\n=== XMLs sem UF ===');
console.log(noUfRows[0]);

await connection.end();
