import { useEffect, useState } from 'react';
import { CategoryIcon } from '../IconMapper';

interface EmblemPalette {
  bg: string;
  border: string;
  text: string;
}

const PALETTES: EmblemPalette[] = [
  { bg: 'bg-[#F1ECFA]', border: 'border-[#E2D6FD]', text: 'text-[#7C53D8]' },
  { bg: 'bg-[#EAF4FF]', border: 'border-[#CFE5FF]', text: 'text-[#2D6CDF]' },
  { bg: 'bg-[#FFF0F5]', border: 'border-[#FFD9E7]', text: 'text-[#D64572]' },
  { bg: 'bg-[#ECFBF6]', border: 'border-[#CAEFE2]', text: 'text-[#188C68]' },
  { bg: 'bg-[#EEF1FF]', border: 'border-[#D7DEFF]', text: 'text-[#4B5DE2]' },
  { bg: 'bg-[#FFF6EB]', border: 'border-[#FFE2C2]', text: 'text-[#C86E1D]' },
  { bg: 'bg-[#F7EEFF]', border: 'border-[#EAD6FF]', text: 'text-[#894CD8]' },
  { bg: 'bg-[#ECFBFF]', border: 'border-[#CBEFFF]', text: 'text-[#0E83A8]' },
];

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function ToolEmblem({
  name,
  slug,
  logoUrl,
  categoryIcon,
  size = 'md',
}: {
  name: string;
  slug: string;
  logoUrl?: string | null;
  categoryIcon?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [logoUrl]);

  const sizeCls =
    size === 'lg'
      ? 'h-14 w-14 rounded-2xl'
      : size === 'sm'
        ? 'h-8 w-8 rounded-lg'
        : 'h-10 w-10 rounded-xl';

  const paddingCls = size === 'lg' ? 'p-2' : size === 'sm' ? 'p-1' : 'p-1.5';
  const iconCls = size === 'lg' ? 'w-6 h-6' : size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';

  if (logoUrl && !imgFailed) {
    return (
      <div
        className={`flex ${sizeCls} ${paddingCls} shrink-0 items-center justify-center overflow-hidden border border-[#EDE6FF] bg-white shadow-[0_1px_4px_rgba(36,32,51,0.05)]`}
      >
        <img
          src={logoUrl}
          alt={`${name} official logo`}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-contain rounded-[6px]"
        />
      </div>
    );
  }

  const palette = PALETTES[hashString(slug || name) % PALETTES.length];
  return (
    <div
      className={`flex ${sizeCls} shrink-0 items-center justify-center border ${palette.border} ${palette.bg} ${palette.text}`}
      aria-hidden="true"
    >
      <CategoryIcon name={categoryIcon} className={iconCls} />
    </div>
  );
}
