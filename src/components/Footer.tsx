import { Mail, MessageCircle } from 'lucide-react';
import {
  OccasionDisplayMode,
  resolveActiveOccasionTheme,
} from '../config/specialOccasions';
import { useCatalog } from '../context/CatalogContext';
import { DEFAULT_BRAND_LOGO } from '../services/firestoreService';
import { buildMailtoUrl, buildWhatsappUrl } from '../utils/conciergeLinks';
import type { DashboardTab } from './JourneyDashboard';
import type { ToursSubTab } from './ToursWorkspace';

export function Footer({
  onSelectDashboardTab,
  onOpenAdmin,
  displayMode = 'full',
}: {
  onSelectDashboardTab: (tab: DashboardTab, subTab?: ToursSubTab) => void;
  onOpenAdmin: () => void;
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

  const whatsappUrl = buildWhatsappUrl(
    siteContent.conciergeWhatsapp || siteContent.conciergePhone,
    'Ayubowan Ceylon Horizon, I would like to inquire about booking a Sri Lanka journey.',
  );
  const emailUrl = buildMailtoUrl(
    siteContent.conciergeEmail,
    'Sri Lanka Online Booking Inquiry — Ceylon Horizon',
    'Ayubowan Ceylon Horizon,\n\nI would like to plan and book a Sri Lanka itinerary.',
  );

  return (
    <footer
      style={
        isFull
          ? {
              backgroundColor: activeTheme.palette.footerBgHex,
              borderColor: activeTheme.palette.panelBorder,
            }
          : isThemed
            ? { borderColor: activeTheme.palette.panelBorder }
            : undefined
      }
      className="border-t border-white/10 bg-[#030814] py-12 text-slate-400 transition-colors duration-500"
    >
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-8 px-4 sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-3.5">
          <img
            src={siteContent.brandLogoUrl || DEFAULT_BRAND_LOGO}
            alt="Ceylon Horizon emblem"
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.src = DEFAULT_BRAND_LOGO;
            }}
            style={isThemed ? { borderColor: activeTheme.palette.panelBorder } : undefined}
            className="h-11 w-11 rounded-xl border border-blue-400/30 object-cover shadow-[0_0_18px_rgba(37,99,235,0.22)] shrink-0"
          />
          <div>
            <a
              href="#hero"
              className="font-display text-xl font-semibold tracking-tight text-white"
            >
              Ceylon Horizon
            </a>
            <p className="mt-1 text-xs text-slate-400">
              {isThemed
                ? `${activeTheme.shortLabel} Edition · Colombo · Galle Fort · Sri Lanka`
                : 'Colombo · Galle Fort · Private Journeys Across Sri Lanka'}
            </p>
          </div>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-300"
        >
          <button
            type="button"
            onClick={() => onSelectDashboardTab('taxi')}
            className="transition-colors hover:text-white cursor-pointer"
          >
            Taxi
          </button>
          <button
            type="button"
            onClick={() => onSelectDashboardTab('tours', 'tours')}
            className="transition-colors hover:text-white cursor-pointer"
          >
            Tours
          </button>
          <button
            type="button"
            onClick={() => onSelectDashboardTab('tours', 'customize')}
            className="transition-colors hover:text-white cursor-pointer"
          >
            Customize Tours
          </button>
          <button
            type="button"
            onClick={() => onSelectDashboardTab('tours', 'city-tours')}
            className="transition-colors hover:text-white cursor-pointer"
          >
            City Tours
          </button>
          <button
            type="button"
            onClick={() => onSelectDashboardTab('activities')}
            className="transition-colors hover:text-white cursor-pointer"
          >
            Activities
          </button>
          <a href="#destinations" className="transition-colors hover:text-white">
            Destinations
          </a>
          <a
            href="#contact"
            style={isThemed ? { color: activeTheme.palette.textHighlightHex } : undefined}
            className="text-blue-200 transition-colors hover:text-white"
          >
            Book Online
          </a>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-emerald-300 transition-colors hover:text-emerald-200"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
          <a
            href={emailUrl}
            className="inline-flex items-center gap-1 text-blue-300 transition-colors hover:text-white"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Email</span>
          </a>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="text-blue-300/80 transition-colors hover:text-white cursor-pointer"
          >
            Admin Portal
          </button>
        </nav>

        <p className="text-xs text-slate-500">
          © {new Date().getFullYear()} Ceylon Horizon. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
