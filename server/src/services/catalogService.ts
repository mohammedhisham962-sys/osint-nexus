import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type {
  CategoryRecord,
  ExecutionIntegrationRecord,
  MaintenanceStatus,
  PricingType,
  SourceReference,
  ToolInputPayload,
  ToolRecord,
  UrlVerificationStatus,
} from '../types.ts';
import {
  normalizeStringArray,
  normalizeUrl,
  safeJsonParse,
  toSlug,
} from '../utils/slug.ts';
import {
  buildExecutionBlueprints,
  syncExecutionIntegrations,
} from './executionBlueprintService.ts';

const VALID_PRICING = new Set<PricingType>([
  'Free',
  'Open Source',
  'Free & Open Source',
  'Freemium',
  'Paid',
]);

const VALID_STATUS = new Set<MaintenanceStatus>([
  'Active',
  'Limited',
  'Discontinued',
  'Unverified',
]);

export function resolveCategory(db: DatabaseSync, identifier: string): CategoryRecord | null {
  const trimmed = identifier.trim();
  if (!trimmed) return null;
  const slugCandidate = toSlug(trimmed);
  const numCandidate = Number.isInteger(Number(trimmed)) ? Number(trimmed) : -1;

  const row = db
    .prepare(
      `SELECT * FROM categories
       WHERE id = ? OR slug = ? OR lower(name) = lower(?) OR category_number = ?
       LIMIT 1`
    )
    .get(trimmed, slugCandidate, trimmed, numCandidate) as Record<string, unknown> | undefined;

  if (!row) return null;
  return {
    id: String(row.id),
    category_number: Number(row.category_number),
    name: String(row.name),
    slug: String(row.slug),
    group_name: String(row.group_name),
    description: String(row.description),
    icon: String(row.icon),
    subcategories: safeJsonParse<string[]>(String(row.subcategories_json), []),
  };
}

export function listCategoriesWithCounts(db: DatabaseSync): CategoryRecord[] {
  const rows = db
    .prepare(
      `SELECT
        c.*,
        (SELECT COUNT(*) FROM tools t WHERE t.main_category_id = c.id) AS primary_tool_count,
        (SELECT COUNT(DISTINCT tc.tool_id) FROM tool_categories tc WHERE tc.category_id = c.id) AS total_tool_count
       FROM categories c
       ORDER BY c.category_number ASC`
    )
    .all() as Record<string, unknown>[];

  return rows.map((r) => ({
    id: String(r.id),
    category_number: Number(r.category_number),
    name: String(r.name),
    slug: String(r.slug),
    group_name: String(r.group_name),
    description: String(r.description),
    icon: String(r.icon),
    subcategories: safeJsonParse<string[]>(String(r.subcategories_json), []),
    primary_tool_count: Number(r.primary_tool_count ?? 0),
    total_tool_count: Number(r.total_tool_count ?? 0),
  }));
}

function hydrateTools(db: DatabaseSync, rows: Record<string, unknown>[]): ToolRecord[] {
  if (rows.length === 0) return [];
  const toolIds = rows.map((r) => String(r.id));
  const placeholders = toolIds.map(() => '?').join(',');

  const catMappings = db
    .prepare(
      `SELECT tc.tool_id, tc.is_primary, c.id, c.category_number, c.name, c.slug
       FROM tool_categories tc
       JOIN categories c ON c.id = tc.category_id
       WHERE tc.tool_id IN (${placeholders})
       ORDER BY tc.is_primary DESC, c.category_number ASC`
    )
    .all(...toolIds) as Record<string, unknown>[];

  const categoriesByTool = new Map<string, ToolRecord['categories']>();
  for (const m of catMappings) {
    const tid = String(m.tool_id);
    if (!categoriesByTool.has(tid)) categoriesByTool.set(tid, []);
    categoriesByTool.get(tid)!.push({
      id: String(m.id),
      category_number: Number(m.category_number),
      name: String(m.name),
      slug: String(m.slug),
      is_primary: Number(m.is_primary) === 1,
    });
  }

  return rows.map((r) => {
    const tid = String(r.id);
    const cats = categoriesByTool.get(tid) || [];
    const primaryCat = cats.find((c) => c.is_primary) || cats[0];
    return {
      id: tid,
      name: String(r.name),
      slug: String(r.slug),
      description: String(r.description),
      main_category_id: String(r.main_category_id),
      main_category_name: primaryCat?.name || String(r.main_category_name || ''),
      main_category_slug: primaryCat?.slug || String(r.main_category_slug || ''),
      main_category_number: primaryCat?.category_number ?? Number(r.main_category_number || 0),
      main_category_icon: r.main_category_icon ? String(r.main_category_icon) : undefined,
      categories: cats,
      subcategories: safeJsonParse<string[]>(String(r.subcategories_json), []),
      official_url: String(r.official_url),
      github_url: r.github_url ? String(r.github_url) : null,
      logo_url: r.logo_url ? String(r.logo_url) : null,
      operating_systems: safeJsonParse<string[]>(String(r.operating_systems_json), []),
      execution_environments: safeJsonParse<string[]>(String(r.execution_environments_json), []),
      installation_required: Number(r.installation_required) === 1,
      installation_requirements: String(r.installation_requirements || ''),
      pricing: String(r.pricing) as PricingType,
      free_access: Number(r.free_access) === 1,
      licence: String(r.licence || 'Unverified'),
      api_availability: String(r.api_availability || 'Unverified'),
      api_details: String(r.api_details || ''),
      input_types: safeJsonParse<string[]>(String(r.input_types_json), []),
      output_types: safeJsonParse<string[]>(String(r.output_types_json), []),
      maintenance_status: String(r.maintenance_status) as MaintenanceStatus,
      last_verified_date: r.last_verified_date ? String(r.last_verified_date) : null,
      source_references: safeJsonParse<SourceReference[]>(String(r.source_references_json), []),
      url_verification_status: String(r.url_verification_status || 'unverified') as UrlVerificationStatus,
      verification_notes: String(r.verification_notes || ''),
      tested_in_runtime: Number(r.tested_in_runtime) === 1,
      integration_modes: safeJsonParse<Record<string, unknown>>(String(r.integration_modes_json), {}),
      is_popular: Number(r.is_popular) === 1,
      popularity_score: Number(r.popularity_score || 0),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    };
  });
}

