import { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { NexLogo } from './NexLogo';
import type { ThemeMode } from '../types/models';

interface NavbarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (route: string, sectionId?: string) => void;
  activePath: string;
}

const NAV_ITEMS = [
  { label: 'Home', sectionId: 'home' },
  { label: 'Services', sectionId: 'services' },
  { label: 'Projects', sectionId: 'projects' },
  { label: 'About', sectionId: 'about' },
  { label: 'Contact', sectionId: 'contact' },
];

export function Navbar({ theme, onToggleTheme, onNavigate, activePath }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (sectionId: string) => {
    setMobileOpen(false);
    onNavigate('/', sectionId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-theme bg-[var(--bg-main)]/95 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Lockup */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 whitespace-nowrap shrink-0"
          aria-label="NEXMUAAD Home"
        >
          <NexLogo lockup="horizontal" theme={theme} />
        </button>

        {/* Zone 2: Primary Navigation */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.sectionId}
              type="button"
              onClick={() => handleLinkClick(item.sectionId)}
              className="text-sm font-medium text-theme-muted hover:text-[var(--text-main)] transition-colors whitespace-nowrap shrink-0 cursor-pointer relative py-1 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1.5px] after:w-0 hover:after:w-full after:bg-[var(--accent-text)] after:transition-[width] after:duration-200"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Theme Switcher + Primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light Mode (Green)' : 'Dark Mode (Purple)'}
            className="w-10 h-10 inline-flex items-center justify-center border border-theme surface-secondary hover:border-[var(--border-strong)] transition-colors cursor-pointer shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[var(--accent-text)]" />
            ) : (
              <Moon className="w-4 h-4 text-[var(--text-main)]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate('/start-project');
            }}
            className={`hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm btn-primary whitespace-nowrap shrink-0 cursor-pointer ${
              activePath === '/start-project' ? 'ring-2 ring-[var(--accent-text)] ring-offset-2 ring-offset-[var(--bg-main)]' : ''
            }`}
          >
            Start a Project
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden w-10 h-10 inline-flex items-center justify-center border border-theme surface-secondary cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-theme surface-main px-5 py-5 space-y-2">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.sectionId}
              type="button"
              onClick={() => handleLinkClick(item.sectionId)}
              className="block w-full text-left py-2.5 text-base font-medium border-b border-theme/60 cursor-pointer"
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate('/start-project');
            }}
            className="mt-3 w-full btn-primary py-3 text-sm cursor-pointer"
          >
            Start a Project
          </button>
        </div>
      )}
    </header>
  );
}
