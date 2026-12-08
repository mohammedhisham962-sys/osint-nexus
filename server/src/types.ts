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

export type IntegrationType =
  | 'website_launch'
  | 'api_lookup'
  | 'local_cli'
  | 'self_hosted'
  | 'mcp_server';

export interface SourceReference {
  label: string;
  url: string;
  checked_at?: string;
  http_status?: number | null;
}

export interface CategoryRecord {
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

export interface ExecutionIntegrationRecord {
  id: string;
  tool_id: string;
  integration_type: IntegrationType;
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

export interface ToolRecord {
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
  integrations?: ExecutionIntegrationRecord[];
  is_popular: boolean;
  popularity_score: number;
  created_at: string;
  updated_at: string;
}

export interface ToolInputPayload {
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
  pricing: PricingType;
  free_access?: boolean;
  licence?: string;
  api_availability?: string;
  api_details?: string;
  input_types?: string[];
  output_types?: string[];
  maintenance_status?: MaintenanceStatus;
  last_verified_date?: string | null;
  source_references?: SourceReference[] | string[];
  url_verification_status?: UrlVerificationStatus;
  verification_notes?: string;
  tested_in_runtime?: boolean;
  integration_modes?: Record<string, unknown>;
  is_popular?: boolean;
  popularity_score?: number;
}
