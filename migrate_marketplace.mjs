import mysql from 'mysql2/promise';

const connection = await mysql.createConnection(process.env.DATABASE_URL);

console.log('Iniciando migração de marketplace...');

// Atualizar nfe_xmls
const [result1] = await connection.execute(
  "UPDATE nfe_xmls SET marketplace = 'MERCADO LIVRE' WHERE marketplace = 'ML'"
);
console.log(`✓ nfe_xmls: ${result1.affectedRows} registros atualizados`);

// Atualizar nfe_items
const [result2] = await connection.execute(
  "UPDATE nfe_items SET marketplace = 'MERCADO LIVRE' WHERE marketplace = 'ML'"
);
console.log(`✓ nfe_items: ${result2.affectedRows} registros atualizados`);

// Verificar resultado
const [check1] = await connection.execute(
  'SELECT DISTINCT marketplace, COUNT(*) as count FROM nfe_xmls GROUP BY marketplace'
);
console.log('\n=== Marketplaces em nfe_xmls após migração ===');
console.log(check1);

const [check2] = await connection.execute(
  'SELECT DISTINCT marketplace, COUNT(*) as count FROM nfe_items GROUP BY marketplace'
);
console.log('\n=== Marketplaces em nfe_items após migração ===');
console.log(check2);

await connection.end();
console.log('\n✓ Migração concluída!');
