import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { runMigrations } from '../server/src/db/migrate.ts';
import { seedCategories, seedTools } from '../server/src/db/seed.ts';
import { closeDb } from '../server/src/db/database.ts';
import {
  commitImport,
  exportCatalog,
  previewImport,
} from '../server/src/services/importExportService.ts';

let db: DatabaseSync;
let tmpDbPath = '';

before(() => {
  tmpDbPath = path.join(os.tmpdir(), `zyvera-imp-test-${Date.now()}.db`);
  db = runMigrations(tmpDbPath);
  seedCategories(db);
  seedTools(db);
});

after(() => {
  closeDb();
  for (const suffix of ['', '-wal', '-shm']) {
    const target = `${tmpDbPath}${suffix}`;
    if (fs.existsSync(target)) fs.unlinkSync(target);
  }
});

describe('Structured CSV & JSON Importer / Exporter', () => {
  it('previews CSV rows, catches duplicates and invalid rows, and commits cleanly', () => {
    const csv = [
      'name,description,main_category,official_url,operating_systems,execution_environments,pricing,licence,maintenance_status',
      'Sherlock,Duplicate of existing tool,Username Intelligence,https://github.com/sherlock-project/sherlock,Linux,CLI,Free & Open Source,MIT,Active',
      'Bad Tool,Missing URL,Username Intelligence,,Linux,CLI,Free,MIT,Active',
      'Bellingcat Auto Archiver,Automated social media archival pipeline,Document and Metadata Intelligence,https://github.com/bellingcat/auto-archiver,Linux; macOS,CLI; Self-hosted,Free & Open Source,MIT,Active',
    ].join('\n');

    const prev = previewImport(db, 'csv', csv);
    assert.equal(prev.totalRows, 3);
    assert.equal(prev.duplicateCount, 1);
    assert.equal(prev.errorCount, 1);
    assert.equal(prev.validCount, 1);

    const committed = commitImport(db, {
      format: 'csv',
      content: csv,
      filename: 'test-batch.csv',
      importedBy: 'test-admin',
      mode: 'skip_duplicates',
    });
    assert.equal(committed.insertedCount, 1);
    assert.equal(committed.skippedDuplicates, 1);
    assert.equal(committed.errorCount, 1);
  });

  it('exports complete catalogue as valid JSON and CSV', () => {
    const jsonExport = exportCatalog(db, 'json');
    const parsed = JSON.parse(jsonExport) as { name: string }[];
    assert.ok(parsed.length >= 244);

    const csvExport = exportCatalog(db, 'csv');
    assert.ok(csvExport.startsWith('name,slug,description,main_category'));
    assert.ok(csvExport.includes('Sherlock'));
  });
});
