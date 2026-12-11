/// <reference types="google.maps" />
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Car,
  Compass,
  Landmark,
  MapPin,
  Navigation,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import {
  ActivityCategory,
  CatalogConfig,
  DEFAULT_CATALOG_CONFIG,
} from '../../config/catalogConfig';
import { useCatalog } from '../../context/CatalogContext';
import { useCurrency } from '../../context/CurrencyContext';
import { DestinationCategory } from '../../data/sriLankaData';
import { useAutocompleteSuggestions } from '../../hooks/useAutocompleteSuggestions';
import {
  AdminActivity,
  AdminCityTour,
  AdminDestination,
  AdminFleetVehicle,
  AdminTourPackage,
  deleteActivity,
  deleteCityTour,
  deleteDestination,
  deleteFleetVehicle,
  deleteTourPackage,
  MediaAssetRecord,
  sanitizeId,
  saveActivity,
  saveCityTour,
  saveDestination,
  saveFleetVehicle,
  savePricingSiteConfig,
  saveTourPackage,
} from '../../services/firestoreService';
import { calculateTransferFare } from '../../utils/pricingEngine';
import { SafeImage } from '../SafeImage';

const CURATED_IMAGE_CHOICES = [
  { label: 'Sigiriya Citadel', path: '/src/assets/images/hero_sigiriya_twilight_1796904502928.jpg' },
  { label: 'Ella Highlands', path: '/src/assets/images/dest_ella_highlands_1796904503809.jpg' },
  { label: 'Galle Dutch Fort', path: '/src/assets/images/dest_galle_fort_1796904503646.jpg' },
  { label: 'Mirissa Coast', path: '/src/assets/images/dest_mirissa_coast_1796904503312.jpg' },
  { label: 'Yala Leopard', path: '/src/assets/images/dest_yala_leopard_1796904504124.jpg' },
  { label: 'Kandy Sacred Lake', path: '/src/assets/images/dest_kandy_hills_1796904503691.jpg' },
];

