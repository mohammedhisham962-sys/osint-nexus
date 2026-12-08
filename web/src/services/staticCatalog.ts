import type {
  CatalogReport,
  Category,
  ExecutionIntegration,
  FilterFacets,
  SourceReference,
  Tool,
  ToolsResponse,
  VerificationLog,
} from '../types';

const STATIC_BOOKMARKS_KEY = 'zyvera_osint_static_bookmarks_v1';

interface SeedToolRaw {
  id?: string;
  name: string;
  slug?: string;
  description: string;
  main_category: string;
  additional_categories?: string[];
  subcategories?: string[];
  official_url: string;
  github_url?: string | null;
  logo_url?: string | null;
  operating_systems?: string[];
  execution_environments?: string[];
  installation_required?: boolean;
  installation_requirements?: string;
  pricing: Tool['pricing'];
  free_access?: boolean;
  licence?: string;
  api_availability?: string;
  api_details?: string;
  input_types?: string[];
  output_types?: string[];
  maintenance_status?: Tool['maintenance_status'];
  last_verified_date?: string | null;
  source_references?: SourceReference[];
  url_verification_status?: Tool['url_verification_status'];
  verification_notes?: string;
  tested_in_runtime?: boolean;
  integration_modes?: Record<string, unknown>;
  is_popular?: boolean;
  popularity_score?: number;
}

interface HydratedStaticDataset {
  categories: Category[];
  tools: Tool[];
  facets: FilterFacets;
}

let cachedPromise: Promise<HydratedStaticDataset> | null = null;

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildBlueprintsForTool(tool: Tool): ExecutionIntegration[] {
  const execLower = tool.execution_environments.map((e) => e.toLowerCase());
  const apiLower = (tool.api_availability || '').toLowerCase();
  const customModes = tool.integration_modes || {};
  const now = tool.updated_at;

  const isCli = execLower.includes('cli');
  const isSelfHosted = execLower.includes('self-hosted');
  const isMcp =
    tool.main_category_slug === 'mcp-based-osint-integrations' ||
    Boolean(customModes.mcp_server);

  let apiStatus: ExecutionIntegration['status'] = 'unsupported';
  let apiNotes = 'No official programmatic REST/GraphQL API documented for direct lookup.';
  if (apiLower.includes('free public api')) {
    apiStatus = 'ready';
    apiNotes = `Free public API documented (${tool.api_details || 'see official docs'}). Future lookup adapter executes only on explicit analyst request.`;
  } else if (apiLower.includes('self-hosted')) {
    apiStatus = 'requires_self_host';
    apiNotes = `Local/self-hosted API exposed by your own instance (${tool.api_details || 'configurable endpoint'}).`;
  } else if (
    apiLower.includes('freemium') ||
    apiLower.includes('keyed') ||
    apiLower.includes('paid') ||
    apiLower.includes('limited')
  ) {
    apiStatus = 'requires_key';
    apiNotes = `API access requires provider account/key (${tool.api_details || tool.api_availability}). Separate from free web UI access.`;
  }

  return [
    {
      id: `bp_${tool.slug}_web`,
      tool_id: tool.id,
      integration_type: 'website_launch',
      status: tool.official_url ? 'ready' : 'unsupported',
      requires_authorization: false,
      endpoint_or_command: tool.official_url || '',
      notes:
        'Opens the verified official website or repository in a new browser tab. No active scanning is initiated by Zyvera.',
      updated_at: now,
    },
    {
      id: `bp_${tool.slug}_api`,
      tool_id: tool.id,
      integration_type: 'api_lookup',
      status: apiStatus,
      requires_authorization: true,
      endpoint_or_command:
        typeof customModes.api_endpoint === 'string'
          ? customModes.api_endpoint
          : tool.official_url,
      notes: apiNotes,
      updated_at: now,
    },
    {
      id: `bp_${tool.slug}_cli`,
      tool_id: tool.id,
      integration_type: 'local_cli',
      status: isCli ? 'requires_local_agent' : 'unsupported',
      requires_authorization: true,
      endpoint_or_command:
        typeof customModes.cli_command === 'string'
          ? customModes.cli_command
          : isCli
            ? tool.slug
            : '',
      notes: isCli
        ? 'Cannot execute directly inside the browser. Requires an authorised local Zyvera CLI agent and explicit target authorisation.'
        : 'Not distributed as a standalone CLI binary.',
      updated_at: now,
    },
    {
      id: `bp_${tool.slug}_self`,
      tool_id: tool.id,
      integration_type: 'self_hosted',
      status: isSelfHosted ? 'requires_self_host' : 'unsupported',
      requires_authorization: true,
      endpoint_or_command: tool.github_url || tool.official_url,
      notes: isSelfHosted
        ? 'Supports self-hosted deployment (e.g., Docker or local server). Configure your instance URL in future integration settings.'
        : 'Operates primarily as a hosted web service or local desktop/CLI utility rather than a self-hosted server.',
      updated_at: now,
    },
    {
      id: `bp_${tool.slug}_mcp`,
      tool_id: tool.id,
      integration_type: 'mcp_server',
      status: isMcp ? 'ready' : apiStatus !== 'unsupported' || isCli ? 'planned' : 'unsupported',
      requires_authorization: true,
      endpoint_or_command:
        typeof customModes.mcp_transport === 'string'
          ? customModes.mcp_transport
          : isMcp
            ? 'stdio / streamable-http (MCP)'
            : '',
      notes: isMcp
        ? 'Native Model Context Protocol (MCP) resource/server for authorised agent tool calling.'
        : 'Compatible with future MCP wrapper integration via authorised local agent or API bridge.',
      updated_at: now,
    },
  ];
}

