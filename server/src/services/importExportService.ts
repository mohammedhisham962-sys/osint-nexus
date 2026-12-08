import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { PricingType, ToolInputPayload } from '../types.ts';
import { parseCsv, serializeCsv } from '../utils/csv.ts';
import { normalizeStringArray, normalizeUrl, toSlug } from '../utils/slug.ts';
import {
  createTool,
  findMatchingDuplicate,
  queryTools,
  resolveCategory,
  updateTool,
} from './catalogService.ts';

export interface ImportRowAnalysis {
  rowIndex: number;
  name: string;
  slug: string;
  status: 'valid' | 'duplicate' | 'error';
  duplicateReason?: string;
  existingToolId?: string;
  error?: string;
  payload?: ToolInputPayload;
}

function mapRawRowToPayload(raw: Record<string, unknown>): ToolInputPayload {
  const getStr = (k: string) => (raw[k] !== undefined && raw[k] !== null ? String(raw[k]).trim() : '');
  const pricingVal = (getStr('pricing') || 'Free') as PricingType;
  const installReqRaw = raw.installation_required;
  const installationRequired =
    typeof installReqRaw === 'boolean'
      ? installReqRaw
      : ['true', '1', 'yes', 'required'].includes(String(installReqRaw || '').toLowerCase());

  const freeAccessRaw = raw.free_access;
  const freeAccess =
    freeAccessRaw !== undefined && freeAccessRaw !== ''
      ? typeof freeAccessRaw === 'boolean'
        ? freeAccessRaw
        : ['true', '1', 'yes'].includes(String(freeAccessRaw).toLowerCase())
      : pricingVal !== 'Paid';

  return {
    name: getStr('name'),
    slug: getStr('slug') || undefined,
    description: getStr('description'),
    main_category: getStr('main_category') || getStr('category'),
    additional_categories: normalizeStringArray(raw.additional_categories ?? raw.category_tags),
    subcategories: normalizeStringArray(raw.subcategories),
    official_url: getStr('official_url'),
    github_url: getStr('github_url') || null,
    logo_url: getStr('logo_url') || null,
    operating_systems: normalizeStringArray(raw.operating_systems),
    execution_environments: normalizeStringArray(raw.execution_environments ?? raw.execution),
    installation_required: installationRequired,
    installation_requirements: getStr('installation_requirements'),
    pricing: pricingVal,
    free_access: freeAccess,
    licence: getStr('licence') || getStr('license') || 'Unverified',
    api_availability: getStr('api_availability') || 'Unverified',
    api_details: getStr('api_details'),
    input_types: normalizeStringArray(raw.input_types),
    output_types: normalizeStringArray(raw.output_types),
    maintenance_status: (getStr('maintenance_status') || getStr('status') || 'Unverified') as ToolInputPayload['maintenance_status'],
    last_verified_date: getStr('last_verified_date') || null,
    source_references: Array.isArray(raw.source_references)
      ? raw.source_references
      : normalizeStringArray(raw.source_references),
    verification_notes: getStr('verification_notes'),
    is_popular: ['true', '1', 'yes'].includes(String(raw.is_popular || '').toLowerCase()),
    popularity_score: raw.popularity_score ? Number(raw.popularity_score) : undefined,
  };
}

