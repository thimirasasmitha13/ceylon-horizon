/// <reference types="google.maps" />
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AdvancedMarker,
  Map as GoogleMap,
  MapMouseEvent,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  ArrowDown,
  ArrowUp,
  ArrowRight,
  Check,
  Compass,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Minus,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CatalogConfig } from '../config/catalogConfig';
import { useCatalog } from '../context/CatalogContext';
import { Destination } from '../data/sriLankaData';
import { useAutocompleteSuggestions } from '../hooks/useAutocompleteSuggestions';
import { buildMailtoUrl, buildWhatsappUrl } from '../utils/conciergeLinks';

export interface CustomTourStop {
  id: string;
  name: string;
  address?: string;
  googleMapsUrl?: string;
  placeId?: string;
  lat?: number;
  lng?: number;
  nights: number;
  activitiesToDo: string[];
  customPlanNote: string;
  isGooglePlace?: boolean;
}

export interface CustomTourState {
  stopIds: string[];
  nightsByStop: Record<string, number>;
  stops: CustomTourStop[];
  tierId: 'boutique' | 'heritage-luxury' | 'private-villa';
  transportId: 'chauffeur-suv' | 'scenic-rail-suv' | 'seaplane-hops';
  guests: number;
}

const UNIVERSAL_STOP_ACTIVITIES = [
  'Sightseeing & Heritage',
  'Wildlife & Nature Safari',
  'Beach & Ocean Leisure',
  'Hiking & Scenic Views',
  'Tea Estate & Train Ride',
  'Ayurveda & Wellness Spa',
  'Local Cuisine & Culture',
  'Photography & Hidden Gems',
];

