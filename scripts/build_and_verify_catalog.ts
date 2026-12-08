import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeUrl, toSlug } from '../server/src/utils/slug.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const SEEDS_DIR = path.join(DATA_DIR, 'seeds');

const TODAY = new Date().toISOString().slice(0, 10);

interface RawSeedTool {
  name: string;
  slug: string;
  description: string;
  main_category: string;
  additional_categories?: string[];
  subcategories?: string[];
  official_url: string;
  github_url?: string | null;
  logo_url?: string | null;
  operating_systems: string[];
  execution_environments: string[];
  installation_required: boolean;
  installation_requirements: string;
  pricing: string;
  free_access: boolean;
  licence: string;
  api_availability: string;
  api_details: string;
  input_types: string[];
  output_types: string[];
  maintenance_status: string;
  is_popular?: boolean;
  popularity_score?: number;
  last_verified_date?: string | null;
  source_references?: { label: string; url: string; checked_at?: string; http_status?: number | null }[];
  url_verification_status?: string;
  verification_notes?: string;
  tested_in_runtime?: boolean;
}

interface UrlCheckResult {
  url: string;
  http_status: number | null;
  final_url: string;
  redirected: boolean;
  status: 'verified' | 'redirected' | 'challenge_blocked' | 'unreachable';
  github_archived?: boolean;
  error?: string;
  checked_at: string;
}