function MediaChoiceSelect({
  value,
  onChange,
  mediaAssets,
}: {
  value: string;
  onChange: (url: string) => void;
  mediaAssets: MediaAssetRecord[];
}) {
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/src/assets/images/... or https://..."
          className="w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2 text-xs text-white focus:border-blue-400 focus:outline-none"
        />
      </div>
      <select
        aria-label="Choose from stored media"
        value=""
        onChange={(e) => {
          if (e.target.value) onChange(e.target.value);
        }}
        className="w-full rounded-xl border border-white/12 bg-[#06122B] px-3 py-2 text-xs text-slate-300 focus:border-blue-400 focus:outline-none"
      >
        <option value="">Select from curated or uploaded media...</option>
        {CURATED_IMAGE_CHOICES.map((c) => (
          <option key={c.path} value={c.path}>
            Built-in: {c.label}
          </option>
        ))}
        {mediaAssets.map((m) => (
          <option key={m.id} value={m.url}>
            Uploaded: {m.title} ({m.category})
          </option>
        ))}
      </select>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Module: Taxi & Airport Transfer Management + Live Google Maps Calculator
// ---------------------------------------------------------------------------
function AdminRoutePolyline({
  origin,
  destination,
  onResult,
}: {
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
  onResult: (km: number, mins: number) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastKeyRef = useRef<string | null>(null);
  const onResultRef = useRef(onResult);
  useEffect(() => {
    onResultRef.current = onResult;
  });

  useEffect(() => {
    if (!routesLib || !map) return;
    const key = `${origin.lat.toFixed(4)},${origin.lng.toFixed(4)}->${destination.lat.toFixed(4)},${destination.lng.toFixed(4)}`;
    if (lastKeyRef.current === key) return;
    lastKeyRef.current = key;

    let cancelled = false;
    routesLib.Route.computeRoutes({
      origin,
      destination,
      travelMode: google.maps.TravelMode.DRIVING,
      fields: ['path', 'distanceMeters', 'durationMillis'],
    })
      .then(({ routes }) => {
        if (cancelled) return;
        const route = routes?.[0];
        if (!route) return;
        polylinesRef.current.forEach((p) => p.setMap(null));
        polylinesRef.current = route.createPolylines({
          polylineOptions: {
            strokeColor: '#3B82F6',
            strokeOpacity: 0.9,
            strokeWeight: 4,
          },
        });
        polylinesRef.current.forEach((p) => p.setMap(map));

        const km = Math.round(((route.distanceMeters ?? 0) / 1000) * 10) / 10;
        const mins = Math.max(10, Math.round((route.durationMillis ?? 0) / 60000));
        onResultRef.current(km, mins);

        const bounds = new google.maps.LatLngBounds();
        bounds.extend(origin);
        bounds.extend(destination);
        map.fitBounds(bounds, { top: 36, right: 36, bottom: 36, left: 36 });
      })
      .catch(() => {
        // Fallback estimate handled outside
      });

    return () => {
      cancelled = true;
      polylinesRef.current.forEach((p) => p.setMap(null));
    };
  }, [routesLib, map, origin, destination]);

  return null;
}

export function AdminTaxiModule({
  vehicles,
  hasMapsKey,
  onReload,
  onStatus,
}: {
  vehicles: AdminFleetVehicle[];
  hasMapsKey: boolean;
  onReload: () => Promise<void>;
  onStatus: (msg: string) => void;
}) {
  const { catalog } = useCatalog();
  const { formatMoney } = useCurrency();

  const [selectedId, setSelectedId] = useState<string>(vehicles[0]?.id ?? '');
  const [draft, setDraft] = useState<AdminFleetVehicle>(
    vehicles[0] ?? {
      ...DEFAULT_CATALOG_CONFIG.transfer.vehicles[0],
      active: true,
      sortOrder: 0,
    },
  );
  const [discountRate, setDiscountRate] = useState<number>(
    catalog.transfer.roundTripDiscountRate,
  );
  const [saving, setSaving] = useState(false);

  // Live Google Maps distance & rate preview calculator
  const [calcOriginIdx, setCalcOriginIdx] = useState(0);
  const [calcDestIdx, setCalcDestIdx] = useState(5);
  const [calcDistanceKm, setCalcDistanceKm] = useState<number>(152);
  const [calcMinutes, setCalcMinutes] = useState<number>(215);
  const [calcAirport, setCalcAirport] = useState<boolean>(true);
  const [calcRoundTrip, setCalcRoundTrip] = useState<boolean>(false);
  const [customQuery, setCustomQuery] = useState('');
  const { suggestions, resetSession } = useAutocompleteSuggestions(
    hasMapsKey && customQuery.trim().length >= 3 ? customQuery : '',
    ['lk'],
  );
  const [customDestPoint, setCustomDestPoint] = useState<{
    label: string;
    lat: number;
    lng: number;
  } | null>(null);

  useEffect(() => {
    const found = vehicles.find((v) => v.id === selectedId);
    if (found) setDraft(found);
    else if (vehicles[0]) {
      setSelectedId(vehicles[0].id);
      setDraft(vehicles[0]);
    }
  }, [vehicles, selectedId]);

  const hubs = DEFAULT_CATALOG_CONFIG.transfer.presetHubs;
  const originHub = hubs[calcOriginIdx] ?? hubs[0];
  const destPoint = customDestPoint ?? {
    label: hubs[calcDestIdx]?.label ?? hubs[1].label,
    lat: hubs[calcDestIdx]?.lat ?? hubs[1].lat,
    lng: hubs[calcDestIdx]?.lng ?? hubs[1].lng,
  };

  useEffect(() => {
    if (!hasMapsKey) {
      const toRad = (d: number) => (d * Math.PI) / 180;
      const R = 6371;
      const dLat = toRad(destPoint.lat - originHub.lat);
      const dLng = toRad(destPoint.lng - originHub.lng);
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(originHub.lat)) *
          Math.cos(toRad(destPoint.lat)) *
          Math.sin(dLng / 2) ** 2;
      const km = Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 1.28 * 10) / 10;
      setCalcDistanceKm(km);
      setCalcMinutes(Math.max(25, Math.round((km / 46) * 60)));
    }
  }, [hasMapsKey, originHub.lat, originHub.lng, destPoint.lat, destPoint.lng]);

  const livePreviewFare = useMemo(
    () =>
      calculateTransferFare({
        distanceKm: calcDistanceKm,
        vehicle: draft,
        isAirportPickup: calcAirport,
        isRoundTrip: calcRoundTrip,
        roundTripDiscountRate: discountRate,
      }),
    [calcDistanceKm, draft, calcAirport, calcRoundTrip, discountRate],
  );

  const handleCreateNew = () => {
    const newId = `vehicle-${Date.now()}`;
    const fresh: AdminFleetVehicle = {
      id: newId,
      name: 'New Chauffeur Class',
      category: '1 – 4 Guests',
      seats: 4,
      luggage: 4,
      baseFareUsd: 50,
      perKmUsd: 1.2,
      airportMeetGreetUsd: 25,
      description: 'Private chauffeured transfer cabin across Sri Lanka.',
      amenities: ['Chilled bottled water', 'Onboard Wi-Fi'],
      active: true,
      sortOrder: vehicles.length,
    };
    setSelectedId(newId);
    setDraft(fresh);
  };

  const handleSaveVehicle = async () => {
    setSaving(true);
    try {
      await saveFleetVehicle(draft);
      const updatedConfig: CatalogConfig = {
        ...catalog,
        transfer: { ...catalog.transfer, roundTripDiscountRate: discountRate },
      };
      await savePricingSiteConfig(updatedConfig);
      await onReload();
      onStatus(`Saved "${draft.name}" ($${draft.perKmUsd}/km) to Firestore.`);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteVehicle = async (id: string) => {
    setSaving(true);
    try {
      await deleteFleetVehicle(id);
      await onReload();
      onStatus('Removed vehicle from fleet database.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-medium text-white">
            Taxi & Airport Transfer Fleet
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Adjust per-kilometer tariffs, airport meet-and-greet fees, and cabin classes in real
            time. Changes apply immediately to the storefront fare calculator.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateNew}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-xs font-medium text-white hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Vehicle Class</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Fleet List Table + Global Round-Trip Rule */}
        <div className="space-y-4 lg:col-span-5">
          <div className="glass-panel rounded-2xl p-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-xs font-medium text-blue-200">
                Active Vehicle Classes ({vehicles.length})
              </span>
              <span className="font-mono text-[11px] tabular-nums text-slate-400">
                USD / KM
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {vehicles.map((v) => {
                const active = v.id === draft.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(v.id);
                      setDraft(v);
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-400/50 bg-blue-900/40'
                        : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">
                        {v.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {v.category} · {v.active ? 'Published' : 'Hidden'}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-sm font-medium tabular-nums text-blue-200">
                        ${v.perKmUsd.toFixed(2)}/km
                      </p>
                      <p className="font-mono text-[11px] tabular-nums text-slate-400">
                        Base ${v.baseFareUsd}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="glass-surface rounded-2xl p-5">
            <label
              htmlFor="admin-roundtrip-discount"
              className="block text-xs font-medium text-slate-300"
            >
              Round-Trip Transfer Discount (%)
            </label>
            <div className="mt-2 flex items-center gap-3">
              <input
                id="admin-roundtrip-discount"
                type="number"
                min={0}
                max={40}
                step={1}
                value={Math.round(discountRate * 100)}
                onChange={(e) =>
                  setDiscountRate(Math.max(0, Math.min(0.4, Number(e.target.value) / 100)))
                }
                className="w-28 rounded-xl border border-white/15 bg-[#040B1A]/80 px-3 py-2 font-mono text-sm tabular-nums text-white focus:border-blue-400 focus:outline-none"
              />
              <span className="text-xs text-slate-400">
                Applied automatically on return airport & point-to-point journeys
              </span>
            </div>
          </div>
        </div>

        {/* Right: Vehicle Tariff Editor */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <Car className="h-4 w-4 text-blue-300" aria-hidden="true" />
              <h3 className="font-display text-2xl font-medium text-white">
                {draft.name}
              </h3>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.active}
                onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
                className="h-4 w-4 rounded border-white/20 bg-[#040B1A] accent-blue-600"
              />
              <span>Visible on Storefront</span>
            </label>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Vehicle Name
              </label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Guest Capacity Label
              </label>
              <input
                type="text"
                value={draft.category}
                onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-blue-200">
                Price Per Kilometer (USD / km)
              </label>
              <input
                type="number"
                step="0.05"
                min="0"
                value={draft.perKmUsd}
                onChange={(e) =>
                  setDraft({ ...draft, perKmUsd: Math.max(0, Number(e.target.value)) })
                }
                className="mt-1.5 w-full rounded-xl border border-blue-400/35 bg-[#040B1A]/80 px-3.5 py-2.5 font-mono text-sm tabular-nums text-white focus:border-blue-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Base Dispatch Fare (USD)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                value={draft.baseFareUsd}
                onChange={(e) =>
                  setDraft({ ...draft, baseFareUsd: Math.max(0, Number(e.target.value)) })
                }
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 font-mono text-sm tabular-nums text-white focus:border-blue-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Airport Meet & Greet (USD)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                value={draft.airportMeetGreetUsd}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    airportMeetGreetUsd: Math.max(0, Number(e.target.value)),
                  })
                }
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 font-mono text-sm tabular-nums text-white focus:border-blue-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Max Seats
                </label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={draft.seats}
                  onChange={(e) =>
                    setDraft({ ...draft, seats: Math.max(1, Number(e.target.value)) })
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3 py-2.5 font-mono text-sm tabular-nums text-white focus:border-blue-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Luggage Cases
                </label>
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={draft.luggage}
                  onChange={(e) =>
                    setDraft({ ...draft, luggage: Math.max(0, Number(e.target.value)) })
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3 py-2.5 font-mono text-sm tabular-nums text-white focus:border-blue-400 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-xs font-medium text-slate-300">
              Cabin Description
            </label>
            <textarea
              rows={2}
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
            />
          </div>

          <div className="mt-4">
            <label className="block text-xs font-medium text-slate-300">
              Included Amenities (comma-separated)
            </label>
            <input
              type="text"
              value={draft.amenities.join(', ')}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  amenities: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={() => void handleDeleteVehicle(draft.id)}
              disabled={saving || vehicles.length <= 1}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-red-400/25 bg-red-950/30 px-4 py-2 text-xs font-medium text-red-200 hover:bg-red-950/50 disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete Class</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSaveVehicle()}
              disabled={saving}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save Vehicle Tariff'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Google Maps Admin Transfer Distance & Live Fare Verifier */}
      <div className="glass-panel rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <Navigation className="h-4 w-4 text-blue-300" aria-hidden="true" />
            <div>
              <h3 className="font-display text-2xl font-medium text-white">
                Google Maps Route & Fare Calculator
              </h3>
              <p className="text-xs text-slate-400">
                Verify real road kilometers, drive time, and live currency totals using the selected
                vehicle tariff above.
              </p>
            </div>
          </div>

          <div className="text-right">
            <p className="text-xs text-slate-400">Calculated Fare</p>
            <p className="font-mono text-2xl font-medium tabular-nums text-white">
              ${livePreviewFare.totalUsd.toLocaleString()} USD
              <span className="ml-2 text-sm text-blue-200">
                ({formatMoney(livePreviewFare.totalUsd, 'LKR')})
              </span>
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Pickup Hub
              </label>
              <select
                value={calcOriginIdx}
                onChange={(e) => setCalcOriginIdx(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#06122B] px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
              >
                {hubs.map((h, i) => (
                  <option key={h.id} value={i}>
                    {h.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Drop-off Hub
              </label>
              <select
                value={calcDestIdx}
                onChange={(e) => {
                  setCustomDestPoint(null);
                  setCalcDestIdx(Number(e.target.value));
                }}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#06122B] px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
              >
                {hubs.map((h, i) => (
                  <option key={h.id} value={i}>
                    {h.label}
                  </option>
                ))}
              </select>
            </div>

            {hasMapsKey && (
              <div className="relative">
                <label className="block text-xs font-medium text-slate-300">
                  Or Search Any Sri Lanka Address (Google Places)
                </label>
                <input
                  type="text"
                  value={customQuery}
                  onChange={(e) => setCustomQuery(e.target.value)}
                  placeholder="Search hotel, airport, or town..."
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2 text-xs text-white focus:border-blue-400 focus:outline-none"
                />
                {suggestions.length > 0 && (
                  <ul className="absolute z-20 mt-1 max-h-44 w-full overflow-y-auto rounded-xl border border-white/15 bg-[#06122B] p-1 shadow-xl">
                    {suggestions
                      .filter((s) => Boolean(s.placePrediction))
                      .map((s) => {
                        const prediction = s.placePrediction!;
                        const label =
                          prediction.mainText?.text ?? prediction.text.text;
                        return (
                          <li key={prediction.placeId}>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const place = prediction.toPlace();
                                  await place.fetchFields({
                                    fields: ['location', 'displayName'],
                                  });
                                  if (place.location) {
                                    setCustomDestPoint({
                                      label,
                                      lat: place.location.lat(),
                                      lng: place.location.lng(),
                                    });
                                  }
                                } finally {
                                  setCustomQuery('');
                                  resetSession();
                                }
                              }}
                              className="w-full rounded-lg px-3 py-2 text-left text-xs text-slate-200 hover:bg-blue-600/30 cursor-pointer"
                            >
                              {prediction.text.text}
                            </button>
                          </li>
                        );
                      })}
                  </ul>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-300">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={calcAirport}
                  onChange={(e) => setCalcAirport(e.target.checked)}
                  className="h-4 w-4 accent-blue-600"
                />
                <span>Airport Meet & Greet (+${draft.airportMeetGreetUsd})</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={calcRoundTrip}
                  onChange={(e) => setCalcRoundTrip(e.target.checked)}
                  className="h-4 w-4 accent-blue-600"
                />
                <span>Round Trip (-{Math.round(discountRate * 100)}%)</span>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-4 text-xs">
              <div>
                <p className="text-slate-400">Road Distance</p>
                <p className="mt-1 font-mono text-base font-medium tabular-nums text-white">
                  {calcDistanceKm} km
                </p>
              </div>
              <div>
                <p className="text-slate-400">Drive Time</p>
                <p className="mt-1 font-mono text-base font-medium tabular-nums text-white">
                  {Math.floor(calcMinutes / 60)}h {calcMinutes % 60}m
                </p>
              </div>
              <div>
                <p className="text-slate-400">Distance Charge</p>
                <p className="mt-1 font-mono text-base font-medium tabular-nums text-blue-200">
                  ${livePreviewFare.distanceChargeUsd}
                </p>
              </div>
            </div>
          </div>

          <div className="h-[280px] overflow-hidden rounded-2xl border border-white/10 bg-[#040B1A] lg:col-span-7">
            {hasMapsKey ? (
              <GoogleMap
                defaultCenter={{ lat: 7.45, lng: 80.5 }}
                defaultZoom={7}
                mapId="DEMO_MAP_ID"
                gestureHandling="greedy"
                disableDefaultUI
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                className="h-full w-full"
              >
                <AdvancedMarker position={{ lat: originHub.lat, lng: originHub.lng }}>
                  <Pin background="#2563EB" glyphColor="#FFFFFF" borderColor="#93C5FD" />
                </AdvancedMarker>
                <AdvancedMarker position={{ lat: destPoint.lat, lng: destPoint.lng }}>
                  <Pin background="#0F172A" glyphColor="#FFFFFF" borderColor="#60A5FA" />
                </AdvancedMarker>
                <AdminRoutePolyline
                  origin={{ lat: originHub.lat, lng: originHub.lng }}
                  destination={{ lat: destPoint.lat, lng: destPoint.lng }}
                  onResult={(km, mins) => {
                    setCalcDistanceKm(km);
                    setCalcMinutes(mins);
                  }}
                />
              </GoogleMap>
            ) : (
              <div className="flex h-full items-center justify-center p-6 text-center text-xs text-slate-400">
                Google Maps API key unavailable in environment; geodesic road estimation active (
                {calcDistanceKm} km).
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Module: Tour Packages & City Tours Management
// ---------------------------------------------------------------------------
export function AdminToursModule({
  packages,
  cityTours,
  mediaAssets,
  onReload,
  onStatus,
}: {
  packages: AdminTourPackage[];
  cityTours: AdminCityTour[];
  mediaAssets: MediaAssetRecord[];
  onReload: () => Promise<void>;
  onStatus: (msg: string) => void;
}) {
  const [subMode, setSubMode] = useState<'packages' | 'city-tours'>('packages');
  const [pkgDraft, setPkgDraft] = useState<AdminTourPackage>(packages[0]);
  const [cityDraft, setCityDraft] = useState<AdminCityTour>(cityTours[0]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (packages[0] && !packages.some((p) => p.id === pkgDraft?.id)) {
      setPkgDraft(packages[0]);
    }
  }, [packages, pkgDraft?.id]);

  useEffect(() => {
    if (cityTours[0] && !cityTours.some((c) => c.id === cityDraft?.id)) {
      setCityDraft(cityTours[0]);
    }
  }, [cityTours, cityDraft?.id]);

  const handleNewPackage = () => {
    setSubMode('packages');
    setPkgDraft({
      id: `tour-${Date.now()}`,
      name: 'New Sri Lanka Private Edition',
      duration: '7 Nights',
      route: 'Colombo · Sigiriya · Ella · Galle',
      guests: '2 – 6 Guests',
      pricePerGuest: 4200,
      summary: 'Curated private itinerary linking highlands, heritage, and coast.',
      image: '/src/assets/images/dest_ella_highlands_1796904503809.jpg',
      imageAlt: 'Misty tea hills in Sri Lanka',
      inclusions: ['Private luxury 4x4 chauffeur', 'Boutique estate stays'],
      destinationIds: ['sigiriya', 'ella', 'galle'],
      active: true,
    });
  };

  const handleNewCityTour = () => {
    setSubMode('city-tours');
    setCityDraft({
      id: `city-tour-${Date.now()}`,
      city: 'Colombo',
      title: 'New Private City Circuit',
      duration: '4 Hours · Private',
      pricePerGuestUsd: 115,
      privateVehicleAddonUsd: 70,
      startTimes: ['09:00 AM', '03:30 PM'],
      routeStops: ['Historic Quarter', 'Waterfront Promenade'],
      description: 'Guided architectural and culinary city circuit.',
      image: '/src/assets/images/dest_galle_fort_1796904503646.jpg',
      imageAlt: 'Sri Lankan historic coastal street',
      active: true,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-medium text-white">
            Tours & City Circuits
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Manage multi-day Signature Editions and private half-day City Tours.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="glass-surface inline-flex rounded-xl p-1">
            <button
              type="button"
              onClick={() => setSubMode('packages')}
              className={`rounded-lg px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subMode === 'packages'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Tour Packages ({packages.length})
            </button>
            <button
              type="button"
              onClick={() => setSubMode('city-tours')}
              className={`rounded-lg px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subMode === 'city-tours'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              City Tours ({cityTours.length})
            </button>
          </div>

          <button
            type="button"
            onClick={subMode === 'packages' ? handleNewPackage : handleNewCityTour}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{subMode === 'packages' ? 'New Package' : 'New City Tour'}</span>
          </button>
        </div>
      </div>

      {subMode === 'packages' && pkgDraft && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-4">
            {packages.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPkgDraft(p)}
                className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors cursor-pointer ${
                  pkgDraft.id === p.id
                    ? 'border-blue-400/50 bg-blue-900/35'
                    : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                }`}
              >
                <SafeImage
                  src={p.image}
                  alt={p.imageAlt}
                  className="h-14 w-16 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">{p.name}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {p.duration} ·{' '}
                    <span className="font-mono tabular-nums text-blue-200">
                      ${p.pricePerGuest.toLocaleString()}
                    </span>
                  </p>
                </div>
              </button>
            ))}
          </div>

          <div className="glass-panel rounded-2xl p-6 lg:col-span-8">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <Landmark className="h-4 w-4 text-blue-300" aria-hidden="true" />
                <h3 className="font-display text-2xl font-medium text-white">
                  {pkgDraft.name}
                </h3>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pkgDraft.active}
                  onChange={(e) => setPkgDraft({ ...pkgDraft, active: e.target.checked })}
                  className="h-4 w-4 accent-blue-600"
                />
                <span>Published</span>
              </label>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-300">Package Name</label>
                <input
                  type="text"
                  value={pkgDraft.name}
                  onChange={(e) => setPkgDraft({ ...pkgDraft, name: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-blue-200">
                  Price Per Guest (USD)
                </label>
                <input
                  type="number"
                  min={0}
                  value={pkgDraft.pricePerGuest}
                  onChange={(e) =>
                    setPkgDraft({ ...pkgDraft, pricePerGuest: Number(e.target.value) || 0 })
                  }
                  className="mt-1.5 w-full rounded-xl border border-blue-400/35 bg-[#040B1A]/80 px-3.5 py-2.5 font-mono text-sm tabular-nums text-white focus:border-blue-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">Duration</label>
                <input
                  type="text"
                  value={pkgDraft.duration}
                  onChange={(e) => setPkgDraft({ ...pkgDraft, duration: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">Group Size</label>
                <input
                  type="text"
                  value={pkgDraft.guests}
                  onChange={(e) => setPkgDraft({ ...pkgDraft, guests: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-300">Route Display</label>
                <input
                  type="text"
                  value={pkgDraft.route}
                  onChange={(e) => setPkgDraft({ ...pkgDraft, route: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-300">Summary</label>
                <textarea
                  rows={2}
                  value={pkgDraft.summary}
                  onChange={(e) => setPkgDraft({ ...pkgDraft, summary: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-300">
                  Inclusions (one per line)
                </label>
                <textarea
                  rows={3}
                  value={pkgDraft.inclusions.join('\n')}
                  onChange={(e) =>
                    setPkgDraft({
                      ...pkgDraft,
                      inclusions: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-xs text-white focus:border-blue-400 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-300">Cover Image</label>
                <div className="mt-1.5">
                  <MediaChoiceSelect
                    value={pkgDraft.image}
                    onChange={(url) => setPkgDraft({ ...pkgDraft, image: url })}
                    mediaAssets={mediaAssets}
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5">
              <button
                type="button"
                disabled={saving || packages.length <= 1}
                onClick={async () => {
                  setSaving(true);
                  try {
                    await deleteTourPackage(pkgDraft.id);
                    await onReload();
                    onStatus('Tour package deleted.');
                  } finally {
                    setSaving(false);
                  }
                }}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-red-400/25 bg-red-950/30 px-4 py-2 text-xs font-medium text-red-200 hover:bg-red-950/50 disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete Package</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={async () => {
                  setSaving(true);
                  try {
                    await saveTourPackage(pkgDraft);
                    await onReload();
                    onStatus(`Saved package "${pkgDraft.name}".`);
                  } finally {
                    setSaving(false);
                  }
                }}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>{saving ? 'Saving...' : 'Save Package'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {subMode === 'city-tours' && cityDraft && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-4">
            {cityTours.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCityDraft(c)}
                className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors cursor-pointer ${
                  cityDraft.id === c.id
                    ? 'border-blue-400/50 bg-blue-900/35'
                    : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">{c.title}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {c.city} · {c.duration}
                  </p>
                </div>
                <span className="font-mono text-xs tabular-nums text-blue-200 shrink-0">
                  ${c.pricePerGuestUsd}
                </span>
              </button>
            ))}
          </div>

          <div className="glass-panel rounded-2xl p-6 lg:col-span-8">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h3 className="font-display text-2xl font-medium text-white">
                {cityDraft.title}
              </h3>
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cityDraft.active}
                  onChange={(e) => setCityDraft({ ...cityDraft, active: e.target.checked })}
                  className="h-4 w-4 accent-blue-600"
                />
                <span>Published</span>
              </label>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-300">City</label>
                <input
                  type="text"
                  value={cityDraft.city}
                  onChange={(e) => setCityDraft({ ...cityDraft, city: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">Title</label>
                <input
                  type="text"
                  value={cityDraft.title}
                  onChange={(e) => setCityDraft({ ...cityDraft, title: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-blue-200">
                  Guest Rate (USD)
                </label>
                <input
                  type="number"
                  min={0}
                  value={cityDraft.pricePerGuestUsd}
                  onChange={(e) =>
                    setCityDraft({ ...cityDraft, pricePerGuestUsd: Number(e.target.value) || 0 })
                  }
                  className="mt-1.5 w-full rounded-xl border border-blue-400/35 bg-[#040B1A]/80 px-3.5 py-2.5 font-mono text-sm tabular-nums text-white focus:border-blue-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Private Chauffeur Sedan Add-on (USD)
                </label>
                <input
                  type="number"
                  min={0}
                  value={cityDraft.privateVehicleAddonUsd}
                  onChange={(e) =>
                    setCityDraft({
                      ...cityDraft,
                      privateVehicleAddonUsd: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 font-mono text-sm tabular-nums text-white focus:border-blue-400 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-300">
                  Curated Landmarks (one per line)
                </label>
                <textarea
                  rows={3}
                  value={cityDraft.routeStops.join('\n')}
                  onChange={(e) =>
                    setCityDraft({
                      ...cityDraft,
                      routeStops: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-xs text-white focus:border-blue-400 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-300">Image</label>
                <div className="mt-1.5">
                  <MediaChoiceSelect
                    value={cityDraft.image}
                    onChange={(url) => setCityDraft({ ...cityDraft, image: url })}
                    mediaAssets={mediaAssets}
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5">
              <button
                type="button"
                disabled={saving || cityTours.length <= 1}
                onClick={async () => {
                  setSaving(true);
                  try {
                    await deleteCityTour(cityDraft.id);
                    await onReload();
                    onStatus('City tour deleted.');
                  } finally {
                    setSaving(false);
                  }
                }}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-red-400/25 bg-red-950/30 px-4 py-2 text-xs font-medium text-red-200 hover:bg-red-950/50 disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete City Tour</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={async () => {
                  setSaving(true);
                  try {
                    await saveCityTour(cityDraft);
                    await onReload();
                    onStatus(`Saved city tour "${cityDraft.title}".`);
                  } finally {
                    setSaving(false);
                  }
                }}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>{saving ? 'Saving...' : 'Save City Tour'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Module: Activities Management (Yala Safari, Surfing, Ocean, Culture)
// ---------------------------------------------------------------------------
export function AdminActivitiesModule({
  activities,
  destinations,
  mediaAssets,
  onReload,
  onStatus,
}: {
  activities: AdminActivity[];
  destinations: AdminDestination[];
  mediaAssets: MediaAssetRecord[];
  onReload: () => Promise<void>;
  onStatus: (msg: string) => void;
}) {
  const [draft, setDraft] = useState<AdminActivity>(activities[0]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (activities[0] && !activities.some((a) => a.id === draft?.id)) {
      setDraft(activities[0]);
    }
  }, [activities, draft?.id]);

  const handleNew = () => {
    setDraft({
      id: `activity-${Date.now()}`,
      title: 'New Private Excursion',
      category: 'Safari',
      region: 'Yala National Park',
      destinationId: destinations[0]?.id ?? 'yala',
      duration: '4 Hours · Private 4x4',
      pricePerGuestUsd: 175,
      privateCharterAddonUsd: 150,
      minGuests: 1,
      maxGuests: 6,
      timeSlots: ['05:30 AM Dawn'],
      description: 'Private wildlife or coastal expedition led by specialists.',
      highlights: ['Lead specialist guide', 'Private refreshments'],
      image: '/src/assets/images/dest_yala_leopard_1796904504124.jpg',
      imageAlt: 'Yala leopard safari in Sri Lanka',
      active: true,
    });
  };

  if (!draft) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-medium text-white">
            Activities & Field Experiences
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Configure Yala Leopard Safaris, private surf coaching, blue whale charters, and
            cultural walks.
          </p>
        </div>
        <button
          type="button"
          onClick={handleNew}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-xs font-medium text-white hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Activity</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-4">
          {activities.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setDraft(a)}
              className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                draft.id === a.id
                  ? 'border-blue-400/50 bg-blue-900/35'
                  : 'border-white/10 bg-white/[0.02] hover:border-white/25'
              }`}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">{a.title}</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {a.category} · {a.region}
                </p>
              </div>
              <span className="font-mono text-xs tabular-nums text-blue-200 shrink-0">
                ${a.pricePerGuestUsd}
              </span>
            </button>
          ))}
        </div>

        <div className="glass-panel rounded-2xl p-6 lg:col-span-8">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-blue-300" aria-hidden="true" />
              <h3 className="font-display text-2xl font-medium text-white">
                {draft.title}
              </h3>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.active}
                onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
                className="h-4 w-4 accent-blue-600"
              />
              <span>Published</span>
            </label>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">Activity Title</label>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Category</label>
              <select
                value={draft.category}
                onChange={(e) =>
                  setDraft({ ...draft, category: e.target.value as ActivityCategory })
                }
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#06122B] px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
              >
                <option value="Safari">Safari</option>
                <option value="Surfing">Surfing</option>
                <option value="Ocean">Ocean</option>
                <option value="Culture">Culture</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-blue-200">
                Per Guest Rate (USD)
              </label>
              <input
                type="number"
                min={0}
                value={draft.pricePerGuestUsd}
                onChange={(e) =>
                  setDraft({ ...draft, pricePerGuestUsd: Number(e.target.value) || 0 })
                }
                className="mt-1.5 w-full rounded-xl border border-blue-400/35 bg-[#040B1A]/80 px-3.5 py-2.5 font-mono text-sm tabular-nums text-white focus:border-blue-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Private Charter Add-on (USD)
              </label>
              <input
                type="number"
                min={0}
                value={draft.privateCharterAddonUsd}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    privateCharterAddonUsd: Number(e.target.value) || 0,
                  })
                }
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 font-mono text-sm tabular-nums text-white focus:border-blue-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Region</label>
              <input
                type="text"
                value={draft.region}
                onChange={(e) => setDraft({ ...draft, region: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Duration</label>
              <input
                type="text"
                value={draft.duration}
                onChange={(e) => setDraft({ ...draft, duration: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300">Description</label>
              <textarea
                rows={2}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300">
                Cover Image
              </label>
              <div className="mt-1.5">
                <MediaChoiceSelect
                  value={draft.image}
                  onChange={(url) => setDraft({ ...draft, image: url })}
                  mediaAssets={mediaAssets}
                />
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5">
            <button
              type="button"
              disabled={saving || activities.length <= 1}
              onClick={async () => {
                setSaving(true);
                try {
                  await deleteActivity(draft.id);
                  await onReload();
                  onStatus('Activity deleted.');
                } finally {
                  setSaving(false);
                }
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-red-400/25 bg-red-950/30 px-4 py-2 text-xs font-medium text-red-200 hover:bg-red-950/50 disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete Activity</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                try {
                  await saveActivity(draft);
                  await onReload();
                  onStatus(`Saved activity "${draft.title}".`);
                } finally {
                  setSaving(false);
                }
              }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save Activity'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Module: Destinations & Estate Pricing Management
// ---------------------------------------------------------------------------
export function AdminDestinationsModule({
  destinations,
  mediaAssets,
  onReload,
  onStatus,
}: {
  destinations: AdminDestination[];
  mediaAssets: MediaAssetRecord[];
  onReload: () => Promise<void>;
  onStatus: (msg: string) => void;
}) {
  const [draft, setDraft] = useState<AdminDestination>(destinations[0]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (destinations[0] && !destinations.some((d) => d.id === draft?.id)) {
      setDraft(destinations[0]);
    }
  }, [destinations, draft?.id]);

  const handleNew = () => {
    const id = sanitizeId(`dest-${Date.now()}`);
    setDraft({
      id,
      name: 'New Region',
      region: 'Hill Country',
      category: 'Highlands',
      coordinates: '07.0000° N, 80.7000° E',
      elevationOrCoast: '1,200 m Plateau',
      bestSeason: 'Jan – Apr',
      tagline: 'Quiet sanctuary enclave in Sri Lanka.',
      description: 'Handpicked regional sanctuary with private villa access.',
      highlights: ['Private host excursion', 'Curated sanctuary dining'],
      stayStyle: 'Private architectural villa',
      image: '/src/assets/images/dest_ella_highlands_1796904503809.jpg',
      imageAlt: 'Sri Lankan landscape',
      recommendedNights: 2,
      nightlyEstateUsd: 460,
      lat: 7.0,
      lng: 80.7,
      active: true,
    });
  };

  if (!draft) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-medium text-white">
            Destinations & Estate Rates
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Manage island regions, GPS coordinates, seasonal windows, and Custom Tour nightly
            estate pricing.
          </p>
        </div>
        <button
          type="button"
          onClick={handleNew}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-xs font-medium text-white hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Destination</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-4">
          {destinations.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDraft(d)}
              className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                draft.id === d.id
                  ? 'border-blue-400/50 bg-blue-900/35'
                  : 'border-white/10 bg-white/[0.02] hover:border-white/25'
              }`}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">{d.name}</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {d.region} · {d.recommendedNights} nights rec.
                </p>
              </div>
              <span className="font-mono text-xs tabular-nums text-blue-200 shrink-0">
                ${d.nightlyEstateUsd}/nt
              </span>
            </button>
          ))}
        </div>

        <div className="glass-panel rounded-2xl p-6 lg:col-span-8">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-blue-300" aria-hidden="true" />
              <h3 className="font-display text-2xl font-medium text-white">
                {draft.name}
              </h3>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.active}
                onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
                className="h-4 w-4 accent-blue-600"
              />
              <span>Published</span>
            </label>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">Name</label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Category</label>
              <select
                value={draft.category}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    category: e.target.value as Exclude<DestinationCategory, 'All'>,
                  })
                }
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#06122B] px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
              >
                <option value="Heritage">Heritage</option>
                <option value="Highlands">Highlands</option>
                <option value="Coast">Coast</option>
                <option value="Wildlife">Wildlife</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-blue-200">
                Base Estate Nightly Rate (USD)
              </label>
              <input
                type="number"
                min={50}
                value={draft.nightlyEstateUsd}
                onChange={(e) =>
                  setDraft({ ...draft, nightlyEstateUsd: Number(e.target.value) || 400 })
                }
                className="mt-1.5 w-full rounded-xl border border-blue-400/35 bg-[#040B1A]/80 px-3.5 py-2.5 font-mono text-sm tabular-nums text-white focus:border-blue-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Recommended Nights
              </label>
              <input
                type="number"
                min={1}
                max={14}
                value={draft.recommendedNights}
                onChange={(e) =>
                  setDraft({ ...draft, recommendedNights: Number(e.target.value) || 2 })
                }
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 font-mono text-sm tabular-nums text-white focus:border-blue-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Region</label>
              <input
                type="text"
                value={draft.region}
                onChange={(e) => setDraft({ ...draft, region: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Best Season</label>
              <input
                type="text"
                value={draft.bestSeason}
                onChange={(e) => setDraft({ ...draft, bestSeason: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300">Tagline</label>
              <input
                type="text"
                value={draft.tagline}
                onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300">Description</label>
              <textarea
                rows={2}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300">Image</label>
              <div className="mt-1.5">
                <MediaChoiceSelect
                  value={draft.image ?? ''}
                  onChange={(url) => setDraft({ ...draft, image: url })}
                  mediaAssets={mediaAssets}
                />
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5">
            <button
              type="button"
              disabled={saving || destinations.length <= 1}
              onClick={async () => {
                setSaving(true);
                try {
                  await deleteDestination(draft.id);
                  await onReload();
                  onStatus('Destination removed.');
                } finally {
                  setSaving(false);
                }
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-red-400/25 bg-red-950/30 px-4 py-2 text-xs font-medium text-red-200 hover:bg-red-950/50 disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete Destination</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                try {
                  await saveDestination(draft);
                  await onReload();
                  onStatus(`Saved destination "${draft.name}".`);
                } finally {
                  setSaving(false);
                }
              }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save Destination'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
