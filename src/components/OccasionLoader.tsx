import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { SpecialOccasionTheme } from '../config/specialOccasions';
import { VisitorOccasionPreferences } from './SeasonalAtmosphere';

export function OccasionLoader({
  theme,
  visitorPrefs,
}: {
  theme: SpecialOccasionTheme;
  visitorPrefs: VisitorOccasionPreferences;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (
      theme.id === 'default' ||
      !theme.effects.loadingSplashEnabled ||
      visitorPrefs.animationsDisabled ||
      visitorPrefs.effectsDisabled
    ) {
      setVisible(false);
      return;
    }

    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setVisible(false);
      return;
    }

    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 680);
    return () => window.clearTimeout(timer);
  }, [theme.id, theme.effects.loadingSplashEnabled, visitorPrefs.animationsDisabled, visitorPrefs.effectsDisabled]);

  if (!visible) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-0 z-[70] flex flex-col items-center justify-center backdrop-blur-md transition-opacity duration-300"
      style={{
        backgroundColor: `${theme.palette.bgHex}EB`,
      }}
    >
      <div
        className="flex flex-col items-center rounded-3xl border px-8 py-6 text-center shadow-2xl"
        style={{
          backgroundColor: theme.palette.surfaceTint,
          borderColor: theme.palette.panelBorder,
        }}
      >
        <Sparkles
          className="h-7 w-7 animate-pulse"
          style={{ color: theme.palette.textHighlightHex }}
          aria-hidden="true"
        />
        <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.2em]" style={{ color: theme.palette.textHighlightHex }}>
          {theme.category}
        </p>
        <p className="mt-1 font-display text-2xl font-medium text-white sm:text-3xl">
          {theme.name}
        </p>
        <p className="mt-1.5 text-xs text-slate-300">{theme.signatureTagline}</p>
      </div>
    </div>
  );
}
