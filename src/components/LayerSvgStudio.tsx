import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import DOMPurify from 'dompurify';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  RotateCcw,
  Upload,
} from 'lucide-react';
import type { ThemeMode } from '../types/models';

interface LayerItem {
  id: string;
  label: string;
  visible: boolean;
}

interface TextNodeItem {
  index: number;
  value: string;
}

const TEMPLATES: Record<string, { name: string; svg: string }> = {
  nexmuaad: {
    name: 'NEXMUAAD Brand System',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" fill="none">
  <g id="background-frame" data-layer-name="Background Grid">
    <rect width="640" height="360" fill="#08080A" />
    <line x1="0" y1="90" x2="640" y2="90" stroke="#2A2136" stroke-width="1" />
    <line x1="0" y1="180" x2="640" y2="180" stroke="#2A2136" stroke-width="1" />
    <line x1="0" y1="270" x2="640" y2="270" stroke="#2A2136" stroke-width="1" />
    <line x1="160" y1="0" x2="160" y2="360" stroke="#2A2136" stroke-width="1" />
    <line x1="320" y1="0" x2="320" y2="360" stroke="#2A2136" stroke-width="1" />
    <line x1="480" y1="0" x2="480" y2="360" stroke="#2A2136" stroke-width="1" />
  </g>
  <g id="geometry-plates" data-layer-name="Isometric Plates">
    <polygon points="320,56 490,154 320,252 150,154" fill="#12101A" stroke="#423357" stroke-width="1.5" />
    <polygon points="320,104 446,178 320,252 194,178" fill="#171324" stroke="#7D00FF" stroke-width="1" />
  </g>
  <g id="brand-symbol" data-layer-name="NEXMUAAD N Mark">
    <polygon points="248,128 274,154 274,202 248,228" fill="#F5F5F7" />
    <polygon points="248,128 274,128 346,200 320,200" fill="#F5F5F7" />
    <polygon points="248,100 284,100 390,206 354,206" fill="#7D00FF" />
    <polygon points="360,100 390,100 390,184 360,154" fill="#F5F5F7" />
  </g>
  <g id="title-copy" data-layer-name="Headline & Descriptor">
    <text x="320" y="294" text-anchor="middle" fill="#F5F5F7" font-family="Space Grotesk, sans-serif" font-size="24" font-weight="700">DIGITAL SOLUTIONS</text>
    <text x="320" y="320" text-anchor="middle" fill="#B085FF" font-family="Share Tech Mono, monospace" font-size="12">Beyond Ideas. Into Innovation.</text>
  </g>
</svg>`,
  },
  ethikko: {
    name: 'ETHIKKO Transit Map',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" fill="none">
  <g id="canvas-bg" data-layer-name="Canvas Surface">
    <rect width="640" height="360" fill="#F5F8F1" />
    <rect x="28" y="28" width="584" height="304" stroke="#CBD6BE" stroke-width="1.5" />
  </g>
  <g id="route-lines" data-layer-name="Transit Lines">
    <polyline points="84,268 188,196 340,196 440,104 556,104" stroke="#8AF500" stroke-width="8" fill="none" />
    <polyline points="118,102 246,102 340,196 462,258 564,230" stroke="#0E0F10" stroke-width="3" stroke-dasharray="8 6" fill="none" />
  </g>
  <g id="stations" data-layer-name="Station Nodes">
    <rect x="76" y="260" width="16" height="16" fill="#FFFFFF" stroke="#0E0F10" stroke-width="2.5" />
    <rect x="180" y="188" width="16" height="16" fill="#FFFFFF" stroke="#0E0F10" stroke-width="2.5" />
    <rect x="332" y="188" width="16" height="16" fill="#0E0F10" stroke="#0E0F10" stroke-width="2.5" />
    <rect x="432" y="96" width="16" height="16" fill="#FFFFFF" stroke="#0E0F10" stroke-width="2.5" />
    <rect x="548" y="96" width="16" height="16" fill="#FFFFFF" stroke="#0E0F10" stroke-width="2.5" />
  </g>
  <g id="labels" data-layer-name="Copy Labels">
    <text x="48" y="64" fill="#0E0F10" font-family="Space Grotesk, sans-serif" font-size="22" font-weight="700">ETHIKKO</text>
    <text x="48" y="84" fill="#3D7000" font-family="Share Tech Mono, monospace" font-size="12">Smart Public Transportation Concept</text>
  </g>
</svg>`,
  },
  csl: {
    name: 'CSL Matchday Board',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" fill="none">
  <g id="pitch-bg" data-layer-name="Pitch Frame">
    <rect width="640" height="360" fill="#0E0F10" />
    <rect x="36" y="36" width="568" height="288" stroke="#2D332B" stroke-width="1.5" />
    <line x1="320" y1="36" x2="320" y2="324" stroke="#2D332B" stroke-width="1.5" />
    <circle cx="320" cy="180" r="54" stroke="#2D332B" stroke-width="1.5" />
  </g>
  <g id="scoreboard-panel" data-layer-name="Scoreboard Panel">
    <rect x="130" y="114" width="380" height="132" fill="#08080A" stroke="#F5F5F7" stroke-width="2" />
    <rect x="130" y="114" width="380" height="34" fill="#8AF500" />
  </g>
  <g id="scoreboard-text" data-layer-name="Scoreboard Text">
    <text x="320" y="136" text-anchor="middle" fill="#0E0F10" font-family="Share Tech Mono, monospace" font-size="13">CALIPH SUPER LEAGUE // LIVE</text>
    <text x="206" y="206" text-anchor="middle" fill="#F5F5F7" font-family="Space Grotesk, sans-serif" font-size="28" font-weight="700">HOME</text>
    <text x="320" y="206" text-anchor="middle" fill="#8AF500" font-family="Share Tech Mono, monospace" font-size="34">02 : 01</text>
    <text x="434" y="206" text-anchor="middle" fill="#F5F5F7" font-family="Space Grotesk, sans-serif" font-size="28" font-weight="700">AWAY</text>
  </g>
</svg>`,
  },
};

function sanitizeSvg(raw: string): string {
  return DOMPurify.sanitize(raw, {
    USE_PROFILES: { svg: true },
    ADD_ATTR: ['data-layer-name'],
  });
}

function parseSvgState(markup: string): {
  sanitized: string;
  layers: LayerItem[];
  texts: TextNodeItem[];
} {
  const sanitized = sanitizeSvg(markup);
  const parser = new DOMParser();
  const doc = parser.parseFromString(sanitized, 'image/svg+xml');
  const svg = doc.querySelector('svg');
  if (!svg) return { sanitized, layers: [], texts: [] };

  const groupNodes = Array.from(svg.children).filter(
    (el) => el.tagName.toLowerCase() === 'g',
  );
  const layers: LayerItem[] = groupNodes.map((g, i) => ({
    id: g.getAttribute('id') || `layer-${i + 1}`,
    label: g.getAttribute('data-layer-name') || g.getAttribute('id') || `Layer ${i + 1}`,
    visible: g.getAttribute('display') !== 'none' && g.getAttribute('visibility') !== 'hidden',
  }));

  const textEls = Array.from(svg.querySelectorAll('text'));
  const texts: TextNodeItem[] = textEls.map((t, index) => ({
    index,
    value: t.textContent || '',
  }));

  return { sanitized, layers, texts };
}

export function LayerSvgStudio({ theme }: { theme: ThemeMode }) {
  const [templateKey, setTemplateKey] = useState<string>('nexmuaad');
  const [svgMarkup, setSvgMarkup] = useState<string>(TEMPLATES.nexmuaad.svg);
  const [accentColor, setAccentColor] = useState<string>(theme === 'dark' ? '#7D00FF' : '#8AF500');
  const [layers, setLayers] = useState<LayerItem[]>([]);
  const [texts, setTexts] = useState<TextNodeItem[]>([]);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sanitizedPreview = useMemo(() => sanitizeSvg(svgMarkup), [svgMarkup]);

  useEffect(() => {
    const parsed = parseSvgState(svgMarkup);
    setLayers(parsed.layers);
    setTexts(parsed.texts);
  }, [svgMarkup]);

  const mutateSvg = (mutator: (svg: SVGSVGElement) => void) => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(sanitizeSvg(svgMarkup), 'image/svg+xml');
    const svg = doc.querySelector('svg');
    if (!svg) return;
    mutator(svg);
    const serializer = new XMLSerializer();
    setSvgMarkup(sanitizeSvg(serializer.serializeToString(svg)));
  };

  const handleToggleLayer = (layerId: string) => {
    mutateSvg((svg) => {
      const target = Array.from(svg.children).find(
        (el) => el.tagName.toLowerCase() === 'g' && (el.getAttribute('id') === layerId),
      );
      if (!target) return;
      const isHidden = target.getAttribute('display') === 'none';
      if (isHidden) {
        target.removeAttribute('display');
      } else {
        target.setAttribute('display', 'none');
      }
    });
  };

  const handleMoveLayer = (index: number, direction: -1 | 1) => {
    mutateSvg((svg) => {
      const groups = Array.from(svg.children).filter(
        (el) => el.tagName.toLowerCase() === 'g',
      );
      const swapIndex = index + direction;
      if (swapIndex < 0 || swapIndex >= groups.length) return;
      const a = groups[index];
      const b = groups[swapIndex];
      if (direction === -1) {
        svg.insertBefore(a, b);
      } else {
        svg.insertBefore(b, a);
      }
    });
  };

  const handleTextChange = (index: number, nextValue: string) => {
    mutateSvg((svg) => {
      const textEls = Array.from(svg.querySelectorAll('text'));
      if (textEls[index]) {
        textEls[index].textContent = nextValue;
      }
    });
  };

  const handleApplyAccent = (newColor: string) => {
    const oldAccent = accentColor.toLowerCase();
    setAccentColor(newColor);
    mutateSvg((svg) => {
      const els = Array.from(svg.querySelectorAll('*'));
      els.forEach((el) => {
        const fill = el.getAttribute('fill');
        const stroke = el.getAttribute('stroke');
        if (fill && (fill.toLowerCase() === oldAccent || fill.toLowerCase() === '#7d00ff' || fill.toLowerCase() === '#8af500')) {
          el.setAttribute('fill', newColor);
        }
        if (stroke && (stroke.toLowerCase() === oldAccent || stroke.toLowerCase() === '#7d00ff' || stroke.toLowerCase() === '#8af500')) {
          el.setAttribute('stroke', newColor);
        }
      });
    });
  };

  const handleUploadSvg = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512_000) {
      setStatusMsg('SVG file must be under 500 KB.');
      return;
    }
    const text = await file.text();
    const cleaned = sanitizeSvg(text);
    if (!cleaned.includes('<svg')) {
      setStatusMsg('Selected file is not a valid SVG.');
      return;
    }
    setSvgMarkup(cleaned);
    setTemplateKey('custom');
    setStatusMsg(`Loaded and sanitized ${file.name}`);
    e.target.value = '';
  };

  const handleExport = () => {
    const blob = new Blob([sanitizeSvg(svgMarkup)], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexmuaad-${templateKey}-layered.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatusMsg('Exported sanitized SVG file.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight">Layered SVG Studio</h2>
          <p className="text-sm text-theme-muted">
            Inspect and customize sanitized multi-layer brand and project graphics. Toggle groups, reorder layers, edit text live, restyle accents, and export SVG.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".svg,image/svg+xml"
            onChange={handleUploadSvg}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-theme hover:border-[var(--border-strong)] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import SVG</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const fallback = TEMPLATES[templateKey] ?? TEMPLATES.nexmuaad;
              setSvgMarkup(fallback.svg);
              setStatusMsg('Reset template to original layers.');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-theme hover:border-[var(--border-strong)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export SVG</span>
          </button>
        </div>
      </div>

      {/* Template Selector */}
      <div className="flex flex-wrap items-center gap-1 p-1 border border-theme surface-secondary w-fit">
        {Object.entries(TEMPLATES).map(([key, tpl]) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setTemplateKey(key);
              setSvgMarkup(tpl.svg);
              setStatusMsg('');
            }}
            className={`px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
              templateKey === key
                ? 'bg-[var(--accent-fill)] text-[var(--accent-on-fill)]'
                : 'text-theme-muted hover:text-[var(--text-main)]'
            }`}
          >
            {tpl.name}
          </button>
        ))}
      </div>

      {statusMsg && (
        <p className="text-xs font-mono-tech text-accent">{statusMsg}</p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Live Preview Canvas */}
        <div className="lg:col-span-8 border border-theme surface-secondary p-4 sm:p-6">
          <div
            className="w-full overflow-hidden border border-theme bg-[var(--bg-main)] [&>svg]:w-full [&>svg]:h-auto [&>svg]:block"
            dangerouslySetInnerHTML={{ __html: sanitizedPreview }}
          />
        </div>

        {/* Layer / Copy / Color Controls */}
        <div className="lg:col-span-4 space-y-6">
          {/* Accent Restyle */}
          <div className="border border-theme surface-main p-5 space-y-3">
            <p className="font-mono-tech text-xs text-theme-muted">Accent Colourway</p>
            <div className="flex flex-wrap items-center gap-2">
              {[
                ['Nex Green', '#8AF500'],
                ['Nex Purple', '#7D00FF'],
                ['Deep Green', '#3D7000'],
                ['Soft Purple', '#B085FF'],
              ].map(([name, hex]) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => handleApplyAccent(hex)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 text-xs border border-theme hover:border-[var(--border-strong)] cursor-pointer"
                >
                  <span className="w-3 h-3 inline-block border border-black/20" style={{ backgroundColor: hex }} />
                  <span>{name}</span>
                </button>
              ))}
              <input
                type="color"
                aria-label="Custom accent color"
                value={accentColor}
                onChange={(e) => handleApplyAccent(e.target.value)}
                className="w-9 h-8 border border-theme cursor-pointer bg-transparent p-0.5"
              />
            </div>
          </div>

          {/* Layer Stack */}
          <div className="border border-theme surface-main p-5 space-y-3">
            <p className="font-mono-tech text-xs text-theme-muted">Layers ({layers.length})</p>
            {layers.length === 0 ? (
              <p className="text-xs text-theme-muted">No top-level &lt;g&gt; groups found in this SVG.</p>
            ) : (
              <ul className="space-y-2">
                {layers.map((layer, index) => (
                  <li
                    key={layer.id}
                    className="flex items-center justify-between gap-2 border border-theme px-3 py-2 text-xs"
                  >
                    <span className={`truncate font-medium ${layer.visible ? '' : 'line-through opacity-50'}`}>
                      {layer.label}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMoveLayer(index, -1)}
                        disabled={index === 0}
                        aria-label={`Move ${layer.label} down`}
                        className="p-1 hover:bg-[var(--bg-secondary)] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveLayer(index, 1)}
                        disabled={index === layers.length - 1}
                        aria-label={`Move ${layer.label} up`}
                        className="p-1 hover:bg-[var(--bg-secondary)] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleLayer(layer.id)}
                        aria-label={layer.visible ? `Hide ${layer.label}` : `Show ${layer.label}`}
                        className="p-1 hover:bg-[var(--bg-secondary)] cursor-pointer"
                      >
                        {layer.visible ? <Eye className="w-3.5 h-3.5 text-accent" /> : <EyeOff className="w-3.5 h-3.5 text-theme-muted" />}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Live Text Nodes */}
          <div className="border border-theme surface-main p-5 space-y-3">
            <p className="font-mono-tech text-xs text-theme-muted">Editable Text Nodes ({texts.length})</p>
            {texts.length === 0 ? (
              <p className="text-xs text-theme-muted">No editable &lt;text&gt; nodes detected.</p>
            ) : (
              <div className="space-y-2.5">
                {texts.map((t) => (
                  <input
                    key={t.index}
                    type="text"
                    value={t.value}
                    onChange={(e) => handleTextChange(t.index, e.target.value)}
                    aria-label={`Text node ${t.index + 1}`}
                    className="w-full px-3 py-2 text-xs border border-theme surface-secondary focus:outline-none focus:border-[var(--accent-text)]"
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
