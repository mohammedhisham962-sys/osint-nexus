import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { ExecutionIntegrationRecord, IntegrationType, ToolRecord } from '../types.ts';

export interface DerivedIntegrationBlueprint {
  integration_type: IntegrationType;
  status: ExecutionIntegrationRecord['status'];
  requires_authorization: boolean;
  endpoint_or_command: string;
  notes: string;
}

export function buildExecutionBlueprints(tool: {
  slug: string;
  name: string;
  official_url: string;
  github_url: string | null;
  execution_environments: string[];
  api_availability: string;
  api_details: string;
  main_category_slug?: string;
  integration_modes?: Record<string, unknown>;
}): DerivedIntegrationBlueprint[] {
  const execLower = tool.execution_environments.map((e) => e.toLowerCase());
  const apiLower = (tool.api_availability || '').toLowerCase();
  const customModes = tool.integration_modes || {};

  const isCli = execLower.includes('cli');
  const isSelfHosted = execLower.includes('self-hosted');
  const isMcp =
    tool.main_category_slug === 'mcp-based-osint-integrations' ||
    Boolean((customModes as Record<string, unknown>).mcp_server);

  const websiteBlueprint: DerivedIntegrationBlueprint = {
    integration_type: 'website_launch',
    status: tool.official_url ? 'ready' : 'unsupported',
    requires_authorization: false,
    endpoint_or_command: tool.official_url || '',
    notes:
      'Opens the verified official website or repository in a new browser tab. No active scanning is initiated by Zyvera.',
  };

  let apiStatus: ExecutionIntegrationRecord['status'] = 'unsupported';
  let apiNotes = 'No official programmatic REST/GraphQL API documented for direct lookup.';
  if (apiLower.includes('free public api')) {
    apiStatus = 'ready';
    apiNotes = `Free public API documented (${tool.api_details || 'see official docs'}). Future lookup adapter executes only on explicit analyst request.`;
  } else if (apiLower.includes('self-hosted')) {
    apiStatus = 'requires_self_host';
    apiNotes = `Local/self-hosted API exposed by your own instance (${tool.api_details || 'configurable endpoint'}).`;
  } else if (apiLower.includes('freemium') || apiLower.includes('keyed') || apiLower.includes('paid')) {
    apiStatus = 'requires_key';
    apiNotes = `API access requires provider account/key (${tool.api_details || tool.api_availability}). Separate from free web UI access.`;
  }

  const apiBlueprint: DerivedIntegrationBlueprint = {
    integration_type: 'api_lookup',
    status: apiStatus,
    requires_authorization: true,
    endpoint_or_command:
      typeof (customModes as Record<string, unknown>).api_endpoint === 'string'
        ? String((customModes as Record<string, unknown>).api_endpoint)
        : tool.official_url,
    notes: apiNotes,
  };

  const cliBlueprint: DerivedIntegrationBlueprint = {
    integration_type: 'local_cli',
    status: isCli ? 'requires_local_agent' : 'unsupported',
    requires_authorization: true,
    endpoint_or_command:
      typeof (customModes as Record<string, unknown>).cli_command === 'string'
        ? String((customModes as Record<string, unknown>).cli_command)
        : isCli
          ? tool.slug
          : '',
    notes: isCli
      ? 'Cannot execute directly inside the browser. Requires an authorised local Zyvera CLI agent and explicit target authorisation.'
      : 'Not distributed as a standalone CLI binary.',
  };

  const selfHostedBlueprint: DerivedIntegrationBlueprint = {
    integration_type: 'self_hosted',
    status: isSelfHosted ? 'requires_self_host' : 'unsupported',
    requires_authorization: true,
    endpoint_or_command: tool.github_url || tool.official_url,
    notes: isSelfHosted
      ? 'Supports self-hosted deployment (e.g., Docker or local server). Configure your instance URL in future integration settings.'
      : 'Operates primarily as a hosted web service or local desktop/CLI utility rather than a self-hosted server.',
  };

  const mcpBlueprint: DerivedIntegrationBlueprint = {
    integration_type: 'mcp_server',
    status: isMcp ? 'ready' : apiStatus !== 'unsupported' || isCli ? 'planned' : 'unsupported',
    requires_authorization: true,
    endpoint_or_command:
      typeof (customModes as Record<string, unknown>).mcp_transport === 'string'
        ? String((customModes as Record<string, unknown>).mcp_transport)
        : isMcp
          ? 'stdio / streamable-http (MCP)'
          : '',
    notes: isMcp
      ? 'Native Model Context Protocol (MCP) resource/server for authorised agent tool calling.'
      : 'Compatible with future MCP wrapper integration via authorised local agent or API bridge.',
  };

  return [websiteBlueprint, apiBlueprint, cliBlueprint, selfHostedBlueprint, mcpBlueprint];
}

export function syncExecutionIntegrations(
  db: DatabaseSync,
  toolId: string,
  blueprints: DerivedIntegrationBlueprint[]
): void {
  const now = new Date().toISOString();
  const upsert = db.prepare(`
    INSERT INTO execution_integrations (id, tool_id, integration_type, status, requires_authorization, endpoint_or_command, notes, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (tool_id, integration_type) DO UPDATE SET
      status = excluded.status,
      requires_authorization = excluded.requires_authorization,
      endpoint_or_command = excluded.endpoint_or_command,
      notes = excluded.notes,
      updated_at = excluded.updated_at
  `);
  for (const bp of blueprints) {
    upsert.run(
      `int_${crypto.randomUUID()}`,
      toolId,
      bp.integration_type,
      bp.status,
      bp.requires_authorization ? 1 : 0,
      bp.endpoint_or_command,
      bp.notes,
      now
    );
  }
}
