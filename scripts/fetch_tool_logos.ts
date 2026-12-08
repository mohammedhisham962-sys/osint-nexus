import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDb } from '../server/src/db/database.ts';
import { config } from '../server/src/config.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const LOGOS_DIR = path.join(ROOT_DIR, 'web', 'public', 'logos');

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

interface ToolRow {
  id: string;
  slug: string;
  name: string;
  official_url: string;
  github_url: string | null;
  maintenance_status: string;
}

interface DetectedImage {
  ext: 'svg' | 'png' | 'webp' | 'jpg' | 'ico' | 'gif';
  buf: Buffer;
  width?: number;
}

function detectImageFormat(buf: Buffer, contentType = ''): DetectedImage | null {
  if (buf.length < 100 || buf.length > 750_000) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    const width = buf.length >= 24 ? buf.readUInt32BE(16) : 0;
    return { ext: 'png', buf, width };
  }

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', buf };
  }

  // WEBP: RIFF....WEBP
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', buf };
  }

  // GIF
  if (buf.subarray(0, 4).toString('ascii') === 'GIF8') {
    return { ext: 'gif', buf };
  }

  // ICO: 00 00 01 00
  if (buf[0] === 0x00 && buf[1] === 0x00 && buf[2] === 0x01 && buf[3] === 0x00) {
    return { ext: 'ico', buf };
  }

  // SVG XML
  const headText = buf.subarray(0, Math.min(buf.length, 4096)).toString('utf8').toLowerCase();
  if (
    (contentType.includes('svg') || headText.includes('<svg')) &&
    !headText.includes('<html') &&
    !headText.includes('<!doctype html') &&
    !headText.includes('<script')
  ) {
    const full = buf.toString('utf8');
    if (full.includes('</svg>')) {
      return { ext: 'svg', buf };
    }
  }

  return null;
}

async function fetchBinary(url: string, timeoutMs = 6000): Promise<{ buf: Buffer; ct: string } | null> {
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'image/avif,image/webp,image/png,image/svg+xml,image/*,*/*;q=0.8',
      },
    });
    if (!res.ok) return null;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    const arr = new Uint8Array(await res.arrayBuffer());
    return { buf: Buffer.from(arr), ct };
  } catch {
    return null;
  }
}

function extractGitHubOwner(urlStr: string | null): string | null {
  if (!urlStr) return null;
  try {
    const u = new URL(urlStr);
    if (u.hostname.replace(/^www\./, '').toLowerCase() !== 'github.com') return null;
    const parts = u.pathname.split('/').filter(Boolean);
    if (parts.length >= 1 && !['topics', 'orgs', 'features', 'explore'].includes(parts[0].toLowerCase())) {
      return parts[0];
    }
  } catch {
    // ignore invalid url
  }
  return null;
}

function extractIconLinksFromHtml(html: string, baseUrl: string): string[] {
  const candidates: { url: string; priority: number }[] = [];
  const linkRegex = /<link\b([^>]*?)>/gi;
  let match: RegExpExecArray | null;

  while ((match = linkRegex.exec(html)) !== null) {
    const attrs = match[1];
    const relMatch = /rel\s*=\s*["']([^"']+)["']/i.exec(attrs);
    const hrefMatch = /href\s*=\s*["']([^"']+)["']/i.exec(attrs);
    if (!relMatch || !hrefMatch) continue;

    const rel = relMatch[1].toLowerCase();
    const href = hrefMatch[1].trim();
    if (!href || href.startsWith('data:')) continue;
    if (!rel.includes('icon')) continue;

    let resolved = '';
    try {
      resolved = new URL(href, baseUrl).toString();
    } catch {
      continue;
    }

    const typeMatch = /type\s*=\s*["']([^"']+)["']/i.exec(attrs);
    const sizesMatch = /sizes\s*=\s*["']([^"']+)["']/i.exec(attrs);
    const typeStr = (typeMatch?.[1] || '').toLowerCase();
    const sizeStr = (sizesMatch?.[1] || '').toLowerCase();

    let priority = 50;
    if (typeStr.includes('svg') || resolved.toLowerCase().endsWith('.svg')) priority = 100;
    else if (rel.includes('apple-touch-icon')) priority = 90;
    else if (sizeStr.includes('192') || sizeStr.includes('180') || sizeStr.includes('152') || sizeStr.includes('128'))
      priority = 85;
    else if (sizeStr.includes('96') || sizeStr.includes('64') || sizeStr.includes('48')) priority = 75;
    else if (resolved.toLowerCase().endsWith('.png')) priority = 65;

    candidates.push({ url: resolved, priority });
  }

  candidates.sort((a, b) => b.priority - a.priority);
  return Array.from(new Set(candidates.map((c) => c.url)));
}