export function previewImport(
  db: DatabaseSync,
  format: 'json' | 'csv',
  content: string
): {
  totalRows: number;
  validCount: number;
  duplicateCount: number;
  errorCount: number;
  rows: ImportRowAnalysis[];
} {
  let rawRows: Record<string, unknown>[] = [];
  if (format === 'json') {
    const parsed = JSON.parse(content);
    if (Array.isArray(parsed)) {
      rawRows = parsed;
    } else if (parsed && Array.isArray(parsed.tools)) {
      rawRows = parsed.tools;
    } else {
      throw new Error('JSON import must be an array of tool objects or { "tools": [...] }.');
    }
  } else {
    rawRows = parseCsv(content);
  }

  const seenSlugs = new Set<string>();
  const seenUrls = new Set<string>();
  const analysis: ImportRowAnalysis[] = [];

  rawRows.forEach((raw, idx) => {
    const payload = mapRawRowToPayload(raw);
    const slug = toSlug(payload.slug || payload.name || '');

    if (!payload.name || !payload.description || !payload.official_url || !payload.main_category) {
      analysis.push({
        rowIndex: idx + 1,
        name: payload.name || `Row ${idx + 1}`,
        slug,
        status: 'error',
        error: 'Missing required field (name, description, main_category, or official_url).',
      });
      return;
    }

    try {
      const parsedUrl = new URL(payload.official_url);
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        throw new Error('Protocol must be http/https');
      }
    } catch {
      analysis.push({
        rowIndex: idx + 1,
        name: payload.name,
        slug,
        status: 'error',
        error: `Invalid official_url: "${payload.official_url}"`,
      });
      return;
    }

    const cat = resolveCategory(db, payload.main_category);
    if (!cat) {
      analysis.push({
        rowIndex: idx + 1,
        name: payload.name,
        slug,
        status: 'error',
        error: `Unknown main_category: "${payload.main_category}"`,
      });
      return;
    }

    const normOff = normalizeUrl(payload.official_url);
    if (seenSlugs.has(slug) || (normOff && seenUrls.has(normOff))) {
      analysis.push({
        rowIndex: idx + 1,
        name: payload.name,
        slug,
        status: 'duplicate',
        duplicateReason: 'Duplicate within import file',
        payload,
      });
      return;
    }
    seenSlugs.add(slug);
    if (normOff) seenUrls.add(normOff);

    const dbDup = findMatchingDuplicate(db, {
      name: payload.name,
      slug,
      official_url: payload.official_url,
      github_url: payload.github_url,
    });
    if (dbDup) {
      analysis.push({
        rowIndex: idx + 1,
        name: payload.name,
        slug,
        status: 'duplicate',
        duplicateReason: dbDup.reason,
        existingToolId: dbDup.id,
        payload,
      });
      return;
    }

    analysis.push({
      rowIndex: idx + 1,
      name: payload.name,
      slug,
      status: 'valid',
      payload,
    });
  });

  return {
    totalRows: analysis.length,
    validCount: analysis.filter((r) => r.status === 'valid').length,
    duplicateCount: analysis.filter((r) => r.status === 'duplicate').length,
    errorCount: analysis.filter((r) => r.status === 'error').length,
    rows: analysis,
  };
}