function notifyIfQuotaError(err: unknown) {
  const msg = err instanceof Error ? err.message : String(err);
  if (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

export function createCuratedCustomStop(
  dest: Destination,
  catalog: CatalogConfig,
  overrideNights?: number,
): CustomTourStop {
  const pricing = catalog.tourBuilder.destinationPricing[dest.id];
  return {
    id: dest.id,
    name: dest.name,
    address: `${dest.region}, Sri Lanka`,
    lat: pricing?.lat,
    lng: pricing?.lng,
    nights: overrideNights ?? pricing?.recommendedNights ?? 2,
    activitiesToDo: [],
    customPlanNote: '',
    isGooglePlace: false,
  };
}

export function normalizeCustomTourState(
  state: CustomTourState,
  destinations: Destination[],
  catalog: CatalogConfig,
): CustomTourState {
  if (state.stops && state.stops.length > 0) {
    return state;
  }
  const builtStops = state.stopIds
    .map((id) => {
      const dest = destinations.find((d) => d.id === id);
      if (!dest) return null;
      return createCuratedCustomStop(dest, catalog, state.nightsByStop[id]);
    })
    .filter((s): s is CustomTourStop => s !== null);

  return {
    ...state,
    stops: builtStops,
  };
}

export function syncTourStateWithStops(
  prev: CustomTourState,
  nextStops: CustomTourStop[],
): CustomTourState {
  const nightsByStop: Record<string, number> = {};
  for (const s of nextStops) {
    nightsByStop[s.id] = s.nights;
  }
  return {
    ...prev,
    stops: nextStops,
    stopIds: nextStops.map((s) => s.id),
    nightsByStop,
  };
}

export function formatStopActivitiesSummary(stop: CustomTourStop): string {
  const parts: string[] = [];
  if (stop.activitiesToDo.length > 0) {
    parts.push(stop.activitiesToDo.join(', '));
  }
  if (stop.customPlanNote.trim()) {
    parts.push(stop.customPlanNote.trim());
  }
  return parts.join(' — ');
}

function CustomRouteBoundsFitter({
  points,
}: {
  points: Array<{ lat: number; lng: number }>;
}) {
  const map = useMap();
  const coreLib = useMapsLibrary('core');
  const coordsKey = points
    .map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`)
    .join('|');

  useEffect(() => {
    if (!map || !coreLib || points.length === 0) return;
    if (points.length === 1) {
      map.panTo({ lat: points[0].lat, lng: points[0].lng });
      map.setZoom(11);
      return;
    }
    const bounds = new coreLib.LatLngBounds();
    for (const pt of points) {
      bounds.extend({ lat: pt.lat, lng: pt.lng });
    }
    map.fitBounds(bounds, { top: 44, right: 44, bottom: 44, left: 44 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, coreLib, coordsKey]);

  return null;
}

function GooglePlacesSearchDropdown({
  query,
  open,
  onSelectPlace,
  onAddManualPlace,
  onClose,
}: {
  query: string;
  open: boolean;
  onSelectPlace: (stop: {
    placeId: string;
    name: string;
    address: string;
    lat: number;
    lng: number;
    googleMapsUrl?: string;
  }) => void;
  onAddManualPlace: () => void;
  onClose: () => void;
}) {
  const placesLib = useMapsLibrary('places');
  const { suggestions, isLoading, error, retry, resetSession } =
    useAutocompleteSuggestions(query, ['lk']);

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      const place = suggestion.placePrediction.toPlace();
      try {
        await place.fetchFields({
          fields: ['id', 'displayName', 'formattedAddress', 'location'],
        });
        if (place.location) {
          const lat = place.location.lat();
          const lng = place.location.lng();
          const rawTitle =
            place.displayName ||
            suggestion.placePrediction.text.text ||
            'Custom Sri Lanka Location';
          const shortTitle = rawTitle.split(',')[0].trim();
          onSelectPlace({
            placeId: place.id || suggestion.placePrediction.placeId || `${lat}-${lng}`,
            name: shortTitle,
            address: place.formattedAddress || rawTitle,
            lat,
            lng,
            googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
          });
          onClose();
          resetSession();
        }
      } catch (err: unknown) {
        notifyIfQuotaError(err);
        console.error('Google Place fetchFields failed:', err);
      }
    },
    [placesLib, onSelectPlace, onClose, resetSession],
  );

  if (!open || query.trim().length < 2) return null;

  return (
    <div className="glass-panel absolute right-0 left-0 z-30 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-blue-400/25 p-1.5 shadow-2xl">
      {isLoading && (
        <p className="px-3 py-2 text-xs text-slate-300">
          Searching Google locations in Sri Lanka...
        </p>
      )}
      {error && (
        <div className="flex items-center justify-between px-3 py-2 text-xs text-red-200">
          <span>Google live suggestions unavailable.</span>
          <button
            type="button"
            onClick={retry}
            className="font-medium text-blue-300 underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}
      {suggestions.map((suggestion) => {
        const pred = suggestion.placePrediction;
        if (!pred) return null;
        return (
          <button
            key={pred.placeId || pred.text.text}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => void handleSelectSuggestion(suggestion)}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs text-slate-200 transition-colors hover:bg-blue-600/30 hover:text-white cursor-pointer"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-blue-300" aria-hidden="true" />
            <span>{pred.text.text}</span>
          </button>
        );
      })}
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onAddManualPlace}
        className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-white/10 px-3 py-2.5 text-left text-xs font-medium text-emerald-200 transition-colors hover:bg-emerald-600/20 cursor-pointer"
      >
        <Plus className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
        <span>Add "{query.trim()}" as custom destination</span>
      </button>
    </div>
  );
}

export function DestinationSearchControl({
  hasMapsKey,
  inputId = 'custom-tour-destination-search',
  label = 'Search & Select Destination or Google Location',
  onAddGoogleStop,
  onSelectCuratedDestination,
}: {
  hasMapsKey: boolean;
  inputId?: string;
  label?: string;
  onAddGoogleStop: (stop: {
    placeId: string;
    name: string;
    address: string;
    lat?: number;
    lng?: number;
    googleMapsUrl?: string;
  }) => void;
  onSelectCuratedDestination: (dest: Destination) => void;
}) {
  const { destinations, catalog } = useCatalog();
  const [query, setQuery] = useState('');
  const [googleLinkDraft, setGoogleLinkDraft] = useState('');
  const [open, setOpen] = useState(false);

  const localMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const regionItems = destinations.map((d) => ({
      kind: 'curated' as const,
      id: d.id,
      name: d.name,
      subtitle: `${d.region} · ${d.category}`,
      dest: d,
    }));
    const hubItems = catalog.transfer.presetHubs
      .filter((h) => !destinations.some((d) => d.name.toLowerCase() === h.shortName.toLowerCase()))
      .map((h) => ({
        kind: 'hub' as const,
        id: h.id,
        name: h.shortName,
        subtitle: h.label,
        lat: h.lat,
        lng: h.lng,
      }));
    const combined = [...regionItems, ...hubItems];
    if (!q) return combined;
    return combined.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q),
    );
  }, [query, destinations, catalog.transfer.presetHubs]);

  const handleAddManualPlace = useCallback(() => {
    const cleanName = query.trim();
    if (!cleanName) return;
    const exactCurated = destinations.find(
      (d) => d.name.toLowerCase() === cleanName.toLowerCase(),
    );
    if (exactCurated) {
      onSelectCuratedDestination(exactCurated);
      setQuery('');
      setGoogleLinkDraft('');
      setOpen(false);
      return;
    }
    const isUrl = /^https?:\/\//i.test(cleanName);
    const derivedMapsUrl = isUrl
      ? cleanName
      : googleLinkDraft.trim() ||
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${cleanName}, Sri Lanka`,
        )}`;
    onAddGoogleStop({
      placeId: `custom-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}-${Date.now()}`,
      name: isUrl ? 'Pinned Google Location' : cleanName,
      address: isUrl ? cleanName : `${cleanName}, Sri Lanka`,
      googleMapsUrl: derivedMapsUrl,
    });
    setQuery('');
    setGoogleLinkDraft('');
    setOpen(false);
  }, [query, googleLinkDraft, destinations, onSelectCuratedDestination, onAddGoogleStop]);

  return (
    <div className="space-y-3">
      <div className="relative">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={inputId} className="block text-xs font-medium text-blue-200/95">
            {label}
          </label>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              query.trim() ? `${query.trim()}, Sri Lanka` : 'Sri Lanka Tourist Destinations',
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-300 hover:text-blue-200"
          >
            <span>Find on Google Maps</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-blue-300"
              aria-hidden="true"
            />
            <input
              id={inputId}
              type="text"
              value={query}
              onFocus={() => setOpen(true)}
              onBlur={() => {
                window.setTimeout(() => setOpen(false), 180);
              }}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && query.trim().length >= 2) {
                  e.preventDefault();
                  handleAddManualPlace();
                }
              }}
              placeholder="Search city, beach, hotel, temple, or type any Google location..."
              className="w-full rounded-xl border border-blue-400/35 bg-[#040B1A]/90 py-3 pr-4 pl-10 text-sm text-white placeholder:text-slate-400 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          {query.trim().length >= 2 && (
            <button
              type="button"
              onClick={handleAddManualPlace}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-medium text-white hover:bg-blue-500 cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Destination</span>
            </button>
          )}
        </div>

        {hasMapsKey ? (
          <GooglePlacesSearchDropdown
            query={query}
            open={open}
            onSelectPlace={(stop) => {
              onAddGoogleStop(stop);
              setQuery('');
              setGoogleLinkDraft('');
            }}
            onAddManualPlace={handleAddManualPlace}
            onClose={() => setOpen(false)}
          />
        ) : (
          open && (
            <div className="glass-panel absolute right-0 left-0 z-30 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-blue-400/25 p-1.5 shadow-2xl">
              {localMatches.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    if (item.kind === 'curated') {
                      onSelectCuratedDestination(item.dest);
                    } else {
                      onAddGoogleStop({
                        placeId: item.id,
                        name: item.name,
                        address: item.subtitle,
                        lat: item.lat,
                        lng: item.lng,
                        googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${item.lat},${item.lng}`,
                      });
                    }
                    setQuery('');
                    setOpen(false);
                  }}
                  className="flex w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-slate-200 transition-colors hover:bg-blue-600/30 hover:text-white cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-blue-300" aria-hidden="true" />
                    <span className="truncate font-medium text-white">{item.name}</span>
                  </span>
                  <span className="truncate text-[11px] text-slate-400">{item.subtitle}</span>
                </button>
              ))}
              {query.trim().length >= 2 && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleAddManualPlace}
                  className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-white/10 px-3 py-2.5 text-left text-xs font-medium text-emerald-200 transition-colors hover:bg-emerald-600/20 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
                  <span>Add "{query.trim()}" as Google Location stop</span>
                </button>
              )}
            </div>
          )
        )}
      </div>

      {!hasMapsKey && (
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
          <input
            type="url"
            value={googleLinkDraft}
            onChange={(e) => setGoogleLinkDraft(e.target.value)}
            placeholder="Optional: paste a Google Maps location link for your custom place..."
            className="w-full rounded-xl border border-white/12 bg-[#040B1A]/75 px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none"
          />
        </div>
      )}
    </div>
  );
}

