import type { ThemeMode } from '../types/models';

export type LogoLockup = 'horizontal' | 'stacked' | 'mark' | 'wordmark';
export type LogoColorway = 'theme' | 'mono-black' | 'mono-white';

interface NexLogoProps {
  lockup?: LogoLockup;
  colorway?: LogoColorway;
  theme?: ThemeMode;
  className?: string;
}

/**
 * Exact geometric recreation of the NEXMUAAD logo from the Brand Guidelines PDF.
 * Flat color only: no glows, shadows, or gradients. Only the N diagonal and X take the accent.
 */
function resolvePalette(colorway: LogoColorway, theme: ThemeMode) {
  if (colorway === 'mono-black') {
    return { base: '#0E0F10', accent: '#0E0F10' };
  }
  if (colorway === 'mono-white') {
    return { base: '#F5F5F7', accent: '#F5F5F7' };
  }
  if (theme === 'dark') {
    return { base: '#F5F5F7', accent: '#7D00FF' };
  }
  return { base: '#0E0F10', accent: '#8AF500' };
}

function NMarkSvg({
  base,
  accent,
  height = 32,
}: {
  base: string;
  accent: string;
  height?: number;
}) {
  return (
    <svg
      height={height}
      viewBox="0 0 112 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0 block"
    >
      {/* Left stem + inner diagonal rib (Ink / Snow) */}
      <polygon points="0,20 19,39 19,74 0,93" fill={base} />
      <polygon points="0,20 19,20 71,72 52,72" fill={base} />
      {/* Accent diagonal bar (Nex Green / Nex Purple) */}
      <polygon points="0,0 26,0 102,76 76,76" fill={accent} />
      {/* Right stem (Ink / Snow) */}
      <polygon points="81,0 102,0 102,60 81,39" fill={base} />
    </svg>
  );
}

function WordmarkSvg({
  base,
  accent,
  height = 20,
}: {
  base: string;
  accent: string;
  height?: number;
}) {
  return (
    <svg
      height={height}
      viewBox="0 0 436 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="NEXMUAAD"
      role="img"
      className="shrink-0 block"
    >
      {/* N */}
      <path d="M2 42V2H7L34 36V2H39V42H34L7 8V42H2Z" fill={base} />
      {/* Triple-bar E */}
      <rect x="58" y="2" width="36" height="5.5" fill={base} />
      <rect x="58" y="19.25" width="36" height="5.5" fill={base} />
      <rect x="58" y="36.5" width="36" height="5.5" fill={base} />
      {/* Accent X */}
      <polygon points="113,2 121,2 135,17.5 149,2 157,2 139.5,22 157,42 149,42 135,26.5 121,42 113,42 130.5,22" fill={accent} />
      {/* M */}
      <path d="M174 42V2H180L198 30L216 2H222V42H217V11L198 39L179 11V42H174Z" fill={base} />
      {/* U */}
      <path d="M242 2H247V30C247 34.5 250.5 36.8 256 36.8H268C273.5 36.8 277 34.5 277 30V2H282V30.5C282 38 276 42 268.5 42H255.5C248 42 242 38 242 30.5V2Z" fill={base} />
      {/* A (open geometric chevron with bottom accent dotless notch) */}
      <path d="M298 42L318.5 2H323.5L344 42H338L331.5 29H310.5L304 42H298ZM313 24H329L321 8.5L313 24Z" fill={base} />
      {/* A */}
      <path d="M352 42L372.5 2H377.5L398 42H392L385.5 29H364.5L358 42H352ZM367 24H383L375 8.5L367 24Z" fill={base} />
      {/* D */}
      <path d="M408 2H421C430.5 2 436 8.5 436 22C436 35.5 430.5 42 421 42H408V2ZM413 7.2V36.8H420.5C427.5 36.8 430.8 32 430.8 22C430.8 12 427.5 7.2 420.5 7.2H413Z" fill={base} />
    </svg>
  );
}

export function NexLogo({
  lockup = 'horizontal',
  colorway = 'theme',
  theme = 'light',
  className = '',
}: NexLogoProps) {
  const { base, accent } = resolvePalette(colorway, theme);

  if (lockup === 'mark') {
    return (
      <span className={`inline-flex items-center select-none ${className}`}>
        <NMarkSvg base={base} accent={accent} height={34} />
      </span>
    );
  }

  if (lockup === 'wordmark') {
    return (
      <span className={`inline-flex items-center select-none ${className}`}>
        <WordmarkSvg base={base} accent={accent} height={18} />
      </span>
    );
  }

  if (lockup === 'stacked') {
    return (
      <span className={`inline-flex flex-col items-center gap-4 select-none ${className}`}>
        <NMarkSvg base={base} accent={accent} height={64} />
        <WordmarkSvg base={base} accent={accent} height={22} />
      </span>
    );
  }

  // Horizontal lockup for website header (minimum 140px width per Brand Guidelines)
  return (
    <span className={`inline-flex items-center gap-3 select-none whitespace-nowrap shrink-0 ${className}`}>
      <NMarkSvg base={base} accent={accent} height={26} />
      <WordmarkSvg base={base} accent={accent} height={15} />
    </span>
  );
}
