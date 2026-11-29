/** 흰 테두리 스티커 느낌의 장식 SVG 모음 */

type P = { className?: string; color?: string; style?: React.CSSProperties };

export function Star({ className, color = "var(--butter)", style }: P) {
  return (
    <svg viewBox="0 0 48 48" className={className} style={style} aria-hidden>
      <path
        d="M24 3l5.6 13.2L44 17.6l-10.9 9.5L36.4 42 24 34.4 11.6 42l3.3-14.9L4 17.6l14.4-1.4z"
        fill={color}
        stroke="var(--ink)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Heart({ className, color = "var(--pink)", style }: P) {
  return (
    <svg viewBox="0 0 48 48" className={className} style={style} aria-hidden>
      <path
        d="M24 42S5 30.5 5 17.5C5 11 10 6 16 6c3.7 0 6.4 1.8 8 4.6C25.6 7.8 28.3 6 32 6c6 0 11 5 11 11.5C43 30.5 24 42 24 42z"
        fill={color}
        stroke="var(--ink)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M13 15c1-2.5 3-3.6 5-3.6" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function Sparkle({ className, color = "#fff", style }: P) {
  return (
    <svg viewBox="0 0 40 40" className={className} style={style} aria-hidden>
      <path
        d="M20 2c1.6 9.4 8.6 16.4 18 18-9.4 1.6-16.4 8.6-18 18-1.6-9.4-8.6-16.4-18-18 9.4-1.6 16.4-8.6 18-18z"
        fill={color}
        stroke="var(--ink)"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Mic({ className, style }: P) {
  return (
    <svg viewBox="0 0 120 200" className={className} style={style} aria-hidden>
      {/* 손잡이 */}
      <path d="M44 92h32l-6 96a10 10 0 0 1-20 0z" fill="#2b2833" stroke="var(--ink)" strokeWidth="4" />
      <rect x="40" y="86" width="40" height="16" rx="5" fill="var(--lilac)" stroke="var(--ink)" strokeWidth="4" />
      <path d="M56 120h8M56 134h8" stroke="#6b6577" strokeWidth="4" strokeLinecap="round" />
      {/* 헤드 */}
      <circle cx="60" cy="52" r="42" fill="#e9e6f2" stroke="var(--ink)" strokeWidth="4" />
      <path
        d="M24 40h72M20 56h80M26 72h68M44 14v76M60 10v84M76 14v76"
        stroke="#b7b1c7"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="60" cy="52" r="42" fill="none" stroke="var(--ink)" strokeWidth="4" />
      <path d="M36 30c5-8 12-12 20-13" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function Lightstick({ className, color = "var(--mint)", style }: P) {
  return (
    <svg viewBox="0 0 80 180" className={className} style={style} aria-hidden>
      <rect x="30" y="80" width="20" height="92" rx="8" fill="#fff" stroke="var(--ink)" strokeWidth="4" />
      <rect x="26" y="74" width="28" height="14" rx="5" fill="var(--pink)" stroke="var(--ink)" strokeWidth="4" />
      <circle cx="40" cy="42" r="34" fill={color} stroke="var(--ink)" strokeWidth="4" />
      <path
        d="M40 22l5 11 12 1.2-9 8 2.6 11.8L40 48l-10.6 6 2.6-11.8-9-8 12-1.2z"
        fill="#fff"
        stroke="var(--ink)"
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </svg>
  );
}
