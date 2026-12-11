import { Check, SlidersHorizontal } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { TourPackage } from '../data/sriLankaData';
import { formatCurrency } from '../utils/pricingEngine';
import { BookedCityTourEntry, CityToursSection } from './CityToursSection';
import {
  CustomTourBuilderSection,
  CustomTourState,
} from './CustomTourBuilderSection';
import { SafeImage } from './SafeImage';

export type ToursSubTab = 'tours' | 'customize' | 'city-tours';

export function ToursWorkspace({
  activeSubTab,
  onChangeSubTab,
  hasMapsKey = false,
  selectedPackageId,
  onSelectPackage,
  onCustomizePackage,
  tourState,
  onChangeTourState,
  selectedActivityIds,
  onLockTourIntoBooking,
  bookedCityTours,
  onToggleCityTour,
  onBookCityTourOnline,
}: {
  activeSubTab: ToursSubTab;
  onChangeSubTab: (sub: ToursSubTab) => void;
  hasMapsKey?: boolean;
  selectedPackageId: string;
  onSelectPackage: (pkg: TourPackage) => void;
  onCustomizePackage: (pkg: TourPackage) => void;
  tourState: CustomTourState;
  onChangeTourState: (next: CustomTourState) => void;
  selectedActivityIds: string[];
  onLockTourIntoBooking: () => void;
  bookedCityTours: BookedCityTourEntry[];
  onToggleCityTour: (entry: BookedCityTourEntry) => void;
  onBookCityTourOnline?: (entry: BookedCityTourEntry) => void;
}) {
  const { packages } = useCatalog();
  const subTabs: Array<{ id: ToursSubTab; label: string }> = [
    { id: 'tours', label: 'Tours' },
    { id: 'customize', label: 'Customize Tours' },
    { id: 'city-tours', label: 'City Tours' },
  ];

  return (
    <section
      id="tour-builder"
      className="relative border-t border-white/10 bg-[#040B1A] py-24 sm:py-32"
    >
      <div
        aria-hidden="true"
        className="royal-ambient-glow pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        {/* Header + 3 Sub-Options under Tours */}
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-blue-300/90">
              Sri Lanka Tour Studio
            </p>
            <h2
              className="mt-3 font-display font-medium tracking-tight text-white"
              style={{
                fontSize: 'clamp(2rem, 3.6vw, 3.25rem)',
                textWrap: 'balance',
              }}
            >
              Signature, Custom & City Tours
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300">
              Choose a signature multi-day edition, customize your own Sri Lanka route with Google
              locations and daily plans, or reserve a private half-day city tour.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Tour options"
            className="glass-surface inline-flex flex-wrap items-center gap-1 self-start rounded-xl p-1.5 lg:self-auto"
          >
            {subTabs.map((sub) => {
              const active = activeSubTab === sub.id;
              return (
                <button
                  key={sub.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => onChangeSubTab(sub.id)}
                  className={`min-h-[40px] rounded-lg px-5 py-2 text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                    active
                      ? 'bg-blue-600 text-white shadow-[0_2px_14px_rgba(37,99,235,0.45)]'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {sub.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sub-option 1: Signature Tours */}
        {activeSubTab === 'tours' && (
          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {packages.map((pkg) => {
              const isSelected = selectedPackageId === pkg.id;

              return (
                <article
                  key={pkg.id}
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
                      <div className="flex items-center gap-2 text-xs text-blue-200/90">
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
                              aria-hidden="true"
                            />
                            <span>{inc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-7 space-y-3 border-t border-white/10 pt-5">
                      <div className="flex items-end justify-between gap-4">
                        <div>
                          <p className="text-[11px] text-slate-400">Starting from</p>
                          <p className="mt-0.5 font-mono text-xl font-medium tabular-nums text-white">
                            {formatCurrency(pkg.pricePerGuest)}
                            <span className="ml-1 font-sans text-xs font-normal text-slate-400">
                              / guest
                            </span>
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectPackage(pkg)}
                          className={`inline-flex min-h-[42px] items-center justify-center rounded-xl px-4 py-2 text-sm font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                            isSelected
                              ? 'border border-blue-400/50 bg-blue-500/25 text-blue-100 hover:bg-blue-500/35'
                              : 'bg-blue-600 text-white shadow-[0_4px_16px_rgba(37,99,235,0.4)] hover:bg-blue-500'
                          }`}
                        >
                          {isSelected ? 'Selected · Book Online' : 'Book Online'}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onCustomizePackage(pkg)}
                        className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.03] px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-blue-400/40 hover:bg-white/[0.07] hover:text-white cursor-pointer"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
                        <span>Customize This Route</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Sub-option 2: Customize Tours */}
        {activeSubTab === 'customize' && (
          <div className="mt-10">
            <CustomTourBuilderSection
              embedded
              hasMapsKey={hasMapsKey}
              tourState={tourState}
              onChangeTourState={onChangeTourState}
              selectedActivityIds={selectedActivityIds}
              onLockTourIntoBooking={onLockTourIntoBooking}
            />
          </div>
        )}

        {/* Sub-option 3: City Tours */}
        {activeSubTab === 'city-tours' && (
          <div className="mt-10">
            <CityToursSection
              bookedCityTours={bookedCityTours}
              onToggleCityTour={onToggleCityTour}
              onBookCityTourOnline={onBookCityTourOnline}
            />
          </div>
        )}
      </div>
    </section>
  );
}
