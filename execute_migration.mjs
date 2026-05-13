import mysql from 'mysql2/promise';

const connection = await mysql.createConnection({
  host: process.env.DATABASE_URL?.split('@')[1]?.split(':')[0] || 'localhost',
  user: process.env.DATABASE_URL?.split('//')[1]?.split(':')[0] || 'root',
  password: process.env.DATABASE_URL?.split(':')[2]?.split('@')[0] || '',
  database: process.env.DATABASE_URL?.split('/')[3]?.split('?')[0] || 'biai',
});

const sql = `CREATE TABLE \`data_sharing\` (
\`id\` int AUTO_INCREMENT NOT NULL,
\`owner_id\` int NOT NULL,
\`shared_with_email\` varchar(320) NOT NULL,
\`shared_with_user_id\` int,
\`permission\` enum('view','edit','admin') NOT NULL DEFAULT 'view',
\`created_at\` timestamp NOT NULL DEFAULT (now()),
\`updated_at\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
CONSTRAINT \`data_sharing_id\` PRIMARY KEY(\`id\`)
);
ALTER TABLE \`data_sharing\` ADD CONSTRAINT \`data_sharing_owner_id_users_id_fk\` FOREIGN KEY (\`owner_id\`) REFERENCES \`users\`(\`id\`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE \`data_sharing\` ADD CONSTRAINT \`data_sharing_shared_with_user_id_users_id_fk\` FOREIGN KEY (\`shared_with_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE cascade ON UPDATE no action;
CREATE INDEX \`owner_id_idx\` ON \`data_sharing\` (\`owner_id\`);
CREATE INDEX \`shared_with_email_idx\` ON \`data_sharing\` (\`shared_with_email\`);`;

try {
  const statements = sql.split(';').filter(s => s.trim());
  for (const stmt of statements) {
    if (stmt.trim()) {
      await connection.execute(stmt);
      console.log('✅ Executado:', stmt.substring(0, 50) + '...');
    }
  }
  console.log('✅ Migração concluída com sucesso!');
} catch (error) {
  console.error('❌ Erro:', error.message);
}

await connection.end();
