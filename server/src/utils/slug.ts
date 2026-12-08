export function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function normalizeUrl(url: string | null | undefined): string {
  if (!url) return '';
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const pathname = parsed.pathname.replace(/\/+$/, '');
    return `${host}${pathname}${parsed.search}`.toLowerCase();
  } catch {
    return url.trim().toLowerCase().replace(/\/+$/, '');
  }
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function normalizeStringArray(val: unknown): string[] {
  if (Array.isArray(val)) {
    return Array.from(
      new Set(
        val
          .map((item) => String(item).trim())
          .filter((item) => item.length > 0)
      )
    );
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return normalizeStringArray(parsed);
      } catch {
        // fall through to delimiter split
      }
    }
    return Array.from(
      new Set(
        trimmed
          .split(/[;|]/)
          .map((s) => s.trim())
          .filter(Boolean)
      )
    );
  }
  return [];
}