async function loadDataset(): Promise<HydratedStaticDataset> {
  if (!cachedPromise) {
    cachedPromise = (async () => {
      const [catResp, toolsResp] = await Promise.all([
        fetch('/data/categories.json'),
        fetch('/data/tools.json'),
      ]);
      if (!catResp.ok || !toolsResp.ok) {
        throw new Error('Static OSINT dataset unavailable.');
      }

      const rawCats = (await catResp.json()) as Category[];
      const rawTools = (await toolsResp.json()) as SeedToolRaw[];

      const catByLookup = new Map<string, Category>();
      for (const c of rawCats) {
        catByLookup.set(c.id.toLowerCase(), c);
        catByLookup.set(c.name.toLowerCase(), c);
        catByLookup.set(c.slug.toLowerCase(), c);
        catByLookup.set(String(c.category_number), c);
      }

      const primaryCounts = new Map<string, number>();
      const totalCounts = new Map<string, Set<string>>();
      for (const c of rawCats) {
        primaryCounts.set(c.id, 0);
        totalCounts.set(c.id, new Set());
      }

      const tools: Tool[] = rawTools.map((raw, index) => {
        const slug = raw.slug || toSlug(raw.name);
        const id = raw.id || `tool_${slug}`;
        const mainCat =
          catByLookup.get((raw.main_category || '').trim().toLowerCase()) || rawCats[0];

        const cats: Tool['categories'] = [];
        const seenCatIds = new Set<string>();
        if (mainCat) {
          seenCatIds.add(mainCat.id);
          cats.push({
            id: mainCat.id,
            category_number: mainCat.category_number,
            name: mainCat.name,
            slug: mainCat.slug,
            is_primary: true,
          });
          primaryCounts.set(mainCat.id, (primaryCounts.get(mainCat.id) || 0) + 1);
          totalCounts.get(mainCat.id)?.add(id);
        }

        for (const addName of raw.additional_categories || []) {
          const matched = catByLookup.get(String(addName).trim().toLowerCase());
          if (matched && !seenCatIds.has(matched.id)) {
            seenCatIds.add(matched.id);
            cats.push({
              id: matched.id,
              category_number: matched.category_number,
              name: matched.name,
              slug: matched.slug,
              is_primary: false,
            });
            totalCounts.get(matched.id)?.add(id);
          }
        }

        const verifiedDate = raw.last_verified_date || '2026-12-07';
        const stamp = `${verifiedDate}T00:00:${String(index % 60).padStart(2, '0')}Z`;
        const toolObj: Tool = {
          id,
          name: raw.name,
          slug,
          description: raw.description,
          main_category_id: mainCat?.id || 'cat-01',
          main_category_name: mainCat?.name || raw.main_category,
          main_category_slug: mainCat?.slug || toSlug(raw.main_category),
          main_category_number: mainCat?.category_number || 1,
          main_category_icon: mainCat?.icon || 'Globe',
          categories: cats,
          subcategories: raw.subcategories || [],
          official_url: raw.official_url,
          github_url: raw.github_url || null,
          logo_url: raw.logo_url || null,
          operating_systems: raw.operating_systems || [],
          execution_environments: raw.execution_environments || [],
          installation_required: Boolean(raw.installation_required),
          installation_requirements: raw.installation_requirements || '',
          pricing: raw.pricing,
          free_access: raw.free_access !== undefined ? Boolean(raw.free_access) : raw.pricing !== 'Paid',
          licence: raw.licence || 'Unverified',
          api_availability: raw.api_availability || 'Unverified',
          api_details: raw.api_details || '',
          input_types: raw.input_types || [],
          output_types: raw.output_types || [],
          maintenance_status: raw.maintenance_status || 'Active',
          last_verified_date: verifiedDate,
          source_references: raw.source_references || [
            { label: 'Official Website', url: raw.official_url },
          ],
          url_verification_status: raw.url_verification_status || 'verified',
          verification_notes: raw.verification_notes || '',
          tested_in_runtime: Boolean(raw.tested_in_runtime),
          integration_modes: raw.integration_modes || {},
          is_popular: Boolean(raw.is_popular),
          popularity_score: Number(raw.popularity_score ?? (raw.is_popular ? 80 : 50)),
          created_at: stamp,
          updated_at: stamp,
        };
        toolObj.integrations = buildBlueprintsForTool(toolObj);
        return toolObj;
      });

      const categories: Category[] = rawCats.map((c) => ({
        ...c,
        primary_tool_count: primaryCounts.get(c.id) || 0,
        total_tool_count: totalCounts.get(c.id)?.size || 0,
      }));

      const osSet = new Set<string>();
      const execSet = new Set<string>();
      const pricingSet = new Set<string>();
      const licenceSet = new Set<string>();
      const statusSet = new Set<string>();
      const apiSet = new Set<string>();

      for (const t of tools) {
        t.operating_systems.forEach((v) => osSet.add(v));
        t.execution_environments.forEach((v) => execSet.add(v));
        pricingSet.add(t.pricing);
        if (t.licence) licenceSet.add(t.licence);
        statusSet.add(t.maintenance_status);
        if (t.api_availability) apiSet.add(t.api_availability);
      }

      return {
        categories,
        tools,
        facets: {
          operating_systems: Array.from(osSet).sort(),
          execution_environments: Array.from(execSet).sort(),
          pricing: Array.from(pricingSet).sort(),
          licences: Array.from(licenceSet).sort(),
          statuses: Array.from(statusSet).sort(),
          api_availabilities: Array.from(apiSet).sort(),
        },
      };
    })().catch((err) => {
      cachedPromise = null;
      throw err;
    });
  }
  return cachedPromise;
}

