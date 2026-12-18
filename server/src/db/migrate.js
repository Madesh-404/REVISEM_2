import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closePool, query } from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const applySchema = async () => {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = await fs.readFile(schemaPath, 'utf8');
  await query(sql);
};

// Allow running directly via `node src/db/migrate.js`
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  applySchema()
    .then(() => {
      console.log('Database schema applied successfully.');
    })
    .catch((error) => {
      console.error('Failed to apply database schema:', error.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await closePool();
    });
}