async function discoverOfficialLogo(tool: ToolRow): Promise<DetectedImage | null> {
  let officialUrlObj: URL | null = null;
  try {
    officialUrlObj = new URL(tool.official_url);
  } catch {
    officialUrlObj = null;
  }

  const host = officialUrlObj?.hostname.replace(/^www\./, '').toLowerCase() || '';
  const pathParts = officialUrlObj?.pathname.split('/').filter(Boolean) || [];
  const isCodeHost =
    (host === 'github.com' || host === 'gitlab.com' || host === '0xacab.org') && pathParts.length >= 2;

  // 1. If official_url is an independent website (not a generic code host), try site HTML & direct icon paths
  if (officialUrlObj && !isCodeHost) {
    try {
      const pageRes = await fetch(tool.official_url, {
        redirect: 'follow',
        signal: AbortSignal.timeout(5500),
        headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/xhtml+xml' },
      });
      if (pageRes.ok) {
        const ct = (pageRes.headers.get('content-type') || '').toLowerCase();
        if (ct.includes('html')) {
          const html = (await pageRes.text()).slice(0, 120_000);
          const links = extractIconLinksFromHtml(html, pageRes.url);
          for (const iconUrl of links.slice(0, 4)) {
            const bin = await fetchBinary(iconUrl, 5000);
            if (!bin) continue;
            const parsed = detectImageFormat(bin.buf, bin.ct);
            if (parsed && (parsed.ext !== 'png' || (parsed.width ?? 0) >= 24)) {
              return parsed;
            }
          }
        }
      }
    } catch {
      // site might be slow or WAF protected, fall through cleanly
    }

    // Try high-res Google FaviconV2 for that exact official domain (accept only >= 24px PNG)
    const s2Url = `https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(
      `${officialUrlObj.protocol}//${officialUrlObj.hostname}`
    )}&size=128`;
    const s2Bin = await fetchBinary(s2Url, 5000);
    if (s2Bin) {
      const parsed = detectImageFormat(s2Bin.buf, s2Bin.ct);
      if (parsed && (parsed.ext !== 'png' || (parsed.width ?? 0) >= 32)) {
        return parsed;
      }
    }

    // Fallback to Google s2 with size=128 (even 16x16 upscaled only as last resort AFTER GitHub org check!)
    // First check DuckDuckGo ip3 icon if domain isn't discontinued
    if (tool.maintenance_status !== 'Discontinued') {
      const ddgUrl = `https://icons.duckduckgo.com/ip3/${officialUrlObj.hostname}.ico`;
      const ddgBin = await fetchBinary(ddgUrl, 4500);
      if (ddgBin) {
        const parsed = detectImageFormat(ddgBin.buf, ddgBin.ct);
        if (parsed && parsed.buf.length > 600) {
          return parsed;
        }
      }
    }
  }

  // 2. GitHub Repository / Organization Official Avatar
  const ghOwner = extractGitHubOwner(tool.official_url) || extractGitHubOwner(tool.github_url);
  if (ghOwner) {
    const ghAvatarUrl = `https://avatars.githubusercontent.com/${encodeURIComponent(ghOwner)}?s=128`;
    const ghBin = await fetchBinary(ghAvatarUrl, 5500);
    if (ghBin) {
      const parsed = detectImageFormat(ghBin.buf, ghBin.ct);
      if (parsed && parsed.buf.length > 200) {
        return parsed;
      }
    }
  }

  // 3. Last-resort direct /favicon.ico on non-code domain
  if (officialUrlObj && !isCodeHost && tool.maintenance_status !== 'Discontinued') {
    const directIco = await fetchBinary(`${officialUrlObj.origin}/favicon.ico`, 4000);
    if (directIco) {
      const parsed = detectImageFormat(directIco.buf, directIco.ct);
      if (parsed) return parsed;
    }
  }

  return null;
}