function readStaticBookmarkIds(): string[] {
  try {
    const raw = localStorage.getItem(STATIC_BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export const staticCatalog = {
  async getCategories(): Promise<{ categories: Category[] }> {
    const ds = await loadDataset();
    return { categories: ds.categories };
  },

  async getFacets(): Promise<FilterFacets> {
    const ds = await loadDataset();
    return ds.facets;
  },

  async queryTools(params: Record<string, string | number | undefined>): Promise<ToolsResponse> {
    const ds = await loadDataset();
    let list = ds.tools.slice();

    const q = typeof params.q === 'string' ? params.q.trim() : '';
    if (q) {
      const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
      list = list.filter((tool) => {
        const haystack = [
          tool.name,
          tool.slug,
          tool.description,
          tool.main_category_name || '',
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

    const cat = typeof params.category === 'string' ? params.category : '';
    if (cat && cat !== 'all') {
      const catLower = cat.trim().toLowerCase();
      list = list.filter((tool) =>
        tool.categories.some(
          (c) =>
            c.id.toLowerCase() === catLower ||
            c.slug.toLowerCase() === catLower ||
            c.name.toLowerCase() === catLower ||
            String(c.category_number) === catLower
        )
      );
    }

    const sub = typeof params.subcategory === 'string' ? params.subcategory : '';
    if (sub && sub !== 'all') {
      const subLower = sub.trim().toLowerCase();
      list = list.filter((tool) =>
        tool.subcategories.some((s) => s.toLowerCase() === subLower)
      );
    }

    const os = typeof params.os === 'string' ? params.os : '';
    if (os && os !== 'all') {
      const osLower = os.trim().toLowerCase();
      list = list.filter((tool) =>
        tool.operating_systems.some((o) => o.toLowerCase() === osLower)
      );
    }

    const pricing = typeof params.pricing === 'string' ? params.pricing : '';
    if (pricing && pricing !== 'all') {
      const priceLower = pricing.trim().toLowerCase();
      list = list.filter((tool) => tool.pricing.toLowerCase() === priceLower);
    }

    const licence = typeof params.licence === 'string' ? params.licence : '';
    if (licence && licence !== 'all') {
      const licLower = licence.trim().toLowerCase();
      list = list.filter((tool) => tool.licence.toLowerCase() === licLower);
    }

    const exec = typeof params.execution === 'string' ? params.execution : '';
    if (exec && exec !== 'all') {
      const execLower = exec.trim().toLowerCase();
      list = list.filter((tool) =>
        tool.execution_environments.some((e) => e.toLowerCase() === execLower)
      );
    }

    const status = typeof params.status === 'string' ? params.status : '';
    if (status && status !== 'all') {
      const statusLower = status.trim().toLowerCase();
      list = list.filter((tool) => tool.maintenance_status.toLowerCase() === statusLower);
    }

    const apiParam = typeof params.api === 'string' ? params.api : '';
    if (apiParam && apiParam !== 'all') {
      const apiLower = apiParam.trim().toLowerCase();
      list = list.filter((tool) => tool.api_availability.toLowerCase().includes(apiLower));
    }

    const tab = typeof params.tab === 'string' ? params.tab : 'all';
    if (tab === 'popular') {
      list = list.filter((tool) => tool.is_popular || tool.popularity_score >= 70);
    } else if (tab === 'bookmarks') {
      const bset = new Set(readStaticBookmarkIds());
      list = list.filter((tool) => bset.has(tool.id) || bset.has(tool.slug));
    }

    const sortMode =
      typeof params.sort === 'string' && params.sort
        ? params.sort
        : tab === 'popular'
          ? 'popular'
          : tab === 'recent'
            ? 'recent_added'
            : tab === 'verified'
              ? 'recent_verified'
              : 'alpha_asc';

    list.sort((a, b) => {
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

    const total = list.length;
    const limit = Math.min(500, Math.max(1, Number(params.limit || 24)));
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const page = Math.min(totalPages, Math.max(1, Number(params.page || 1)));
    const offset = (page - 1) * limit;

    return {
      items: list.slice(offset, offset + limit),
      total,
      page,
      limit,
      totalPages,
    };
  },

  async getTool(slugOrId: string): Promise<{ tool: Tool; verification_logs: VerificationLog[] }> {
    const ds = await loadDataset();
    const target = slugOrId.trim().toLowerCase();
    const found = ds.tools.find(
      (t) => t.slug.toLowerCase() === target || t.id.toLowerCase() === target
    );
    if (!found) {
      throw new Error('OSINT tool not found.');
    }
    return { tool: found, verification_logs: [] };
  },

  async getBookmarks(): Promise<{ toolIds: string[] }> {
    return { toolIds: readStaticBookmarkIds() };
  },

  async toggleBookmark(toolId: string): Promise<{ bookmarked: boolean; toolId: string }> {
    const ds = await loadDataset();
    const target = ds.tools.find((t) => t.id === toolId || t.slug === toolId);
    const id = target ? target.id : toolId;
    const current = readStaticBookmarkIds();
    const exists = current.includes(id);
    const next = exists ? current.filter((x) => x !== id) : [id, ...current];
    try {
      localStorage.setItem(STATIC_BOOKMARKS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    return { bookmarked: !exists, toolId: id };
  },

  async getReport(): Promise<CatalogReport> {
    const ds = await loadDataset();
    const pricingBreakdown: Record<string, number> = {};
    const statusBreakdown: Record<string, number> = {};
    const urlBreakdown: Record<string, number> = {};
    const missingInfo: CatalogReport['missing_information'] = [];
    const unverifiedUrls: CatalogReport['unverified_urls'] = [];
    const discontinuedTools: CatalogReport['discontinued_tools'] = [];

    let verifiedUrlCount = 0;
    let runtimeTestedCount = 0;

    for (const t of ds.tools) {
      pricingBreakdown[t.pricing] = (pricingBreakdown[t.pricing] || 0) + 1;
      statusBreakdown[t.maintenance_status] = (statusBreakdown[t.maintenance_status] || 0) + 1;
      urlBreakdown[t.url_verification_status] =
        (urlBreakdown[t.url_verification_status] || 0) + 1;

      if (t.url_verification_status === 'verified' || t.url_verification_status === 'redirected') {
        verifiedUrlCount++;
      } else {
        unverifiedUrls.push({
          id: t.id,
          name: t.name,
          slug: t.slug,
          official_url: t.official_url,
          status: t.url_verification_status,
        });
      }

      if (t.tested_in_runtime) runtimeTestedCount++;
      if (t.maintenance_status === 'Discontinued') {
        discontinuedTools.push({
          id: t.id,
          name: t.name,
          slug: t.slug,
          official_url: t.official_url,
        });
      }

      const missing: string[] = [];
      if (t.operating_systems.length === 0) missing.push('operating_systems');
      if (t.input_types.length === 0) missing.push('input_types');
      if (t.output_types.length === 0) missing.push('output_types');
      if (!t.licence || t.licence === 'Unverified') missing.push('licence');
      if (!t.last_verified_date) missing.push('last_verified_date');
      if (missing.length > 0) {
        missingInfo.push({ id: t.id, name: t.name, slug: t.slug, missing_fields: missing });
      }
    }

    return {
      total_tools: ds.tools.length,
      total_categories: ds.categories.length,
      categories_with_zero_tools: ds.categories.filter((c) => (c.total_tool_count ?? 0) === 0).length,
      pricing_breakdown: pricingBreakdown,
      maintenance_status_breakdown: statusBreakdown,
      url_verification_breakdown: urlBreakdown,
      verified_url_count: verifiedUrlCount,
      unverified_or_blocked_url_count: unverifiedUrls.length,
      runtime_tested_count: runtimeTestedCount,
      missing_information_count: missingInfo.length,
      missing_information: missingInfo,
      unverified_urls: unverifiedUrls,
      discontinued_tools: discontinuedTools,
      category_distribution: ds.categories.map((c) => ({
        category_number: c.category_number,
        name: c.name,
        slug: c.slug,
        primary_tool_count: c.primary_tool_count ?? 0,
        total_tool_count: c.total_tool_count ?? 0,
      })),
    };
  },

  async getIntegrationsSummary() {
    const ds = await loadDataset();
    const counts = new Map<string, number>();
    for (const t of ds.tools) {
      for (const bp of t.integrations || []) {
        const key = `${bp.integration_type}|||${bp.status}`;
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    }
    const summary = Array.from(counts.entries())
      .map(([k, count]) => {
        const [integration_type, status] = k.split('|||');
        return { integration_type, status, count };
      })
      .sort(
        (a, b) =>
          a.integration_type.localeCompare(b.integration_type) ||
          a.status.localeCompare(b.status)
      );

    return {
      policy: {
        browser_direct_cli_execution: false,
        requires_explicit_target_authorization: true,
        disclaimer:
          'Zyvera OSINT Nexus never executes active scans against third-party targets without explicit authorization. Local CLI binaries require an authorised local agent.',
      },
      summary,
    };
  },

  async exportAsString(format: 'json' | 'csv'): Promise<string> {
    const ds = await loadDataset();
    if (format === 'json') {
      return JSON.stringify(ds.tools, null, 2);
    }
    const headers = [
      'name',
      'slug',
      'description',
      'main_category',
      'official_url',
      'github_url',
      'operating_systems',
      'execution_environments',
      'pricing',
      'licence',
      'api_availability',
      'maintenance_status',
    ];
    const esc = (v: unknown) => {
      const s = String(v ?? '');
      return s.includes(',') || s.includes('"') || s.includes('\n')
        ? `"${s.replace(/"/g, '""')}"`
        : s;
    };
    const lines = [headers.join(',')];
    for (const t of ds.tools) {
      lines.push(
        [
          t.name,
          t.slug,
          t.description,
          t.main_category_name,
          t.official_url,
          t.github_url || '',
          t.operating_systems.join('; '),
          t.execution_environments.join('; '),
          t.pricing,
          t.licence,
          t.api_availability,
          t.maintenance_status,
        ]
          .map(esc)
          .join(',')
      );
    }
    return lines.join('\n');
  },
};
