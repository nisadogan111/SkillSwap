type MotifProps = {
  className?: string;
};

export function PuffyStar({ className }: MotifProps) {
  return (
    <svg className={className} viewBox="0 0 80 80" aria-hidden="true">
      <defs>
        <radialGradient id="puffy-star-fill" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fff7fd" />
          <stop offset="38%" stopColor="#ff8ae6" />
          <stop offset="100%" stopColor="#ff4fd8" />
        </radialGradient>
      </defs>
      <path
        d="M40 6.5 48.8 28l22.7 1.6-17.4 14.6 5.6 22.1L40 54.8 20.3 66.3l5.6-22.1L8.5 29.6 31.2 28 40 6.5Z"
        fill="url(#puffy-star-fill)"
        stroke="#dde3ee"
        strokeWidth="1.4"
      />
      <circle cx="30" cy="28" r="3.2" fill="#fff" opacity="0.8" />
    </svg>
  );
}

export function SaturnMotif({ className }: MotifProps) {
  return (
    <svg className={className} viewBox="0 0 120 80" aria-hidden="true">
      <ellipse cx="60" cy="42" rx="46" ry="12" fill="none" stroke="#dde3ee" strokeWidth="3" />
      <circle cx="60" cy="40" r="18" fill="#c9d2e3" />
      <circle cx="54" cy="34" r="5" fill="#f6f7fb" opacity="0.7" />
      <ellipse cx="60" cy="42" rx="46" ry="12" fill="none" stroke="#8b5cf6" strokeWidth="1.2" opacity="0.7" />
    </svg>
  );
}

export function SunMotif({ className }: MotifProps) {
  return (
    <svg className={className} viewBox="0 0 88 88" aria-hidden="true">
      <g stroke="#e9be63" strokeWidth="2.4" strokeLinecap="round">
        <path d="M44 6v10M44 72v10M6 44h10M72 44h10M16 16l7 7M65 65l7 7M72 16l-7 7M23 65l-7 7" />
      </g>
      <circle cx="44" cy="44" r="18" fill="#e9be63" />
      <circle cx="38" cy="41" r="2.2" fill="#06060b" />
      <circle cx="50" cy="41" r="2.2" fill="#06060b" />
      <path d="M37 50c3 3 11 3 14 0" fill="none" stroke="#06060b" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function MoonMotif({ className }: MotifProps) {
  return (
    <svg className={className} viewBox="0 0 72 72" aria-hidden="true">
      <circle cx="36" cy="36" r="24" fill="#f6f7fb" />
      <circle cx="46" cy="30" r="20" fill="#06060b" opacity="0.18" />
      <circle cx="28" cy="32" r="2" fill="#8b5cf6" />
      <circle cx="40" cy="32" r="2" fill="#8b5cf6" />
      <path d="M28 42c3 3 9 3 12 0" fill="none" stroke="#1d6fe0" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function JellyfishMotif({ className }: MotifProps) {
  return (
    <svg className={className} viewBox="0 0 70 90" aria-hidden="true">
      <path d="M12 38c0-16 10-28 23-28s23 12 23 28c-8 6-38 6-46 0Z" fill="#1d6fe0" opacity="0.45" />
      <path d="M18 40c2 16 2 28 0 40M30 42c1 14 1 26-1 38M40 42c-1 14-1 26 1 38M52 40c-2 16-2 28 0 40" fill="none" stroke="#7dd3fc" strokeWidth="2" strokeLinecap="round" />
      <circle cx="28" cy="30" r="2" fill="#f6f7fb" />
      <circle cx="42" cy="30" r="2" fill="#f6f7fb" />
    </svg>
  );
}

export function ShellMotif({ className }: MotifProps) {
  return (
    <svg className={className} viewBox="0 0 80 64" aria-hidden="true">
      <path d="M40 8c18 0 30 16 30 30 0 12-12 18-30 18S10 50 10 38C10 24 22 8 40 8Z" fill="#f6f7fb" opacity="0.88" />
      <path d="M40 12v40M28 18c4 12 4 24 0 34M52 18c-4 12-4 24 0 34" fill="none" stroke="#dde3ee" strokeWidth="1.6" />
      <circle cx="40" cy="46" r="3" fill="#ff4fd8" />
    </svg>
  );
}

export function StarLogo({ className }: MotifProps) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <radialGradient id="logo-star" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fff" />
          <stop offset="45%" stopColor="#ff8ae6" />
          <stop offset="100%" stopColor="#ff4fd8" />
        </radialGradient>
      </defs>
      <path
        d="M16 2.8 19.4 12l9.6.6-7.4 6.2 2.4 9.4L16 23.2 8 28.2l2.4-9.4L3 12.6 12.6 12 16 2.8Z"
        fill="url(#logo-star)"
        stroke="#dde3ee"
        strokeWidth="1"
      />
    </svg>
  );
}