export interface ToolQueryOptions {
  q?: string;
  category?: string;
  subcategory?: string;
  os?: string;
  pricing?: string;
  licence?: string;
  execution?: string;
  status?: string;
  api?: string;
  tab?: 'all' | 'popular' | 'recent' | 'verified' | 'bookmarks';
  bookmarkedIds?: string[];
  sort?: 'alpha_asc' | 'alpha_desc' | 'recent_added' | 'popular' | 'recent_verified';
  page?: number;
  limit?: number;
}

export function queryTools(db: DatabaseSync, options: ToolQueryOptions) {
  const rows = db
    .prepare(
      `SELECT t.*, c.name AS main_category_name, c.slug AS main_category_slug, c.category_number AS main_category_number, c.icon AS main_category_icon
       FROM tools t
       JOIN categories c ON c.id = t.main_category_id`
    )
    .all() as Record<string, unknown>[];

  let tools = hydrateTools(db, rows);

  if (options.q && options.q.trim()) {
    const terms = options.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    tools = tools.filter((tool) => {
      const haystack = [
        tool.name,
        tool.slug,
        tool.description,
        tool.main_category_name,
        ...tool.categories.map((c) => c.name),
        ...tool.subcategories,
        ...tool.operating_systems,
        ...tool.execution_environments,
        ...tool.input_types,
        ...tool.output_types,
        tool.licence,
        tool.pricing,
        tool.api_availability,
        tool.official_url,
        tool.github_url || '',
      ]
        .join(' ')
        .toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }

  if (options.category && options.category !== 'all') {
    const catLower = options.category.trim().toLowerCase();
    tools = tools.filter((tool) =>
      tool.categories.some(
        (c) =>
          c.id.toLowerCase() === catLower ||
          c.slug.toLowerCase() === catLower ||
          c.name.toLowerCase() === catLower ||
          String(c.category_number) === catLower
      )
    );
  }

  if (options.subcategory && options.subcategory !== 'all') {
    const subLower = options.subcategory.trim().toLowerCase();
    tools = tools.filter((tool) =>
      tool.subcategories.some((s) => s.toLowerCase() === subLower)
    );
  }

  if (options.os && options.os !== 'all') {
    const osLower = options.os.trim().toLowerCase();
    tools = tools.filter((tool) =>
      tool.operating_systems.some((o) => o.toLowerCase() === osLower)
    );
  }

  if (options.pricing && options.pricing !== 'all') {
    const priceLower = options.pricing.trim().toLowerCase();
    tools = tools.filter((tool) => tool.pricing.toLowerCase() === priceLower);
  }

  if (options.licence && options.licence !== 'all') {
    const licLower = options.licence.trim().toLowerCase();
    tools = tools.filter((tool) => tool.licence.toLowerCase() === licLower);
  }

  if (options.execution && options.execution !== 'all') {
    const execLower = options.execution.trim().toLowerCase();
    tools = tools.filter((tool) =>
      tool.execution_environments.some((e) => e.toLowerCase() === execLower)
    );
  }

  if (options.status && options.status !== 'all') {
    const statusLower = options.status.trim().toLowerCase();
    tools = tools.filter((tool) => tool.maintenance_status.toLowerCase() === statusLower);
  }

  if (options.api && options.api !== 'all') {
    const apiLower = options.api.trim().toLowerCase();
    tools = tools.filter((tool) => tool.api_availability.toLowerCase().includes(apiLower));
  }

  if (options.tab === 'popular') {
    tools = tools.filter((tool) => tool.is_popular || tool.popularity_score >= 70);
  } else if (options.tab === 'bookmarks') {
    const bset = new Set(options.bookmarkedIds || []);
    tools = tools.filter((tool) => bset.has(tool.id) || bset.has(tool.slug));
  }

  const sortMode =
    options.sort ||
    (options.tab === 'popular'
      ? 'popular'
      : options.tab === 'recent'
        ? 'recent_added'
        : options.tab === 'verified'
          ? 'recent_verified'
          : 'alpha_asc');

  tools.sort((a, b) => {
    switch (sortMode) {
      case 'alpha_desc':
        return b.name.localeCompare(a.name, undefined, { sensitivity: 'base' });
      case 'popular':
        return (
          b.popularity_score - a.popularity_score ||
          Number(b.is_popular) - Number(a.is_popular) ||
          a.name.localeCompare(b.name)
        );
      case 'recent_added':
        return b.created_at.localeCompare(a.created_at) || a.name.localeCompare(b.name);
      case 'recent_verified':
        return (
          (b.last_verified_date || '').localeCompare(a.last_verified_date || '') ||
          a.name.localeCompare(b.name)
        );
      case 'alpha_asc':
      default:
        return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    }
  });

  const total = tools.length;
  const page = Math.max(1, Number(options.page || 1));
  const limit = Math.min(500, Math.max(1, Number(options.limit || 48)));
  const offset = (page - 1) * limit;
  const items = tools.slice(offset, offset + limit);

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export function getFilterFacets(db: DatabaseSync) {
  const rows = db
    .prepare(
      `SELECT operating_systems_json, execution_environments_json, pricing, licence, maintenance_status, api_availability
       FROM tools`
    )
    .all() as Record<string, unknown>[];

  const osSet = new Set<string>();
  const execSet = new Set<string>();
  const pricingSet = new Set<string>();
  const licenceSet = new Set<string>();
  const statusSet = new Set<string>();
  const apiSet = new Set<string>();

  for (const r of rows) {
    safeJsonParse<string[]>(String(r.operating_systems_json), []).forEach((v) => osSet.add(v));
    safeJsonParse<string[]>(String(r.execution_environments_json), []).forEach((v) => execSet.add(v));
    if (r.pricing) pricingSet.add(String(r.pricing));
    if (r.licence) licenceSet.add(String(r.licence));
    if (r.maintenance_status) statusSet.add(String(r.maintenance_status));
    if (r.api_availability) apiSet.add(String(r.api_availability));
  }

  return {
    operating_systems: Array.from(osSet).sort(),
    execution_environments: Array.from(execSet).sort(),
    pricing: Array.from(pricingSet).sort(),
    licences: Array.from(licenceSet).sort(),
    statuses: Array.from(statusSet).sort(),
    api_availabilities: Array.from(apiSet).sort(),
  };
}

export function getToolBySlugOrId(db: DatabaseSync, slugOrId: string): ToolRecord | null {
  const row = db
    .prepare(
      `SELECT t.*, c.name AS main_category_name, c.slug AS main_category_slug, c.category_number AS main_category_number, c.icon AS main_category_icon
       FROM tools t
       JOIN categories c ON c.id = t.main_category_id
       WHERE t.slug = ? OR t.id = ?
       LIMIT 1`
    )
    .get(slugOrId, slugOrId) as Record<string, unknown> | undefined;

  if (!row) return null;
  const [tool] = hydrateTools(db, [row]);

  const integrations = db
    .prepare('SELECT * FROM execution_integrations WHERE tool_id = ? ORDER BY integration_type ASC')
    .all(tool.id) as Record<string, unknown>[];

  tool.integrations = integrations.map((i) => ({
    id: String(i.id),
    tool_id: String(i.tool_id),
    integration_type: String(i.integration_type) as ExecutionIntegrationRecord['integration_type'],
    status: String(i.status) as ExecutionIntegrationRecord['status'],
    requires_authorization: Number(i.requires_authorization) === 1,
    endpoint_or_command: String(i.endpoint_or_command || ''),
    notes: String(i.notes || ''),
    updated_at: String(i.updated_at),
  }));

  return tool;
}

function normalizeSourceRefs(refs: unknown, fallbackUrl: string): SourceReference[] {
  if (!Array.isArray(refs)) {
    return fallbackUrl ? [{ label: 'Official Source', url: fallbackUrl }] : [];
  }
  const result: SourceReference[] = [];
  for (const item of refs) {
    if (typeof item === 'string' && item.trim()) {
      result.push({ label: 'Reference', url: item.trim() });
    } else if (item && typeof item === 'object' && 'url' in item) {
      const obj = item as SourceReference;
      if (obj.url && String(obj.url).trim()) {
        result.push({
          label: obj.label ? String(obj.label) : 'Reference',
          url: String(obj.url).trim(),
          checked_at: obj.checked_at,
          http_status: obj.http_status ?? null,
        });
      }
    }
  }
  return result;
}

function validateUrlString(url: string, fieldName: string): string {
  const trimmed = url.trim();
  if (!trimmed) throw new Error(`${fieldName} is required.`);
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`${fieldName} must be a valid URL starting with https:// or http://.`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`${fieldName} must use http or https protocol.`);
  }
  return parsed.toString();
}

function validateLogoUrlString(url: string): string {
  const trimmed = url.trim();
  if (trimmed.startsWith('/logos/') && !trimmed.includes('..')) {
    return trimmed;
  }
  return validateUrlString(trimmed, 'Logo URL');
}

export function findMatchingDuplicate(
  db: DatabaseSync,
  candidate: { name?: string; slug?: string; official_url?: string; github_url?: string | null },
  excludeId?: string
): { id: string; name: string; slug: string; reason: string } | null {
  const all = db
    .prepare('SELECT id, name, slug, official_url, github_url FROM tools')
    .all() as Record<string, unknown>[];

  const targetSlug = candidate.slug ? toSlug(candidate.slug) : candidate.name ? toSlug(candidate.name) : '';
  const targetName = candidate.name ? candidate.name.trim().toLowerCase() : '';
  const targetOfficial = normalizeUrl(candidate.official_url);
  const targetGithub = normalizeUrl(candidate.github_url);

  for (const row of all) {
    const id = String(row.id);
    if (excludeId && id === excludeId) continue;

    if (targetSlug && String(row.slug).toLowerCase() === targetSlug) {
      return { id, name: String(row.name), slug: String(row.slug), reason: 'Duplicate slug' };
    }
    if (targetName && String(row.name).trim().toLowerCase() === targetName) {
      return { id, name: String(row.name), slug: String(row.slug), reason: 'Duplicate tool name' };
    }
    if (targetOfficial && normalizeUrl(String(row.official_url)) === targetOfficial) {
      return { id, name: String(row.name), slug: String(row.slug), reason: 'Duplicate official URL' };
    }
    if (targetGithub && row.github_url && normalizeUrl(String(row.github_url)) === targetGithub) {
      return { id, name: String(row.name), slug: String(row.slug), reason: 'Duplicate GitHub URL' };
    }
  }
  return null;
}

export function createTool(db: DatabaseSync, payload: ToolInputPayload): ToolRecord {
  if (!payload.name || !payload.name.trim()) throw new Error('Tool name is required.');
  if (!payload.description || !payload.description.trim()) {
    throw new Error('Tool description is required.');
  }

  const officialUrl = validateUrlString(payload.official_url, 'Official URL');
  const githubUrl = payload.github_url ? validateUrlString(payload.github_url, 'GitHub URL') : null;
  const logoUrl = payload.logo_url ? validateLogoUrlString(payload.logo_url) : null;

  const mainCat = resolveCategory(db, payload.main_category);
  if (!mainCat) {
    throw new Error(`Main category "${payload.main_category}" does not match any of the 44 OSINT categories.`);
  }

  const pricing = VALID_PRICING.has(payload.pricing) ? payload.pricing : 'Free';
  const status: MaintenanceStatus =
    payload.maintenance_status && VALID_STATUS.has(payload.maintenance_status)
      ? payload.maintenance_status
      : 'Unverified';

  const slug = toSlug(payload.slug || payload.name);
  const dup = findMatchingDuplicate(db, {
    name: payload.name,
    slug,
    official_url: officialUrl,
    github_url: githubUrl,
  });
  if (dup) {
    throw new Error(`Duplicate detected (${dup.reason}): existing tool "${dup.name}" (${dup.slug}).`);
  }

  const additionalCats = (payload.additional_categories || [])
    .map((c) => resolveCategory(db, c))
    .filter((c): c is CategoryRecord => Boolean(c));

  const subcategories = normalizeStringArray(payload.subcategories);
  const operatingSystems = normalizeStringArray(payload.operating_systems);
  const executionEnvs = normalizeStringArray(payload.execution_environments);
  const inputTypes = normalizeStringArray(payload.input_types);
  const outputTypes = normalizeStringArray(payload.output_types);
  const sourceRefs = normalizeSourceRefs(payload.source_references, officialUrl);

  const now = new Date().toISOString();
  const id = `tool_${crypto.randomUUID()}`;
  const freeAccess =
    payload.free_access !== undefined
      ? payload.free_access
      : pricing !== 'Paid';

  const insertTx = () => {
    db.prepare(
      `INSERT INTO tools (
        id, name, slug, description, main_category_id, subcategories_json,
        official_url, github_url, logo_url, operating_systems_json, execution_environments_json,
        installation_required, installation_requirements, pricing, free_access, licence,
        api_availability, api_details, input_types_json, output_types_json,
        maintenance_status, last_verified_date, source_references_json,
        url_verification_status, verification_notes, tested_in_runtime,
        integration_modes_json, is_popular, popularity_score, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      payload.name.trim(),
      slug,
      payload.description.trim(),
      mainCat.id,
      JSON.stringify(subcategories),
      officialUrl,
      githubUrl,
      logoUrl,
      JSON.stringify(operatingSystems),
      JSON.stringify(executionEnvs),
      payload.installation_required ? 1 : 0,
      String(payload.installation_requirements || '').trim(),
      pricing,
      freeAccess ? 1 : 0,
      String(payload.licence || 'Unverified').trim(),
      String(payload.api_availability || 'Unverified').trim(),
      String(payload.api_details || '').trim(),
      JSON.stringify(inputTypes),
      JSON.stringify(outputTypes),
      status,
      payload.last_verified_date || null,
      JSON.stringify(sourceRefs),
      payload.url_verification_status || 'unverified',
      String(payload.verification_notes || '').trim(),
      payload.tested_in_runtime ? 1 : 0,
      JSON.stringify(payload.integration_modes || {}),
      payload.is_popular ? 1 : 0,
      Number(payload.popularity_score || (payload.is_popular ? 80 : 50)),
      now,
      now
    );

    const catInsert = db.prepare(
      'INSERT OR IGNORE INTO tool_categories (tool_id, category_id, is_primary) VALUES (?, ?, ?)'
    );
    catInsert.run(id, mainCat.id, 1);
    for (const extra of additionalCats) {
      if (extra.id !== mainCat.id) {
        catInsert.run(id, extra.id, 0);
      }
    }

    const blueprints = buildExecutionBlueprints({
      slug,
      name: payload.name.trim(),
      official_url: officialUrl,
      github_url: githubUrl,
      execution_environments: executionEnvs,
      api_availability: String(payload.api_availability || 'Unverified'),
      api_details: String(payload.api_details || ''),
      main_category_slug: mainCat.slug,
      integration_modes: payload.integration_modes || {},
    });
    syncExecutionIntegrations(db, id, blueprints);
  };

  db.exec('BEGIN');
  try {
    insertTx();
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return getToolBySlugOrId(db, id)!;
}

export function updateTool(db: DatabaseSync, idOrSlug: string, payload: Partial<ToolInputPayload>): ToolRecord {
  const existing = getToolBySlugOrId(db, idOrSlug);
  if (!existing) throw new Error('Tool not found.');

  const name = payload.name !== undefined ? payload.name.trim() : existing.name;
  if (!name) throw new Error('Tool name cannot be empty.');

  const slug = payload.slug !== undefined ? toSlug(payload.slug) : existing.slug;
  const officialUrl =
    payload.official_url !== undefined
      ? validateUrlString(payload.official_url, 'Official URL')
      : existing.official_url;
  const githubUrl =
    payload.github_url !== undefined
      ? payload.github_url
        ? validateUrlString(payload.github_url, 'GitHub URL')
        : null
      : existing.github_url;
  const logoUrl =
    payload.logo_url !== undefined
      ? payload.logo_url
        ? validateLogoUrlString(payload.logo_url)
        : null
      : existing.logo_url;

  const dup = findMatchingDuplicate(
    db,
    { name, slug, official_url: officialUrl, github_url: githubUrl },
    existing.id
  );
  if (dup) {
    throw new Error(`Update conflicts with existing tool "${dup.name}" (${dup.reason}).`);
  }

  let mainCat = existing.main_category_id;
  let mainCatSlug = existing.main_category_slug;
  if (payload.main_category !== undefined) {
    const resolved = resolveCategory(db, payload.main_category);
    if (!resolved) throw new Error(`Invalid main category: ${payload.main_category}`);
    mainCat = resolved.id;
    mainCatSlug = resolved.slug;
  }

  const pricing =
    payload.pricing !== undefined && VALID_PRICING.has(payload.pricing)
      ? payload.pricing
      : existing.pricing;
  const status =
    payload.maintenance_status !== undefined && VALID_STATUS.has(payload.maintenance_status)
      ? payload.maintenance_status
      : existing.maintenance_status;

  const subcategories =
    payload.subcategories !== undefined
      ? normalizeStringArray(payload.subcategories)
      : existing.subcategories;
  const operatingSystems =
    payload.operating_systems !== undefined
      ? normalizeStringArray(payload.operating_systems)
      : existing.operating_systems;
  const executionEnvs =
    payload.execution_environments !== undefined
      ? normalizeStringArray(payload.execution_environments)
      : existing.execution_environments;
  const inputTypes =
    payload.input_types !== undefined ? normalizeStringArray(payload.input_types) : existing.input_types;
  const outputTypes =
    payload.output_types !== undefined
      ? normalizeStringArray(payload.output_types)
      : existing.output_types;
  const sourceRefs =
    payload.source_references !== undefined
      ? normalizeSourceRefs(payload.source_references, officialUrl)
      : existing.source_references;

  const additionalCats =
    payload.additional_categories !== undefined
      ? payload.additional_categories
          .map((c) => resolveCategory(db, c))
          .filter((c): c is CategoryRecord => Boolean(c))
      : existing.categories
          .filter((c) => !c.is_primary)
          .map((c) => resolveCategory(db, c.id)!)
          .filter(Boolean);

  const apiAvail =
    payload.api_availability !== undefined ? payload.api_availability : existing.api_availability;
  const apiDetails = payload.api_details !== undefined ? payload.api_details : existing.api_details;
  const integrationModes =
    payload.integration_modes !== undefined ? payload.integration_modes : existing.integration_modes;

  const now = new Date().toISOString();

  db.exec('BEGIN');
  try {
    db.prepare(
      `UPDATE tools SET
        name = ?, slug = ?, description = ?, main_category_id = ?, subcategories_json = ?,
        official_url = ?, github_url = ?, logo_url = ?, operating_systems_json = ?,
        execution_environments_json = ?, installation_required = ?, installation_requirements = ?,
        pricing = ?, free_access = ?, licence = ?, api_availability = ?, api_details = ?,
        input_types_json = ?, output_types_json = ?, maintenance_status = ?,
        last_verified_date = ?, source_references_json = ?, url_verification_status = ?,
        verification_notes = ?, tested_in_runtime = ?, integration_modes_json = ?,
        is_popular = ?, popularity_score = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      name,
      slug,
      payload.description !== undefined ? payload.description.trim() : existing.description,
      mainCat,
      JSON.stringify(subcategories),
      officialUrl,
      githubUrl,
      logoUrl,
      JSON.stringify(operatingSystems),
      JSON.stringify(executionEnvs),
      payload.installation_required !== undefined
        ? payload.installation_required
          ? 1
          : 0
        : existing.installation_required
          ? 1
          : 0,
      payload.installation_requirements !== undefined
        ? payload.installation_requirements.trim()
        : existing.installation_requirements,
      pricing,
      payload.free_access !== undefined
        ? payload.free_access
          ? 1
          : 0
        : existing.free_access
          ? 1
          : 0,
      payload.licence !== undefined ? payload.licence.trim() : existing.licence,
      apiAvail,
      apiDetails,
      JSON.stringify(inputTypes),
      JSON.stringify(outputTypes),
      status,
      payload.last_verified_date !== undefined ? payload.last_verified_date : existing.last_verified_date,
      JSON.stringify(sourceRefs),
      payload.url_verification_status !== undefined
        ? payload.url_verification_status
        : existing.url_verification_status,
      payload.verification_notes !== undefined
        ? payload.verification_notes.trim()
        : existing.verification_notes,
      payload.tested_in_runtime !== undefined
        ? payload.tested_in_runtime
          ? 1
          : 0
        : existing.tested_in_runtime
          ? 1
          : 0,
      JSON.stringify(integrationModes),
      payload.is_popular !== undefined ? (payload.is_popular ? 1 : 0) : existing.is_popular ? 1 : 0,
      payload.popularity_score !== undefined
        ? Number(payload.popularity_score)
        : existing.popularity_score,
      now,
      existing.id
    );

    db.prepare('DELETE FROM tool_categories WHERE tool_id = ?').run(existing.id);
    const catInsert = db.prepare(
      'INSERT OR IGNORE INTO tool_categories (tool_id, category_id, is_primary) VALUES (?, ?, ?)'
    );
    catInsert.run(existing.id, mainCat, 1);
    for (const extra of additionalCats) {
      if (extra.id !== mainCat) {
        catInsert.run(existing.id, extra.id, 0);
      }
    }

    const blueprints = buildExecutionBlueprints({
      slug,
      name,
      official_url: officialUrl,
      github_url: githubUrl,
      execution_environments: executionEnvs,
      api_availability: apiAvail,
      api_details: apiDetails,
      main_category_slug: mainCatSlug,
      integration_modes: integrationModes,
    });
    syncExecutionIntegrations(db, existing.id, blueprints);

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return getToolBySlugOrId(db, existing.id)!;
}

export function deleteTool(db: DatabaseSync, idOrSlug: string): boolean {
  const existing = getToolBySlugOrId(db, idOrSlug);
  if (!existing) return false;
  const info = db.prepare('DELETE FROM tools WHERE id = ?').run(existing.id);
  return info.changes > 0;
}

export function findPotentialDuplicates(db: DatabaseSync) {
  const rows = db
    .prepare(
      `SELECT id, name, slug, official_url, github_url, main_category_id, maintenance_status
       FROM tools ORDER BY name ASC`
    )
    .all() as Record<string, unknown>[];

  const byUrl = new Map<string, Record<string, unknown>[]>();
  const byName = new Map<string, Record<string, unknown>[]>();
  const byGithub = new Map<string, Record<string, unknown>[]>();

  for (const r of rows) {
    const nName = String(r.name).trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    const nOfficial = normalizeUrl(String(r.official_url));
    const nGithub = normalizeUrl(r.github_url ? String(r.github_url) : '');

    if (!byName.has(nName)) byName.set(nName, []);
    byName.get(nName)!.push(r);

    if (nOfficial) {
      if (!byUrl.has(nOfficial)) byUrl.set(nOfficial, []);
      byUrl.get(nOfficial)!.push(r);
    }
    if (nGithub) {
      if (!byGithub.has(nGithub)) byGithub.set(nGithub, []);
      byGithub.get(nGithub)!.push(r);
    }
  }

  const groups: { reason: string; key: string; tools: Record<string, unknown>[] }[] = [];
  for (const [k, list] of byName) {
    if (list.length > 1) groups.push({ reason: 'Similar Name', key: k, tools: list });
  }
  for (const [k, list] of byUrl) {
    if (list.length > 1) groups.push({ reason: 'Shared Official URL', key: k, tools: list });
  }
  for (const [k, list] of byGithub) {
    if (list.length > 1) groups.push({ reason: 'Shared GitHub URL', key: k, tools: list });
  }
  return groups;
}

export async function verifyToolUrlsLive(
  db: DatabaseSync,
  idOrSlug: string,
  checkedBy = 'admin'
): Promise<{
  tool: ToolRecord;
  checks: { target: string; url: string; http_status: number | null; status: UrlVerificationStatus; notes: string }[];
}> {
  const existing = getToolBySlugOrId(db, idOrSlug);
  if (!existing) throw new Error('Tool not found.');

  const targets: { target: string; url: string }[] = [{ target: 'official_url', url: existing.official_url }];
  if (existing.github_url && existing.github_url !== existing.official_url) {
    targets.push({ target: 'github_url', url: existing.github_url });
  }

  const checks: {
    target: string;
    url: string;
    http_status: number | null;
    status: UrlVerificationStatus;
    notes: string;
  }[] = [];

  for (const item of targets) {
    let httpStatus: number | null = null;
    let status: UrlVerificationStatus = 'unverified';
    let notes = '';
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      let resp = await fetch(item.url, {
        method: 'HEAD',
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Zyvera-OSINT-Nexus-Verifier/1.0 (+https://github.com/zyvera)',
        },
      });
      if (
        resp.status === 400 ||
        resp.status === 404 ||
        resp.status === 405 ||
        resp.status === 406 ||
        resp.status === 501
      ) {
        resp = await fetch(item.url, {
          method: 'GET',
          redirect: 'follow',
          signal: controller.signal,
          headers: {
            'User-Agent': 'Zyvera-OSINT-Nexus-Verifier/1.0 (+https://github.com/zyvera)',
          },
        });
      }
      clearTimeout(timer);
      httpStatus = resp.status;
      if (resp.status >= 200 && resp.status < 300) {
        status = resp.redirected ? 'redirected' : 'verified';
        notes = resp.redirected ? `HTTP ${resp.status} (redirected to ${resp.url})` : `HTTP ${resp.status} OK`;
      } else if (resp.status === 403 || resp.status === 429 || resp.status === 503) {
        status = 'challenge_blocked';
        notes = `HTTP ${resp.status} (WAF/rate-limit/bot-protection; not bypassed)`;
      } else {
        status = 'unreachable';
        notes = `HTTP ${resp.status}`;
      }
    } catch (err) {
      status = 'unreachable';
      notes = err instanceof Error ? err.message : 'Network error';
    }

    checks.push({
      target: item.target,
      url: item.url,
      http_status: httpStatus,
      status,
      notes,
    });

    db.prepare(
      `INSERT INTO verification_logs (id, tool_id, checked_url, http_status, status, notes, checked_by, checked_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      `vlog_${crypto.randomUUID()}`,
      existing.id,
      item.url,
      httpStatus,
      status,
      notes,
      checkedBy,
      new Date().toISOString()
    );
  }

  const primaryCheck = checks[0];
  const today = new Date().toISOString().slice(0, 10);
  const summaryNote = checks.map((c) => `${c.target}: ${c.notes}`).join(' | ');

  db.prepare(
    `UPDATE tools
     SET url_verification_status = ?, last_verified_date = ?, verification_notes = ?, updated_at = ?
     WHERE id = ?`
  ).run(primaryCheck.status, today, summaryNote, new Date().toISOString(), existing.id);

  return {
    tool: getToolBySlugOrId(db, existing.id)!,
    checks,
  };
}

export function getCatalogReport(db: DatabaseSync) {
  const categories = listCategoriesWithCounts(db);
  const allRows = db
    .prepare(
      `SELECT id, name, slug, official_url, github_url, licence, pricing, api_availability,
              maintenance_status, url_verification_status, last_verified_date,
              operating_systems_json, input_types_json, output_types_json, tested_in_runtime
       FROM tools ORDER BY name ASC`
    )
    .all() as Record<string, unknown>[];

  const countBy = (key: string) => {
    const map: Record<string, number> = {};
    for (const r of allRows) {
      const val = String(r[key] ?? 'Unverified');
      map[val] = (map[val] || 0) + 1;
    }
    return map;
  };

  const missingInfo: { id: string; name: string; slug: string; missing_fields: string[] }[] = [];
  const unverifiedUrls: { id: string; name: string; slug: string; official_url: string; status: string }[] = [];
  const discontinuedTools: { id: string; name: string; slug: string; official_url: string }[] = [];

  for (const r of allRows) {
    const missing: string[] = [];
    const os = safeJsonParse<string[]>(String(r.operating_systems_json), []);
    const inputs = safeJsonParse<string[]>(String(r.input_types_json), []);
    const outputs = safeJsonParse<string[]>(String(r.output_types_json), []);
    if (os.length === 0) missing.push('operating_systems');
    if (inputs.length === 0) missing.push('input_types');
    if (outputs.length === 0) missing.push('output_types');
    if (!r.licence || String(r.licence) === 'Unverified') missing.push('licence');
    if (!r.last_verified_date) missing.push('last_verified_date');
    if (missing.length > 0) {
      missingInfo.push({
        id: String(r.id),
        name: String(r.name),
        slug: String(r.slug),
        missing_fields: missing,
      });
    }

    const uStatus = String(r.url_verification_status || 'unverified');
    if (uStatus !== 'verified' && uStatus !== 'redirected') {
      unverifiedUrls.push({
        id: String(r.id),
        name: String(r.name),
        slug: String(r.slug),
        official_url: String(r.official_url),
        status: uStatus,
      });
    }

    if (String(r.maintenance_status) === 'Discontinued') {
      discontinuedTools.push({
        id: String(r.id),
        name: String(r.name),
        slug: String(r.slug),
        official_url: String(r.official_url),
      });
    }
  }

  return {
    total_tools: allRows.length,
    total_categories: categories.length,
    categories_with_zero_tools: categories.filter((c) => (c.total_tool_count ?? 0) === 0).length,
    pricing_breakdown: countBy('pricing'),
    maintenance_status_breakdown: countBy('maintenance_status'),
    url_verification_breakdown: countBy('url_verification_status'),
    verified_url_count: allRows.filter((r) =>
      ['verified', 'redirected'].includes(String(r.url_verification_status))
    ).length,
    unverified_or_blocked_url_count: unverifiedUrls.length,
    runtime_tested_count: allRows.filter((r) => Number(r.tested_in_runtime) === 1).length,
    missing_information_count: missingInfo.length,
    missing_information: missingInfo,
    unverified_urls: unverifiedUrls,
    discontinued_tools: discontinuedTools,
    category_distribution: categories.map((c) => ({
      category_number: c.category_number,
      name: c.name,
      slug: c.slug,
      primary_tool_count: c.primary_tool_count ?? 0,
      total_tool_count: c.total_tool_count ?? 0,
    })),
  };
}
