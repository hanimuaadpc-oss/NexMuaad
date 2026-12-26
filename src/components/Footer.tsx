import { Lock } from 'lucide-react';
import { NexLogo } from './NexLogo';
import { sanitizeHref, type SiteContentRecord, type ThemeMode } from '../types/models';

interface FooterProps {
  theme: ThemeMode;
  siteContent: SiteContentRecord;
  onNavigate: (route: string, sectionId?: string) => void;
}

export function Footer({ theme, siteContent, onNavigate }: FooterProps) {
  const githubHref = sanitizeHref(siteContent.githubUrl) ?? 'https://github.com/';
  const linkedinHref = sanitizeHref(siteContent.linkedinUrl) ?? 'https://linkedin.com/';
  const emailAddress = siteContent.contactEmail?.trim() || 'contact@nexmuaad.com';

  return (
    <footer className="border-t border-theme surface-secondary mt-24">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-theme">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <NexLogo lockup="horizontal" theme={theme} />
            <div className="space-y-1">
              <p className="text-lg font-semibold tracking-tight">NEXMUAAD.</p>
              <p className="text-sm text-theme-muted">Beyond Ideas. Into Innovation.</p>
              <p className="font-mono-tech text-xs text-accent pt-1">DIGITAL SOLUTIONS</p>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="md:col-span-3 space-y-3">
            <p className="font-mono-tech text-xs text-theme-muted">Navigation</p>
            <ul className="space-y-2 text-sm">
              {[
                ['Home', 'home'],
                ['Services', 'services'],
                ['Projects', 'projects'],
                ['About', 'about'],
                ['Contact', 'contact'],
              ].map(([label, sectionId]) => (
                <li key={sectionId}>
                  <button
                    type="button"
                    onClick={() => onNavigate('/', sectionId)}
                    className="text-theme-muted hover:text-[var(--text-main)] transition-colors cursor-pointer"
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Connect & Portal */}
          <div className="md:col-span-4 space-y-3">
            <p className="font-mono-tech text-xs text-theme-muted">Connect</p>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  href={githubHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-theme-muted hover:text-[var(--text-main)] transition-colors"
                >
                  GitHub
                </a>
              </li>
              <li>
                <a
                  href={linkedinHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-theme-muted hover:text-[var(--text-main)] transition-colors"
                >
                  LinkedIn
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${emailAddress}`}
                  className="text-theme-muted hover:text-[var(--text-main)] transition-colors"
                >
                  {emailAddress}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-theme-muted">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>© 2026 NEXMUAAD. All rights reserved.</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tech">BY HAANI MUAAD.</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/admin')}
            className="inline-flex items-center gap-1.5 text-theme-muted hover:text-[var(--text-main)] transition-colors cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Admin Console</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
