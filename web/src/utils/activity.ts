import type { Tool } from '../types';

const RECENT_TOOLS_KEY = 'zyvera_osint_recent_tools_v1';
const MAX_RECENT_TOOLS = 24;

export interface RecentToolEntry {
  id: string;
  slug: string;
  name: string;
  description: string;
  official_url: string;
  logo_url: string | null;
  main_category_name: string;
  main_category_slug: string;
  main_category_icon?: string;
  pricing: Tool['pricing'];
  maintenance_status: Tool['maintenance_status'];
  operating_systems: string[];
  execution_environments: string[];
  accessed_at: string;
}

export function getRecentTools(): RecentToolEntry[] {
  try {
    const raw = localStorage.getItem(RECENT_TOOLS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RecentToolEntry[]) : [];
  } catch {
    return [];
  }
}

export function recordToolAccess(tool: Tool): RecentToolEntry[] {
  const entry: RecentToolEntry = {
    id: tool.id,
    slug: tool.slug,
    name: tool.name,
    description: tool.description,
    official_url: tool.official_url,
    logo_url: tool.logo_url || null,
    main_category_name: tool.main_category_name || tool.categories[0]?.name || 'OSINT Tool',
    main_category_slug: tool.main_category_slug || tool.categories[0]?.slug || '',
    main_category_icon: tool.main_category_icon,
    pricing: tool.pricing,
    maintenance_status: tool.maintenance_status,
    operating_systems: tool.operating_systems,
    execution_environments: tool.execution_environments,
    accessed_at: new Date().toISOString(),
  };

  try {
    const existing = getRecentTools().filter((item) => item.slug !== tool.slug);
    const updated = [entry, ...existing].slice(0, MAX_RECENT_TOOLS);
    localStorage.setItem(RECENT_TOOLS_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('zyvera:recent-updated'));
    return updated;
  } catch {
    return [entry];
  }
}

export function clearRecentTools(): void {
  try {
    localStorage.removeItem(RECENT_TOOLS_KEY);
    window.dispatchEvent(new CustomEvent('zyvera:recent-updated'));
  } catch {
    // ignore storage errors
  }
}
