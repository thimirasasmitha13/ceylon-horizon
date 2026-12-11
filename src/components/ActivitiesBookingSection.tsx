import { useMemo, useState } from 'react';
import { Calendar, Check, Clock, Minus, Plus, ShieldCheck } from 'lucide-react';
import { ActivityCategory, ActivityItem } from '../config/catalogConfig';
import { useCatalog } from '../context/CatalogContext';
import { calculateActivityCost, formatCurrency } from '../utils/pricingEngine';
import { SafeImage } from './SafeImage';

export interface BookedActivityEntry {
  activityId: string;
  title: string;
  region: string;
  date: string;
  timeSlot: string;
  guests: number;
  isPrivate: boolean;
  totalUsd: number;
}

const ACTIVITY_FILTERS: Array<'All' | ActivityCategory> = [
  'All',
  'Safari',
  'Surfing',
  'Culture',
  'Ocean',
];

export function ActivitiesBookingSection({
  embedded = false,
  bookedActivities,
  onToggleActivityReservation,
  onBookActivityOnline,
}: {
  embedded?: boolean;
  bookedActivities: BookedActivityEntry[];
  onToggleActivityReservation: (entry: BookedActivityEntry) => void;
  onBookActivityOnline?: (entry: BookedActivityEntry) => void;
}) {
  const { catalog } = useCatalog();
  const activities = catalog.activities;

  const [filter, setFilter] = useState<'All' | ActivityCategory>('All');
  const [selectedActivityId, setSelectedActivityId] = useState<string>(
    activities[0]?.id ?? '',
  );
  const [date, setDate] = useState<string>('2026-12-24');
  const [guests, setGuests] = useState<number>(2);
  const [isPrivate, setIsPrivate] = useState<boolean>(true);
  const [slotIndex, setSlotIndex] = useState<number>(0);

  const filteredActivities = useMemo(() => {
    if (filter === 'All') return activities;
    return activities.filter((a) => a.category === filter);
  }, [activities, filter]);

  const activeActivity: ActivityItem = useMemo(() => {
    const found = filteredActivities.find((a) => a.id === selectedActivityId);
    return found ?? filteredActivities[0] ?? activities[0];
  }, [filteredActivities, selectedActivityId, activities]);

  const activeTimeSlot =
    activeActivity.timeSlots[slotIndex] ?? activeActivity.timeSlots[0];

  const liveCost = useMemo(
    () =>
      calculateActivityCost({
        activity: activeActivity,
        guests,
        isPrivate,
      }),
    [activeActivity, guests, isPrivate],
  );

  const isAlreadyBooked = bookedActivities.some(
    (item) => item.activityId === activeActivity.id,
  );

  const handleSelectActivityCard = (activity: ActivityItem) => {
    setSelectedActivityId(activity.id);
    setSlotIndex(0);
    setGuests((prev) =>
      Math.max(activity.minGuests, Math.min(activity.maxGuests, prev)),
    );
  };

  const buildActivityEntry = (act: ActivityItem = activeActivity): BookedActivityEntry => {
    const boundedGuests = Math.max(act.minGuests, Math.min(act.maxGuests, guests));
    return {
      activityId: act.id,
      title: act.title,
      region: act.region,
      date,
      timeSlot:
        act.id === activeActivity.id
          ? activeTimeSlot
          : act.timeSlots[0] ?? '06:00 AM',
      guests: boundedGuests,
      isPrivate,
      totalUsd:
        act.id === activeActivity.id
          ? liveCost
          : calculateActivityCost({
              activity: act,
              guests: boundedGuests,
              isPrivate,
            }),
    };
  };

  const handleBookOrRemove = () => {
    onToggleActivityReservation(buildActivityEntry(activeActivity));
  };

  const handleBookOnline = (act: ActivityItem = activeActivity) => {
    handleSelectActivityCard(act);
    const entry = buildActivityEntry(act);
    if (onBookActivityOnline) {
      onBookActivityOnline(entry);
    } else if (!bookedActivities.some((b) => b.activityId === act.id)) {
      onToggleActivityReservation(entry);
    }
  };

  const innerContent = (
    <>
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        {!embedded ? (
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-blue-300/90">
              Private Field Reservations
            </p>
            <h2
              className="mt-3 font-display font-medium tracking-tight text-white"
              style={{ fontSize: 'clamp(2rem, 3.6vw, 3.25rem)', textWrap: 'balance' }}
            >
              Book Safaris, Surfing & Cultural Access
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300">
              Reserve standalone field experiences or pair them directly with your custom Sri Lanka
              route. Choose a time slot, party size, and private charter option.
            </p>
          </div>
        ) : (
          <div className="max-w-xl">
            <h3 className="font-display text-2xl font-medium text-white sm:text-3xl">
              Safaris, Surfing & Cultural Experiences
            </h3>
            <p className="mt-1 text-sm text-slate-300">
              Select an activity, departure window, and private charter option to reserve.
            </p>
          </div>
        )}

          {/* Category filter tabs */}
          <div
            role="tablist"
            aria-label="Filter activities by category"
            className="glass-surface inline-flex flex-wrap items-center gap-1 rounded-xl p-1.5 self-start md:self-auto"
          >
            {ACTIVITY_FILTERS.map((cat) => {
              const active = filter === cat;
              return (
                <button
                  key={cat}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => {
                    setFilter(cat);
                    const next =
                      cat === 'All'
                        ? activities
                        : activities.filter((a) => a.category === cat);
                    if (next.length > 0 && !next.some((a) => a.id === selectedActivityId)) {
                      setSelectedActivityId(next[0].id);
                      setSlotIndex(0);
                    }
                  }}
                  className={`min-h-[38px] rounded-lg px-4 py-1.5 text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white shadow-[0_2px_12px_rgba(37,99,235,0.4)]'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className={`${embedded ? 'mt-6' : 'mt-12'} grid grid-cols-1 items-start gap-8 lg:grid-cols-12`}>
          {/* Activity Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
            {filteredActivities.map((act) => {
              const isSelected = act.id === activeActivity.id;
              const isBooked = bookedActivities.some((b) => b.activityId === act.id);

              return (
                <article
                  key={act.id}
                  className={`glass-panel group flex flex-col overflow-hidden rounded-2xl text-left transition-all duration-150 ${
                    isSelected
                      ? 'border-blue-400/55 shadow-[0_10px_32px_rgba(37,99,235,0.22)]'
                      : 'hover:border-white/25'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectActivityCard(act)}
                    className="flex flex-1 flex-col text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#06122B]">
                      <SafeImage
                        src={act.image}
                        alt={act.imageAlt}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#06122B] via-[#06122B]/25 to-transparent"
                      />
                      <div className="absolute inset-x-4 bottom-3 flex items-center justify-between text-xs">
                        <span className="font-medium text-blue-200">
                          {act.category} · {act.region}
                        </span>
                        {isBooked && (
                          <span className="font-medium text-white">· Reserved</span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5 pb-3">
                      <div>
                        <h3 className="font-display text-xl font-medium text-white">
                          {act.title}
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-300">
                          {act.description}
                        </p>
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center justify-between gap-2 border-t border-white/10 px-5 py-3 text-xs">
                    <div>
                      <span className="text-slate-400">{act.duration} · </span>
                      <span className="font-mono font-medium tabular-nums text-white">
                        {formatCurrency(act.pricePerGuestUsd)}
                        <span className="font-sans font-normal text-slate-400">/guest</span>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleBookOnline(act)}
                      className="inline-flex min-h-[34px] items-center justify-center rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Book Online
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Right: Activity Reservation Configurator */}
          <div className="glass-panel sticky top-24 rounded-3xl p-6 sm:p-8 lg:col-span-5">
            <div className="flex items-center justify-between text-xs text-blue-200">
              <span>
                {activeActivity.category} · {activeActivity.region}
              </span>
              <span className="inline-flex items-center gap-1 text-slate-300">
                <Clock className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
                {activeActivity.duration}
              </span>
            </div>

            <h3 className="mt-2 font-display text-3xl font-medium text-white">
              {activeActivity.title}
            </h3>

            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              {activeActivity.description}
            </p>

            <ul className="mt-4 space-y-1.5 border-t border-white/10 pt-4 text-xs text-slate-300">
              {activeActivity.highlights.map((h) => (
                <li key={h} className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 shrink-0 text-blue-300" aria-hidden="true" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6 space-y-4 border-t border-white/10 pt-5">
              {/* Date & Guests */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="activity-date"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Preferred Date
                  </label>
                  <div className="relative mt-1.5">
                    <Calendar
                      className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-blue-300"
                      aria-hidden="true"
                    />
                    <input
                      id="activity-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-[#040B1A]/80 py-2 pr-3 pl-9 text-xs text-white focus:border-blue-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-300">
                    Participants
                  </span>
                  <div className="mt-1.5 flex h-[36px] items-center justify-between rounded-xl border border-white/15 bg-[#040B1A]/80 px-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setGuests((g) => Math.max(activeActivity.minGuests, g - 1))
                      }
                      aria-label="Decrease activity participants"
                      className="flex h-6 w-6 items-center justify-center rounded-md text-slate-300 hover:bg-white/10 cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="font-mono text-xs tabular-nums text-white">
                      {guests} {guests === 1 ? 'Guest' : 'Guests'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setGuests((g) => Math.min(activeActivity.maxGuests, g + 1))
                      }
                      aria-label="Increase activity participants"
                      className="flex h-6 w-6 items-center justify-center rounded-md text-slate-300 hover:bg-white/10 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Time slot selection */}
              <div>
                <span className="block text-xs font-medium text-slate-300">
                  Departure Window
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {activeActivity.timeSlots.map((slot, idx) => {
                    const active = idx === slotIndex;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setSlotIndex(idx)}
                        className={`min-h-[36px] rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-blue-400/50 bg-blue-600/35 text-white'
                            : 'border-white/12 bg-white/[0.03] text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Private Charter toggle */}
              <button
                type="button"
                onClick={() => setIsPrivate((v) => !v)}
                aria-pressed={isPrivate}
                className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition-colors cursor-pointer ${
                  isPrivate
                    ? 'border-blue-400/50 bg-blue-900/35 text-white'
                    : 'border-white/12 bg-white/[0.03] text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-blue-300" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-medium text-white">
                      Exclusive Private Charter
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Dedicated guide, boat, or vehicle solely for your party
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs tabular-nums text-blue-200">
                  +{formatCurrency(activeActivity.privateCharterAddonUsd)}
                </span>
              </button>
            </div>

            {/* Live total & Book Online button */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
              <div>
                <p className="text-[11px] text-slate-400">Activity Total</p>
                <p className="font-mono text-2xl font-medium tabular-nums text-white">
                  {formatCurrency(liveCost)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isAlreadyBooked && (
                  <button
                    type="button"
                    onClick={handleBookOrRemove}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleBookOnline(activeActivity)}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-[0_6px_22px_rgba(37,99,235,0.45)] transition-all duration-150 hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Book Activity Online</span>
                </button>
              </div>
            </div>

            {bookedActivities.length > 0 && (
              <div className="mt-4 rounded-2xl border border-blue-400/20 bg-blue-950/35 p-4 text-xs">
                <p className="font-medium text-blue-200">
                  Reserved Activities ({bookedActivities.length})
                </p>
                <ul className="mt-2 space-y-1.5 text-slate-300">
                  {bookedActivities.map((item) => (
                    <li key={item.activityId} className="flex justify-between gap-2">
                      <span className="truncate">
                        {item.title} · {item.date}
                      </span>
                      <span className="font-mono tabular-nums text-white shrink-0">
                        {formatCurrency(item.totalUsd)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
    </>
  );

  if (embedded) {
    return <div id="activities">{innerContent}</div>;
  }

  return (
    <section
      id="activities"
      className="relative border-t border-white/10 bg-gradient-to-b from-[#040B1A] via-[#06132B] to-[#040B1A] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">{innerContent}</div>
    </section>
  );
}
