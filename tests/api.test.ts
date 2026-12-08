import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Server } from 'node:http';
import { createApp } from '../server/src/server.ts';
import { seedCategories, seedTools } from '../server/src/db/seed.ts';
import { closeDb } from '../server/src/db/database.ts';
import { config } from '../server/src/config.ts';

let baseUrl = '';
let server: Server;
let tmpDbPath = '';

before(async () => {
  tmpDbPath = path.join(os.tmpdir(), `zyvera-api-test-${Date.now()}.db`);
  const { app, db } = createApp(tmpDbPath);
  seedCategories(db);
  seedTools(db);

  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  closeDb();
  for (const suffix of ['', '-wal', '-shm']) {
    const target = `${tmpDbPath}${suffix}`;
    if (fs.existsSync(target)) fs.unlinkSync(target);
  }
});

describe('ZYVERA OSINT NEXUS API & Catalogue Tests', () => {
  it('seeds all 44 categories with zero empty categories and >= 240 canonical tools', async () => {
    const res = await fetch(`${baseUrl}/api/categories`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      categories: { category_number: number; name: string; total_tool_count: number }[];
    };
    assert.equal(body.categories.length, 44);
    for (const c of body.categories) {
      assert.ok(c.total_tool_count > 0, `Category ${c.name} should have at least 1 tool`);
    }

    const healthRes = await fetch(`${baseUrl}/api/health`);
    const health = (await healthRes.json()) as { ok: boolean; categories: number; tools: number };
    assert.equal(health.ok, true);
    assert.equal(health.categories, 44);
    assert.ok(health.tools >= 240);
  });

  it('supports instant search, multi-category lookup, OS/pricing/licence filters, and sorting', async () => {
    const sherlockRes = await fetch(`${baseUrl}/api/tools?q=sherlock`);
    const sherlockData = (await sherlockRes.json()) as { items: { slug: string; licence: string }[] };
    assert.ok(sherlockData.items.some((t) => t.slug === 'sherlock'));

    const docRes = await fetch(
      `${baseUrl}/api/tools?category=document-and-metadata-intelligence&limit=100`
    );
    const docData = (await docRes.json()) as { items: { slug: string }[] };
    assert.ok(docData.items.some((t) => t.slug === 'exiftool'));

    const kaliMitRes = await fetch(
      `${baseUrl}/api/tools?os=Kali%20Linux&licence=MIT&sort=alpha_asc`
    );
    const kaliMitData = (await kaliMitRes.json()) as {
      items: { operating_systems: string[]; licence: string }[];
    };
    assert.ok(kaliMitData.items.length > 0);
    for (const t of kaliMitData.items) {
      assert.ok(t.operating_systems.includes('Kali Linux'));
      assert.equal(t.licence, 'MIT');
    }
  });

  it('returns complete tool detail with integration blueprints and bookmarks toggle', async () => {
    const detailRes = await fetch(`${baseUrl}/api/tools/sherlock`);
    assert.equal(detailRes.status, 200);
    const detail = (await detailRes.json()) as {
      tool: {
        name: string;
        tested_in_runtime: boolean;
        integrations: { integration_type: string; status: string }[];
      };
    };
    assert.equal(detail.tool.name, 'Sherlock');
    assert.equal(detail.tool.tested_in_runtime, false);
    assert.equal(detail.tool.integrations.length, 5);
    const cliBp = detail.tool.integrations.find((i) => i.integration_type === 'local_cli');
    assert.equal(cliBp?.status, 'requires_local_agent');

    const bmRes = await fetch(`${baseUrl}/api/bookmarks/sherlock`, {
      method: 'POST',
      headers: { 'x-client-id': 'test-analyst-1' },
    });
    const bm = (await bmRes.json()) as { bookmarked: boolean };
    assert.equal(bm.bookmarked, true);

    const listBmRes = await fetch(`${baseUrl}/api/tools?tab=bookmarks`, {
      headers: { 'x-client-id': 'test-analyst-1' },
    });
    const listBm = (await listBmRes.json()) as { items: { slug: string }[] };
    assert.equal(listBm.items.length, 1);
    assert.equal(listBm.items[0].slug, 'sherlock');
  });

  it('requires admin auth for mutations, detects zero seeded duplicates, and supports CRUD', async () => {
    const unauth = await fetch(`${baseUrl}/api/admin/tools`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Unauthorized' }),
    });
    assert.equal(unauth.status, 401);

    const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: config.adminUsername,
        password: config.adminPassword,
      }),
    });
    assert.equal(loginRes.status, 200);
    const { token } = (await loginRes.json()) as { token: string };

    const dupRes = await fetch(`${baseUrl}/api/admin/duplicates`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const dupBody = (await dupRes.json()) as { duplicates: unknown[] };
    assert.equal(dupBody.duplicates.length, 0);

    const createRes = await fetch(`${baseUrl}/api/admin/tools`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: 'Test OSINT Probe',
        description: 'Temporary test tool entry for automated CRUD validation.',
        main_category: 'Network Intelligence',
        additional_categories: ['Cyber Threat Intelligence (CTI)'],
        subcategories: ['Port & Service Discovery'],
        official_url: 'https://example.org/test-osint-probe',
        operating_systems: ['Linux'],
        execution_environments: ['CLI'],
        installation_required: true,
        pricing: 'Free & Open Source',
        licence: 'MIT',
        api_availability: 'No Official API',
        input_types: ['IP'],
        output_types: ['JSON'],
        maintenance_status: 'Active',
      }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as { tool: { id: string; slug: string } };

    const dupCreateRes = await fetch(`${baseUrl}/api/admin/tools`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: 'Different Name Same URL',
        description: 'Should be rejected due to duplicate official URL.',
        main_category: 'Network Intelligence',
        official_url: 'https://example.org/test-osint-probe',
        pricing: 'Free',
      }),
    });
    assert.equal(dupCreateRes.status, 400);

    const updateRes = await fetch(`${baseUrl}/api/admin/tools/${created.tool.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ maintenance_status: 'Limited' }),
    });
    assert.equal(updateRes.status, 200);
    const updated = (await updateRes.json()) as { tool: { maintenance_status: string } };
    assert.equal(updated.tool.maintenance_status, 'Limited');

    const delRes = await fetch(`${baseUrl}/api/admin/tools/${created.tool.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(delRes.status, 200);
  });

  it('serves SPA fallback HTML on deep client-side routes without 404', async () => {
    for (const route of [
      '/',
      '/dashboard',
      '/directory',
      '/bookmarks',
      '/recent',
      '/tools/sherlock',
      '/report',
      '/architecture',
      '/admin',
      '/settings',
    ]) {
      const res = await fetch(`${baseUrl}${route}`);
      assert.equal(res.status, 200, `Expected 200 for ${route}`);
      const html = await res.text();
      assert.ok(html.includes('<div id="root"></div>'), `Expected SPA HTML on ${route}`);
    }
  });
});
