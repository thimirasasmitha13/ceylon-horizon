import { Check } from 'lucide-react';
import { resolveActiveOccasionTheme } from '../config/specialOccasions';
import { useCatalog } from '../context/CatalogContext';
import { TOUR_PACKAGES, TourPackage } from '../data/sriLankaData';
import { SafeImage } from './SafeImage';

export function PackagesSection({
  selectedPackageId,
  onSelectPackage,
}: {
  selectedPackageId: string;
  onSelectPackage: (pkg: TourPackage) => void;
}) {
  const { siteContent, customThemesMap, previewTheme } = useCatalog();
  const activeTheme = resolveActiveOccasionTheme({
    activeOccasionId: siteContent.activeOccasionId || siteContent.seasonalMode,
    customThemesMap,
    previewTheme,
  });
  const isFull =
    activeTheme.id !== 'default' && (siteContent.occasionDisplayMode || 'full') === 'full';

  return (
    <section
      id="packages"
      style={
        isFull
          ? {
              backgroundColor: activeTheme.palette.bgHex,
              borderColor: activeTheme.palette.panelBorder,
            }
          : undefined
      }
      className="relative border-t border-white/10 bg-[#040B1A] py-24 sm:py-32 transition-colors duration-500"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p
            style={isFull ? { color: activeTheme.palette.textHighlightHex } : undefined}
            className="text-sm font-medium text-blue-300/90"
          >
            Signature Itineraries
          </p>
          <h2
            className="mt-3 font-display font-medium tracking-tight text-white"
            style={{ fontSize: 'clamp(2rem, 3.6vw, 3.25rem)', textWrap: 'balance' }}
          >
            Curated Multi-Day Expeditions
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-300">
            Each edition serves as a blueprint—privately operated with flexible pacing, handpicked
            villas, and seamless ground or air transfers.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {TOUR_PACKAGES.map((pkg) => {
            const isSelected = selectedPackageId === pkg.id;

            return (
              <article
                key={pkg.id}
                style={
                  isSelected && isFull
                    ? { borderColor: activeTheme.palette.panelBorder }
                    : undefined
                }
                className={`glass-panel flex flex-col overflow-hidden rounded-3xl transition-all duration-200 ${
                  isSelected
                    ? 'border-blue-400/50 shadow-[0_16px_48px_rgba(37,99,235,0.22)]'
                    : 'hover:border-blue-300/25'
                }`}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#06122B]">
                  <SafeImage
                    src={pkg.image}
                    alt={pkg.imageAlt}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#06122B] via-transparent to-transparent"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                  <div>
                    {/* Unboxed metadata */}
                    <div
                      style={isFull ? { color: activeTheme.palette.textHighlightHex } : undefined}
                      className="flex items-center gap-2 text-xs text-blue-200/90"
                    >
                      <span>{pkg.duration}</span>
                      <span aria-hidden="true">·</span>
                      <span>{pkg.guests}</span>
                    </div>

                    <h3 className="mt-2 font-display text-2xl font-medium tracking-tight text-white sm:text-[1.75rem]">
                      {pkg.name}
                    </h3>

                    <p className="mt-1.5 text-xs font-medium text-slate-400">
                      {pkg.route}
                    </p>

                    <p className="mt-4 text-sm leading-relaxed text-slate-300">
                      {pkg.summary}
                    </p>

                    <ul className="mt-5 space-y-2 border-t border-white/10 pt-4 text-xs leading-relaxed text-slate-300">
                      {pkg.inclusions.map((inc) => (
                        <li key={inc} className="flex items-start gap-2">
                          <Check
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-300"
                            style={isFull ? { color: activeTheme.palette.textHighlightHex } : undefined}
                            aria-hidden="true"
                          />
                          <span>{inc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-7 flex items-end justify-between gap-4 border-t border-white/10 pt-5">
                    <div>
                      <p className="text-[11px] text-slate-400">Starting from</p>
                      <p className="mt-0.5 font-mono text-xl font-medium tabular-nums text-white">
                        ${pkg.pricePerGuest.toLocaleString()}
                        <span className="ml-1 font-sans text-xs font-normal text-slate-400">
                          / guest
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectPackage(pkg)}
                      style={
                        !isSelected && isFull
                          ? { backgroundColor: activeTheme.palette.accentHex }
                          : undefined
                      }
                      className={`inline-flex min-h-[44px] items-center justify-center rounded-xl px-5 py-2.5 text-sm font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                        isSelected
                          ? 'border border-blue-400/50 bg-blue-500/25 text-blue-100 hover:bg-blue-500/35'
                          : 'bg-blue-600 text-white shadow-[0_4px_16px_rgba(37,99,235,0.4)] hover:brightness-110'
                      }`}
                    >
                      {isSelected ? 'Selected in Booking' : 'Select Edition'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
