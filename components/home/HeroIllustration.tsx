// Placeholder-illustration (sol, hav, bohuslänsk stuga, vindkraft). Ersätts
// med ett foto via `<img>` i Hero.tsx när bilden är uppladdad till Storage.

export function HeroIllustration({ compact = false }: { compact?: boolean }) {
  const h = compact ? 580 : 620;
  return (
    <svg
      viewBox={`0 0 390 ${h}`}
      width="100%"
      height={h}
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 block w-full h-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="hs-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#D7E8EC" />
          <stop offset="55%" stopColor="#F3DFB2" />
          <stop offset="100%" stopColor="#E8C78E" />
        </linearGradient>
        <linearGradient id="hs-sea" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#5E8FA3" />
          <stop offset="100%" stopColor="#2F5A6D" />
        </linearGradient>
        <radialGradient id="hs-sun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#F6D77C" />
          <stop offset="60%" stopColor="#E8A33D" />
          <stop offset="100%" stopColor="#E8A33D" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="390" height={h - 190} fill="url(#hs-sky)" />
      <circle cx="270" cy="200" r="90" fill="url(#hs-sun)" />
      <circle cx="270" cy="200" r="42" fill="#F3D070" />
      <path
        d={`M 0 360 Q 60 335, 130 350 T 260 348 T 390 360 L 390 400 L 0 400 Z`}
        fill="#3A6A7C"
        opacity="0.6"
      />
      <rect x="0" y="390" width="390" height={h - 390} fill="url(#hs-sea)" />
      <path
        d="M 0 440 Q 50 435, 100 442 T 200 440 T 300 445 T 390 442"
        stroke="#8BB0BF"
        strokeWidth="1.2"
        fill="none"
        opacity="0.7"
      />
      <path
        d="M 0 470 Q 60 466, 120 472 T 240 470 T 390 472"
        stroke="#8BB0BF"
        strokeWidth="1.2"
        fill="none"
        opacity="0.6"
      />
      <path
        d={`M 0 500 Q 40 460, 90 478 Q 140 496, 180 488 L 180 ${h} L 0 ${h} Z`}
        fill="#8B7355"
      />
      <g transform="translate(70 452)">
        <rect x="0" y="12" width="44" height="26" fill="#A63D2A" />
        <polygon points="-4,12 48,12 22,-2" fill="#3A1F18" />
        <polygon points="4,8 42,8 36,-2 10,-2" fill="#1E3A52" />
        <rect x="18" y="22" width="6" height="12" fill="#1C2A32" />
      </g>
      <g transform="translate(130 466)">
        <rect x="0" y="10" width="34" height="20" fill="#C9A34A" />
        <polygon points="-3,10 37,10 17,-1" fill="#3A1F18" />
        <rect x="14" y="18" width="4" height="10" fill="#1C2A32" />
      </g>
      <g transform="translate(320 345)" opacity="0.75">
        <rect x="-0.8" y="-24" width="1.6" height="24" fill="#2A3A42" />
        <g transform="translate(0 -24)">
          <line x1="0" y1="0" x2="0" y2="-16" stroke="#2A3A42" strokeWidth="1.6" />
          <line x1="0" y1="0" x2="14" y2="7" stroke="#2A3A42" strokeWidth="1.6" />
          <line x1="0" y1="0" x2="-14" y2="7" stroke="#2A3A42" strokeWidth="1.6" />
        </g>
      </g>
    </svg>
  );
}