async function checkUrl(url: string): Promise<UrlCheckResult> {
  const checked_at = new Date().toISOString();
  const isGithubRepo = /^https:\/\/github\.com\/[^/]+\/[^/]+\/?$/i.test(url);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 16000);
    const headers = {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) ZyveraOSINTNexusVerifier/1.0',
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.8,*/*;q=0.7',
    };
    const method = isGithubRepo ? 'GET' : 'HEAD';
    let resp = await fetch(url, {
      method,
      redirect: 'follow',
      signal: controller.signal,
      headers,
    });

    if (!isGithubRepo && (resp.status === 404 || resp.status === 405 || resp.status === 406 || resp.status === 501 || resp.status === 400)) {
      resp = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers,
      });
    }
    clearTimeout(timeout);

    let githubArchived: boolean | undefined;
    if (isGithubRepo && resp.ok) {
      const html = await resp.text();
      githubArchived =
        html.includes('This repository has been archived by the owner') ||
        html.includes('It is now read-only');
    }

    if (resp.status >= 200 && resp.status < 300) {
      return {
        url,
        http_status: resp.status,
        final_url: resp.url,
        redirected: resp.redirected,
        status: resp.redirected ? 'redirected' : 'verified',
        github_archived: githubArchived,
        checked_at,
      };
    }

    if (resp.status === 403 || resp.status === 429 || resp.status === 503 || resp.status === 401) {
      return {
        url,
        http_status: resp.status,
        final_url: resp.url,
        redirected: resp.redirected,
        status: 'challenge_blocked',
        checked_at,
      };
    }

    return {
      url,
      http_status: resp.status,
      final_url: resp.url,
      redirected: resp.redirected,
      status: 'unreachable',
      checked_at,
    };
  } catch (err) {
    return {
      url,
      http_status: null,
      final_url: url,
      redirected: false,
      status: 'unreachable',
      error: err instanceof Error ? err.message : String(err),
      checked_at,
    };
  }
}

async function runPool<T, R>(items: T[], concurrency: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const current = idx++;
      results[current] = await fn(items[current]);
    }
  }
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

async function main() {
  const categories = JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, 'categories.json'), 'utf8')
  ) as { id: string; category_number: number; name: string; slug: string }[];

  const categoryByName = new Map(categories.map((c) => [c.name, c]));

  const seedFiles = fs
    .readdirSync(SEEDS_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort();

  const merged: RawSeedTool[] = [];
  const seenSlugs = new Set<string>();
  const seenNames = new Set<string>();
  const seenUrls = new Set<string>();

  for (const file of seedFiles) {
    const items = JSON.parse(fs.readFileSync(path.join(SEEDS_DIR, file), 'utf8')) as RawSeedTool[];
    for (const item of items) {
      const slug = toSlug(item.slug || item.name);
      const normName = item.name.trim().toLowerCase();
      const normUrl = normalizeUrl(item.official_url);

      if (seenSlugs.has(slug) || seenNames.has(normName) || seenUrls.has(normUrl)) {
        throw new Error(`Duplicate detected during merge: ${item.name} (${slug}) in ${file}`);
      }
      if (!categoryByName.has(item.main_category)) {
        throw new Error(`Unknown main_category "${item.main_category}" for ${item.name}`);
      }
      for (const extra of item.additional_categories || []) {
        if (!categoryByName.has(extra)) {
          throw new Error(`Unknown additional_category "${extra}" for ${item.name}`);
        }
      }

      seenSlugs.add(slug);
      seenNames.add(normName);
      seenUrls.add(normUrl);
      merged.push({ ...item, slug });
    }
  }

  console.log(`Merged ${merged.length} unique OSINT tools across ${seedFiles.length} seed files.`);

  // Collect unique URLs to verify live
  const uniqueUrls = Array.from(
    new Set(
      merged.flatMap((t) =>
        [t.official_url, t.github_url].filter((u): u is string => Boolean(u && u.trim()))
      )
    )
  );

  console.log(`Running live HTTP verification across ${uniqueUrls.length} unique URLs...`);
  const checkResults = await runPool(uniqueUrls, 10, async (u) => {
    const res = await checkUrl(u);
    return [u, res] as const;
  });
  const checkMap = new Map<string, UrlCheckResult>(checkResults);

  let verifiedCount = 0;
  let challengeBlockedCount = 0;
  let unreachableCount = 0;

  const enriched: RawSeedTool[] = merged.map((tool) => {
    const offCheck = checkMap.get(tool.official_url)!;
    const ghCheck = tool.github_url ? checkMap.get(tool.github_url) : undefined;

    if (offCheck.status === 'verified' || offCheck.status === 'redirected') verifiedCount++;
    else if (offCheck.status === 'challenge_blocked') challengeBlockedCount++;
    else unreachableCount++;

    const refs: { label: string; url: string; checked_at: string; http_status: number | null }[] = [
      {
        label: 'Official Website / Primary Source',
        url: tool.official_url,
        checked_at: offCheck.checked_at,
        http_status: offCheck.http_status,
      },
    ];
    if (tool.github_url && tool.github_url !== tool.official_url && ghCheck) {
      refs.push({
        label: 'Official Repository',
        url: tool.github_url,
        checked_at: ghCheck.checked_at,
        http_status: ghCheck.http_status,
      });
    }

    const notesParts: string[] = [];
    if (offCheck.status === 'verified') {
      notesParts.push(`Official URL returned HTTP ${offCheck.http_status}`);
    } else if (offCheck.status === 'redirected') {
      notesParts.push(`Official URL HTTP ${offCheck.http_status} -> ${offCheck.final_url}`);
    } else if (offCheck.status === 'challenge_blocked') {
      notesParts.push(
        `Official URL returned HTTP ${offCheck.http_status} (bot/WAF protection; not bypassed)`
      );
    } else {
      notesParts.push(
        `Official URL unreachable in automated check (${offCheck.http_status ?? offCheck.error})`
      );
    }

    if (ghCheck) {
      if (ghCheck.github_archived) {
        notesParts.push('GitHub repository is marked Archived by owner');
      } else if (ghCheck.http_status) {
        notesParts.push(`Repository check HTTP ${ghCheck.http_status}`);
      }
    }
    notesParts.push('Runtime scan execution not performed in browser.');

    return {
      ...tool,
      last_verified_date: TODAY,
      url_verification_status: offCheck.status,
      source_references: refs,
      verification_notes: notesParts.join(' | '),
      tested_in_runtime: false,
    };
  });

  fs.writeFileSync(
    path.join(DATA_DIR, 'tools.seed.json'),
    JSON.stringify(enriched, null, 2),
    'utf8'
  );

  // Category coverage verification
  const categoryCoverage = categories.map((c) => {
    const primary = enriched.filter((t) => t.main_category === c.name).length;
    const total = enriched.filter(
      (t) =>
        t.main_category === c.name || (t.additional_categories || []).includes(c.name)
    ).length;
    return { number: c.category_number, name: c.name, primary, total };
  });

  const emptyCats = categoryCoverage.filter((c) => c.total === 0);
  const unverifiedList = enriched.filter(
    (t) => t.url_verification_status !== 'verified' && t.url_verification_status !== 'redirected'
  );
  const missingLicenceList = enriched.filter((t) => !t.licence || t.licence === 'Unverified');
  const discontinuedList = enriched.filter((t) => t.maintenance_status === 'Discontinued');

  const reportJson = {
    generated_at: new Date().toISOString(),
    total_tools: enriched.length,
    total_categories: categories.length,
    empty_categories: emptyCats.length,
    official_url_counts: {
      verified_or_redirected_2xx: verifiedCount,
      challenge_blocked_401_403_429_503: challengeBlockedCount,
      unreachable_or_error: unreachableCount,
    },
    maintenance_status_counts: {
      Active: enriched.filter((t) => t.maintenance_status === 'Active').length,
      Limited: enriched.filter((t) => t.maintenance_status === 'Limited').length,
      Discontinued: discontinuedList.length,
      Unverified: enriched.filter((t) => t.maintenance_status === 'Unverified').length,
    },
    runtime_tested_tools: 0,
    unverified_or_blocked_urls: unverifiedList.map((t) => ({
      name: t.name,
      official_url: t.official_url,
      status: t.url_verification_status,
      notes: t.verification_notes,
    })),
    missing_licence_entries: missingLicenceList.map((t) => t.name),
    discontinued_tools: discontinuedList.map((t) => ({
      name: t.name,
      official_url: t.official_url,
      notes: t.verification_notes,
    })),
    category_coverage: categoryCoverage,
  };

  fs.writeFileSync(
    path.join(DATA_DIR, 'verification-report.json'),
    JSON.stringify(reportJson, null, 2),
    'utf8'
  );

  const mdLines = [
    '# ZYVERA OSINT NEXUS — Catalog Verification Report',
    '',
    `- **Verification Date:** ${TODAY}`,
    `- **Total Unique Canonical Tools:** ${enriched.length}`,
    `- **Total OSINT Categories:** ${categories.length} (${emptyCats.length} empty)`,
    `- **Verified Official URLs (HTTP 2xx / Redirected 2xx):** ${verifiedCount}`,
    `- **Challenge-Blocked URLs (HTTP 401/403/429/503 — WAF/bot protection, not bypassed):** ${challengeBlockedCount}`,
    `- **Unreachable / Non-2xx URLs:** ${unreachableCount}`,
    `- **Discontinued Tools Marked Clearly:** ${discontinuedList.length}`,
    `- **Entries with Unverified Licence:** ${missingLicenceList.length}`,
    `- **Tools Tested via Active Runtime Scans:** 0 (none executed; directory metadata & links verified only)`,
    '',
    '## Category Coverage (All 44 Categories)',
    '',
    '| # | Category | Primary Tools | Total Tagged Tools |',
    '|---:|---|---:|---:|',
    ...categoryCoverage.map((c) => `| ${c.number} | ${c.name} | ${c.primary} | ${c.total} |`),
    '',
    '## Challenge-Blocked or Unreachable Official URLs',
    '',
    ...unverifiedList.map(
      (t) => `- **${t.name}** (${t.official_url}) — \`${t.url_verification_status}\`: ${t.verification_notes}`
    ),
    '',
    '## Discontinued Tools',
    '',
    ...discontinuedList.map((t) => `- **${t.name}** (${t.official_url}) — ${t.description}`),
    '',
    '## Missing Licence Metadata',
    '',
    ...(missingLicenceList.length > 0
      ? missingLicenceList.map((t) => `- ${t.name}`)
      : ['- None (all entries have explicit licence or proprietary/public-portal classification).']),
    '',
  ];

  fs.writeFileSync(path.join(ROOT, 'VERIFICATION_REPORT.md'), mdLines.join('\n'), 'utf8');

  console.log(
    `Done! Verified: ${verifiedCount}, Challenge-blocked: ${challengeBlockedCount}, Unreachable: ${unreachableCount}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