async function runPool<T>(items: T[], concurrency: number, worker: (item: T, idx: number) => Promise<void>) {
  let cursor = 0;
  async function next() {
    while (cursor < items.length) {
      const idx = cursor++;
      await worker(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => next()));
}

async function main() {
  fs.mkdirSync(LOGOS_DIR, { recursive: true });
  const db = getDb();
  const tools = db
    .prepare('SELECT id, slug, name, official_url, github_url, maintenance_status FROM tools ORDER BY name')
    .all() as ToolRow[];

  const logoMap = new Map<string, string | null>();
  let resolved = 0;
  let skipped = 0;

  // Clean stale logo files for any tool we update
  const removeOldFiles = (slug: string) => {
    for (const ext of ['svg', 'png', 'webp', 'jpg', 'ico', 'gif']) {
      const p = path.join(LOGOS_DIR, `${slug}.${ext}`);
      if (fs.existsSync(p)) fs.unlinkSync(p);
    }
  };

  // Reuse already validated local logo files on incremental re-runs
  const findExistingLogo = (slug: string): string | null => {
    for (const ext of ['svg', 'png', 'webp', 'jpg', 'ico', 'gif']) {
      const f = `${slug}.${ext}`;
      if (fs.existsSync(path.join(LOGOS_DIR, f))) return `/logos/${f}`;
    }
    return null;
  };

  await runPool(tools, 12, async (tool) => {
    const existingFile = findExistingLogo(tool.slug);
    if (existingFile) {
      logoMap.set(tool.slug, existingFile);
      resolved++;
      return;
    }
    const detected = await discoverOfficialLogo(tool);
    if (detected) {
      removeOldFiles(tool.slug);
      const filename = `${tool.slug}.${detected.ext}`;
      fs.writeFileSync(path.join(LOGOS_DIR, filename), detected.buf);
      logoMap.set(tool.slug, `/logos/${filename}`);
      resolved++;
    } else {
      logoMap.set(tool.slug, null);
      skipped++;
    }
  });

  // Update SQLite tools table
  const upd = db.prepare('UPDATE tools SET logo_url = ? WHERE slug = ?');
  db.exec('BEGIN');
  try {
    for (const [slug, url] of logoMap.entries()) {
      upd.run(url, slug);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  // Update data/tools.seed.json so fresh seeds include logo_url
  const seedPath = path.join(config.dataDir, 'tools.seed.json');
  if (fs.existsSync(seedPath)) {
    const seedItems = JSON.parse(fs.readFileSync(seedPath, 'utf8')) as {
      slug?: string;
      logo_url?: string | null;
      [key: string]: unknown;
    }[];
    const updatedSeed = seedItems.map((item) => {
      if (item.slug && logoMap.has(item.slug)) {
        return { ...item, logo_url: logoMap.get(item.slug) };
      }
      return item;
    });
    fs.writeFileSync(seedPath, JSON.stringify(updatedSeed, null, 2), 'utf8');
  }

  console.log(
    JSON.stringify({
      total: tools.length,
      official_logos_saved: resolved,
      fallback_emblems: skipped,
      logos_dir: LOGOS_DIR,
    })
  );
}

main();
