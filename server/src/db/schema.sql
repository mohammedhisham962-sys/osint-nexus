PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

-- 1. OSINT Categories (44 Core Intelligence Domains)
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  category_number INTEGER NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  group_name TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT NOT NULL,
  subcategories_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL
);

-- 2. Canonical OSINT Tools Catalogue (Deduplicated)
CREATE TABLE IF NOT EXISTS tools (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  main_category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  subcategories_json TEXT NOT NULL DEFAULT '[]',
  official_url TEXT NOT NULL,
  github_url TEXT,
  logo_url TEXT,
  operating_systems_json TEXT NOT NULL DEFAULT '[]',
  execution_environments_json TEXT NOT NULL DEFAULT '[]',
  installation_required INTEGER NOT NULL DEFAULT 0,
  installation_requirements TEXT NOT NULL DEFAULT '',
  pricing TEXT NOT NULL CHECK (pricing IN ('Free', 'Open Source', 'Free & Open Source', 'Freemium', 'Paid')),
  free_access INTEGER NOT NULL DEFAULT 1,
  licence TEXT NOT NULL DEFAULT 'Unverified',
  api_availability TEXT NOT NULL DEFAULT 'Unverified',
  api_details TEXT NOT NULL DEFAULT '',
  input_types_json TEXT NOT NULL DEFAULT '[]',
  output_types_json TEXT NOT NULL DEFAULT '[]',
  maintenance_status TEXT NOT NULL DEFAULT 'Unverified' CHECK (maintenance_status IN ('Active', 'Limited', 'Discontinued', 'Unverified')),
  last_verified_date TEXT,
  source_references_json TEXT NOT NULL DEFAULT '[]',
  url_verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (url_verification_status IN ('verified', 'redirected', 'challenge_blocked', 'unreachable', 'unverified')),
  verification_notes TEXT NOT NULL DEFAULT '',
  tested_in_runtime INTEGER NOT NULL DEFAULT 0,
  integration_modes_json TEXT NOT NULL DEFAULT '{}',
  is_popular INTEGER NOT NULL DEFAULT 0,
  popularity_score INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tools_name ON tools(name);
CREATE INDEX IF NOT EXISTS idx_tools_main_category ON tools(main_category_id);
CREATE INDEX IF NOT EXISTS idx_tools_pricing ON tools(pricing);
CREATE INDEX IF NOT EXISTS idx_tools_status ON tools(maintenance_status);
CREATE INDEX IF NOT EXISTS idx_tools_verified_date ON tools(last_verified_date);
CREATE INDEX IF NOT EXISTS idx_tools_created_at ON tools(created_at);

-- 3. Multi-Category Tagging (Allows one canonical tool to appear across multiple OSINT categories without duplication)
CREATE TABLE IF NOT EXISTS tool_categories (
  tool_id TEXT NOT NULL REFERENCES tools(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  is_primary INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (tool_id, category_id)
);

CREATE INDEX IF NOT EXISTS idx_tool_categories_cat ON tool_categories(category_id);

-- 4. User / Analyst Bookmarks
CREATE TABLE IF NOT EXISTS bookmarks (
  client_id TEXT NOT NULL,
  tool_id TEXT NOT NULL REFERENCES tools(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (client_id, tool_id)
);

-- 5. URL & Metadata Verification Audit Trail
CREATE TABLE IF NOT EXISTS verification_logs (
  id TEXT PRIMARY KEY,
  tool_id TEXT NOT NULL REFERENCES tools(id) ON DELETE CASCADE,
  checked_url TEXT NOT NULL,
  http_status INTEGER,
  status TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  checked_by TEXT NOT NULL DEFAULT 'system',
  checked_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_verification_logs_tool ON verification_logs(tool_id);

-- 6. Structured JSON / CSV Import Batches
CREATE TABLE IF NOT EXISTS import_batches (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  format TEXT NOT NULL CHECK (format IN ('json', 'csv')),
  total_rows INTEGER NOT NULL,
  inserted_count INTEGER NOT NULL,
  updated_count INTEGER NOT NULL,
  skipped_duplicates INTEGER NOT NULL,
  error_count INTEGER NOT NULL,
  report_json TEXT NOT NULL,
  imported_by TEXT NOT NULL,
  created_at TEXT NOT NULL
);

-- 7. Future Execution Integration Registry (Website, API, Local CLI Agent, Self-hosted, MCP)
CREATE TABLE IF NOT EXISTS execution_integrations (
  id TEXT PRIMARY KEY,
  tool_id TEXT NOT NULL REFERENCES tools(id) ON DELETE CASCADE,
  integration_type TEXT NOT NULL CHECK (integration_type IN ('website_launch', 'api_lookup', 'local_cli', 'self_hosted', 'mcp_server')),
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('ready', 'requires_key', 'requires_local_agent', 'requires_self_host', 'planned', 'unsupported')),
  requires_authorization INTEGER NOT NULL DEFAULT 1,
  endpoint_or_command TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  UNIQUE (tool_id, integration_type)
);

-- 8. Authorized Administrator Accounts
CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  created_at TEXT NOT NULL
);
