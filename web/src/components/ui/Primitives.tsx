import { Link } from 'react-router-dom';
import {
  ChevronRight,
  Cpu,
  Globe,
  Monitor,
  Server,
  Terminal,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';

type BadgeTone = 'lavender' | 'neutral' | 'emerald' | 'amber' | 'rose' | 'icy';

const TONE_MAP: Record<BadgeTone, string> = {
  lavender: 'bg-[#F1ECFA] text-[#6B45D1] border-[#E3D8FD]',
  neutral: 'bg-[#FAF9FF] text-[#777184] border-[#EDE6FF]',
  emerald: 'bg-[#ECFBF6] text-[#17825E] border-[#C9EFE2]',
  amber: 'bg-[#FFF7EB] text-[#B86818] border-[#FDE2BA]',
  rose: 'bg-[#FFF1F5] text-[#C93B66] border-[#FFD5E2]',
  icy: 'bg-[#EDF5FF] text-[#2866CC] border-[#D2E4FF]',
};

export function Badge({
  children,
  tone = 'lavender',
  className = '',
  title,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${TONE_MAP[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export interface CrumbItem {
  label: string;
  to?: string;
}

export function Breadcrumbs({ items }: { items: CrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#777184]">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
            {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-[#B4ABC9]" />}
            {item.to && !isLast ? (
              <Link to={item.to} className="hover:text-[#7C53D8] transition-colors">
                {item.label}
              </Link>
            ) : (
              <span className={isLast ? 'font-medium text-[#242033]' : ''}>{item.label}</span>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export function StatCard({
  label,
  value,
  sublabel,
  Icon,
  tone = 'lavender',
}: {
  label: string;
  value: string | number;
  sublabel: string;
  Icon: LucideIcon;
  tone?: BadgeTone;
}) {
  return (
    <div className="porcelain-card rounded-2xl p-5 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="text-xs font-medium text-[#777184]">{label}</div>
        <div className="mt-1.5 font-display text-3xl font-bold tracking-tight text-[#242033]">
          {value}
        </div>
        <div className="mt-1 text-xs text-[#777184]">{sublabel}</div>
      </div>
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${TONE_MAP[tone]}`}
      >
        <Icon className="w-5 h-5" />
      </div>
    </div>
  );
}

export function PlatformGlyphRow({
  environments,
  operatingSystems,
}: {
  environments: string[];
  operatingSystems: string[];
}) {
  const combined = [...environments, ...operatingSystems].map((x) => x.toLowerCase());
  const icons: { key: string; title: string; Icon: LucideIcon }[] = [];

  if (combined.some((v) => v.includes('browser') || v.includes('web'))) {
    icons.push({ key: 'web', title: 'Browser / Web Platform', Icon: Globe });
  }
  if (combined.some((v) => v.includes('linux') || v.includes('kali') || v.includes('cli'))) {
    icons.push({ key: 'cli', title: 'Linux / CLI', Icon: Terminal });
  }
  if (combined.some((v) => v.includes('windows') || v.includes('macos') || v.includes('desktop'))) {
    icons.push({ key: 'desktop', title: 'Desktop (Windows / macOS)', Icon: Monitor });
  }
  if (combined.some((v) => v.includes('self-hosted') || v.includes('docker'))) {
    icons.push({ key: 'self', title: 'Self-Hosted / Server', Icon: Server });
  }
  if (icons.length === 0) {
    icons.push({ key: 'api', title: operatingSystems.join(', ') || 'API / Utility', Icon: Cpu });
  }

  return (
    <div className="inline-flex items-center gap-1.5 text-[#8A839A]">
      {icons.slice(0, 3).map((item) => {
        const Icon = item.Icon;
        return (
          <span
            key={item.key}
            title={item.title}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#FAF9FF] border border-[#F1ECFA]"
          >
            <Icon className="w-3.5 h-3.5" />
          </span>
        );
      })}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="aurora-mist-panel rounded-2xl border border-[#EDE6FF] p-10 text-center space-y-3">
      <h3 className="font-display text-lg font-bold text-[#242033]">{title}</h3>
      <p className="mx-auto max-w-md text-xs text-[#777184] leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="aurora-primary-btn inline-flex items-center justify-center rounded-xl px-4 py-2 text-xs font-semibold text-white transition-all"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
