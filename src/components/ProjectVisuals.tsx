import type { ProjectVisualType, ServiceVisualType, ThemeMode } from '../types/models';

export function HeroTechnicalVisual({ theme }: { theme: ThemeMode }) {
  const stroke = theme === 'dark' ? '#3A2E4D' : '#CFD9C3';
  const base = theme === 'dark' ? '#F5F5F7' : '#0E0F10';
  const accent = theme === 'dark' ? '#7D00FF' : '#8AF500';
  const accentSoft = theme === 'dark' ? '#B085FF' : '#3D7000';
  const panel = theme === 'dark' ? '#12101A' : '#F5F8F1';

  return (
    <div className="relative w-full h-full min-h-[340px] lg:min-h-[440px] border border-theme surface-secondary bg-tech-grid overflow-hidden flex items-center justify-center p-6 lg:p-10">
      {/* Subtle architectural coordinate hairlines */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between font-mono-tech text-[11px] text-theme-muted">
        <span>NEXMUAAD // DIGITAL SOLUTIONS</span>
        <span className="tabular-nums">2026</span>
      </div>

      {/* Abstract geometric vector composition */}
      <svg
        viewBox="0 0 460 360"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full max-w-[440px] h-auto"
        aria-label="Abstract geometric technical schematic featuring the NEXMUAAD N mark"
        role="img"
      >
        {/* Outer architectural frame */}
        <rect x="28" y="28" width="404" height="304" stroke={stroke} strokeWidth="1" />
        <line x1="28" y1="104" x2="432" y2="104" stroke={stroke} strokeWidth="1" strokeDasharray="4 4" />
        <line x1="28" y1="256" x2="432" y2="256" stroke={stroke} strokeWidth="1" strokeDasharray="4 4" />
        <line x1="154" y1="28" x2="154" y2="332" stroke={stroke} strokeWidth="1" strokeDasharray="4 4" />
        <line x1="306" y1="28" x2="306" y2="332" stroke={stroke} strokeWidth="1" strokeDasharray="4 4" />

        {/* Crosshair ticks */}
        <path d="M148 104H160M154 98V110" stroke={accentSoft} strokeWidth="1.2" />
        <path d="M300 256H312M306 250V262" stroke={accentSoft} strokeWidth="1.2" />
        <path d="M300 104H312M306 98V110" stroke={accentSoft} strokeWidth="1.2" />
        <path d="M148 256H160M154 250V262" stroke={accentSoft} strokeWidth="1.2" />

        {/* Isometric system layer plates */}
        <polygon points="230,68 358,142 230,216 102,142" fill={panel} stroke={stroke} strokeWidth="1" />
        <polygon points="230,144 358,218 230,292 102,218" fill={panel} stroke={stroke} strokeWidth="1" />
        <line x1="102" y1="142" x2="102" y2="218" stroke={stroke} strokeWidth="1" />
        <line x1="358" y1="142" x2="358" y2="218" stroke={stroke} strokeWidth="1" />
        <line x1="230" y1="216" x2="230" y2="292" stroke={stroke} strokeWidth="1" />

        {/* Clean flat NEXMUAAD N mark anchored at center */}
        <g transform="translate(154, 114)">
          <polygon points="0,30 28,58 28,111 0,139" fill={base} />
          <polygon points="0,30 28,30 106,108 78,108" fill={base} />
          <polygon points="0,0 39,0 153,114 114,114" fill={accent} />
          <polygon points="121,0 153,0 153,90 121,58" fill={base} />
        </g>

        {/* Minimal corner registration marks */}
        <path d="M28 48V28H48" stroke={base} strokeWidth="1.5" />
        <path d="M412 28H432V48" stroke={base} strokeWidth="1.5" />
        <path d="M28 312V332H48" stroke={base} strokeWidth="1.5" />
        <path d="M412 332H432V312" stroke={base} strokeWidth="1.5" />
      </svg>

      {/* Bottom modular capability strip */}
      <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[11px] text-theme-muted border-t border-theme pt-3">
        <span>WEB APPLICATIONS</span>
        <span>E-COMMERCE</span>
        <span>BUSINESS SYSTEMS</span>
      </div>
    </div>
  );
}

export function ServiceSchematic({ type, theme }: { type: ServiceVisualType; theme: ThemeMode }) {
  const stroke = theme === 'dark' ? '#3A2E4D' : '#CBD6BE';
  const base = theme === 'dark' ? '#F5F5F7' : '#0E0F10';
  const accent = theme === 'dark' ? '#7D00FF' : '#8AF500';
  const accentText = theme === 'dark' ? '#B085FF' : '#3D7000';
  const surface = theme === 'dark' ? '#161321' : '#FFFFFF';

  if (type === 'fullstack') {
    return (
      <svg viewBox="0 0 360 190" fill="none" className="w-full h-auto" aria-hidden="true">
        <rect x="1" y="1" width="358" height="188" fill={surface} stroke={stroke} />
        {/* 3-tier architecture nodes */}
        <rect x="28" y="34" width="84" height="52" stroke={base} strokeWidth="1.2" />
        <text x="70" y="64" textAnchor="middle" fill={base} fontSize="11" fontFamily="Share Tech Mono">CLIENT UI</text>
        <rect x="138" y="34" width="84" height="52" fill={accent} />
        <text x="180" y="64" textAnchor="middle" fill={theme === 'dark' ? '#FFFFFF' : '#0E0F10'} fontSize="11" fontFamily="Share Tech Mono">API LAYER</text>
        <rect x="248" y="34" width="84" height="52" stroke={base} strokeWidth="1.2" />
        <text x="290" y="64" textAnchor="middle" fill={base} fontSize="11" fontFamily="Share Tech Mono">DATABASE</text>
        <line x1="112" y1="60" x2="138" y2="60" stroke={accentText} strokeWidth="1.5" />
        <line x1="222" y1="60" x2="248" y2="60" stroke={accentText} strokeWidth="1.5" />
        <rect x="28" y="114" width="144" height="44" stroke={stroke} strokeDasharray="3 3" />
        <text x="100" y="140" textAnchor="middle" fill={accentText} fontSize="10" fontFamily="Share Tech Mono">AUTH + RBAC</text>
        <rect x="188" y="114" width="144" height="44" stroke={stroke} strokeDasharray="3 3" />
        <text x="260" y="140" textAnchor="middle" fill={accentText} fontSize="10" fontFamily="Share Tech Mono">ERP / CRM / ADMIN</text>
        <line x1="180" y1="86" x2="180" y2="114" stroke={stroke} />
      </svg>
    );
  }

  if (type === 'ecommerce') {
    return (
      <svg viewBox="0 0 360 190" fill="none" className="w-full h-auto" aria-hidden="true">
        <rect x="1" y="1" width="358" height="188" fill={surface} stroke={stroke} />
        <rect x="26" y="28" width="90" height="86" stroke={stroke} />
        <rect x="34" y="36" width="74" height="42" fill={accent} opacity="0.9" />
        <rect x="34" y="88" width="46" height="6" fill={base} />
        <rect x="34" y="100" width="60" height="4" fill={stroke} />
        <rect x="135" y="28" width="90" height="86" stroke={base} strokeWidth="1.2" />
        <rect x="143" y="36" width="74" height="42" stroke={stroke} />
        <rect x="143" y="88" width="52" height="6" fill={base} />
        <rect x="143" y="100" width="64" height="4" fill={stroke} />
        <rect x="244" y="28" width="90" height="86" stroke={stroke} />
        <rect x="252" y="36" width="74" height="42" stroke={stroke} />
        <rect x="252" y="88" width="42" height="6" fill={base} />
        <rect x="252" y="100" width="62" height="4" fill={stroke} />
        <line x1="26" y1="138" x2="334" y2="138" stroke={stroke} />
        <text x="26" y="160" fill={accentText} fontSize="10" fontFamily="Share Tech Mono">CATALOG</text>
        <text x="138" y="160" fill={base} fontSize="10" fontFamily="Share Tech Mono">INVENTORY</text>
        <text x="254" y="160" fill={accentText} fontSize="10" fontFamily="Share Tech Mono">FULFILLMENT</text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 360 190" fill="none" className="w-full h-auto" aria-hidden="true">
      <rect x="1" y="1" width="358" height="188" fill={surface} stroke={stroke} />
      <rect x="28" y="28" width="304" height="24" stroke={stroke} />
      <rect x="38" y="37" width="44" height="6" fill={base} />
      <rect x="280" y="35" width="42" height="10" fill={accent} />
      <rect x="28" y="68" width="144" height="92" stroke={base} strokeWidth="1.2" />
      <rect x="40" y="82" width="92" height="8" fill={base} />
      <rect x="40" y="98" width="118" height="5" fill={stroke} />
      <rect x="40" y="110" width="104" height="5" fill={stroke} />
      <rect x="40" y="130" width="76" height="16" fill={accent} />
      <rect x="188" y="68" width="144" height="40" stroke={stroke} />
      <text x="260" y="92" textAnchor="middle" fill={accentText} fontSize="10" fontFamily="Share Tech Mono">BOOKING FLOW</text>
      <rect x="188" y="120" width="144" height="40" stroke={stroke} />
      <text x="260" y="144" textAnchor="middle" fill={base} fontSize="10" fontFamily="Share Tech Mono">AUTOMATION</text>
    </svg>
  );
}

export function ProjectVisual({
  type,
  title,
  theme,
  coverImageUrl,
}: {
  type: ProjectVisualType;
  title: string;
  theme: ThemeMode;
  coverImageUrl?: string;
}) {
  if (coverImageUrl && /^https?:\/\//.test(coverImageUrl)) {
    return (
      <div className="w-full aspect-[16/10] overflow-hidden border-b border-theme surface-secondary">
        <img
          src={coverImageUrl}
          alt={title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const stroke = theme === 'dark' ? '#3A2E4D' : '#CBD6BE';
  const base = theme === 'dark' ? '#F5F5F7' : '#0E0F10';
  const accent = theme === 'dark' ? '#7D00FF' : '#8AF500';
  const accentText = theme === 'dark' ? '#B085FF' : '#3D7000';
  const bg = theme === 'dark' ? '#12101A' : '#F5F8F1';

  return (
    <div className="w-full aspect-[16/10] border-b border-theme overflow-hidden" style={{ backgroundColor: bg }}>
      {type === 'ethikko' && (
        <svg viewBox="0 0 480 300" fill="none" className="w-full h-full" aria-hidden="true">
          <g stroke={stroke} strokeWidth="1">
            {[60, 120, 180, 240].map((y) => (
              <line key={y} x1="0" y1={y} x2="480" y2={y} />
            ))}
            {[80, 160, 240, 320, 400].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="300" />
            ))}
          </g>
          {/* Transit route network */}
          <polyline points="60,230 140,170 250,170 330,90 420,90" stroke={accent} strokeWidth="5" fill="none" />
          <polyline points="90,80 180,80 250,170 350,230 430,210" stroke={base} strokeWidth="2.5" fill="none" strokeDasharray="6 6" />
          {[
            [60, 230, 'STOP A'],
            [140, 170, 'HUB 01'],
            [250, 170, 'CENTRAL'],
            [330, 90, 'NORTH'],
            [420, 90, 'TERMINAL'],
          ].map(([cx, cy, label]) => (
            <g key={String(label)}>
              <rect x={Number(cx) - 7} y={Number(cy) - 7} width="14" height="14" fill={bg} stroke={base} strokeWidth="2" />
              <text x={Number(cx)} y={Number(cy) + 26} textAnchor="middle" fill={accentText} fontSize="10" fontFamily="Share Tech Mono">
                {label}
              </text>
            </g>
          ))}
          <text x="24" y="34" fill={base} fontSize="12" fontFamily="Share Tech Mono">ETHIKKO // TRANSIT ROUTE CONCEPT</text>
        </svg>
      )}
      {type === 'csl' && (
        <svg viewBox="0 0 480 300" fill="none" className="w-full h-full" aria-hidden="true">
          <rect x="34" y="54" width="412" height="206" stroke={stroke} strokeWidth="1.5" />
          <line x1="240" y1="54" x2="240" y2="260" stroke={stroke} strokeWidth="1.5" />
          <circle cx="240" cy="157" r="36" stroke={stroke} strokeWidth="1.5" />
          {/* Live scoreboard block */}
          <rect x="112" y="114" width="256" height="86" fill={theme === 'dark' ? '#08080A' : '#FFFFFF'} stroke={base} strokeWidth="1.5" />
          <rect x="112" y="114" width="256" height="22" fill={accent} />
          <text x="240" y="129" textAnchor="middle" fill={theme === 'dark' ? '#FFFFFF' : '#0E0F10'} fontSize="10" fontFamily="Share Tech Mono">
            MATCHDAY PROTOTYPE
          </text>
          <text x="156" y="174" textAnchor="middle" fill={base} fontSize="26" fontFamily="Share Tech Mono">HOME</text>
          <text x="240" y="174" textAnchor="middle" fill={accentText} fontSize="28" fontFamily="Share Tech Mono">02 : 01</text>
          <text x="324" y="174" textAnchor="middle" fill={base} fontSize="26" fontFamily="Share Tech Mono">AWAY</text>
          <text x="34" y="34" fill={base} fontSize="12" fontFamily="Share Tech Mono">CALIPH SUPER LEAGUE // SCOREBOARD</text>
        </svg>
      )}
      {type === 'emberon' && (
        <svg viewBox="0 0 480 300" fill="none" className="w-full h-full" aria-hidden="true">
          <rect x="110" y="72" width="260" height="162" stroke={base} strokeWidth="1.5" />
          <rect x="132" y="94" width="216" height="118" stroke={stroke} strokeWidth="1.2" strokeDasharray="4 4" />
          {/* Thermal conduction fins */}
          {[164, 194, 224, 254, 284, 314].map((x) => (
            <rect key={x} x={x} y="112" width="12" height="82" fill={x === 224 || x === 254 ? accent : base} />
          ))}
          {/* Passive airflow arrows */}
          <line x1="76" y1="154" x2="108" y2="154" stroke={accentText} strokeWidth="1.5" />
          <line x1="372" y1="154" x2="404" y2="154" stroke={accentText} strokeWidth="1.5" />
          <text x="240" y="262" textAnchor="middle" fill={accentText} fontSize="11" fontFamily="Share Tech Mono">
            ELECTRICITY-FREE THERMAL CORE CONCEPT
          </text>
          <text x="34" y="34" fill={base} fontSize="12" fontFamily="Share Tech Mono">EMBERON // HARDWARE CONCEPT</text>
        </svg>
      )}
      {type === 'custom' && (
        <svg viewBox="0 0 480 300" fill="none" className="w-full h-full" aria-hidden="true">
          <rect x="44" y="54" width="392" height="192" stroke={stroke} strokeWidth="1.5" />
          <polygon points="160,96 240,144 240,210 160,162" fill={accent} />
          <polygon points="240,144 320,96 320,162 240,210" stroke={base} strokeWidth="1.5" fill="none" />
          <polygon points="160,96 240,48 320,96 240,144" stroke={base} strokeWidth="1.5" fill="none" />
          <text x="240" y="274" textAnchor="middle" fill={accentText} fontSize="11" fontFamily="Share Tech Mono">
            {title.toUpperCase().slice(0, 32)}
          </text>
        </svg>
      )}
    </div>
  );
}
