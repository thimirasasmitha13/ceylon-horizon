import { ArrowRight, Car, Compass, Map as MapIcon } from 'lucide-react';
import {
  OccasionDisplayMode,
  resolveActiveOccasionTheme,
  SpecialOccasionTheme,
} from '../config/specialOccasions';
import { useCatalog } from '../context/CatalogContext';
import { HERO_IMAGE } from '../data/sriLankaData';
import type { DashboardTab } from './JourneyDashboard';

export function Hero({
  themeOverride,
  displayMode = 'full',
  onExploreClick,
  onReserveClick,
  activeTab,
  onSelectDashboardTab,
  taxiSummary,
  toursSummary,
  activitiesSummary,
}: {
  themeOverride?: SpecialOccasionTheme;
  displayMode?: OccasionDisplayMode;
  onExploreClick: () => void;
  onReserveClick: () => void;
  activeTab: DashboardTab;
  onSelectDashboardTab: (tab: DashboardTab) => void;
  taxiSummary: string;
  toursSummary: string;
  activitiesSummary: string;
}) {
  const { siteContent, customThemesMap, previewTheme } = useCatalog();
  const activeTheme =
    themeOverride ??
    resolveActiveOccasionTheme({
      activeOccasionId: siteContent.activeOccasionId || siteContent.seasonalMode,
      customThemesMap,
      previewTheme,
    });

  const isThemed = activeTheme.id !== 'default';
  const isFull = isThemed && displayMode === 'full';
  const seasonalHeadlineNote =
    siteContent.seasonalBannerText?.trim() || activeTheme.defaultGreeting;

  const heroImageUrl =
    isFull && activeTheme.customHeroImageUrl?.trim()
      ? activeTheme.customHeroImageUrl.trim()
      : HERO_IMAGE;
  const heroOverlayOpacity = isFull
    ? Math.max(0.2, Math.min(0.92, activeTheme.customHeroOverlayOpacity || 0.58))
    : 0.58;
  const heroTitle =
    isFull && activeTheme.heroHeadlineOverride?.trim()
      ? activeTheme.heroHeadlineOverride.trim()
      : siteContent.heroTitle;

  const heroOptions: Array<{
    id: DashboardTab;
    label: string;
    detail: string;
    meta: string;
    icon: typeof Car;
  }> = [
    {
      id: 'taxi',
      label: 'Taxi',
      detail: 'Airport & inter-city transfers with live KM fare',
      meta: taxiSummary,
      icon: Car,
    },
    {
      id: 'tours',
      label: 'Tours',
      detail: 'Signature editions, customize routes & private city tours',
      meta: toursSummary,
      icon: MapIcon,
    },
    {
      id: 'activities',
      label: 'Activities',
      detail: 'Book safaris, surfing & cultural experiences',
      meta: activitiesSummary,
      icon: Compass,
    },
  ];

  return (
    <section
      id="hero"
      className="relative flex min-h-screen w-full items-end overflow-hidden pt-28 pb-10 sm:pb-14 transition-colors duration-500"
      style={{ backgroundColor: isFull ? activeTheme.palette.bgHex : '#040B1A' }}
    >
      {/* Full-bleed Sri Lankan or custom celebration landscape */}
      <img
        src={heroImageUrl}
        alt="Twilight aerial panorama of Sigiriya Lion Rock fortress rising above Sri Lankan rainforest mist"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover object-center scale-[1.02] transition-opacity duration-500"
      />

      {/* Measured contrast scrims harmonized with active celebration canvas */}
      <div
        aria-hidden="true"
        className="absolute inset-0 transition-all duration-500"
        style={{
          background: `linear-gradient(to top, ${
            isFull ? activeTheme.palette.bgHex : '#040B1A'
          } 0%, rgba(4,11,26,${heroOverlayOpacity}) 52%, rgba(4,11,26,0.36) 100%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background: `linear-gradient(to right, ${
            isFull ? activeTheme.palette.bgHex : '#040B1A'
          }E0 0%, rgba(4,11,26,0.35) 55%, transparent 100%)`,
        }}
      />

      {/* Festive Hero Backdrop Ambient Accent */}
      {isThemed && activeTheme.effects.heroSceneEnabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 65% 50% at 85% 25%, ${activeTheme.palette.glowPrimary}, transparent 70%)`,
          }}
        />
      )}

      {/* Foreground architectural editorial block */}
      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="max-w-3xl">
          {isThemed ? (
            <div className="space-y-1.5">
              <p
                className="text-xs font-medium tracking-wide"
                style={{ color: activeTheme.palette.textHighlightHex }}
              >
                {activeTheme.heroCtaBadge} · {siteContent.heroEyebrow}
              </p>
              <p className="text-sm font-medium text-white/95">
                {seasonalHeadlineNote}
              </p>
            </div>
          ) : (
            <p className="text-sm font-medium tracking-wide text-blue-200/90">
              {siteContent.heroEyebrow}
            </p>
          )}

          <h1
            className="mt-4 font-display font-medium tracking-tight text-white"
            style={{
              fontSize: 'clamp(2.65rem, 5.1vw, 4.75rem)',
              lineHeight: 1.04,
              textWrap: 'balance',
            }}
          >
            {heroTitle}
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-200/90 sm:text-lg">
            {siteContent.heroSubtitle}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onExploreClick}
              style={{
                backgroundColor: isFull
                  ? activeTheme.palette.accentHex
                  : activeTheme.palette.accentHex,
              }}
              className="inline-flex min-h-[48px] items-center gap-2.5 rounded-xl px-7 py-3.5 text-sm font-medium text-white shadow-[0_8px_30px_rgba(15,23,42,0.55)] transition-all duration-150 hover:brightness-110 active:scale-[0.99] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
            >
              <span>Explore Destinations</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onReserveClick}
              className="glass-surface inline-flex min-h-[48px] items-center gap-2 rounded-xl px-7 py-3.5 text-sm font-medium text-white transition-all duration-150 hover:border-blue-300/35 hover:bg-white/10 active:scale-[0.99] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
            >
              <span>Book Online</span>
            </button>
          </div>
        </div>

        {/* 3 Main Options Hero Board: Taxi, Tours, Activities */}
        <div
          aria-label="Hero booking options"
          className="glass-panel mt-10 grid grid-cols-1 gap-2 rounded-2xl p-2 shadow-[0_20px_50px_rgba(2,8,23,0.7)] md:grid-cols-3"
          style={
            isFull
              ? {
                  borderColor: activeTheme.palette.panelBorder,
                  backgroundColor: activeTheme.palette.surfaceTint,
                }
              : undefined
          }
        >
          {heroOptions.map((option) => {
            const Icon = option.icon;
            const isSelected = activeTab === option.id;

            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onSelectDashboardTab(option.id)}
                style={
                  isSelected && isFull
                    ? {
                        borderColor: activeTheme.palette.panelBorder,
                        backgroundImage: `linear-gradient(135deg, ${activeTheme.palette.glowPrimary}, rgba(4,11,26,0.55))`,
                      }
                    : undefined
                }
                className={`group flex flex-col justify-between rounded-xl border px-4 py-3.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                  isSelected
                    ? isFull
                      ? ''
                      : 'border-blue-400/50 bg-gradient-to-br from-blue-600/35 to-blue-950/60'
                    : 'border-white/8 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.07]'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      style={
                        isSelected && isFull
                          ? { backgroundColor: activeTheme.palette.accentHex }
                          : isFull
                            ? { color: activeTheme.palette.textHighlightHex }
                            : undefined
                      }
                      className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                        isSelected
                          ? 'bg-blue-600 text-white'
                          : 'bg-white/8 text-blue-300 group-hover:text-white'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-display text-2xl font-medium tracking-tight text-white">
                      {option.label}
                    </span>
                  </div>

                  <span
                    style={
                      isFull ? { color: activeTheme.palette.textHighlightHex } : undefined
                    }
                    className="text-xs font-medium text-blue-200/90 whitespace-nowrap shrink-0"
                  >
                    {option.meta}
                  </span>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-3">
                  <p className="text-xs text-slate-300/95">{option.detail}</p>
                  <ArrowRight
                    className="h-3.5 w-3.5 shrink-0 text-blue-300 transition-transform duration-150 group-hover:translate-x-0.5"
                    style={isFull ? { color: activeTheme.palette.textHighlightHex } : undefined}
                    aria-hidden="true"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
