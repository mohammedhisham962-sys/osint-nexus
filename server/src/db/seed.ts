import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { DatabaseSync } from 'node:sqlite';
import { config } from '../config.ts';
import { runMigrations } from './migrate.ts';
import { createTool, getToolBySlugOrId, updateTool } from '../services/catalogService.ts';
import type { ToolInputPayload } from '../types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function seedCategories(db: DatabaseSync, categoriesPath?: string): number {
  const filePath = categoriesPath || path.join(config.dataDir, 'categories.json');
  const categories = JSON.parse(fs.readFileSync(filePath, 'utf8')) as {
    id: string;
    category_number: number;
    name: string;
    slug: string;
    group_name: string;
    description: string;
    icon: string;
    subcategories: string[];
  }[];

  const now = new Date().toISOString();
  const upsert = db.prepare(`
    INSERT INTO categories (id, category_number, name, slug, group_name, description, icon, subcategories_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (id) DO UPDATE SET
      category_number = excluded.category_number,
      name = excluded.name,
      slug = excluded.slug,
      group_name = excluded.group_name,
      description = excluded.description,
      icon = excluded.icon,
      subcategories_json = excluded.subcategories_json
  `);

  db.exec('BEGIN');
  try {
    for (const c of categories) {
      upsert.run(
        c.id,
        c.category_number,
        c.name,
        c.slug,
        c.group_name,
        c.description,
        c.icon,
        JSON.stringify(c.subcategories || []),
        now
      );
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return categories.length;
}

export function seedTools(db: DatabaseSync, seedPath?: string) {
  const filePath = seedPath || path.join(config.dataDir, 'tools.seed.json');
  if (!fs.existsSync(filePath)) {
    throw new Error(`Seed file not found at ${filePath}`);
  }
  const tools = JSON.parse(fs.readFileSync(filePath, 'utf8')) as ToolInputPayload[];
  let inserted = 0;
  let updated = 0;

  for (const item of tools) {
    const slug = item.slug || '';
    const existing = slug ? getToolBySlugOrId(db, slug) : null;
    if (existing) {
      updateTool(db, existing.id, item);
      updated++;
    } else {
      createTool(db, item);
      inserted++;
    }
  }

  return { total: tools.length, inserted, updated };
}

export function seedAll(dbPath?: string) {
  const db = runMigrations(dbPath);
  const categoryCount = seedCategories(db);
  const toolStats = seedTools(db);
  return { db, categoryCount, ...toolStats };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const res = seedAll();
  console.log(
    `Seeded ${res.categoryCount} categories and ${res.total} tools (${res.inserted} inserted, ${res.updated} updated).`
  );
}
