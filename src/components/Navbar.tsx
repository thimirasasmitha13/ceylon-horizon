import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import {
  OccasionDisplayMode,
  resolveActiveOccasionTheme,
} from '../config/specialOccasions';
import { useCatalog } from '../context/CatalogContext';
import { DEFAULT_BRAND_LOGO } from '../services/firestoreService';
import type { DashboardTab } from './JourneyDashboard';

import type { ToursSubTab } from './ToursWorkspace';

type NavItem =
  | { label: string; tab: DashboardTab; subTab?: ToursSubTab; href: '#dashboard' }
  | { label: string; href: string };

const NAV_LINKS: NavItem[] = [
  { label: 'Taxi', tab: 'taxi', href: '#dashboard' },
  { label: 'Tours', tab: 'tours', href: '#dashboard' },
  { label: 'Activities', tab: 'activities', href: '#dashboard' },
  { label: 'Destinations', href: '#destinations' },
  { label: 'Packages', tab: 'tours', subTab: 'tours', href: '#dashboard' },
];

export function Navbar({
  onBookClick,
  onSelectDashboardTab,
  displayMode = 'full',
}: {
  onBookClick: () => void;
  onSelectDashboardTab: (tab: DashboardTab, subTab?: ToursSubTab) => void;
  displayMode?: OccasionDisplayMode;
}) {
  const { siteContent, customThemesMap, previewTheme } = useCatalog();
  const activeTheme = resolveActiveOccasionTheme({
    activeOccasionId: siteContent.activeOccasionId || siteContent.seasonalMode,
    customThemesMap,
    previewTheme,
  });
  const isThemed = activeTheme.id !== 'default';
  const isFull = isThemed && displayMode === 'full';

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const brandLogo = siteContent.brandLogoUrl || DEFAULT_BRAND_LOGO;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNavClick = (item: NavItem) => {
    setMobileOpen(false);
    if ('tab' in item) {
      onSelectDashboardTab(item.tab, item.subTab);
    }
  };

  return (
    <div className="fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <div className="w-full max-w-6xl">
        <header
          style={
            isFull
              ? {
                  backgroundColor: activeTheme.palette.navBgHex,
                  borderColor: activeTheme.palette.panelBorder,
                }
              : isThemed
                ? { borderColor: activeTheme.palette.panelBorder }
                : undefined
          }
          className={`flex items-center justify-between gap-8 rounded-2xl border px-6 py-3 transition-all duration-200 backdrop-blur-xl ${
            scrolled
              ? 'glass-panel shadow-[0_16px_48px_rgba(2,8,23,0.65)]'
              : 'border-white/15 bg-[#06122B]/55'
          }`}
        >
          {/* Zone 1: Brand mark + wordmark */}
          <a
            href="#hero"
            className="inline-flex items-center gap-3 font-display text-xl font-semibold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-md"
          >
            <img
              src={brandLogo}
              alt="Ceylon Horizon emblem"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.src = DEFAULT_BRAND_LOGO;
              }}
              style={isThemed ? { borderColor: activeTheme.palette.panelBorder } : undefined}
              className="h-9 w-9 rounded-xl border border-blue-400/30 object-cover shadow-[0_0_16px_rgba(37,99,235,0.25)] shrink-0"
            />
            <span>Ceylon Horizon</span>
          </a>

          {/* Zone 2: Concise single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-200"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => handleNavClick(item)}
                className="relative py-1 text-slate-200/90 transition-colors duration-150 hover:text-white whitespace-nowrap shrink-0 after:absolute after:bottom-0 after:left-0 after:h-[1px] after:w-0 after:bg-blue-400 after:transition-all after:duration-200 hover:after:w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-sm"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Single primary action + mobile menu trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onBookClick}
              style={
                isThemed ? { backgroundColor: activeTheme.palette.accentHex } : undefined
              }
              className="hidden sm:inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-[0_4px_20px_rgba(37,99,235,0.4)] transition-all duration-150 hover:brightness-110 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
            >
              Book Online
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white md:hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </header>

        {mobileOpen && (
          <div className="glass-panel mt-2 rounded-2xl p-4 md:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => handleNavClick(item)}
                  className="flex min-h-[44px] items-center rounded-xl px-4 text-sm font-medium text-slate-100 transition-colors hover:bg-white/10"
                >
                  {item.label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onBookClick();
                }}
                style={
                  isThemed ? { backgroundColor: activeTheme.palette.accentHex } : undefined
                }
                className="mt-2 flex min-h-[44px] w-full items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-all hover:brightness-110 cursor-pointer"
              >
                Book Online
              </button>
            </nav>
          </div>
        )}
      </div>
    </div>
  );
}