export function CustomStopsPlannerList({
  stops,
  catalog,
  onChangeStops,
  compact = false,
}: {
  stops: CustomTourStop[];
  catalog: CatalogConfig;
  onChangeStops: (nextStops: CustomTourStop[]) => void;
  compact?: boolean;
}) {
  const [draftActivityInputByStop, setDraftActivityInputByStop] = useState<
    Record<string, string>
  >({});

  const handleRemoveStop = (stopId: string) => {
    onChangeStops(stops.filter((s) => s.id !== stopId));
  };

  const handleMoveStop = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= stops.length) return;
    const nextStops = [...stops];
    const [moved] = nextStops.splice(index, 1);
    nextStops.splice(nextIndex, 0, moved);
    onChangeStops(nextStops);
  };

  const handleSetNights = (stopId: string, nextNights: number) => {
    const clamped = Math.max(1, Math.min(14, nextNights));
    onChangeStops(
      stops.map((s) => (s.id === stopId ? { ...s, nights: clamped } : s)),
    );
  };

  const handleToggleStopActivity = (stopId: string, activityLabel: string) => {
    onChangeStops(
      stops.map((s) => {
        if (s.id !== stopId) return s;
        const exists = s.activitiesToDo.includes(activityLabel);
        return {
          ...s,
          activitiesToDo: exists
            ? s.activitiesToDo.filter((a) => a !== activityLabel)
            : [...s.activitiesToDo, activityLabel],
        };
      }),
    );
  };

  const handleAddCustomActivityToStop = (stopId: string) => {
    const raw = (draftActivityInputByStop[stopId] ?? '').trim();
    if (!raw) return;
    onChangeStops(
      stops.map((s) => {
        if (s.id !== stopId) return s;
        if (s.activitiesToDo.includes(raw)) return s;
        return {
          ...s,
          activitiesToDo: [...s.activitiesToDo, raw],
        };
      }),
    );
    setDraftActivityInputByStop((prev) => ({ ...prev, [stopId]: '' }));
  };

  const handleUpdateStopPlanNote = (stopId: string, note: string) => {
    onChangeStops(
      stops.map((s) => (s.id === stopId ? { ...s, customPlanNote: note } : s)),
    );
  };

  if (stops.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] py-8 px-4 text-center">
        <p className="text-sm text-slate-300">
          No destinations selected yet.
        </p>
        <p className="mt-1 text-xs text-slate-400">
          Use the search bar above or click a Sri Lankan region to select your destinations, nights,
          and planned activities.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {stops.map((stop, idx) => {
        const catalogMatchActivities = catalog.activities
          .filter((a) => a.destinationId === stop.id)
          .map((a) => a.title);
        const quickChips = Array.from(
          new Set([...catalogMatchActivities, ...UNIVERSAL_STOP_ACTIVITIES]),
        );
        const customOnlyChips = stop.activitiesToDo.filter(
          (a) => !quickChips.includes(a),
        );
        const allVisibleChips = [...quickChips, ...customOnlyChips];
        const draftActivity = draftActivityInputByStop[stop.id] ?? '';
        const mapsLookupHref =
          stop.googleMapsUrl ||
          (typeof stop.lat === 'number' && typeof stop.lng === 'number'
            ? `https://www.google.com/maps/search/?api=1&query=${stop.lat},${stop.lng}`
            : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                `${stop.name}, Sri Lanka`,
              )}`);

        return (
          <div
            key={stop.id}
            className={`rounded-2xl border border-white/12 bg-white/[0.03] ${
              compact ? 'p-4' : 'p-4 sm:p-5'
            } space-y-3.5`}
          >
            {/* Top Bar: Location Name, Address/Map Link, Nights Selector, Reorder/Delete */}
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
              <div className="flex items-start gap-3 min-w-0">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-400/30 bg-blue-600/20 font-mono text-xs tabular-nums text-blue-200">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-xl font-medium text-white">
                      {stop.name}
                    </p>
                    {stop.isGooglePlace && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-200">
                        <MapPin className="h-2.5 w-2.5" aria-hidden="true" />
                        Google Location
                      </span>
                    )}
                    <a
                      href={mapsLookupHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-blue-300 hover:text-blue-200"
                    >
                      <span>View Map</span>
                      <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                    </a>
                  </div>
                  {stop.address && (
                    <p className="mt-0.5 text-xs text-slate-400 line-clamp-1">
                      {stop.address}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end shrink-0">
                {/* Explicit Nights Selector (Stepper + Dropdown) */}
                <div className="flex items-center gap-1.5 rounded-xl border border-blue-400/25 bg-[#040B1A]/85 px-2.5 py-1.5">
                  <Moon className="h-3.5 w-3.5 text-blue-300 shrink-0" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => handleSetNights(stop.id, stop.nights - 1)}
                    aria-label={`Decrease nights in ${stop.name}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <select
                    aria-label={`Nights staying in ${stop.name}`}
                    value={stop.nights}
                    onChange={(e) => handleSetNights(stop.id, Number(e.target.value))}
                    className="bg-transparent font-mono text-xs font-medium text-white focus:outline-none cursor-pointer"
                  >
                    {Array.from({ length: 14 }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n} className="bg-[#06122B] text-white">
                        {n} {n === 1 ? 'Night' : 'Nights'}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleSetNights(stop.id, stop.nights + 1)}
                    aria-label={`Increase nights in ${stop.name}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveStop(idx, -1)}
                    aria-label={`Move ${stop.name} earlier`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-300 transition-colors hover:bg-white/10 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === stops.length - 1}
                    onClick={() => handleMoveStop(idx, 1)}
                    aria-label={`Move ${stop.name} later`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-300 transition-colors hover:bg-white/10 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveStop(stop.id)}
                    aria-label={`Remove ${stop.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-300 transition-colors hover:border-red-400/40 hover:bg-red-950/40 hover:text-red-200 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* Per-Location: What would you like to do here? */}
            <div className="border-t border-white/10 pt-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-200">
                  <Compass className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
                  <span>What do you want to do in {stop.name}?</span>
                </span>
                {stop.activitiesToDo.length > 0 && (
                  <span className="font-mono text-[11px] text-emerald-300">
                    {stop.activitiesToDo.length} selected
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {allVisibleChips.map((chip) => {
                  const selected = stop.activitiesToDo.includes(chip);
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleToggleStopActivity(stop.id, chip)}
                      aria-pressed={selected}
                      className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'border-blue-400/60 bg-blue-600/35 text-white'
                          : 'border-white/12 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {selected && (
                        <Check className="h-3 w-3 text-blue-200" aria-hidden="true" />
                      )}
                      <span>{chip}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <div className="flex gap-1.5 sm:col-span-5">
                  <input
                    type="text"
                    value={draftActivity}
                    onChange={(e) =>
                      setDraftActivityInputByStop((prev) => ({
                        ...prev,
                        [stop.id]: e.target.value,
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomActivityToStop(stop.id);
                      }
                    }}
                    placeholder="Add custom activity..."
                    className="w-full rounded-xl border border-white/12 bg-[#040B1A]/75 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddCustomActivityToStop(stop.id)}
                    className="inline-flex shrink-0 items-center justify-center rounded-xl border border-blue-400/35 bg-blue-600/20 px-3 py-2 text-xs font-medium text-blue-100 hover:bg-blue-600/35 cursor-pointer"
                  >
                    Add
                  </button>
                </div>

                <input
                  type="text"
                  value={stop.customPlanNote}
                  onChange={(e) => handleUpdateStopPlanNote(stop.id, e.target.value)}
                  placeholder={`Plans or requests in ${stop.name} (e.g. sunrise hike, safari, dinner)...`}
                  className="w-full rounded-xl border border-white/12 bg-[#040B1A]/75 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none sm:col-span-7"
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CustomTourMapPicker({
  stops,
  onAddGoogleStop,
}: {
  stops: CustomTourStop[];
  onAddGoogleStop: (stop: {
    placeId: string;
    name: string;
    address: string;
    lat: number;
    lng: number;
    googleMapsUrl?: string;
  }) => void;
}) {
  const placesLib = useMapsLibrary('places');
  const [clickedSpot, setClickedSpot] = useState<{
    placeId: string;
    name: string;
    address: string;
    lat: number;
    lng: number;
    googleMapsUrl?: string;
  } | null>(null);
  const [loadingPin, setLoadingPin] = useState(false);

  const mappableStops = useMemo(
    () =>
      stops.filter(
        (s): s is CustomTourStop & { lat: number; lng: number } =>
          typeof s.lat === 'number' && typeof s.lng === 'number',
      ),
    [stops],
  );

  const handleMapClick = useCallback(
    async (e: MapMouseEvent) => {
      const latLng = e.detail?.latLng;
      if (!latLng) return;
      const lat = latLng.lat;
      const lng = latLng.lng;
      const placeId = e.detail?.placeId;

      if (placeId && placesLib) {
        setLoadingPin(true);
        try {
          const place = new placesLib.Place({ id: placeId });
          await place.fetchFields({
            fields: ['id', 'displayName', 'formattedAddress', 'location'],
          });
          const pLat = place.location?.lat() ?? lat;
          const pLng = place.location?.lng() ?? lng;
          const title = place.displayName || 'Selected Map Location';
          setClickedSpot({
            placeId: place.id || placeId,
            name: title.split(',')[0].trim(),
            address: place.formattedAddress || title,
            lat: pLat,
            lng: pLng,
            googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${pLat},${pLng}`,
          });
        } catch (err: unknown) {
          notifyIfQuotaError(err);
          setClickedSpot({
            placeId: `pin-${lat.toFixed(4)}-${lng.toFixed(4)}`,
            name: `Pinned Location (${lat.toFixed(2)}, ${lng.toFixed(2)})`,
            address: `Lat ${lat.toFixed(4)}, Lng ${lng.toFixed(4)} · Sri Lanka`,
            lat,
            lng,
            googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
          });
        } finally {
          setLoadingPin(false);
        }
        return;
      }

      setClickedSpot({
        placeId: `pin-${lat.toFixed(4)}-${lng.toFixed(4)}`,
        name: `Custom Pin (${lat.toFixed(2)}°N, ${lng.toFixed(2)}°E)`,
        address: `Pinned coordinates in Sri Lanka (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
        lat,
        lng,
        googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
      });
    },
    [placesLib],
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <span className="inline-flex items-center gap-1.5 font-medium text-blue-200">
          <MapPin className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
          <span>Interactive Sri Lanka Google Map</span>
        </span>
        <span className="text-[11px] text-slate-400">
          Click any landmark or point on the map to add it to your route
        </span>
      </div>

      {/* Explicit sized map container (CF2) */}
      <div className="relative h-[300px] w-full overflow-hidden rounded-2xl border border-white/15 bg-[#06122B]">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={{ lat: 7.55, lng: 80.65 }}
          defaultZoom={7}
          gestureHandling="cooperative"
          mapTypeControl={false}
          streetViewControl={false}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
          onClick={(e) => void handleMapClick(e)}
        >
          {mappableStops.map((stop, idx) => (
            <AdvancedMarker
              key={stop.id}
              position={{ lat: stop.lat, lng: stop.lng }}
              title={`${idx + 1}. ${stop.name} (${stop.nights} nights)`}
            >
              <Pin
                background="#2563EB"
                borderColor="#DBEAFE"
                glyphColor="#FFFFFF"
                glyphText={String(idx + 1)}
              />
            </AdvancedMarker>
          ))}

          {clickedSpot && (
            <AdvancedMarker
              position={{ lat: clickedSpot.lat, lng: clickedSpot.lng }}
              title={clickedSpot.name}
            >
              <Pin
                background="#D99B26"
                borderColor="#FEF3C7"
                glyphColor="#040B1A"
                glyphText="+"
              />
            </AdvancedMarker>
          )}

          <CustomRouteBoundsFitter
            points={mappableStops.map((s) => ({ lat: s.lat, lng: s.lng }))}
          />
        </GoogleMap>
      </div>

      {loadingPin && (
        <p className="text-xs text-blue-200">Loading selected Google location details...</p>
      )}

      {clickedSpot && !loadingPin && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/35 bg-amber-950/25 px-4 py-3 text-xs">
          <div className="min-w-0">
            <p className="font-medium text-amber-100 truncate">{clickedSpot.name}</p>
            <p className="mt-0.5 text-[11px] text-amber-200/80 truncate">
              {clickedSpot.address}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onAddGoogleStop(clickedSpot);
                setClickedSpot(null);
              }}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-[#040B1A] hover:bg-amber-400 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add to Custom Tour</span>
            </button>
            <button
              type="button"
              onClick={() => setClickedSpot(null)}
              className="rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] text-slate-300 hover:bg-white/10 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function CustomTourBuilderSection({
  embedded = false,
  hasMapsKey = false,
  tourState,
  onChangeTourState,
  onLockTourIntoBooking,
}: {
  embedded?: boolean;
  hasMapsKey?: boolean;
  tourState: CustomTourState;
  onChangeTourState: (next: CustomTourState) => void;
  selectedActivityIds?: string[];
  onLockTourIntoBooking: () => void;
}) {
  const { catalog, destinations, siteContent } = useCatalog();
  const tiers = catalog.tourBuilder.accommodationTiers;
  const transports = catalog.tourBuilder.transportOptions;

  const resolvedState = useMemo(
    () => normalizeCustomTourState(tourState, destinations, catalog),
    [tourState, destinations, catalog],
  );
  const stops = resolvedState.stops;

  const activeTier =
    tiers.find((t) => t.id === resolvedState.tierId) ?? tiers[1] ?? tiers[0];
  const activeTransport =
    transports.find((t) => t.id === resolvedState.transportId) ?? transports[0];

  const totalNights = useMemo(
    () => stops.reduce((sum, s) => sum + s.nights, 0),
    [stops],
  );

  const handleToggleCuratedStop = useCallback(
    (dest: Destination) => {
      const exists = stops.some((s) => s.id === dest.id);
      if (exists) {
        onChangeTourState(
          syncTourStateWithStops(
            resolvedState,
            stops.filter((s) => s.id !== dest.id),
          ),
        );
      } else {
        const nextStop = createCuratedCustomStop(dest, catalog);
        onChangeTourState(syncTourStateWithStops(resolvedState, [...stops, nextStop]));
      }
    },
    [stops, resolvedState, catalog, onChangeTourState],
  );

  const handleAddGoogleStop = useCallback(
    (gStop: {
      placeId: string;
      name: string;
      address: string;
      lat?: number;
      lng?: number;
      googleMapsUrl?: string;
    }) => {
      const stopId = `gplace_${gStop.placeId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48)}`;
      const alreadyExists = stops.some(
        (s) =>
          s.id === stopId ||
          (s.placeId && s.placeId === gStop.placeId) ||
          s.name.toLowerCase() === gStop.name.toLowerCase(),
      );
      if (alreadyExists) return;

      const nextStop: CustomTourStop = {
        id: stopId,
        name: gStop.name,
        address: gStop.address,
        googleMapsUrl: gStop.googleMapsUrl,
        placeId: gStop.placeId,
        lat: gStop.lat,
        lng: gStop.lng,
        nights: 2,
        activitiesToDo: [],
        customPlanNote: '',
        isGooglePlace: true,
      };
      onChangeTourState(syncTourStateWithStops(resolvedState, [...stops, nextStop]));
    },
    [stops, resolvedState, onChangeTourState],
  );

  const handleResetDefault = () => {
    const defaultIds = ['sigiriya', 'ella', 'galle'];
    const defaultStops = defaultIds
      .map((id) => {
        const dest = destinations.find((d) => d.id === id);
        return dest ? createCuratedCustomStop(dest, catalog, 2) : null;
      })
      .filter((s): s is CustomTourStop => s !== null);

    onChangeTourState({
      stopIds: defaultStops.map((s) => s.id),
      nightsByStop: Object.fromEntries(defaultStops.map((s) => [s.id, s.nights])),
      stops: defaultStops,
      tierId: 'heritage-luxury',
      transportId: 'chauffeur-suv',
      guests: 2,
    });
  };

  const customInquiryText = useMemo(() => {
    const stopLines = stops.map((s, idx) => {
      const acts = formatStopActivitiesSummary(s);
      return `${idx + 1}. ${s.name} (${s.nights} ${s.nights === 1 ? 'Night' : 'Nights'})${
        acts ? ` — Plan: ${acts}` : ''
      }`;
    });
    return [
      'Ayubowan Ceylon Horizon,',
      'I would like to request a personalized quote for a Custom Sri Lanka Tour:',
      `Party Size: ${resolvedState.guests} ${resolvedState.guests === 1 ? 'Guest' : 'Guests'}`,
      `Total Nights: ${totalNights} Nights`,
      `Stay Style: ${activeTier.name}`,
      `Mobility: ${activeTransport.name}`,
      'Custom Stops & Plans:',
      ...(stopLines.length > 0 ? stopLines : ['Open to recommendations']),
      '',
      'Please contact me as soon as possible with availability and custom pricing.',
    ].join('\n');
  }, [stops, resolvedState.guests, totalNights, activeTier.name, activeTransport.name]);

  const whatsappUrl = buildWhatsappUrl(
    siteContent.conciergeWhatsapp || siteContent.conciergePhone,
    customInquiryText,
  );
  const emailUrl = buildMailtoUrl(
    siteContent.conciergeEmail,
    `Custom Tour Inquiry (${stops.length} Stops · ${totalNights} Nights) — Ceylon Horizon`,
    customInquiryText,
  );

  const innerContent = (
    <>
      {!embedded ? (
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-blue-300/90">
              Interactive Route Architect
            </p>
            <h2
              className="mt-3 font-display font-medium tracking-tight text-white"
              style={{ fontSize: 'clamp(2rem, 3.6vw, 3.25rem)', textWrap: 'balance' }}
            >
              Custom Sri Lanka Tour Builder
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300">
              Search or select any destination, choose how many nights you plan to stay at each
              stop, and pick what you want to do. Our agent will contact you as soon as possible
              with a personalized quote.
            </p>
          </div>

          <button
            type="button"
            onClick={handleResetDefault}
            className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white lg:self-auto cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
            <span>Reset Classic Arc</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-display text-2xl font-medium text-white sm:text-3xl">
              Custom Sri Lanka Tour Builder
            </h3>
            <p className="mt-1 text-sm text-slate-300">
              Search destinations with Google Location, choose your nights and activities per stop,
              and book online, WhatsApp, or email us.
            </p>
          </div>

          <button
            type="button"
            onClick={handleResetDefault}
            className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white sm:self-auto cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
            <span>Reset Classic Arc</span>
          </button>
        </div>
      )}

      <div
        className={`${embedded ? 'mt-6' : 'mt-12'} grid grid-cols-1 items-start gap-8 lg:grid-cols-12`}
      >
        {/* Left: Destination Search + Map + Per-Stop Planner */}
        <div className="space-y-6 lg:col-span-7">
          <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
            <DestinationSearchControl
              hasMapsKey={hasMapsKey}
              onAddGoogleStop={handleAddGoogleStop}
              onSelectCuratedDestination={(dest) => {
                if (!stops.some((s) => s.id === dest.id)) {
                  handleToggleCuratedStop(dest);
                }
              }}
            />

            {hasMapsKey && (
              <CustomTourMapPicker
                stops={stops}
                onAddGoogleStop={handleAddGoogleStop}
              />
            )}

            {/* Quick Toggle Curated Sri Lanka Regions (Always Visible) */}
            <div className="border-t border-white/10 pt-4">
              <p className="text-xs font-medium text-blue-200/90">
                Curated Sri Lanka Regions (Click to Select / Remove)
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {destinations.map((dest) => {
                  const active = stops.some((s) => s.id === dest.id);
                  return (
                    <button
                      key={dest.id}
                      type="button"
                      onClick={() => handleToggleCuratedStop(dest)}
                      aria-pressed={active}
                      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'border-blue-400/55 bg-blue-600/30 text-white'
                          : 'border-white/15 bg-white/[0.04] text-slate-200 hover:border-blue-400/45 hover:bg-blue-600/20 hover:text-white'
                      }`}
                    >
                      {active ? (
                        <Check className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
                      ) : (
                        <Plus className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
                      )}
                      <span>{dest.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Active Route Stops: Nights + What to do at each location */}
          <div className="glass-panel rounded-3xl p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5">
              <div>
                <h3 className="font-display text-2xl font-medium text-white">
                  Your Destinations, Nights & Daily Plans
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  {stops.length} {stops.length === 1 ? 'location' : 'locations'} · {totalNights}{' '}
                  {totalNights === 1 ? 'night' : 'nights'} planned
                </p>
              </div>
              <span className="font-mono text-xs tabular-nums text-blue-200">
                {totalNights > 0 ? `${totalNights}N / ${totalNights + 1}D` : '0 Nights'}
              </span>
            </div>

            <CustomStopsPlannerList
              stops={stops}
              catalog={catalog}
              onChangeStops={(nextStops) =>
                onChangeTourState(syncTourStateWithStops(resolvedState, nextStops))
              }
            />
          </div>

          {/* Stay Collection & Island Transport (No automatic prices shown) */}
          <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
            <div>
              <p className="text-xs font-medium text-blue-200/90">
                Preferred Accommodation Style
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {tiers.map((tier) => {
                  const active = tier.id === activeTier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() =>
                        onChangeTourState({ ...resolvedState, tierId: tier.id })
                      }
                      className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-150 cursor-pointer ${
                        active
                          ? 'border-blue-400/50 bg-blue-900/40 shadow-[0_6px_22px_rgba(37,99,235,0.2)]'
                          : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                      }`}
                    >
                      <span className="text-sm font-medium text-white">{tier.name}</span>
                      <span className="mt-1.5 text-xs leading-relaxed text-slate-400">
                        {tier.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-white/10 pt-5">
              <p className="text-xs font-medium text-blue-200/90">
                Preferred Island Mobility
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {transports.map((tr) => {
                  const active = tr.id === activeTransport.id;
                  return (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() =>
                        onChangeTourState({ ...resolvedState, transportId: tr.id })
                      }
                      className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-150 cursor-pointer ${
                        active
                          ? 'border-blue-400/50 bg-blue-900/40 shadow-[0_6px_22px_rgba(37,99,235,0.2)]'
                          : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                      }`}
                    >
                      <div>
                        <span className="text-sm font-medium text-white">{tr.name}</span>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                          {tr.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Custom Journey Summary & Concierge Note (NO automatic prices) */}
        <div className="glass-panel sticky top-24 rounded-3xl p-6 sm:p-8 lg:col-span-5">
          <p className="text-xs font-medium text-blue-200/90">
            Tailored Custom Itinerary
          </p>
          <h3 className="mt-1.5 font-display text-2xl font-medium text-white">
            Your Custom Journey Blueprint
          </h3>

          {/* Guests stepper */}
          <div className="mt-5 flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
            <span className="text-sm text-slate-200">Party Size</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  onChangeTourState({
                    ...resolvedState,
                    guests: Math.max(1, resolvedState.guests - 1),
                  })
                }
                aria-label="Decrease tour guests"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span className="min-w-[64px] text-center font-mono text-sm tabular-nums text-white">
                {resolvedState.guests}{' '}
                {resolvedState.guests === 1 ? 'Guest' : 'Guests'}
              </span>
              <button
                type="button"
                onClick={() =>
                  onChangeTourState({
                    ...resolvedState,
                    guests: Math.min(12, resolvedState.guests + 1),
                  })
                }
                aria-label="Increase tour guests"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Route Summary List */}
          <div className="mt-5 space-y-2.5 border-t border-white/10 pt-5 text-xs">
            <div className="flex items-center justify-between text-slate-300">
              <span>Selected Stops & Duration</span>
              <span className="font-mono text-white">
                {stops.length} {stops.length === 1 ? 'Stop' : 'Stops'} · {totalNights} Nights
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span>Stay Preference</span>
              <span className="text-white">{activeTier.name}</span>
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span>Mobility</span>
              <span className="text-white">{activeTransport.name}</span>
            </div>

            {stops.length > 0 && (
              <ul className="mt-3 space-y-2 border-t border-white/10 pt-3">
                {stops.map((s, idx) => {
                  const summary = formatStopActivitiesSummary(s);
                  return (
                    <li
                      key={s.id}
                      className="rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-white">
                        <span className="font-medium truncate">
                          {idx + 1}. {s.name}
                        </span>
                        <span className="font-mono text-[11px] text-blue-200 shrink-0">
                          {s.nights}N
                        </span>
                      </div>
                      {summary ? (
                        <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">
                          {summary}
                        </p>
                      ) : (
                        <p className="mt-1 text-[11px] italic text-slate-500">
                          Open itinerary (agent can suggest highlights)
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Concierge Custom Quote Note (No Auto Prices) */}
          <div className="mt-5 rounded-2xl border border-blue-400/30 bg-blue-950/35 p-4 text-xs leading-relaxed text-slate-200">
            <div className="flex items-center gap-2 font-medium text-blue-200">
              <Sparkles className="h-4 w-4 text-blue-300 shrink-0" aria-hidden="true" />
              <span>Personalized Quote — No Automatic Pricing</span>
            </div>
            <p className="mt-2 text-slate-300">
              Automatic pricing is not shown for custom tours. Book online, message us on WhatsApp,
              or email us and our agent will contact you as soon as possible with your tailored
              quote.
            </p>
          </div>

          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              disabled={stops.length === 0}
              onClick={onLockTourIntoBooking}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-medium text-white shadow-[0_8px_28px_rgba(37,99,235,0.45)] transition-all duration-150 hover:bg-blue-500 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <span>Book Custom Tour Online</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-2 text-xs font-medium text-emerald-100 transition-colors hover:bg-emerald-500/25 whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                <span>WhatsApp Us</span>
              </a>

              <a
                href={emailUrl}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white whitespace-nowrap"
              >
                <Mail className="h-4 w-4 text-blue-300" aria-hidden="true" />
                <span>Email Us</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );

  if (embedded) {
    return <div id="tour-builder">{innerContent}</div>;
  }

  return (
    <section
      id="tour-builder"
      className="relative border-t border-white/10 bg-[#040B1A] py-24 sm:py-32"
    >
      <div
        aria-hidden="true"
        className="royal-ambient-glow pointer-events-none absolute inset-0"
      />
      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">{innerContent}</div>
    </section>
  );
}
