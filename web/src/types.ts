export type PricingType =
  | 'Free'
  | 'Open Source'
  | 'Free & Open Source'
  | 'Freemium'
  | 'Paid';

export type MaintenanceStatus = 'Active' | 'Limited' | 'Discontinued' | 'Unverified';

export type UrlVerificationStatus =
  | 'verified'
  | 'redirected'
  | 'challenge_blocked'
  | 'unreachable'
  | 'unverified';

export interface SourceReference {
  label: string;
  url: string;
  checked_at?: string;
  http_status?: number | null;
}

export interface Category {
  id: string;
  category_number: number;
  name: string;
  slug: string;
  group_name: string;
  description: string;
  icon: string;
  subcategories: string[];
  primary_tool_count?: number;
  total_tool_count?: number;
}

export interface ExecutionIntegration {
  id: string;
  tool_id: string;
  integration_type: 'website_launch' | 'api_lookup' | 'local_cli' | 'self_hosted' | 'mcp_server';
  status:
    | 'ready'
    | 'requires_key'
    | 'requires_local_agent'
    | 'requires_self_host'
    | 'planned'
    | 'unsupported';
  requires_authorization: boolean;
  endpoint_or_command: string;
  notes: string;
  updated_at: string;
}

export interface Tool {
  id: string;
  name: string;
  slug: string;
  description: string;
  main_category_id: string;
  main_category_name?: string;
  main_category_slug?: string;
  main_category_number?: number;
  main_category_icon?: string;
  categories: { id: string; category_number: number; name: string; slug: string; is_primary: boolean }[];
  subcategories: string[];
  official_url: string;
  github_url: string | null;
  logo_url: string | null;
  operating_systems: string[];
  execution_environments: string[];
  installation_required: boolean;
  installation_requirements: string;
  pricing: PricingType;
  free_access: boolean;
  licence: string;
  api_availability: string;
  api_details: string;
  input_types: string[];
  output_types: string[];
  maintenance_status: MaintenanceStatus;
  last_verified_date: string | null;
  source_references: SourceReference[];
  url_verification_status: UrlVerificationStatus;
  verification_notes: string;
  tested_in_runtime: boolean;
  integration_modes: Record<string, unknown>;
  integrations?: ExecutionIntegration[];
  is_popular: boolean;
  popularity_score: number;
  created_at: string;
  updated_at: string;
}

export interface FilterFacets {
  operating_systems: string[];
  execution_environments: string[];
  pricing: string[];
  licences: string[];
  statuses: string[];
  api_availabilities: string[];
}

export interface ToolsResponse {
  items: Tool[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface VerificationLog {
  id: string;
  tool_id: string;
  checked_url: string;
  http_status: number | null;
  status: string;
  notes: string;
  checked_by: string;
  checked_at: string;
}

export interface CatalogReport {
  total_tools: number;
  total_categories: number;
  categories_with_zero_tools: number;
  pricing_breakdown: Record<string, number>;
  maintenance_status_breakdown: Record<string, number>;
  url_verification_breakdown: Record<string, number>;
  verified_url_count: number;
  unverified_or_blocked_url_count: number;
  runtime_tested_count: number;
  missing_information_count: number;
  missing_information: { id: string; name: string; slug: string; missing_fields: string[] }[];
  unverified_urls: { id: string; name: string; slug: string; official_url: string; status: string }[];
  discontinued_tools: { id: string; name: string; slug: string; official_url: string }[];
  category_distribution: {
    category_number: number;
    name: string;
    slug: string;
    primary_tool_count: number;
    total_tool_count: number;
  }[];
}

export interface ImportPreviewResponse {
  totalRows: number;
  validCount: number;
  duplicateCount: number;
  errorCount: number;
  rows: {
    rowIndex: number;
    name: string;
    slug: string;
    status: 'valid' | 'duplicate' | 'error';
    duplicateReason?: string;
    existingToolId?: string;
    error?: string;
  }[];
}

export interface ImportBatchRecord {
  id: string;
  filename: string;
  format: string;
  total_rows: number;
  inserted_count: number;
  updated_count: number;
  skipped_duplicates: number;
  error_count: number;
  imported_by: string;
  created_at: string;
}
