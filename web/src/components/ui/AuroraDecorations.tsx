export function ZyveraLogo({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 504 412"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="zyveraBrandMarkGrad" x1="20" y1="10" x2="480" y2="400" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C5B0FF" />
          <stop offset="50%" stopColor="#B093FF" />
          <stop offset="100%" stopColor="#9670E8" />
        </linearGradient>
      </defs>
      <path
        d="M 118 10 H 426 C 468 10 492 42 466 90 L 454 109 L 276 287 H 200 L 377 109 C 390 88 378 61 344 61 H 138 C 114 61 106 82 111 100 C 114 107 122 109 134 109 H 236 L 190 156 H 52 C 14 156 4 128 16 100 L 84 26 C 96 14 106 10 118 10 Z"
        fill="url(#zyveraBrandMarkGrad)"
      />
      <path
        d="M 259 109 H 340 L 144 305 C 128 321 130 339 156 339 H 344 C 362 339 374 331 384 316 L 396 290 C 398 282 394 274 382 274 H 311 L 354 225 H 458 C 492 225 500 256 486 290 L 392 384 C 378 397 368 400 352 400 H 54 C 20 400 14 364 38 332 L 259 109 Z"
        fill="url(#zyveraBrandMarkGrad)"
      />
    </svg>
  );
}

export function HeroAccentStrokes({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 42 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="accentTickGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9670E8" />
          <stop offset="100%" stopColor="#D6C4FF" />
        </linearGradient>
      </defs>
      <path d="M5 12C12 10 21 8.5 28 8" stroke="url(#accentTickGrad)" strokeWidth="4" strokeLinecap="round" />
      <path d="M9 21C18 19.8 27 19.4 35 19.5" stroke="url(#accentTickGrad)" strokeWidth="4" strokeLinecap="round" />
      <path d="M5 30.5C13 30.2 21 31 28 32.5" stroke="url(#accentTickGrad)" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function AuroraTorusLeft({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 300 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="torusBody" cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="28%" stopColor="#F6E6FF" />
          <stop offset="62%" stopColor="#C7AEFF" />
          <stop offset="88%" stopColor="#A6C8FF" />
          <stop offset="100%" stopColor="#9670E8" stopOpacity="0.65" />
        </radialGradient>
        <linearGradient id="torusRim" x1="20" y1="40" x2="220" y2="250" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#FFE1FA" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#C9E4FF" stopOpacity="0.85" />
        </linearGradient>
        <radialGradient id="torusShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#9670E8" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#9670E8" stopOpacity="0" />
        </radialGradient>
        <filter id="softGlowL" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <ellipse cx="105" cy="282" rx="76" ry="18" fill="url(#torusShadow)" />
      <g filter="url(#softGlowL)">
        <path
          d="M54 58C124 44 190 95 190 162C190 228 134 268 72 252C12 236 -18 182 -8 124C2 78 24 64 54 58Z"
          stroke="url(#torusBody)"
          strokeWidth="44"
          strokeLinecap="round"
        />
        <path
          d="M46 58C118 46 184 98 186 160"
          stroke="url(#torusRim)"
          strokeWidth="12"
          strokeLinecap="round"
          opacity="0.85"
        />
        <path
          d="M180 174C168 232 108 260 54 244"
          stroke="#FFFFFF"
          strokeWidth="8"
          strokeLinecap="round"
          opacity="0.55"
        />
      </g>
    </svg>
  );
}

export function AuroraInfinityRight({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 300"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="infRibbonA" x1="35" y1="65" x2="325" y2="215" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#CBE4FF" />
          <stop offset="32%" stopColor="#FFFFFF" />
          <stop offset="64%" stopColor="#E6CCFF" />
          <stop offset="100%" stopColor="#B895FF" />
        </linearGradient>
        <linearGradient id="infRibbonB" x1="65" y1="215" x2="310" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C7AEFF" />
          <stop offset="48%" stopColor="#FADCF8" />
          <stop offset="100%" stopColor="#D6ECFF" />
        </linearGradient>
        <radialGradient id="infShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#9670E8" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#9670E8" stopOpacity="0" />
        </radialGradient>
        <filter id="softGlowR" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <ellipse cx="225" cy="242" rx="95" ry="20" fill="url(#infShadow)" />
      <g filter="url(#softGlowR)" transform="rotate(-12 195 145)">
        <path
          d="M52 145C52 104 92 78 134 94C178 110 202 184 248 198C290 210 330 182 330 140C330 98 288 74 244 92C200 110 176 184 132 198C88 212 52 186 52 145Z"
          stroke="url(#infRibbonA)"
          strokeWidth="38"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M52 145C52 104 92 78 134 94C178 110 202 184 248 198C290 210 330 182 330 140"
          stroke="url(#infRibbonB)"
          strokeWidth="14"
          strokeLinecap="round"
          opacity="0.82"
        />
        <path
          d="M72 114C102 86 146 98 182 140"
          stroke="#FFFFFF"
          strokeWidth="7"
          strokeLinecap="round"
          opacity="0.72"
        />
      </g>
    </svg>
  );
}

export function AuroraDirectoryWatermark({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 420 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="dirWaterGrad" x1="20" y1="20" x2="390" y2="165" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="45%" stopColor="#EDE6FF" stopOpacity="0.88" />
          <stop offset="80%" stopColor="#D8ECFF" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#C7AEFF" stopOpacity="0.65" />
        </linearGradient>
      </defs>
      <path
        d="M36 156C66 86 132 28 196 38C252 46 218 148 278 158C336 168 386 92 406 24"
        stroke="url(#dirWaterGrad)"
        strokeWidth="36"
        strokeLinecap="round"
      />
      <path
        d="M44 148C78 86 138 36 196 44"
        stroke="#FFFFFF"
        strokeWidth="10"
        strokeLinecap="round"
        opacity="0.78"
      />
    </svg>
  );
}
