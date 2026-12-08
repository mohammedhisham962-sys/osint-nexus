import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from '../config.ts';
import { getDb } from './database.ts';
import { hashPassword } from '../middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function runMigrations(dbPath?: string) {
  const db = getDb(dbPath);
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(sql);

  const existingAdmin = db
    .prepare('SELECT id FROM admin_users WHERE username = ?')
    .get(config.adminUsername) as { id: string } | undefined;

  if (!existingAdmin) {
    const now = new Date().toISOString();
    db.prepare(
      'INSERT INTO admin_users (id, username, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)'
    ).run(
      `adm_${crypto.randomUUID()}`,
      config.adminUsername,
      hashPassword(config.adminPassword),
      'admin',
      now
    );
  }
  return db;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  runMigrations();
  console.log(`Database migrated successfully at ${config.dbPath}`);
}
