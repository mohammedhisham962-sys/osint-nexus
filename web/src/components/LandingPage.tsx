import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Database,
  ExternalLink,
  Globe,
  KeyRound,
  Layers,
  Lock,
  Menu,
  Plug,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import type { CatalogReport, Category, Tool } from '../types';
import { CategoryIcon } from './IconMapper';
import {
  AuroraInfinityRight,
  AuroraTorusLeft,
  HeroAccentStrokes,
  ZyveraLogo,
} from './ui/AuroraDecorations';
import { ToolEmblem } from './ui/ToolEmblem';

interface LandingPageProps {
  categories: Category[];
  totalTools: number;
  onSelectCategory: (slug: string) => void;
}

export function LandingPage({ categories, totalTools, onSelectCategory }: LandingPageProps) {
  const navigate = useNavigate();
  const [quickQuery, setQuickQuery] = useState('');
  const [report, setReport] = useState<CatalogReport | null>(null);
  const [featuredTools, setFeaturedTools] = useState<Tool[]>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    api.getReport().then(setReport).catch(() => null);
    api
      .queryTools({ tab: 'popular', sort: 'popular', limit: 6, page: 1 })
      .then((res) => setFeaturedTools(res.items))
      .catch(() => null);
  }, []);

  const handleQuickSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = quickQuery.trim();
    navigate(trimmed ? `/directory?q=${encodeURIComponent(trimmed)}` : '/directory');
  };

  const groups = Array.from(new Set(categories.map((c) => c.group_name)));
  const verifiedTotal = report?.total_tools ?? totalTools;
  const totalCats = report?.total_categories ?? categories.length;

  const featureTriplet = [
    {
      title: 'Verified OSINT Directory',
      Icon: Layers,
      tint: 'bg-[#F3EBFF] text-[#8358DE]',
      desc: `${verifiedTotal}+ audited OSINT resources structured cleanly across ${totalCats} specialist intelligence categories.`,
    },
    {
      title: '12-Point Tool Telemetry',
      Icon: ShieldCheck,
      tint: 'bg-[#EDF5FF] text-[#3570DE]',
      desc: 'Confirmed OS support, pricing clarity, open-source licences, API availability, inputs & outputs.',
    },
    {
      title: 'MCP & Agent Readiness',
      Icon: Sparkles,
      tint: 'bg-[#F8EBFF] text-[#9A4CE0]',
      desc: 'Architected for safe browser launch, keyed API lookups, authorised local CLI agents & MCP workflows.',
    },
  ];

  const audienceCards = [
    {
      title: 'SOC Analysts & Incident Responders',
      Icon: ShieldCheck,
      desc: 'Pivot rapidly across IP/ASN ownership, passive DNS, sandbox verdicts, malware repositories, and public breach indicators during live triage.',
    },
    {
      title: 'Threat Intelligence Researchers',
      Icon: ShieldAlert,
      desc: 'Track adversary infrastructure, STIX/MISP feeds, CVE/EPSS exploitation probability, dark web sources, and brand exposure.',
    },
    {
      title: 'Digital Forensic Investigators',
      Icon: Database,
      desc: 'Locate verified tools for disk/mobile artifact extraction (ALEAPP/iLEAPP), memory analysis, EXIF inspection, and web preservation.',
    },
    {
      title: 'Cybersecurity Students & Learners',
      Icon: BookOpen,
      desc: 'Explore structured tools across 44 intelligence domains with transparent open-source licences and clear setup guidance.',
    },
  ];

  const integrationPillars = [
    {
      title: 'Website Launch',
      Icon: ExternalLink,
      detail: 'Safe external outbound launch with rel="noopener noreferrer".',
    },
    {
      title: 'API Lookups',
      Icon: KeyRound,
      detail: 'Clearly distinguishes public APIs from keyed or commercial endpoints.',
    },
    {
      title: 'Local CLI Agent',
      Icon: Terminal,
      detail: 'Command blueprints for authorised local runners — never fakes in-browser scans.',
    },
    {
      title: 'Self-Hosted Stack',
      Icon: Server,
      detail: 'Ready metadata for MISP, OpenCTI, IntelOwl, Timesketch, MobSF & Ollama.',
    },
    {
      title: 'MCP Integrations',
      Icon: Plug,
      detail: 'Model Context Protocol tool-calling schemas with human-in-the-loop approval.',
    },
  ];

  return (
    <div className="aurora-outer-frame min-h-screen w-full overflow-x-hidden p-2.5 sm:p-5 lg:p-7">
      {/* Main Framed Soft Aurora Stage */}
      <div className="mx-auto max-w-[1380px] rounded-[28px] lg:rounded-[36px] border border-white/95 shadow-aurora overflow-hidden aurora-landing-stage relative">
        {/* Centered Header Navigation (Image 1 Layout) */}
        <header className="relative z-20 mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <ZyveraLogo className="w-8 h-8" />
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-lg font-bold tracking-tight text-[#242033]">
                Zyvera
              </span>
              <span className="hidden sm:inline text-xs font-mono text-[#7C53D8]">
                OSINT Nexus
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#554F63]">
            <Link to="/" className="relative font-semibold text-[#7C53D8]">
              Overview
              <span
                className="absolute -bottom-2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[#9670E8]"
                aria-hidden="true"
              />
            </Link>
            <Link to="/directory" className="hover:text-[#242033] transition-colors">
              Tools Directory
            </Link>
            <Link to="/dashboard" className="hover:text-[#242033] transition-colors">
              Dashboard
            </Link>
            <Link to="/report" className="hover:text-[#242033] transition-colors">
              Verification Report
            </Link>
            <Link to="/architecture" className="hover:text-[#242033] transition-colors">
              MCP Hub
            </Link>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/directory"
              className="aurora-primary-btn inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition-all"
            >
              <span>Open Directory</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle platform menu"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#EDE6FF] bg-white/90 text-[#242033] shadow-sm hover:border-[#C7AEFF] transition-colors"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Quick Menu Dropdown Drawer */}
        {mobileMenuOpen && (
          <div className="relative z-30 mx-auto max-w-6xl px-5 pb-4 sm:px-8">
            <div className="rounded-2xl border border-[#EDE6FF] bg-white/95 backdrop-blur-md p-4 shadow-porcelain flex flex-wrap items-center justify-between gap-3 text-xs font-medium">
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/directory"
                  className="rounded-xl bg-[#F5F2FC] px-3.5 py-2 text-[#5B3BB8] font-semibold"
                >
                  All Tools ({verifiedTotal})
                </Link>
                <Link
                  to="/dashboard"
                  className="rounded-xl px-3.5 py-2 text-[#242033] hover:bg-[#FAF9FF]"
                >
                  Analyst Dashboard
                </Link>
                <Link
                  to="/bookmarks"
                  className="rounded-xl px-3.5 py-2 text-[#242033] hover:bg-[#FAF9FF]"
                >
                  Saved Bookmarks
                </Link>
                <Link
                  to="/report"
                  className="rounded-xl px-3.5 py-2 text-[#242033] hover:bg-[#FAF9FF]"
                >
                  Audit Report
                </Link>
                <Link
                  to="/architecture"
                  className="rounded-xl px-3.5 py-2 text-[#242033] hover:bg-[#FAF9FF]"
                >
                  Execution &amp; MCP Hub
                </Link>
                <Link
                  to="/admin"
                  className="rounded-xl px-3.5 py-2 text-[#242033] hover:bg-[#FAF9FF]"
                >
                  Admin Console
                </Link>
              </div>
              <Link
                to="/report"
                className="inline-flex items-center gap-1.5 text-[#7C53D8] font-semibold"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#17825E]" />
                {report?.verified_url_count ?? 210} Verified 2xx URLs
              </Link>
            </div>
          </div>
        )}

        {/* HERO COMPOSITION (Image 1 Spatial Rhythm + Sculptural 3D Ribbons) */}
        <section className="relative overflow-hidden px-5 pt-6 pb-12 sm:px-8 sm:pt-10 lg:pb-14">
          {/* Left Floating 3D Pearlescent Torus */}
          <div className="hidden lg:block absolute -left-20 xl:-left-12 top-16 w-48 xl:w-60 opacity-90 animate-aurora-float">
            <AuroraTorusLeft className="w-full h-auto" />
          </div>

          {/* Right Floating 3D Iridescent Infinity Ribbon */}
          <div className="hidden lg:block absolute -right-20 xl:-right-8 top-4 w-56 xl:w-72 opacity-90 animate-aurora-float">
            <AuroraInfinityRight className="w-full h-auto" />
          </div>

          <div className="relative z-10 mx-auto max-w-4xl text-center space-y-6">
            {/* Soft Aurora Pill Badge */}
            <div className="inline-flex items-center gap-2 rounded-full border border-white bg-white/85 px-4 py-1.5 text-xs font-medium text-[#554F63] shadow-porcelain">
              <Sparkles className="w-3.5 h-3.5 text-[#9670E8]" />
              <span>Zyvera Digital • Open Source Intelligence Platform</span>
            </div>

            {/* Hero Display Title */}
            <div className="relative inline-block">
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[62px] font-bold tracking-[-0.025em] leading-[1.08] text-[#242033]">
                Discover Verified
                <br />
                <span className="text-gradient-purple">OSINT</span> Intelligence
              </h1>
              <HeroAccentStrokes className="hidden sm:block w-8 h-8 absolute -right-11 bottom-2" />
            </div>

            <p className="mx-auto max-w-xl text-sm sm:text-base text-[#777184] leading-relaxed">
              Explore {verifiedTotal}+ legitimate Open Source Intelligence tools curated across{' '}
              {totalCats} disciplines — purpose-built for cybersecurity students, SOC analysts,
              threat researchers, and forensic investigators.
            </p>

            {/* Primary Dual CTAs */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link
                to="/directory"
                className="aurora-primary-btn inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white transition-all"
              >
                <span>Browse All {verifiedTotal} Tools</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-full border border-[#EDE6FF] bg-white px-6 py-3 text-sm font-semibold text-[#242033] shadow-porcelain hover:border-[#C7AEFF] hover:text-[#6B45D1] transition-all"
              >
                <span>Open Dashboard</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Integrated Translucent Quick Search Bar */}
            <form onSubmit={handleQuickSearch} className="mx-auto max-w-xl pt-2">
              <div className="aurora-glass-card flex items-center gap-2 rounded-full p-1.5 pl-4">
                <Search className="w-4 h-4 text-[#9670E8] shrink-0" />
                <input
                  type="text"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder="Search Sherlock, Shodan, VirusTotal, Bhuvan, ExifTool..."
                  aria-label="Quick search OSINT tools"
                  className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-[#242033] placeholder:text-[#8E879E] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#242033] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7C53D8] transition-colors shrink-0"
                >
                  Search
                </button>
              </div>
            </form>
          </div>

          {/* Three Translucent Porcelain Highlight Cards (Image 1 Lower Composition) */}
          <div className="relative z-10 mx-auto mt-12 max-w-5xl grid gap-4 sm:grid-cols-3">
            {featureTriplet.map((item) => {
              const Icon = item.Icon;
              return (
                <div
                  key={item.title}
                  className="aurora-glass-card rounded-2xl p-5 sm:p-6 text-left space-y-3 transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${item.tint}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="font-display text-base font-bold text-[#242033]">{item.title}</h2>
                  <p className="text-xs text-[#777184] leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Bottom Frosted Telemetry Trust Bar */}
          <div className="relative z-10 mx-auto mt-6 max-w-5xl aurora-glass-card rounded-2xl px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-[#777184]">
            <span className="font-medium text-[#554F63]">
              Built for verified defensive, forensic &amp; OSINT workflows
            </span>
            <div className="flex flex-wrap items-center gap-5 font-mono text-[11px] text-[#554F63]">
              <span className="inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#9670E8]" />
                {verifiedTotal} Canonical Tools
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#9670E8]" />
                {totalCats} Disciplines
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#17825E]" />
                {report?.verified_url_count ?? 210} Live 2xx Links
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ClipboardCheck className="w-3.5 h-3.5 text-[#9670E8]" />
                {report?.discontinued_tools.length ?? 6} Discontinued Flagged
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* BELOW-THE-FOLD COMPLETE PLATFORM INFORMATION */}
      <div className="mx-auto max-w-[1380px] space-y-14 px-2 py-12 sm:px-4">
        {/* Built For Investigators & Analysts */}
        <section className="space-y-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#9670E8]">
                Target Practitioners
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#242033]">
                One Unified Nexus Across Every Intelligence Role
              </h2>
            </div>
            <Link
              to="/directory"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C53D8] hover:underline"
            >
              Explore full directory <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {audienceCards.map((item) => {
              const Icon = item.Icon;
              return (
                <div key={item.title} className="porcelain-card rounded-2xl p-5 space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1ECFA] text-[#7C53D8]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-base font-bold text-[#242033]">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-[#777184]">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* All 44 OSINT Domains Explorer */}
        <section className="space-y-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#9670E8]">
                Complete Taxonomy ({categories.length} Categories)
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#242033]">
                Browse Intelligence Domains
              </h2>
            </div>
            <Link
              to="/directory"
              className="text-xs font-semibold text-[#7C53D8] hover:underline"
            >
              Open interactive workspace &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {groups.map((group) => {
              const groupCats = categories.filter((c) => c.group_name === group);
              return (
                <div key={group} className="porcelain-card rounded-2xl p-5 space-y-3 min-w-0">
                  <div className="flex items-center justify-between gap-2 border-b border-[#F1ECFA] pb-2.5">
                    <h3 className="font-display text-sm font-bold text-[#242033] truncate">
                      {group}
                    </h3>
                    <span className="font-mono text-[11px] text-[#777184] shrink-0">
                      {groupCats.length} categories
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {groupCats.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          onSelectCategory(cat.slug);
                          navigate(`/directory?category=${encodeURIComponent(cat.slug)}`);
                        }}
                        className="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-xl border border-[#EDE6FF] bg-[#FAF9FF] px-2.5 py-1.5 text-left text-xs text-[#242033] hover:border-[#C7AEFF] hover:bg-[#F1ECFA] transition-colors"
                      >
                        <CategoryIcon
                          name={cat.icon}
                          className="w-3.5 h-3.5 text-[#7C53D8] shrink-0"
                        />
                        <span className="truncate">{cat.name}</span>
                        <span className="rounded-full bg-white border border-[#EDE6FF] px-1.5 py-0.5 font-mono text-[10px] text-[#6B45D1] shrink-0">
                          {cat.total_tool_count ?? 0}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Featured Verified Tools Spotlight */}
        {featuredTools.length > 0 && (
          <section className="space-y-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#9670E8]">
                  Popular Resources
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#242033]">
                  Ready for Immediate Lookup &amp; Investigation
                </h2>
              </div>
              <Link
                to="/directory"
                className="text-xs font-semibold text-[#7C53D8] hover:underline"
              >
                Explore all {totalTools} tools &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featuredTools.map((tool) => (
                <div
                  key={tool.id}
                  className="porcelain-card rounded-2xl p-5 flex flex-col justify-between space-y-4 min-w-0"
                >
                  <div className="space-y-3 min-w-0">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <ToolEmblem
                          name={tool.name}
                          slug={tool.slug}
                          logoUrl={tool.logo_url}
                          categoryIcon={tool.main_category_icon}
                        />
                        <div className="min-w-0">
                          <Link
                            to={`/tools/${tool.slug}`}
                            className="block truncate font-display text-base font-bold text-[#242033] hover:text-[#7C53D8]"
                          >
                            {tool.name}
                          </Link>
                          <div className="truncate text-[11px] text-[#777184]">
                            {tool.main_category_name}
                          </div>
                        </div>
                      </div>
                      <span className="rounded-full border border-[#E3D8FD] bg-[#F1ECFA] px-2.5 py-0.5 text-[10px] font-semibold text-[#6B45D1] shrink-0">
                        Popular
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#777184] line-clamp-2">
                      {tool.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#F1ECFA] text-xs">
                    <span className="font-mono text-[11px] text-[#777184] truncate">
                      {tool.pricing}
                    </span>
                    <div className="flex items-center gap-3 shrink-0">
                      <Link
                        to={`/tools/${tool.slug}`}
                        className="font-semibold text-[#554F63] hover:text-[#7C53D8]"
                      >
                        Details
                      </Link>
                      <a
                        href={tool.official_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#7C53D8] hover:underline"
                      >
                        Visit Website <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Data Governance & Safeguard Architecture */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="porcelain-card rounded-3xl p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#9670E8]">
              <Lock className="w-4 h-4" /> Data Rules &amp; Audit Integrity
            </div>
            <h2 className="font-display text-xl font-bold text-[#242033]">
              Verified Links, Honest Statuses &amp; Zero Guesswork
            </h2>
            <ul className="space-y-2.5 text-xs leading-relaxed text-[#777184]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#17825E] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#242033]">Official Sources Only:</strong> Every tool links
                  to its verified official domain or repository with recorded audit timestamps.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#17825E] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#242033]">No Hidden Discontinued Tools:</strong> Archived
                  services (e.g. Twint, BGPView, WhatsMyName) are explicitly flagged{' '}
                  <code className="font-mono text-[#242033]">Discontinued</code>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#17825E] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#242033]">WAF &amp; Runtime Transparency:</strong>{' '}
                  Challenge-protected domains are flagged{' '}
                  <code className="font-mono text-[#242033]">challenge_blocked</code> honestly
                  without bypassing.
                </span>
              </li>
            </ul>
          </div>

          <div className="porcelain-card rounded-3xl p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#9670E8]">
              <Sparkles className="w-4 h-4" /> Execution &amp; MCP Readiness
            </div>
            <h2 className="font-display text-xl font-bold text-[#242033]">
              Architected for Safe Future Integrations
            </h2>
            <div className="space-y-2">
              {integrationPillars.map((p) => {
                const Icon = p.Icon;
                return (
                  <div
                    key={p.title}
                    className="flex items-start gap-3 rounded-xl border border-[#F1ECFA] bg-[#FAF9FF] p-3 text-xs"
                  >
                    <Icon className="w-4 h-4 text-[#7C53D8] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-[#242033]">{p.title}: </span>
                      <span className="text-[#777184]">{p.detail}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bottom Soft-Aurora CTA Footer */}
        <footer className="aurora-mist-panel rounded-3xl border border-[#EDE6FF] p-6 sm:p-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between shadow-porcelain">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-display text-lg font-bold text-[#242033]">
              <ZyveraLogo className="w-6 h-6" />
              Ready to Start Your Investigation?
            </div>
            <p className="text-xs text-[#777184]">
              Browse the searchable {categories.length}-category catalogue or review the live URL
              verification audit. Strictly for authorised defensive and forensic research.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              to="/directory"
              className="aurora-primary-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-white"
            >
              Launch Directory <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 rounded-full border border-[#EDE6FF] bg-white px-4 py-2.5 text-xs font-semibold text-[#242033] hover:border-[#C7AEFF]"
            >
              Admin Console
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
