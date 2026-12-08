import { useEffect, useState } from 'react';
import {
  ExternalLink,
  KeyRound,
  Lock,
  Plug,
  Server,
  ShieldAlert,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { api } from '../services/api';
import { Badge, Breadcrumbs } from './ui/Primitives';

export function ArchitecturePage() {
  const [data, setData] = useState<{
    policy: {
      browser_direct_cli_execution: boolean;
      requires_explicit_target_authorization: boolean;
      disclaimer: string;
    };
    summary: { integration_type: string; status: string; count: number }[];
  } | null>(null);

  useEffect(() => {
    api.getIntegrationsSummary().then(setData).catch(() => null);
  }, []);

  const pillars = [
    {
      key: 'website_launch',
      title: '1. Website-Launch Integrations',
      Icon: ExternalLink,
      desc: 'Opens verified external web platforms with rel="noopener noreferrer". Zyvera never proxies credentials or scrapes protected portals behind CAPTCHAs.',
      rule: 'Ready immediately for all browser-accessible intelligence sources.',
    },
    {
      key: 'api_lookup',
      title: '2. API-Based Lookups',
      Icon: KeyRound,
      desc: 'Distinguishes open public APIs (e.g., RIPEstat, OSV.dev, OpenAlex, NVD) from keyed/paid APIs (Shodan, VirusTotal, AbuseIPDB, HIBP).',
      rule: 'User/organization API keys stored encrypted server-side; executes only on explicit analyst invocation.',
    },
    {
      key: 'local_cli',
      title: '3. Authorised Local CLI Agent',
      Icon: Terminal,
      desc: 'CLI tools (Sherlock, Maigret, Amass, Subfinder, Nmap, ExifTool, TruffleHog) cannot run directly inside a web browser sandbox.',
      rule: 'Architecture reserves a signed local Zyvera Agent runner with allowlisted commands and explicit target authorization.',
    },
    {
      key: 'self_hosted',
      title: '4. Self-Hosted Tool Integrations',
      Icon: Server,
      desc: 'Connects to analyst-managed containers/servers such as MISP, OpenCTI, IntelOwl, Timesketch, MobSF, Ollama, and SearXNG.',
      rule: 'Configurable local/VPN endpoint URLs with role-based access control.',
    },
    {
      key: 'mcp_server',
      title: '5. MCP (Model Context Protocol) Integrations',
      Icon: Plug,
      desc: 'Exposes verified OSINT lookups as standardized MCP tools/resources over stdio or Streamable HTTP for AI-assisted workflows.',
      rule: 'Human-in-the-loop approval required before any active lookup or enrichment step.',
    },
  ];

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-4 sm:p-6 lg:p-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Execution & MCP Hub' }]} />

      <section className="aurora-header-banner rounded-3xl border border-[#EDE6FF] p-6 sm:p-8 shadow-porcelain space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#9670E8]">
          <Sparkles className="w-4 h-4" />
          Zyvera Integration Architecture &amp; Investigation Safeguards
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#242033]">
          Future Execution &amp; Safeguard Architecture
        </h1>
        <p className="max-w-3xl text-sm text-[#777184] leading-relaxed">
          Zyvera OSINT Nexus separates passive browser links, programmatic API lookups, local CLI
          tools, self-hosted platforms, and Model Context Protocol (MCP) bridges so analysts always
          know where and how a tool runs.
        </p>
        <Badge tone="amber" className="rounded-xl px-4 py-2 text-xs">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          {data?.policy.disclaimer ||
            'Never execute active scans against third-party systems without explicit written authorisation.'}
        </Badge>
      </section>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {pillars.map((p) => {
          const Icon = p.Icon;
          const rows = (data?.summary || []).filter((s) => s.integration_type === p.key);
          return (
            <div
              key={p.key}
              className="porcelain-card rounded-2xl p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F2FC] border border-[#EDE6FF] text-[#7C53D8]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="font-display text-sm font-bold text-[#242033]">{p.title}</h2>
                </div>
                <p className="text-xs leading-relaxed text-[#777184]">{p.desc}</p>
                <div className="rounded-xl border border-[#EDE6FF] bg-[#FAF9FF] p-3 text-[11px] text-[#554F63] flex items-start gap-2">
                  <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#7C53D8]" />
                  <span>{p.rule}</span>
                </div>
              </div>

              {rows.length > 0 && (
                <div className="border-t border-[#F1ECFA] pt-3 space-y-1.5 text-xs">
                  {rows.map((r) => (
                    <div
                      key={`${r.integration_type}-${r.status}`}
                      className="flex justify-between font-mono"
                    >
                      <span className="text-[#777184]">{r.status}</span>
                      <span className="font-semibold text-[#6B45D1]">{r.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
