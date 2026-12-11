import { Eye, Sparkles, Volume2, VolumeX, Wind } from 'lucide-react';
import { SpecialOccasionTheme } from '../config/specialOccasions';
import { VisitorOccasionPreferences } from './SeasonalAtmosphere';

export function VisitorOccasionControls({
  theme,
  visitorPrefs,
  onChangePrefs,
  isPreviewActive,
  onExitPreviewToAdmin,
}: {
  theme: SpecialOccasionTheme;
  visitorPrefs: VisitorOccasionPreferences;
  onChangePrefs: (next: VisitorOccasionPreferences) => void;
  isPreviewActive: boolean;
  onExitPreviewToAdmin: () => void;
}) {
  const isThemed = theme.id !== 'default';
  if (!isThemed && !isPreviewActive) return null;

  return (
    <>
      {/* Live Unpublished / Studio Preview Bar for Admin */}
      {isPreviewActive && (
        <div
          role="region"
          aria-label="Theme preview controls"
          className="fixed top-20 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-amber-300/50 bg-[#050F24]/95 px-4 py-2 text-xs text-white shadow-2xl backdrop-blur-xl"
        >
          <Eye className="h-4 w-4 text-amber-300 shrink-0" aria-hidden="true" />
          <span className="truncate max-w-[220px] sm:max-w-xs">
            Previewing: <strong className="text-amber-200">{theme.name}</strong>
          </span>
          <button
            type="button"
            onClick={onExitPreviewToAdmin}
            className="rounded-lg bg-amber-500 px-3 py-1 font-medium text-slate-950 hover:bg-amber-400 cursor-pointer whitespace-nowrap"
          >
            Back to Studio
          </button>
        </div>
      )}

      {/* Non-blocking Visitor Experience Toggle Strip */}
      {isThemed && (
        <div
          aria-label="Festival atmosphere visitor controls"
          className="fixed bottom-4 left-4 z-40 flex items-center gap-1.5 rounded-2xl border border-white/15 bg-[#06122B]/85 p-1.5 text-[11px] font-medium text-slate-200 shadow-[0_14px_40px_rgba(2,8,23,0.75)] backdrop-blur-xl sm:bottom-6 sm:left-6"
        >
          <button
            type="button"
            onClick={() =>
              onChangePrefs({
                ...visitorPrefs,
                animationsDisabled: !visitorPrefs.animationsDisabled,
              })
            }
            aria-pressed={!visitorPrefs.animationsDisabled}
            title={visitorPrefs.animationsDisabled ? 'Resume Animations' : 'Pause Animations'}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-2.5 py-1.5 transition-colors cursor-pointer ${
              visitorPrefs.animationsDisabled
                ? 'bg-white/5 text-slate-400 hover:text-white'
                : 'bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            <Wind className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">
              {visitorPrefs.animationsDisabled ? 'Motion Off' : 'Motion On'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              onChangePrefs({
                ...visitorPrefs,
                effectsDisabled: !visitorPrefs.effectsDisabled,
              })
            }
            aria-pressed={!visitorPrefs.effectsDisabled}
            title={visitorPrefs.effectsDisabled ? 'Enable Visual Decorations' : 'Disable Visual Decorations'}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-2.5 py-1.5 transition-colors cursor-pointer ${
              visitorPrefs.effectsDisabled
                ? 'bg-white/5 text-slate-400 hover:text-white'
                : 'bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">
              {visitorPrefs.effectsDisabled ? 'Decor Off' : 'Decor On'}
            </span>
          </button>

          {theme.effects.musicEnabled && theme.effects.musicMood !== 'none' && (
            <button
              type="button"
              onClick={() =>
                onChangePrefs({
                  ...visitorPrefs,
                  musicMuted: !visitorPrefs.musicMuted,
                })
              }
              aria-pressed={!visitorPrefs.musicMuted}
              title={visitorPrefs.musicMuted ? 'Play Festive Music' : 'Mute Festive Music'}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-2.5 py-1.5 transition-colors cursor-pointer ${
                visitorPrefs.musicMuted
                  ? 'bg-white/5 text-slate-400 hover:text-white'
                  : 'bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
              }`}
            >
              {visitorPrefs.musicMuted ? (
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="hidden md:inline">
                {visitorPrefs.musicMuted ? 'Music Off' : 'Music On'}
              </span>
            </button>
          )}
        </div>
      )}
    </>
  );
}
