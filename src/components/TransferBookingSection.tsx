/// <reference types="google.maps" />
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  ArrowUpDown,
  Car,
  CheckCircle2,
  Clock,
  Navigation,
  PlaneLanding,
  Search,
  Sparkles,
} from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { useAutocompleteSuggestions } from '../hooks/useAutocompleteSuggestions';
import { calculateTransferFare, formatCurrency } from '../utils/pricingEngine';

export interface TransferPoint {
  label: string;
  shortName: string;
  lat: number;
  lng: number;
  isAirport?: boolean;
}

export interface ReservedTransfer {
  pickupLabel: string;
  dropoffLabel: string;
  vehicleName: string;
  distanceKm: number;
  durationMinutes: number;
  isRoundTrip: boolean;
  isAirportMeetGreet: boolean;
  flightNumber: string;
  pickupDate: string;
  totalUsd: number;
}

type ComputeRoutesPromise = ReturnType<
  typeof google.maps.routes.Route.computeRoutes
>;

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

function formatDurationMinutes(totalMinutes: number): string {
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

function RoutePolylineLayer({
  origin,
  destination,
  onRouteComputed,
  onRouteStatusChange,
}: {
  origin: TransferPoint;
  destination: TransferPoint;
  onRouteComputed: (details: { distanceKm: number; durationMinutes: number }) => void;
  onRouteStatusChange: (status: { loading: boolean; error: string | null }) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: ComputeRoutesPromise;
  } | null>(null);

  const onRouteComputedRef = useRef(onRouteComputed);
  const onRouteStatusChangeRef = useRef(onRouteStatusChange);

  useEffect(() => {
    onRouteComputedRef.current = onRouteComputed;
    onRouteStatusChangeRef.current = onRouteStatusChange;
  });

  const originLat = origin.lat;
  const originLng = origin.lng;
  const destLat = destination.lat;
  const destLng = destination.lng;

  useEffect(() => {
    if (!routesLib || !map) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      return;
    }

    const requestKey = `${originLat.toFixed(5)},${originLng.toFixed(5)}->${destLat.toFixed(5)},${destLng.toFixed(5)}:DRIVING`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    const reusesInFlight = inFlightRef.current?.key === requestKey;
    let activePromise: ComputeRoutesPromise;

    if (reusesInFlight && inFlightRef.current) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: { lat: originLat, lng: originLng },
        destination: { lat: destLat, lng: destLng },
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onRouteStatusChangeRef.current({ loading: true, error: null });

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;

        if (!routes || routes.length === 0) {
          onRouteStatusChangeRef.current({
            loading: false,
            error: 'No drivable route found between these points.',
          });
          return;
        }

        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#3B82F6',
            strokeOpacity: 0.95,
            strokeWeight: 5,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, {
            top: 48,
            right: 48,
            bottom: 48,
            left: 48,
          });
        }

        const distanceKm = Math.round(((primaryRoute.distanceMeters ?? 0) / 1000) * 10) / 10;
        const durationMinutes = Math.max(
          10,
          Math.round((primaryRoute.durationMillis ?? 0) / 60000),
        );

        onRouteComputedRef.current({ distanceKm, durationMinutes });
        onRouteStatusChangeRef.current({ loading: false, error: null });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        notifyIfQuotaError(err);
        console.error('Transfer route computation failed:', err);
        onRouteStatusChangeRef.current({
          loading: false,
          error: 'Unable to calculate live road route right now.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originLat, originLng, destLat, destLng]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

function PlaceSearchInput({
  id,
  label,
  selectedLabel,
  onSelectPoint,
}: {
  id: string;
  label: string;
  selectedLabel: string;
  onSelectPoint: (pt: TransferPoint) => void;
}) {
  const placesLib = useMapsLibrary('places');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const { suggestions, isLoading, error, retry, resetSession } =
    useAutocompleteSuggestions(query, ['lk']);

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      const place = suggestion.placePrediction.toPlace();
      try {
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location'],
        });
        if (place.location) {
          const lat = place.location.lat();
          const lng = place.location.lng();
          const title =
            place.displayName ||
            suggestion.placePrediction.text.text ||
            'Custom Sri Lanka Location';
          onSelectPoint({
            label: place.formattedAddress || title,
            shortName: title.split(',')[0],
            lat,
            lng,
            isAirport: title.toLowerCase().includes('airport'),
          });
          setQuery('');
          setOpen(false);
          resetSession();
        }
      } catch (err: unknown) {
        notifyIfQuotaError(err);
        console.error('Place fetchFields halted:', err);
      }
    },
    [placesLib, onSelectPoint, resetSession],
  );

  return (
    <div className="relative">
      <label htmlFor={id} className="block text-xs font-medium text-slate-300">
        {label}
      </label>
      <div className="relative mt-1.5">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-blue-300/80"
          aria-hidden="true"
        />
        <input
          id={id}
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder={selectedLabel}
          className="w-full rounded-xl border border-white/15 bg-[#040B1A]/80 py-2.5 pr-4 pl-10 text-sm text-white placeholder:text-slate-200 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
        />
      </div>

      {open && query.trim().length >= 2 && (
        <div className="glass-panel absolute right-0 left-0 z-30 mt-1.5 max-h-56 overflow-y-auto rounded-xl p-1.5 shadow-2xl">
          {isLoading && (
            <p className="px-3 py-2 text-xs text-slate-300">Searching Sri Lanka...</p>
          )}
          {error && (
            <div className="flex items-center justify-between px-3 py-2 text-xs text-red-200">
              <span>Search unavailable.</span>
              <button
                type="button"
                onClick={retry}
                className="font-medium text-blue-300 underline cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}
          {!isLoading && !error && suggestions.length === 0 && (
            <p className="px-3 py-2 text-xs text-slate-400">
              No matching locations found.
            </p>
          )}
          {suggestions.map((suggestion) => {
            const pred = suggestion.placePrediction;
            if (!pred) return null;
            return (
              <button
                key={pred.placeId || pred.text.text}
                type="button"
                onClick={() => void handleSelectSuggestion(suggestion)}
                className="flex w-full items-start rounded-lg px-3 py-2 text-left text-xs text-slate-200 transition-colors hover:bg-blue-600/30 hover:text-white cursor-pointer"
              >
                {pred.text.text}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function TransferBookingSection({
  embedded = false,
  hasMapsKey,
  onReserveTransfer,
  onBookTransferOnline,
  reservedTransfer,
}: {
  embedded?: boolean;
  hasMapsKey: boolean;
  onReserveTransfer: (transfer: ReservedTransfer) => void;
  onBookTransferOnline?: (transfer: ReservedTransfer) => void;
  reservedTransfer: ReservedTransfer | null;
}) {
  const { catalog } = useCatalog();
  const hubs = catalog.transfer.presetHubs;
  const vehicles = catalog.transfer.vehicles;

  const [origin, setOrigin] = useState<TransferPoint>(() => ({
    label: hubs[0].label,
    shortName: hubs[0].shortName,
    lat: hubs[0].lat,
    lng: hubs[0].lng,
    isAirport: hubs[0].type === 'airport',
  }));

  const [destination, setDestination] = useState<TransferPoint>(() => ({
    label: hubs[3].label,
    shortName: hubs[3].shortName,
    lat: hubs[3].lat,
    lng: hubs[3].lng,
    isAirport: hubs[3].type === 'airport',
  }));

  const [vehicleId, setVehicleId] = useState<string>(vehicles[1]?.id ?? vehicles[0].id);
  const [isAirportMeetGreet, setIsAirportMeetGreet] = useState<boolean>(true);
  const [isRoundTrip, setIsRoundTrip] = useState<boolean>(false);
  const [flightNumber, setFlightNumber] = useState<string>('UL 504');
  const [pickupDate, setPickupDate] = useState<string>('2026-12-22');

  const [routeMetrics, setRouteMetrics] = useState<{
    distanceKm: number;
    durationMinutes: number;
  }>({
    distanceKm: 152,
    durationMinutes: 145,
  });
  const [routeStatus, setRouteStatus] = useState<{
    loading: boolean;
    error: string | null;
  }>({
    loading: false,
    error: null,
  });

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === vehicleId) ?? vehicles[0],
    [vehicles, vehicleId],
  );

  const fare = useMemo(
    () =>
      calculateTransferFare({
        distanceKm: routeMetrics.distanceKm,
        vehicle: selectedVehicle,
        isAirportPickup: isAirportMeetGreet,
        isRoundTrip,
        roundTripDiscountRate: catalog.transfer.roundTripDiscountRate,
      }),
    [
      routeMetrics.distanceKm,
      selectedVehicle,
      isAirportMeetGreet,
      isRoundTrip,
      catalog.transfer.roundTripDiscountRate,
    ],
  );

  const handleSwapEndpoints = () => {
    const prevOrigin = origin;
    setOrigin(destination);
    setDestination(prevOrigin);
  };

  const handleHubSelect = (target: 'origin' | 'destination', hubId: string) => {
    const hub = hubs.find((h) => h.id === hubId);
    if (!hub) return;
    const pt: TransferPoint = {
      label: hub.label,
      shortName: hub.shortName,
      lat: hub.lat,
      lng: hub.lng,
      isAirport: hub.type === 'airport',
    };
    if (target === 'origin') {
      setOrigin(pt);
      if (hub.type === 'airport') setIsAirportMeetGreet(true);
    } else {
      setDestination(pt);
    }
  };

  const buildTransferPayload = (): ReservedTransfer => ({
    pickupLabel: origin.shortName,
    dropoffLabel: destination.shortName,
    vehicleName: selectedVehicle.name,
    distanceKm: fare.distanceKm,
    durationMinutes: routeMetrics.durationMinutes,
    isRoundTrip,
    isAirportMeetGreet,
    flightNumber: flightNumber.trim() || 'Private Arrival',
    pickupDate,
    totalUsd: fare.totalUsd,
  });

  const handleConfirmTransfer = () => {
    onReserveTransfer(buildTransferPayload());
  };

  const handleBookOnline = () => {
    const payload = buildTransferPayload();
    if (onBookTransferOnline) {
      onBookTransferOnline(payload);
    } else {
      onReserveTransfer(payload);
    }
  };

  const innerContent = (
    <>
      {!embedded ? (
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-blue-300/90">
              Private Chauffeur & Airport Transfers
            </p>
            <h2
              className="mt-3 font-display font-medium tracking-tight text-white"
              style={{ fontSize: 'clamp(2rem, 3.6vw, 3.25rem)', textWrap: 'balance' }}
            >
              Direct Airport & Inter-City Dispatch
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300">
              Select a Sri Lankan airport or coastal hub—or search any hotel address—to compute real
              road distance in kilometers, travel duration, and an instant chauffeur fare.
            </p>
          </div>

          <div className="glass-surface flex items-center gap-6 rounded-2xl px-5 py-3.5 text-xs text-slate-300">
            <div>
              <p className="text-slate-400">Live Distance</p>
              <p className="mt-0.5 font-mono text-base font-medium tabular-nums text-white">
                {fare.distanceKm.toFixed(1)} km
              </p>
            </div>
            <div className="h-8 w-px bg-white/10" aria-hidden="true" />
            <div>
              <p className="text-slate-400">Est. Drive</p>
              <p className="mt-0.5 font-mono text-base font-medium tabular-nums text-white">
                {formatDurationMinutes(routeMetrics.durationMinutes)}
              </p>
            </div>
            <div className="h-8 w-px bg-white/10" aria-hidden="true" />
            <div>
              <p className="text-slate-400">Estimated Fare</p>
              <p className="mt-0.5 font-mono text-base font-medium tabular-nums text-blue-300">
                {formatCurrency(fare.totalUsd)}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-display text-2xl font-medium text-white sm:text-3xl">
              Airport & Inter-City Transfer Dispatch
            </h3>
            <p className="mt-1 text-sm text-slate-300">
              Select pickup and drop-off points to compute live Sri Lanka road KM & fare.
            </p>
          </div>

          <div className="glass-surface flex items-center gap-5 self-start rounded-2xl px-5 py-3 text-xs text-slate-300 sm:self-auto">
            <div>
              <p className="text-slate-400">Distance</p>
              <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-white">
                {fare.distanceKm.toFixed(1)} km
              </p>
            </div>
            <div className="h-7 w-px bg-white/10" aria-hidden="true" />
            <div>
              <p className="text-slate-400">Drive</p>
              <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-white">
                {formatDurationMinutes(routeMetrics.durationMinutes)}
              </p>
            </div>
            <div className="h-7 w-px bg-white/10" aria-hidden="true" />
            <div>
              <p className="text-slate-400">Est. Fare</p>
              <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-blue-300">
                {formatCurrency(fare.totalUsd)}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className={`${embedded ? 'mt-6' : 'mt-12'} grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12`}>
          {/* Left Panel: Route & Vehicle Controls */}
          <div className="glass-panel flex flex-col justify-between rounded-3xl p-6 sm:p-7 lg:col-span-5">
            <div className="space-y-5">
              {/* Origin selector */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-blue-200/90">
                    Quick Pickup Hubs
                  </span>
                  <button
                    type="button"
                    onClick={handleSwapEndpoints}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 transition-colors hover:text-white cursor-pointer"
                  >
                    <ArrowUpDown className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
                    <span>Swap</span>
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {hubs.slice(0, 5).map((hub) => {
                    const active = origin.shortName === hub.shortName;
                    return (
                      <button
                        key={`orig-${hub.id}`}
                        type="button"
                        onClick={() => handleHubSelect('origin', hub.id)}
                        className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'border-blue-400/50 bg-blue-600/35 text-white'
                            : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        {hub.shortName}
                      </button>
                    );
                  })}
                </div>
                {hasMapsKey && (
                  <div className="mt-3">
                    <PlaceSearchInput
                      id="transfer-origin-search"
                      label="Or search custom Sri Lanka pickup"
                      selectedLabel={origin.label}
                      onSelectPoint={(pt) => {
                        setOrigin(pt);
                        if (pt.isAirport) setIsAirportMeetGreet(true);
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Destination selector */}
              <div className="border-t border-white/10 pt-4">
                <span className="text-xs font-medium text-blue-200/90">
                  Quick Drop-off Regions
                </span>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {hubs.slice(2, 10).map((hub) => {
                    const active = destination.shortName === hub.shortName;
                    return (
                      <button
                        key={`dest-${hub.id}`}
                        type="button"
                        onClick={() => handleHubSelect('destination', hub.id)}
                        className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'border-blue-400/50 bg-blue-600/35 text-white'
                            : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        {hub.shortName}
                      </button>
                    );
                  })}
                </div>
                {hasMapsKey && (
                  <div className="mt-3">
                    <PlaceSearchInput
                      id="transfer-dest-search"
                      label="Or search custom hotel / villa address"
                      selectedLabel={destination.label}
                      onSelectPoint={setDestination}
                    />
                  </div>
                )}
              </div>

              {/* Vehicle selection */}
              <div className="border-t border-white/10 pt-4">
                <span className="text-xs font-medium text-blue-200/90">
                  Fleet Class
                </span>
                <div className="mt-2.5 space-y-2">
                  {vehicles.map((veh) => {
                    const active = veh.id === selectedVehicle.id;
                    return (
                      <button
                        key={veh.id}
                        type="button"
                        onClick={() => setVehicleId(veh.id)}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all duration-150 cursor-pointer ${
                          active
                            ? 'border-blue-400/50 bg-blue-900/40'
                            : 'border-white/10 bg-white/[0.03] hover:border-white/20'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Car className="h-4 w-4 shrink-0 text-blue-300" aria-hidden="true" />
                            <span className="text-sm font-medium text-white">
                              {veh.name}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {veh.category} · {veh.luggage} suitcases
                          </p>
                        </div>
                        <span className="font-mono text-xs tabular-nums text-blue-200 shrink-0">
                          ${veh.perKmUsd.toFixed(2)}/km
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Options & Flight Info */}
              <div className="grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="transfer-date"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Pickup Date
                  </label>
                  <input
                    id="transfer-date"
                    type="date"
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3 py-2 text-xs text-white focus:border-blue-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="transfer-flight"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Flight / Notes
                  </label>
                  <input
                    id="transfer-flight"
                    type="text"
                    value={flightNumber}
                    onChange={(e) => setFlightNumber(e.target.value)}
                    placeholder="e.g. UL 504"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setIsAirportMeetGreet((v) => !v)}
                  aria-pressed={isAirportMeetGreet}
                  className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    isAirportMeetGreet
                      ? 'border-blue-400/50 bg-blue-600/30 text-white'
                      : 'border-white/15 bg-white/[0.03] text-slate-300'
                  }`}
                >
                  <PlaneLanding className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
                  <span>VIP Airport Meet & Greet (+${selectedVehicle.airportMeetGreetUsd})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsRoundTrip((v) => !v)}
                  aria-pressed={isRoundTrip}
                  className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    isRoundTrip
                      ? 'border-blue-400/50 bg-blue-600/30 text-white'
                      : 'border-white/15 bg-white/[0.03] text-slate-300'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
                  <span>Return Transfer (-8%)</span>
                </button>
              </div>
            </div>

            {/* Fare Summary & CTA */}
            <div className="mt-6 border-t border-white/10 pt-5">
              <div className="space-y-1.5 text-xs text-slate-300">
                <div className="flex justify-between">
                  <span>Base Dispatch ({isRoundTrip ? 'Round-Trip' : 'One-Way'})</span>
                  <span className="font-mono tabular-nums text-slate-100">
                    {formatCurrency(fare.baseFareUsd)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>
                    Distance Charge ({fare.distanceKm} km × ${selectedVehicle.perKmUsd.toFixed(2)})
                  </span>
                  <span className="font-mono tabular-nums text-slate-100">
                    {formatCurrency(fare.distanceChargeUsd)}
                  </span>
                </div>
                {fare.airportMeetGreetUsd > 0 && (
                  <div className="flex justify-between">
                    <span>Airport Terminal Concierge</span>
                    <span className="font-mono tabular-nums text-slate-100">
                      {formatCurrency(fare.airportMeetGreetUsd)}
                    </span>
                  </div>
                )}
                {fare.roundTripDiscountUsd > 0 && (
                  <div className="flex justify-between text-blue-300">
                    <span>Return Transfer Privilege</span>
                    <span className="font-mono tabular-nums">
                      -{formatCurrency(fare.roundTripDiscountUsd)}
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] text-slate-400">Guaranteed Fixed Fare</p>
                  <p className="font-mono text-2xl font-medium tabular-nums text-white">
                    {formatCurrency(fare.totalUsd)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmTransfer}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {reservedTransfer ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
                        <span>Update Dossier</span>
                      </>
                    ) : (
                      <span>Attach to Trip</span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleBookOnline}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-[0_6px_22px_rgba(37,99,235,0.45)] transition-all duration-150 hover:bg-blue-500 active:scale-[0.99] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Book Transfer Online</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel: Live Google Map & Telemetry */}
          <div className="glass-panel flex flex-col overflow-hidden rounded-3xl lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-4 text-xs">
              <div className="flex items-center gap-2 text-slate-200">
                <Navigation className="h-4 w-4 text-blue-300" aria-hidden="true" />
                <span className="font-medium text-white">{origin.shortName}</span>
                <span className="text-blue-400">→</span>
                <span className="font-medium text-white">{destination.shortName}</span>
              </div>
              <div className="flex items-center gap-3 text-slate-300">
                {routeStatus.loading && (
                  <span className="text-blue-300">Computing Sri Lanka road route...</span>
                )}
                {!routeStatus.loading && !routeStatus.error && (
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-blue-200">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {fare.distanceKm} km · {formatDurationMinutes(routeMetrics.durationMinutes)}
                  </span>
                )}
              </div>
            </div>

            {routeStatus.error && (
              <div
                role="alert"
                className="border-b border-amber-400/20 bg-amber-950/35 px-6 py-2.5 text-xs text-amber-200"
              >
                {routeStatus.error}
              </div>
            )}

            {/* Explicit sized Map container (CF2 compliance) */}
            <div className="relative h-[420px] w-full flex-1 bg-[#06122B] lg:min-h-[500px]">
              {hasMapsKey ? (
                <GoogleMap
                  mapId="DEMO_MAP_ID"
                  defaultCenter={{ lat: 7.25, lng: 80.5 }}
                  defaultZoom={7}
                  gestureHandling="cooperative"
                  disableDefaultUI={false}
                  streetViewControl={false}
                  mapTypeControl={false}
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  style={{ width: '100%', height: '100%' }}
                >
                  <AdvancedMarker
                    position={{ lat: origin.lat, lng: origin.lng }}
                    title={`Pickup: ${origin.shortName}`}
                  >
                    <Pin
                      background="#2563EB"
                      borderColor="#93C5FD"
                      glyphColor="#FFFFFF"
                    />
                  </AdvancedMarker>

                  <AdvancedMarker
                    position={{ lat: destination.lat, lng: destination.lng }}
                    title={`Drop-off: ${destination.shortName}`}
                  >
                    <Pin
                      background="#0F172A"
                      borderColor="#60A5FA"
                      glyphColor="#93C5FD"
                    />
                  </AdvancedMarker>

                  <RoutePolylineLayer
                    origin={origin}
                    destination={destination}
                    onRouteComputed={setRouteMetrics}
                    onRouteStatusChange={setRouteStatus}
                  />
                </GoogleMap>
              ) : (
                <div className="flex h-full w-full items-center justify-center p-8 text-center text-sm text-slate-300">
                  Google Maps key unavailable. Configure VITE_GOOGLE_MAPS_API_KEY to view live
                  routing.
                </div>
              )}
            </div>

            {reservedTransfer && (
              <div className="border-t border-blue-400/25 bg-blue-950/40 px-6 py-3.5 text-xs text-blue-100 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Transfer attached: <strong>{reservedTransfer.pickupLabel}</strong> to{' '}
                  <strong>{reservedTransfer.dropoffLabel}</strong> ({reservedTransfer.vehicleName})
                </span>
                <span className="font-mono tabular-nums text-blue-200">
                  {formatCurrency(reservedTransfer.totalUsd)}
                </span>
              </div>
            )}
        </div>
      </div>
    </>
  );

  if (embedded) {
    return <div id="transfers">{innerContent}</div>;
  }

  return (
    <section
      id="transfers"
      className="relative border-t border-white/10 bg-gradient-to-b from-[#040B1A] via-[#06142E] to-[#040B1A] py-24 sm:py-32"
    >
      <div aria-hidden="true" className="royal-ambient-glow pointer-events-none absolute inset-0" />
      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">{innerContent}</div>
    </section>
  );
}
