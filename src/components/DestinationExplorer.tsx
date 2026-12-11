import { useMemo, useState } from 'react';
import { ArrowUpRight, Check, MapPin, Plus } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { Destination, DestinationCategory } from '../data/sriLankaData';
import { SafeImage } from './SafeImage';

const CATEGORIES: DestinationCategory[] = [
  'All',
  'Heritage',
  'Highlands',
  'Coast',
  'Wildlife',
];

export function DestinationExplorer({
  selectedDestinationIds,
  onToggleDestination,
  onProceedToBooking,
  onBookDestinationOnline,
  activeDestinationId,
  onSelectDestinationId,
}: {
  selectedDestinationIds: string[];
  onToggleDestination: (id: string) => void;
  onProceedToBooking: () => void;
  onBookDestinationOnline?: (id: string) => void;
  activeDestinationId: string;
  onSelectDestinationId: (id: string) => void;
}) {
  const { destinations } = useCatalog();
  const [category, setCategory] = useState<DestinationCategory>('All');

  const filteredDestinations = useMemo(() => {
    if (category === 'All') return destinations;
    return destinations.filter((d) => d.category === category);
  }, [category, destinations]);

  const activeDestination: Destination = useMemo(() => {
    const match = filteredDestinations.find((d) => d.id === activeDestinationId);
    return match ?? filteredDestinations[0] ?? destinations[0];
  }, [filteredDestinations, activeDestinationId, destinations]);

  const isIncluded = selectedDestinationIds.includes(activeDestination.id);

  const handleCategoryChange = (nextCategory: DestinationCategory) => {
    setCategory(nextCategory);
    const nextList =
      nextCategory === 'All'
        ? destinations
        : destinations.filter((d) => d.category === nextCategory);
    if (nextList.length > 0 && !nextList.some((d) => d.id === activeDestinationId)) {
      onSelectDestinationId(nextList[0].id);
    }
  };

  return (
    <section
      id="destinations"
      className="relative overflow-hidden border-t border-white/10 bg-[#040B1A] py-24 sm:py-32"
    >
      <div aria-hidden="true" className="royal-ambient-glow pointer-events-none absolute inset-0" />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        {/* Section header + interactive category filter */}
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-blue-300/90">
              Island Cartography
            </p>
            <h2
              className="mt-3 font-display font-medium tracking-tight text-white"
              style={{ fontSize: 'clamp(2rem, 3.6vw, 3.25rem)', textWrap: 'balance' }}
            >
              Eight Sanctuary Regions Across Ceylon
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300">
              Select a region to examine its elevation, seasonal window, and private estate access.
              Add destinations directly to your bespoke journey dossier.
            </p>
          </div>

          {/* Interactive filter buttons */}
          <div
            role="tablist"
            aria-label="Filter Sri Lankan destinations by landscape"
            className="glass-surface inline-flex flex-wrap items-center gap-1 rounded-xl p-1.5"
          >
            {CATEGORIES.map((item) => {
              const active = category === item;
              return (
                <button
                  key={item}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => handleCategoryChange(item)}
                  className={`min-h-[40px] rounded-lg px-4 py-2 text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                    active
                      ? 'bg-blue-600 text-white shadow-[0_2px_12px_rgba(37,99,235,0.4)]'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        {/* Split Explorer Layout */}
        <div className="mt-12 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* Left selector list */}
          <div className="flex flex-col gap-2.5 lg:col-span-4">
            {filteredDestinations.map((dest) => {
              const isSelected = dest.id === activeDestination.id;
              const isInItinerary = selectedDestinationIds.includes(dest.id);

              return (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => onSelectDestinationId(dest.id)}
                  className={`group flex min-h-[64px] w-full items-center justify-between gap-4 rounded-2xl border px-5 py-4 text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                    isSelected
                      ? 'border-blue-400/45 bg-gradient-to-r from-blue-900/55 to-blue-950/40 shadow-[0_8px_30px_rgba(30,58,138,0.28)]'
                      : 'border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span className="font-display text-2xl font-medium tracking-tight text-white">
                        {dest.name}
                      </span>
                      {isInItinerary && (
                        <span className="text-xs font-medium text-blue-300">
                          · Added
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-400">
                      {dest.region} · {dest.category}
                    </p>
                  </div>

                  <span className="font-mono text-[11px] tabular-nums text-blue-200/70 shrink-0">
                    {dest.coordinates.split(',')[0]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right visual & editorial dossier */}
          <div className="glass-panel flex flex-col overflow-hidden rounded-3xl lg:col-span-8">
            {/* Media frame */}
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#06122B]">
              <SafeImage
                key={activeDestination.id}
                src={activeDestination.image}
                alt={activeDestination.imageAlt}
                svgContourType={activeDestination.svgContourType}
                fallbackTitle={activeDestination.name}
                fallbackSubtitle={activeDestination.tagline}
                className="h-full w-full object-cover transition-transform duration-500 ease-out hover:scale-[1.02]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06122B] via-[#06122B]/20 to-transparent"
              />
              <div className="absolute inset-x-6 bottom-5 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-blue-200/90">
                    {activeDestination.region} · {activeDestination.elevationOrCoast}
                  </p>
                  <h3 className="mt-1 font-display text-3xl font-medium tracking-tight text-white sm:text-4xl">
                    {activeDestination.name}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums text-slate-200/90">
                  <MapPin className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
                  <span>{activeDestination.coordinates}</span>
                </div>
              </div>
            </div>

            {/* Detail body */}
            <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
              <div>
                {/* Unboxed metadata row */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                  <span>Best Window: {activeDestination.bestSeason}</span>
                  <span aria-hidden="true" className="text-blue-400/60">
                    /
                  </span>
                  <span>Stay Style: {activeDestination.stayStyle}</span>
                </div>

                <p className="mt-4 text-base leading-relaxed text-slate-200">
                  {activeDestination.description}
                </p>

                <div className="mt-6 border-t border-white/10 pt-5">
                  <p className="text-xs font-medium text-blue-200/90">
                    Curated Private Access
                  </p>
                  <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-4">
                    {activeDestination.highlights.map((highlight, idx) => (
                      <li
                        key={highlight}
                        className="text-sm leading-snug text-slate-300"
                      >
                        <span className="mr-1.5 font-mono text-xs text-blue-300 tabular-nums">
                          0{idx + 1}.
                        </span>
                        {highlight}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Action bar */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onBookDestinationOnline?.(activeDestination.id)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-[0_4px_18px_rgba(37,99,235,0.4)] transition-all duration-150 hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
                  >
                    <span>Book {activeDestination.name} Online</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleDestination(activeDestination.id)}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                      isIncluded
                        ? 'border border-blue-400/40 bg-blue-500/20 text-blue-100 hover:bg-blue-500/30'
                        : 'border border-white/15 bg-white/[0.04] text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    {isIncluded ? (
                      <>
                        <Check className="h-4 w-4 text-blue-300" aria-hidden="true" />
                        <span>Included in Journey</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Add to Custom Route</span>
                      </>
                    )}
                  </button>
                </div>

                {selectedDestinationIds.length > 0 && (
                  <button
                    type="button"
                    onClick={onProceedToBooking}
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-blue-200 transition-colors hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>
                      Customize ({selectedDestinationIds.length})
                    </span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
