import {
  ArrowRight,
  Calendar,
  CloudSun,
  Compass,
  Gift,
  Music2,
  Sparkles,
  Utensils,
} from 'lucide-react';
import {
  OccasionDisplayMode,
  SpecialOccasionTheme,
} from '../config/specialOccasions';

export function SeasonalSpotlight({
  theme,
  displayMode,
  bannerText,
  enabled,
  onExploreDestination,
  onBookSeasonal,
}: {
  theme: SpecialOccasionTheme;
  displayMode: OccasionDisplayMode;
  bannerText?: string;
  enabled: boolean;
  onExploreDestination: (destinationId: string) => void;
  onBookSeasonal: () => void;
}) {
  if (!enabled || theme.id === 'default' || !theme.effects.spotlightSectionEnabled) {
    return null;
  }

  const isFull = displayMode === 'full';

  return (
    <section
      aria-label={`${theme.name} signature celebration details`}
      className="relative z-10 mx-auto max-w-7xl px-4 pt-6 pb-2 sm:px-6 lg:px-8"
    >
      <div
        className="overflow-hidden rounded-3xl border p-6 backdrop-blur-xl sm:p-8 transition-all duration-300"
        style={{
          backgroundColor: isFull ? theme.palette.surfaceTint : 'rgba(10, 22, 50, 0.72)',
          borderColor: theme.palette.panelBorder,
          backgroundImage: `radial-gradient(ellipse 85% 65% at 15% 0%, ${theme.palette.glowPrimary}, transparent 65%), radial-gradient(ellipse 65% 55% at 90% 100%, ${theme.palette.glowSecondary}, transparent 65%)`,
        }}
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Narrative, Signature Ritual & Cultural Details */}
          <div className="space-y-5 lg:col-span-7">
            <div
              className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium tracking-wider uppercase"
              style={{ color: theme.palette.textHighlightHex }}
            >
              <span>{theme.category}</span>
              <span className="text-white/30">·</span>
              <span className="inline-flex items-center gap-1.5 text-slate-200">
                <Calendar
                  className="h-3.5 w-3.5"
                  style={{ color: theme.palette.textHighlightHex }}
                  aria-hidden="true"
                />
                {theme.occasionWindow}
              </span>
              <span className="text-white/30">·</span>
              <span className="text-slate-300 normal-case tracking-normal">
                {theme.signatureTagline}
              </span>
            </div>

            <div>
              <h2 className="font-display text-3xl font-medium tracking-tight text-white sm:text-4xl">
                {theme.name}
              </h2>
              <p
                className="mt-2 text-sm font-medium"
                style={{ color: theme.palette.textHighlightHex }}
              >
                {bannerText?.trim() || theme.defaultGreeting}
              </p>
            </div>

            <p className="max-w-2xl text-sm leading-relaxed text-slate-200/90">
              {theme.culturalSummary}
            </p>

            {/* Signature Elements Strip */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/12 bg-black/25 p-4">
                <p
                  className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider"
                  style={{ color: theme.palette.textHighlightHex }}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Signature Ritual</span>
                </p>
                <p className="mt-1.5 text-xs font-semibold text-white">
                  {theme.signatureRitual.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {theme.signatureRitual.detail}
                </p>
              </div>

              <div className="rounded-2xl border border-white/12 bg-black/25 p-4 space-y-2.5">
                <div>
                  <p
                    className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider"
                    style={{ color: theme.palette.textHighlightHex }}
                  >
                    <Utensils className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Signature Cuisine</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-200">{theme.signatureCuisine}</p>
                </div>
                <div className="border-t border-white/10 pt-2">
                  <p
                    className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider"
                    style={{ color: theme.palette.textHighlightHex }}
                  >
                    <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Included Guest Keepsake</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-200">{theme.signatureKeepsake}</p>
                </div>
              </div>
            </div>

            {/* Micro-Climate, Ambience & Cultural Etiquette */}
            <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-slate-200 sm:grid-cols-2">
              <div className="flex items-start gap-2">
                <CloudSun
                  className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  style={{ color: theme.palette.textHighlightHex }}
                  aria-hidden="true"
                />
                <div>
                  <span className="font-medium text-white">Climate: </span>
                  <span className="text-slate-300">{theme.signatureWeather}</span>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Music2
                  className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  style={{ color: theme.palette.textHighlightHex }}
                  aria-hidden="true"
                />
                <div>
                  <span className="font-medium text-white">Atmosphere: </span>
                  <span className="text-slate-300">{theme.signatureSoundtrack}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Curated Destinations, Experiences & Seasonal Booking CTA */}
          <div className="flex flex-col justify-between gap-5 rounded-2xl border border-white/12 bg-black/25 p-5 lg:col-span-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white">
                  <Sparkles
                    className="h-3.5 w-3.5"
                    style={{ color: theme.palette.textHighlightHex }}
                    aria-hidden="true"
                  />
                  <span>Curated Occasion Experiences</span>
                </span>
                <span className="text-[11px] font-mono text-slate-300 tabular-nums">
                  03 Included Options
                </span>
              </div>

              <ol className="space-y-2.5">
                {theme.seasonalExperiences.map((exp, idx) => (
                  <li
                    key={exp}
                    className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-200"
                  >
                    <span
                      className="mt-0.5 font-mono text-[11px] font-semibold tabular-nums"
                      style={{ color: theme.palette.textHighlightHex }}
                    >
                      0{idx + 1}
                    </span>
                    <span>{exp}</span>
                  </li>
                ))}
              </ol>

              {/* Recommended Seasonal Sri Lanka Stops */}
              <div className="pt-1">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-300">
                  Signature Island Stops
                </p>
                <div className="mt-2 space-y-2">
                  {theme.recommendedDestinations.map((stop) => (
                    <button
                      key={stop.id}
                      type="button"
                      onClick={() => onExploreDestination(stop.id)}
                      className="group flex w-full items-center justify-between gap-3 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-left transition-all hover:border-white/30 hover:bg-white/[0.08] cursor-pointer"
                    >
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-white">
                          <Compass
                            className="h-3.5 w-3.5"
                            style={{ color: theme.palette.textHighlightHex }}
                            aria-hidden="true"
                          />
                          <span>{stop.label}</span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-300">
                          {stop.highlight}
                        </p>
                      </div>
                      <ArrowRight
                        className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-white"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-slate-200">
                <span
                  className="font-medium"
                  style={{ color: theme.palette.textHighlightHex }}
                >
                  Concierge Privilege:{' '}
                </span>
                {theme.offerNote}
                <span className="mt-1 block text-[11px] text-slate-300">
                  Etiquette Note: {theme.signatureEtiquette}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onBookSeasonal}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-medium text-white shadow-lg transition-transform hover:brightness-110 cursor-pointer"
              style={{ backgroundColor: theme.palette.accentHex }}
            >
              <span>Book {theme.shortLabel} Trip Online</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