export function commitImport(
  db: DatabaseSync,
  options: {
    format: 'json' | 'csv';
    content: string;
    filename: string;
    importedBy: string;
    mode: 'skip_duplicates' | 'update_existing';
  }
) {
  const preview = previewImport(db, options.format, options.content);
  let insertedCount = 0;
  let updatedCount = 0;
  let skippedDuplicates = 0;
  let errorCount = preview.errorCount;
  const details: { rowIndex: number; name: string; action: string; message?: string }[] = [];

  for (const row of preview.rows) {
    if (row.status === 'error') {
      details.push({ rowIndex: row.rowIndex, name: row.name, action: 'error', message: row.error });
      continue;
    }
    if (row.status === 'duplicate') {
      if (options.mode === 'update_existing' && row.existingToolId && row.payload) {
        try {
          updateTool(db, row.existingToolId, row.payload);
          updatedCount++;
          details.push({ rowIndex: row.rowIndex, name: row.name, action: 'updated' });
        } catch (err) {
          errorCount++;
          details.push({
            rowIndex: row.rowIndex,
            name: row.name,
            action: 'error',
            message: err instanceof Error ? err.message : 'Update error',
          });
        }
      } else {
        skippedDuplicates++;
        details.push({
          rowIndex: row.rowIndex,
          name: row.name,
          action: 'skipped_duplicate',
          message: row.duplicateReason,
        });
      }
      continue;
    }
    if (row.status === 'valid' && row.payload) {
      try {
        createTool(db, row.payload);
        insertedCount++;
        details.push({ rowIndex: row.rowIndex, name: row.name, action: 'inserted' });
      } catch (err) {
        errorCount++;
        details.push({
          rowIndex: row.rowIndex,
          name: row.name,
          action: 'error',
          message: err instanceof Error ? err.message : 'Insert error',
        });
      }
    }
  }

  const batchId = `imp_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO import_batches (id, filename, format, total_rows, inserted_count, updated_count, skipped_duplicates, error_count, report_json, imported_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    batchId,
    options.filename || `import.${options.format}`,
    options.format,
    preview.totalRows,
    insertedCount,
    updatedCount,
    skippedDuplicates,
    errorCount,
    JSON.stringify(details),
    options.importedBy,
    now
  );

  return {
    batchId,
    totalRows: preview.totalRows,
    insertedCount,
    updatedCount,
    skippedDuplicates,
    errorCount,
    details,
  };
}

export function listImportBatches(db: DatabaseSync) {
  const rows = db
    .prepare('SELECT * FROM import_batches ORDER BY created_at DESC LIMIT 25')
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: String(r.id),
    filename: String(r.filename),
    format: String(r.format),
    total_rows: Number(r.total_rows),
    inserted_count: Number(r.inserted_count),
    updated_count: Number(r.updated_count),
    skipped_duplicates: Number(r.skipped_duplicates),
    error_count: Number(r.error_count),
    imported_by: String(r.imported_by),
    created_at: String(r.created_at),
  }));
}

export function exportCatalog(db: DatabaseSync, format: 'json' | 'csv'): string {
  const { items } = queryTools(db, { limit: 500, page: 1, sort: 'alpha_asc' });
  if (format === 'json') {
    return JSON.stringify(
      items.map((t) => ({
        name: t.name,
        slug: t.slug,
        description: t.description,
        main_category: t.main_category_name,
        additional_categories: t.categories.filter((c) => !c.is_primary).map((c) => c.name),
        subcategories: t.subcategories,
        official_url: t.official_url,
        github_url: t.github_url,
        logo_url: t.logo_url,
        operating_systems: t.operating_systems,
        execution_environments: t.execution_environments,
        installation_required: t.installation_required,
        installation_requirements: t.installation_requirements,
        pricing: t.pricing,
        free_access: t.free_access,
        licence: t.licence,
        api_availability: t.api_availability,
        api_details: t.api_details,
        input_types: t.input_types,
        output_types: t.output_types,
        maintenance_status: t.maintenance_status,
        last_verified_date: t.last_verified_date,
        source_references: t.source_references,
        url_verification_status: t.url_verification_status,
      })),
      null,
      2
    );
  }

  const headers = [
    'name',
    'slug',
    'description',
    'main_category',
    'additional_categories',
    'subcategories',
    'official_url',
    'github_url',
    'operating_systems',
    'execution_environments',
    'installation_required',
    'installation_requirements',
    'pricing',
    'free_access',
    'licence',
    'api_availability',
    'api_details',
    'input_types',
    'output_types',
    'maintenance_status',
    'last_verified_date',
    'source_references',
  ];

  const rows = items.map((t) => ({
    name: t.name,
    slug: t.slug,
    description: t.description,
    main_category: t.main_category_name || '',
    additional_categories: t.categories
      .filter((c) => !c.is_primary)
      .map((c) => c.name)
      .join('; '),
    subcategories: t.subcategories.join('; '),
    official_url: t.official_url,
    github_url: t.github_url || '',
    operating_systems: t.operating_systems.join('; '),
    execution_environments: t.execution_environments.join('; '),
    installation_required: t.installation_required ? 'true' : 'false',
    installation_requirements: t.installation_requirements,
    pricing: t.pricing,
    free_access: t.free_access ? 'true' : 'false',
    licence: t.licence,
    api_availability: t.api_availability,
    api_details: t.api_details,
    input_types: t.input_types.join('; '),
    output_types: t.output_types.join('; '),
    maintenance_status: t.maintenance_status,
    last_verified_date: t.last_verified_date || '',
    source_references: t.source_references.map((s) => s.url).join('; '),
  }));

  return serializeCsv(headers, rows);
}
