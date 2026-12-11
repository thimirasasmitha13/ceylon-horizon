import { useMemo, useState } from 'react';
import { Calendar, Car, Check, Clock, MapPin, Minus, Plus } from 'lucide-react';
import { CityTourItem } from '../config/catalogConfig';
import { useCatalog } from '../context/CatalogContext';
import { calculateCityTourCost, formatCurrency } from '../utils/pricingEngine';
import { SafeImage } from './SafeImage';

export interface BookedCityTourEntry {
  cityTourId: string;
  city: string;
  title: string;
  date: string;
  startTime: string;
  guests: number;
  isPrivateVehicle: boolean;
  totalUsd: number;
}

export function CityToursSection({
  bookedCityTours,
  onToggleCityTour,
  onBookCityTourOnline,
}: {
  bookedCityTours: BookedCityTourEntry[];
  onToggleCityTour: (entry: BookedCityTourEntry) => void;
  onBookCityTourOnline?: (entry: BookedCityTourEntry) => void;
}) {
  const { catalog } = useCatalog();
  const cityTours = catalog.cityTours;

  const [selectedId, setSelectedId] = useState<string>(cityTours[0]?.id ?? '');
  const [date, setDate] = useState<string>('2026-12-23');
  const [guests, setGuests] = useState<number>(2);
  const [isPrivateVehicle, setIsPrivateVehicle] = useState<boolean>(true);
  const [timeIndex, setTimeIndex] = useState<number>(0);

  const activeCityTour: CityTourItem = useMemo(
    () => cityTours.find((c) => c.id === selectedId) ?? cityTours[0],
    [cityTours, selectedId],
  );

  const activeStartTime =
    activeCityTour.startTimes[timeIndex] ?? activeCityTour.startTimes[0];

  const liveCost = useMemo(
    () =>
      calculateCityTourCost({
        cityTour: activeCityTour,
        guests,
        isPrivateVehicle,
      }),
    [activeCityTour, guests, isPrivateVehicle],
  );

  const isBooked = bookedCityTours.some(
    (item) => item.cityTourId === activeCityTour.id,
  );

  const handleSelectCityTour = (item: CityTourItem) => {
    setSelectedId(item.id);
    setTimeIndex(0);
  };

  const buildEntry = (tour: CityTourItem = activeCityTour): BookedCityTourEntry => ({
    cityTourId: tour.id,
    city: tour.city,
    title: tour.title,
    date,
    startTime: tour.id === activeCityTour.id ? activeStartTime : tour.startTimes[0] ?? '09:00 AM',
    guests,
    isPrivateVehicle,
    totalUsd:
      tour.id === activeCityTour.id
        ? liveCost
        : calculateCityTourCost({ cityTour: tour, guests, isPrivateVehicle }),
  });

  const handleReserveOrRemove = () => {
    onToggleCityTour(buildEntry(activeCityTour));
  };

  const handleBookOnline = (tour: CityTourItem = activeCityTour) => {
    setSelectedId(tour.id);
    const entry = buildEntry(tour);
    if (onBookCityTourOnline) {
      onBookCityTourOnline(entry);
    } else if (!bookedCityTours.some((b) => b.cityTourId === tour.id)) {
      onToggleCityTour(entry);
    }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      {/* Left: City Tours Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
        {cityTours.map((tour) => {
          const isSelected = tour.id === activeCityTour.id;
          const reserved = bookedCityTours.some((b) => b.cityTourId === tour.id);

          return (
            <article
              key={tour.id}
              className={`glass-panel group flex flex-col overflow-hidden rounded-2xl text-left transition-all duration-150 ${
                isSelected
                  ? 'border-blue-400/55 shadow-[0_10px_32px_rgba(37,99,235,0.22)]'
                  : 'hover:border-white/25'
              }`}
            >
              <button
                type="button"
                onClick={() => handleSelectCityTour(tour)}
                className="flex flex-1 flex-col text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#06122B]">
                  <SafeImage
                    src={tour.image}
                    alt={tour.imageAlt}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#06122B] via-[#06122B]/25 to-transparent"
                  />
                  <div className="absolute inset-x-4 bottom-3 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 font-medium text-blue-200">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {tour.city} City Tour
                    </span>
                    {reserved && (
                      <span className="font-medium text-white">· Reserved</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5 pb-3">
                  <div>
                    <h4 className="font-display text-xl font-medium text-white">
                      {tour.title}
                    </h4>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-300">
                      {tour.description}
                    </p>
                  </div>
                </div>
              </button>

              <div className="flex items-center justify-between gap-2 border-t border-white/10 px-5 py-3 text-xs">
                <div>
                  <span className="text-slate-400">{tour.duration} · </span>
                  <span className="font-mono font-medium tabular-nums text-white">
                    {formatCurrency(tour.pricePerGuestUsd)}
                    <span className="font-sans font-normal text-slate-400">/guest</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleBookOnline(tour)}
                  className="inline-flex min-h-[34px] items-center justify-center rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Book Online
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Right: City Tour Configurator */}
      <div className="glass-panel sticky top-24 rounded-3xl p-6 sm:p-8 lg:col-span-5">
        <div className="flex items-center justify-between text-xs text-blue-200">
          <span>{activeCityTour.city} Private Circuit</span>
          <span className="inline-flex items-center gap-1 text-slate-300">
            <Clock className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
            {activeCityTour.duration}
          </span>
        </div>

        <h4 className="mt-2 font-display text-3xl font-medium text-white">
          {activeCityTour.title}
        </h4>

        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          {activeCityTour.description}
        </p>

        <div className="mt-4 border-t border-white/10 pt-4">
          <p className="text-xs font-medium text-blue-200/90">Curated Landmarks</p>
          <ul className="mt-2.5 space-y-1.5 text-xs text-slate-300">
            {activeCityTour.routeStops.map((stop, idx) => (
              <li key={stop} className="flex items-center gap-2">
                <span className="font-mono text-[11px] tabular-nums text-blue-300">
                  0{idx + 1}.
                </span>
                <span>{stop}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 space-y-4 border-t border-white/10 pt-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="city-tour-date"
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
                  id="city-tour-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#040B1A]/80 py-2 pr-3 pl-9 text-xs text-white focus:border-blue-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-300">
                Travelers
              </span>
              <div className="mt-1.5 flex h-[36px] items-center justify-between rounded-xl border border-white/15 bg-[#040B1A]/80 px-2.5">
                <button
                  type="button"
                  onClick={() => setGuests((g) => Math.max(1, g - 1))}
                  aria-label="Decrease city tour travelers"
                  className="flex h-6 w-6 items-center justify-center rounded-md text-slate-300 hover:bg-white/10 cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="font-mono text-xs tabular-nums text-white">
                  {guests} {guests === 1 ? 'Guest' : 'Guests'}
                </span>
                <button
                  type="button"
                  onClick={() => setGuests((g) => Math.min(10, g + 1))}
                  aria-label="Increase city tour travelers"
                  className="flex h-6 w-6 items-center justify-center rounded-md text-slate-300 hover:bg-white/10 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-300">
              Departure Time
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {activeCityTour.startTimes.map((slot, idx) => {
                const active = idx === timeIndex;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTimeIndex(idx)}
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

          <button
            type="button"
            onClick={() => setIsPrivateVehicle((v) => !v)}
            aria-pressed={isPrivateVehicle}
            className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition-colors cursor-pointer ${
              isPrivateVehicle
                ? 'border-blue-400/50 bg-blue-900/35 text-white'
                : 'border-white/12 bg-white/[0.03] text-slate-300'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Car className="h-4 w-4 text-blue-300" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-white">
                  Private Chauffeur Sedan Included
                </p>
                <p className="text-[11px] text-slate-400">
                  Hotel pickup, chilled water & flexible city stops
                </p>
              </div>
            </div>
            <span className="font-mono text-xs tabular-nums text-blue-200">
              +{formatCurrency(activeCityTour.privateVehicleAddonUsd)}
            </span>
          </button>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
          <div>
            <p className="text-[11px] text-slate-400">City Tour Total</p>
            <p className="font-mono text-2xl font-medium tabular-nums text-white">
              {formatCurrency(liveCost)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isBooked && (
              <button
                type="button"
                onClick={handleReserveOrRemove}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
                <span>Remove</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleBookOnline(activeCityTour)}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-[0_6px_22px_rgba(37,99,235,0.45)] transition-all duration-150 hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Book City Tour Online</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
