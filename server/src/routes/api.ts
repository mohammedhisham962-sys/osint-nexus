import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import {
  createTool,
  deleteTool,
  findPotentialDuplicates,
  getCatalogReport,
  getFilterFacets,
  getToolBySlugOrId,
  listCategoriesWithCounts,
  queryTools,
  updateTool,
  verifyToolUrlsLive,
} from '../services/catalogService.ts';
import {
  commitImport,
  exportCatalog,
  listImportBatches,
  previewImport,
} from '../services/importExportService.ts';
import {
  requireAdmin,
  signAdminToken,
  verifyAdminToken,
  verifyPassword,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';

export function createApiRouter(db: DatabaseSync): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    const catCount = (db.prepare('SELECT COUNT(*) AS c FROM categories').get() as { c: number }).c;
    const toolCount = (db.prepare('SELECT COUNT(*) AS c FROM tools').get() as { c: number }).c;
    res.json({
      ok: true,
      service: 'zyvera-osint-nexus',
      categories: catCount,
      tools: toolCount,
      timestamp: new Date().toISOString(),
    });
  });

  // Categories & Facets
  router.get('/categories', (_req, res) => {
    res.json({ categories: listCategoriesWithCounts(db) });
  });

  router.get('/facets', (_req, res) => {
    res.json(getFilterFacets(db));
  });

  // Tools Search, Filter, Sort
  router.get('/tools', (req, res) => {
    const clientId = String(req.headers['x-client-id'] || req.query.clientId || '').trim();
    let bookmarkedIds: string[] = [];
    if (req.query.tab === 'bookmarks' && clientId) {
      const bRows = db
        .prepare('SELECT tool_id FROM bookmarks WHERE client_id = ?')
        .all(clientId) as { tool_id: string }[];
      bookmarkedIds = bRows.map((r) => r.tool_id);
    }

    const result = queryTools(db, {
      q: typeof req.query.q === 'string' ? req.query.q : undefined,
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
      subcategory: typeof req.query.subcategory === 'string' ? req.query.subcategory : undefined,
      os: typeof req.query.os === 'string' ? req.query.os : undefined,
      pricing: typeof req.query.pricing === 'string' ? req.query.pricing : undefined,
      licence: typeof req.query.licence === 'string' ? req.query.licence : undefined,
      execution: typeof req.query.execution === 'string' ? req.query.execution : undefined,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      api: typeof req.query.api === 'string' ? req.query.api : undefined,
      tab: (typeof req.query.tab === 'string' ? req.query.tab : 'all') as
        | 'all'
        | 'popular'
        | 'recent'
        | 'verified'
        | 'bookmarks',
      bookmarkedIds,
      sort: (typeof req.query.sort === 'string' ? req.query.sort : undefined) as
        | 'alpha_asc'
        | 'alpha_desc'
        | 'recent_added'
        | 'popular'
        | 'recent_verified'
        | undefined,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 48,
    });
    res.json(result);
  });

  router.get('/tools/:slugOrId', (req, res) => {
    const tool = getToolBySlugOrId(db, req.params.slugOrId);
    if (!tool) {
      res.status(404).json({ error: 'OSINT tool not found.' });
      return;
    }
    const logs = db
      .prepare(
        'SELECT * FROM verification_logs WHERE tool_id = ? ORDER BY checked_at DESC LIMIT 10'
      )
      .all(tool.id);
    res.json({ tool, verification_logs: logs });
  });

  // Bookmarks
  router.get('/bookmarks', (req, res) => {
    const clientId = String(req.headers['x-client-id'] || req.query.clientId || '').trim();
    if (!clientId) {
      res.json({ toolIds: [] });
      return;
    }
    const rows = db
      .prepare('SELECT tool_id FROM bookmarks WHERE client_id = ? ORDER BY created_at DESC')
      .all(clientId) as { tool_id: string }[];
    res.json({ toolIds: rows.map((r) => r.tool_id) });
  });

  router.post('/bookmarks/:toolId', (req, res) => {
    const clientId = String(req.headers['x-client-id'] || req.body?.clientId || '').trim();
    if (!clientId) {
      res.status(400).json({ error: 'x-client-id header is required for bookmarks.' });
      return;
    }
    const tool = getToolBySlugOrId(db, req.params.toolId);
    if (!tool) {
      res.status(404).json({ error: 'Tool not found.' });
      return;
    }
    const existing = db
      .prepare('SELECT 1 FROM bookmarks WHERE client_id = ? AND tool_id = ?')
      .get(clientId, tool.id);
    if (existing) {
      db.prepare('DELETE FROM bookmarks WHERE client_id = ? AND tool_id = ?').run(clientId, tool.id);
      res.json({ bookmarked: false, toolId: tool.id });
    } else {
      db.prepare('INSERT INTO bookmarks (client_id, tool_id, created_at) VALUES (?, ?, ?)').run(
        clientId,
        tool.id,
        new Date().toISOString()
      );
      res.json({ bookmarked: true, toolId: tool.id });
    }
  });

  // Verification Report & Future Execution Summary
  router.get('/report', (_req, res) => {
    res.json(getCatalogReport(db));
  });

  router.get('/integrations/summary', (_req, res) => {
    const counts = db
      .prepare(
        `SELECT integration_type, status, COUNT(*) AS count
         FROM execution_integrations
         GROUP BY integration_type, status
         ORDER BY integration_type, status`
      )
      .all();
    res.json({
      policy: {
        browser_direct_cli_execution: false,
        requires_explicit_target_authorization: true,
        disclaimer:
          'Zyvera OSINT Nexus never executes active scans against third-party targets without explicit authorization. Local CLI binaries require an authorised local agent.',
      },
      summary: counts,
    });
  });

  // Export (JSON or CSV)
  router.get('/export', (req, res) => {
    const format = req.query.format === 'csv' ? 'csv' : 'json';
    const data = exportCatalog(db, format);
    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="zyvera-osint-catalogue.csv"');
    } else {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="zyvera-osint-catalogue.json"');
    }
    res.send(data);
  });

  // Admin Authentication
  router.post('/admin/login', (req, res) => {
    const { username, password } = req.body || {};
    if (!username || !password) {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }
    const admin = db
      .prepare('SELECT id, username, password_hash, role FROM admin_users WHERE username = ?')
      .get(String(username).trim()) as
      | { id: string; username: string; password_hash: string; role: string }
      | undefined;

    if (!admin || !verifyPassword(String(password), admin.password_hash)) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    const token = signAdminToken({
      sub: admin.id,
      username: admin.username,
      role: admin.role,
    });

    res.json({
      token,
      user: { id: admin.id, username: admin.username, role: admin.role },
    });
  });

  router.get('/admin/session', (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.json({ authenticated: false });
      return;
    }
    const verified = verifyAdminToken(authHeader.slice(7).trim());
    if (!verified) {
      res.json({ authenticated: false });
      return;
    }
    res.json({ authenticated: true, user: verified });
  });

  // Admin Protected Operations
  router.post('/admin/tools', requireAdmin, (req, res) => {
    try {
      const created = createTool(db, req.body);
      res.status(201).json({ tool: created });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to create tool.' });
    }
  });

  router.put('/admin/tools/:id', requireAdmin, (req, res) => {
    try {
      const updated = updateTool(db, String(req.params.id), req.body);
      res.json({ tool: updated });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update tool.';
      res.status(message === 'Tool not found.' ? 404 : 400).json({ error: message });
    }
  });

  router.delete('/admin/tools/:id', requireAdmin, (req, res) => {
    const deleted = deleteTool(db, String(req.params.id));
    if (!deleted) {
      res.status(404).json({ error: 'Tool not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  router.post('/admin/tools/:id/verify', requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const result = await verifyToolUrlsLive(
        db,
        String(req.params.id),
        req.adminUser?.username || 'admin'
      );
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Verification failed.';
      res.status(message === 'Tool not found.' ? 404 : 400).json({ error: message });
    }
  });

  router.get('/admin/duplicates', requireAdmin, (_req, res) => {
    res.json({ duplicates: findPotentialDuplicates(db) });
  });

  router.post('/admin/import/preview', requireAdmin, (req, res) => {
    try {
      const format = req.body?.format === 'csv' ? 'csv' : 'json';
      const content = String(req.body?.content || '');
      if (!content.trim()) {
        res.status(400).json({ error: 'Import content is empty.' });
        return;
      }
      res.json(previewImport(db, format, content));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to parse import.' });
    }
  });

  router.post('/admin/import/commit', requireAdmin, (req: AuthenticatedRequest, res) => {
    try {
      const format = req.body?.format === 'csv' ? 'csv' : 'json';
      const content = String(req.body?.content || '');
      const filename = String(req.body?.filename || `bulk-import.${format}`);
      const mode = req.body?.mode === 'update_existing' ? 'update_existing' : 'skip_duplicates';
      if (!content.trim()) {
        res.status(400).json({ error: 'Import content is empty.' });
        return;
      }
      const result = commitImport(db, {
        format,
        content,
        filename,
        importedBy: req.adminUser?.username || 'admin',
        mode,
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Import failed.' });
    }
  });

  router.get('/admin/import/batches', requireAdmin, (_req, res) => {
    res.json({ batches: listImportBatches(db) });
  });

  return router;
}
