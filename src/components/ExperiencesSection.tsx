import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { EXPERIENCES, ExperienceItem } from '../data/sriLankaData';
import { SafeImage } from './SafeImage';

export function ExperiencesSection({
  onExploreDestination,
  onBookExperienceOnline,
}: {
  onExploreDestination: (destinationId: string) => void;
  onBookExperienceOnline?: (destinationId: string) => void;
}) {
  const [activeId, setActiveId] = useState<ExperienceItem['id']>('wildlife');

  const activeExperience =
    EXPERIENCES.find((exp) => exp.id === activeId) ?? EXPERIENCES[0];

  return (
    <section
      id="experiences"
      className="relative border-t border-white/10 bg-gradient-to-b from-[#040B1A] via-[#071530] to-[#040B1A] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-blue-300/90">
              Curated Disciplines
            </p>
            <h2
              className="mt-3 font-display font-medium tracking-tight text-white"
              style={{ fontSize: 'clamp(2rem, 3.6vw, 3.25rem)', textWrap: 'balance' }}
            >
              Wilderness, Ocean & Living Heritage
            </h2>
          </div>

          {/* Interactive Pillar Selector */}
          <div
            role="tablist"
            aria-label="Signature travel experiences"
            className="glass-surface inline-flex items-center gap-1 rounded-xl p-1.5 self-start md:self-auto"
          >
            {EXPERIENCES.map((exp) => {
              const isSelected = exp.id === activeId;
              return (
                <button
                  key={exp.id}
                  role="tab"
                  aria-selected={isSelected}
                  type="button"
                  onClick={() => setActiveId(exp.id)}
                  className={`min-h-[40px] rounded-lg px-5 py-2 text-sm font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-[0_2px_14px_rgba(37,99,235,0.45)]'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {exp.title}
                </button>
              );
            })}
          </div>
        </div>

        {/* Asymmetric Bento Showcase */}
        <div className="mt-12 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* Photography Lead Panel */}
          <div className="glass-panel relative overflow-hidden rounded-3xl lg:col-span-7">
            <div className="relative h-full min-h-[340px] sm:min-h-[440px]">
              <SafeImage
                key={activeExperience.id}
                src={activeExperience.image}
                alt={activeExperience.imageAlt}
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#040B1A] via-[#040B1A]/35 to-transparent"
              />
              <div className="absolute inset-x-6 bottom-6 sm:inset-x-8 sm:bottom-8">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-blue-200">
                  <span>{activeExperience.kicker}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeExperience.regions}</span>
                </div>
                <h3
                  className="mt-2 max-w-xl font-display text-2xl font-medium leading-snug text-white sm:text-3xl"
                  style={{ textWrap: 'balance' }}
                >
                  {activeExperience.headline}
                </h3>
              </div>
            </div>
          </div>

          {/* Editorial Breakdown Panel */}
          <div className="glass-panel flex flex-col justify-between rounded-3xl p-6 sm:p-8 lg:col-span-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4 text-xs text-slate-300">
                <span>{activeExperience.accessNote}</span>
                <span className="text-blue-200">{activeExperience.duration}</span>
              </div>

              <p className="mt-5 text-sm leading-relaxed text-slate-300 sm:text-base">
                {activeExperience.description}
              </p>

              <div className="mt-8 space-y-5">
                {activeExperience.moments.map((moment) => (
                  <div
                    key={moment.index}
                    className="border-b border-white/10 pb-4 last:border-b-0 last:pb-0"
                  >
                    <h4 className="text-sm font-semibold text-white">
                      <span className="mr-2 font-mono text-xs font-normal text-blue-300 tabular-nums">
                        {moment.index}
                      </span>
                      {moment.title}
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-300/90">
                      {moment.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
              <button
                type="button"
                onClick={() =>
                  onBookExperienceOnline?.(activeExperience.linkedDestinations[0])
                }
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-[0_4px_18px_rgba(37,99,235,0.4)] transition-all duration-150 hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Book {activeExperience.title} Online</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() =>
                  onExploreDestination(activeExperience.linkedDestinations[0])
                }
                className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-blue-200 transition-colors hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Inspect Region</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
