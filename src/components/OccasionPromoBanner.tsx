import { useEffect, useState } from 'react';
import { ArrowRight, Check, Clock, Copy, Sparkles } from 'lucide-react';
import {
  OccasionDisplayMode,
  SpecialOccasionTheme,
} from '../config/specialOccasions';

function computeRemaining(iso: string): string | null {
  if (!iso?.trim()) return null;
  const target = Date.parse(iso);
  if (Number.isNaN(target)) return null;
  const diff = target - Date.now();
  if (diff <= 0) return 'Celebration Live';
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const mins = Math.floor((diff % 3_600_000) / 60_000);
  const secs = Math.floor((diff % 60_000) / 1000);
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  return `${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export function OccasionPromoBanner({
  theme,
  displayMode,
  onApplyOfferAndBook,
}: {
  theme: SpecialOccasionTheme;
  displayMode: OccasionDisplayMode;
  onApplyOfferAndBook: (offerCode: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [countdownText, setCountdownText] = useState<string | null>(() =>
    computeRemaining(theme.promo.countdownTargetIso),
  );

  useEffect(() => {
    if (!theme.promo.countdownTargetIso) {
      setCountdownText(null);
      return;
    }
    const tick = () => setCountdownText(computeRemaining(theme.promo.countdownTargetIso));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [theme.promo.countdownTargetIso]);

  if (
    theme.id === 'default' ||
    !theme.effects.promoBannerEnabled ||
    !theme.promo.enabled
  ) {
    return null;
  }

  const desktopEnabled = theme.responsive.desktopPromoBanner;
  const mobileEnabled = theme.responsive.mobilePromoBanner;
  if (!desktopEnabled && !mobileEnabled) return null;

  const responsiveVisibilityClass =
    desktopEnabled && mobileEnabled
      ? 'block'
      : desktopEnabled
        ? 'hidden md:block'
        : 'block md:hidden';

  const handleCopyCode = async () => {
    if (!theme.promo.offerCode) return;
    try {
      await navigator.clipboard.writeText(theme.promo.offerCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(true);
    }
  };

  return (
    <section
      aria-label={`${theme.name} promotional invitation`}
      className={`${responsiveVisibilityClass} relative z-10 mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8`}
    >
      <div
        className="flex flex-col justify-between gap-4 rounded-2xl border px-5 py-4 backdrop-blur-xl sm:flex-row sm:items-center"
        style={{
          backgroundColor:
            displayMode === 'full' ? theme.palette.surfaceTint : 'rgba(10, 22, 50, 0.72)',
          borderColor: theme.palette.panelBorder,
          backgroundImage: `linear-gradient(90deg, ${theme.palette.glowPrimary}, transparent 65%)`,
        }}
      >
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider">
            <span
              className="inline-flex items-center gap-1"
              style={{ color: theme.palette.textHighlightHex }}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{theme.promo.badgeText || theme.shortLabel}</span>
            </span>
            {countdownText && (
              <span className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-black/30 px-2 py-0.5 font-mono text-[11px] text-white tabular-nums">
                <Clock className="h-3 w-3" style={{ color: theme.palette.textHighlightHex }} aria-hidden="true" />
                <span>{countdownText}</span>
              </span>
            )}
          </div>
          <h2 className="font-display text-xl font-medium text-white sm:text-2xl">
            {theme.promo.headline}
          </h2>
          <p className="text-xs text-slate-300">{theme.promo.subtext}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {theme.promo.offerCode && (
            <button
              type="button"
              onClick={() => void handleCopyCode()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/20 bg-black/35 px-3.5 py-2 font-mono text-xs text-white transition-colors hover:bg-black/55 cursor-pointer"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" style={{ color: theme.palette.textHighlightHex }} aria-hidden="true" />
              )}
              <span>{copied ? 'Copied' : theme.promo.offerCode}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onApplyOfferAndBook(theme.promo.offerCode)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium text-white shadow-lg transition-all hover:brightness-110 cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: theme.palette.accentHex }}
          >
            <span>{theme.promo.ctaLabel || 'Book Online'}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
