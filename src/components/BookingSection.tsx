import { FormEvent, useMemo, useState } from 'react';
import {
  Car,
  CheckCircle2,
  Compass,
  FileDown,
  Landmark,
  Mail,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  X,
} from 'lucide-react';
import { resolveActiveOccasionTheme } from '../config/specialOccasions';
import { useCatalog } from '../context/CatalogContext';
import {
  SupportedCurrency,
  useCurrency,
} from '../context/CurrencyContext';
import { submitPublicBooking } from '../services/firestoreService';
import {
  buildBookingSummaryText,
  buildMailtoUrl,
  buildWhatsappUrl,
} from '../utils/conciergeLinks';
import { downloadBookingPdf } from '../utils/bookingPdf';
import { formatCurrency } from '../utils/pricingEngine';
import { BookedActivityEntry } from './ActivitiesBookingSection';
import { BookedCityTourEntry } from './CityToursSection';
import {
  CustomStopsPlannerList,
  CustomTourState,
  CustomTourStop,
  DestinationSearchControl,
  formatStopActivitiesSummary,
  normalizeCustomTourState,
  syncTourStateWithStops,
} from './CustomTourBuilderSection';
import { ReservedTransfer } from './TransferBookingSection';

export function BookingSection({
  hasMapsKey = false,
  selectedPackageId,
  onChangePackageId,
  customTourState,
  onChangeCustomTourState,
  onToggleDestination,
  reservedTransfer,
  onClearTransfer,
  bookedActivities,
  onRemoveActivity,
  bookedCityTours,
  onRemoveCityTour,
  appliedPromoCode,
}: {
  hasMapsKey?: boolean;
  selectedPackageId: string;
  onChangePackageId: (id: string) => void;
  customTourState: CustomTourState;
  onChangeCustomTourState?: (next: CustomTourState) => void;
  onToggleDestination: (id: string) => void;
  reservedTransfer: ReservedTransfer | null;
  onClearTransfer: () => void;
  bookedActivities: BookedActivityEntry[];
  onRemoveActivity: (activityId: string) => void;
  bookedCityTours: BookedCityTourEntry[];
  onRemoveCityTour: (cityTourId: string) => void;
  appliedPromoCode?: string;
}) {
  const { catalog, packages, destinations, siteContent, customThemesMap, previewTheme } = useCatalog();
  const { currency, setCurrency, formatMoney } = useCurrency();
  const activeSeason = resolveActiveOccasionTheme({
    activeOccasionId: siteContent.activeOccasionId || siteContent.seasonalMode,
    customThemesMap,
    previewTheme,
  });
  const isFull =
    activeSeason.id !== 'default' && (siteContent.occasionDisplayMode || 'full') === 'full';
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [guests, setGuests] = useState(2);
  const [preferredChannel, setPreferredChannel] = useState<
    'Online & Email' | 'Online & WhatsApp' | 'WhatsApp & Email'
  >('Online & WhatsApp');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const selectedPackage = useMemo(
    () => packages.find((p) => p.id === selectedPackageId) ?? null,
    [packages, selectedPackageId],
  );
  const isCustomTour = !selectedPackage;

  const resolvedCustomState = useMemo(
    () => normalizeCustomTourState(customTourState, destinations, catalog),
    [customTourState, destinations, catalog],
  );
  const customStops = resolvedCustomState.stops;
  const totalCustomNights = useMemo(
    () => customStops.reduce((sum, s) => sum + s.nights, 0),
    [customStops],
  );

  const activitiesTotal = useMemo(
    () => bookedActivities.reduce((sum, item) => sum + item.totalUsd, 0),
    [bookedActivities],
  );

  const cityToursTotal = useMemo(
    () => bookedCityTours.reduce((sum, item) => sum + item.totalUsd, 0),
    [bookedCityTours],
  );

  const transferTotal = reservedTransfer ? reservedTransfer.totalUsd : 0;

  const baseTourTotal = selectedPackage ? selectedPackage.pricePerGuest * guests : 0;

  const grandTotal = selectedPackage
    ? baseTourTotal + transferTotal + activitiesTotal + cityToursTotal
    : 0;

  const selectedDestinationNames = useMemo(
    () =>
      isCustomTour
        ? customStops.map((s) => s.name)
        : destinations
            .filter((d) => customTourState.stopIds.includes(d.id))
            .map((d) => d.name),
    [isCustomTour, customStops, customTourState.stopIds, destinations],
  );

  const customStopsSummaryLines = useMemo(
    () =>
      customStops.map((s, idx) => {
        const acts = formatStopActivitiesSummary(s);
        return `${idx + 1}. ${s.name} (${s.nights} ${s.nights === 1 ? 'Night' : 'Nights'})${
          acts ? ` — ${acts}` : ''
        }`;
      }),
    [customStops],
  );

  const customGoogleStops = useMemo(
    () => customStops.filter((s) => s.isGooglePlace),
    [customStops],
  );

  const handleAddGoogleStop = (gStop: {
    placeId: string;
    name: string;
    address: string;
    lat?: number;
    lng?: number;
    googleMapsUrl?: string;
  }) => {
    if (!onChangeCustomTourState) return;
    const stopId = `gplace_${gStop.placeId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48)}`;
    const alreadyExists = customStops.some(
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
    onChangeCustomTourState(syncTourStateWithStops(resolvedCustomState, [...customStops, nextStop]));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setErrorMsg('Please enter your full name so our concierge can address your dossier.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setErrorMsg('Please provide a valid email address for itinerary delivery.');
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    const refNumber = `CH-${new Date().getFullYear()}-${String(
      Math.floor(1000 + Math.random() * 9000),
    )}`;

    const composedNotes = [
      `Confirmation Channel: ${preferredChannel}`,
      appliedPromoCode ? `Offer Code: ${appliedPromoCode}` : '',
      isCustomTour && customStopsSummaryLines.length > 0
        ? `Custom Itinerary: ${customStopsSummaryLines.join(' | ')}`
        : '',
      notes.trim(),
    ]
      .filter(Boolean)
      .join(' · ');

    try {
      await submitPublicBooking({
        referenceCode: refNumber,
        customerName: trimmedName,
        customerEmail: trimmedEmail,
        customerPhone: phone.trim(),
        packageId: selectedPackage ? selectedPackage.id : 'custom',
        packageName: selectedPackage ? selectedPackage.name : 'Custom Island Circuit',
        travelWindow: 'Flexible / Upon Request',
        guests,
        destinations: isCustomTour
          ? customStops.map((s) => `${s.name} (${s.nights}N)`).slice(0, 12)
          : selectedDestinationNames,
        transferSummary: reservedTransfer
          ? `${reservedTransfer.pickupLabel} → ${reservedTransfer.dropoffLabel} (${reservedTransfer.vehicleName})`
          : '',
        transferKm: reservedTransfer?.distanceKm ?? 0,
        transferUsd: reservedTransfer?.totalUsd ?? 0,
        cityToursSummary: bookedCityTours
          .map((c) => `${c.title} (${c.date})`)
          .join(', '),
        activitiesSummary: bookedActivities
          .map((a) => `${a.title} (${a.date})`)
          .join(', '),
        totalUsd: isCustomTour ? 0 : grandTotal,
        currencyCode: currency,
        notes: composedNotes,
      });
      setSubmittedRef(refNumber);
    } catch {
      setErrorMsg(
        'Could not save booking dossier at the moment. Please verify your connection and retry.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const transferLine = reservedTransfer
    ? `${reservedTransfer.pickupLabel} -> ${reservedTransfer.dropoffLabel} (${reservedTransfer.vehicleName}, ${reservedTransfer.distanceKm} km)`
    : '';
  const cityToursLine = bookedCityTours
    .map((c) => `${c.title} (${c.date})`)
    .join(', ');
  const activitiesLine = bookedActivities
    .map((a) => `${a.title} (${a.date})`)
    .join(', ');

  const summaryText = buildBookingSummaryText({
    referenceCode: submittedRef,
    customerName: fullName.trim() || undefined,
    customerEmail: email.trim() || undefined,
    customerPhone: phone.trim() || undefined,
    preferredChannel,
    packageName: selectedPackage ? selectedPackage.name : 'Custom Island Circuit',
    guests,
    destinations: selectedDestinationNames,
    customStopsSummary: isCustomTour ? customStopsSummaryLines : undefined,
    transferLine,
    cityToursLine,
    activitiesLine,
    isCustomQuote: isCustomTour,
    formattedTotal: isCustomTour
      ? undefined
      : `${formatMoney(grandTotal)} (${formatCurrency(grandTotal)} USD)`,
    notes: notes.trim() || undefined,
  });

  const whatsappDispatchUrl = buildWhatsappUrl(
    siteContent.conciergeWhatsapp || siteContent.conciergePhone,
    summaryText,
  );
  const emailDispatchUrl = buildMailtoUrl(
    siteContent.conciergeEmail,
    submittedRef
      ? `Online Booking ${submittedRef} — Ceylon Horizon`
      : `Online Booking Inquiry — ${
          selectedPackage ? selectedPackage.name : 'Custom Island Circuit'
        }`,
    summaryText,
  );

  return (
    <section
      id="contact"
      style={
        isFull
          ? {
              backgroundColor: activeSeason.palette.bgHex,
              borderColor: activeSeason.palette.panelBorder,
            }
          : undefined
      }
      className="relative border-t border-white/10 bg-[#040B1A] py-24 sm:py-32 transition-colors duration-500"
    >
      <div aria-hidden="true" className="royal-ambient-glow pointer-events-none absolute inset-0" />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p
            style={isFull ? { color: activeSeason.palette.textHighlightHex } : undefined}
            className="text-sm font-medium text-blue-300/90"
          >
            Unified Journey Dossier & Concierge
          </p>
          <h2
            className="mt-3 font-display font-medium tracking-tight text-white"
            style={{ fontSize: 'clamp(2rem, 3.6vw, 3.25rem)', textWrap: 'balance' }}
          >
            Finalize Your Sri Lankan Journey
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-300">
            Review your custom route or signature package, attached airport transfer, and booked
            field activities. Submit your dossier for concierge confirmation within 24 hours.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left column: Unified Live Dossier */}
          <div className="space-y-6 lg:col-span-5">
            <div className="glass-panel rounded-3xl p-6 sm:p-8">
              <p className="text-xs font-medium text-blue-200/90">
                Unified Journey Dossier
              </p>
              <h3 className="mt-2 font-display text-2xl font-medium text-white">
                {selectedPackage ? selectedPackage.name : 'Custom Island Circuit'}
              </h3>

              <div className="mt-5 space-y-3 border-t border-white/10 pt-5 text-sm">
                <div className="flex items-center justify-between text-slate-300">
                  <span>Itinerary Format</span>
                  <span className="font-mono tabular-nums text-white">
                    {selectedPackage
                      ? selectedPackage.duration
                      : `${totalCustomNights} Nights · ${customStops.length} Stops`}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span>Travelers</span>
                  <span className="font-mono tabular-nums text-white">
                    {guests} {guests === 1 ? 'Guest' : 'Guests'}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-4 text-slate-300">
                  <span className="shrink-0">Destinations</span>
                  <span className="text-right text-white">
                    {selectedDestinationNames.length > 0
                      ? selectedDestinationNames.join(' · ')
                      : 'Flexible across Ceylon'}
                  </span>
                </div>
                {!isCustomTour ? (
                  <div className="flex items-center justify-between text-slate-300">
                    <span>Base Journey</span>
                    <span className="font-mono tabular-nums text-white">
                      {formatCurrency(baseTourTotal)}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-slate-300">
                    <span>Base Journey</span>
                    <span className="font-medium text-blue-200">
                      Custom Quote on Request
                    </span>
                  </div>
                )}
              </div>

              {isCustomTour && customStops.length > 0 && (
                <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.025] p-4 text-xs">
                  <p className="font-medium text-blue-200">
                    Custom Route & Planned Activities
                  </p>
                  <ul className="mt-2.5 space-y-2">
                    {customStops.map((stop, idx) => {
                      const plan = formatStopActivitiesSummary(stop);
                      return (
                        <li
                          key={stop.id}
                          className="border-b border-white/8 pb-2 last:border-b-0 last:pb-0"
                        >
                          <div className="flex items-center justify-between gap-2 text-white">
                            <span className="font-medium">
                              {idx + 1}. {stop.name}
                            </span>
                            <span className="font-mono text-[11px] text-blue-200 shrink-0">
                              {stop.nights} {stop.nights === 1 ? 'Night' : 'Nights'}
                            </span>
                          </div>
                          {plan && (
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {plan}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {/* Attached Transfer */}
              {reservedTransfer && (
                <div className="mt-5 rounded-2xl border border-blue-400/25 bg-blue-950/35 p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-medium text-blue-200">
                      <Car className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Airport / Taxi Transfer</span>
                    </span>
                    <button
                      type="button"
                      onClick={onClearTransfer}
                      aria-label="Remove transfer"
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="mt-1.5 text-slate-200">
                    {reservedTransfer.pickupLabel} → {reservedTransfer.dropoffLabel} (
                    {reservedTransfer.distanceKm} km)
                  </p>
                  <div className="mt-1 flex items-center justify-between text-slate-400">
                    <span>
                      {reservedTransfer.vehicleName} · {reservedTransfer.pickupDate}
                    </span>
                    <span className="font-mono tabular-nums text-white">
                      {formatCurrency(reservedTransfer.totalUsd)}
                    </span>
                  </div>
                </div>
              )}

              {/* Attached City Tours */}
              {bookedCityTours.length > 0 && (
                <div className="mt-4 rounded-2xl border border-blue-400/25 bg-blue-950/35 p-4 text-xs">
                  <p className="inline-flex items-center gap-1.5 font-medium text-blue-200">
                    <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reserved City Tours ({bookedCityTours.length})</span>
                  </p>
                  <ul className="mt-2 space-y-2">
                    {bookedCityTours.map((cityTour) => (
                      <li
                        key={cityTour.cityTourId}
                        className="flex items-start justify-between gap-2 text-slate-200"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-white">
                            {cityTour.title}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {cityTour.city} · {cityTour.date} · {cityTour.startTime} ·{' '}
                            {cityTour.guests}{' '}
                            {cityTour.guests === 1 ? 'guest' : 'guests'}
                            {cityTour.isPrivateVehicle ? ' · Chauffeur Sedan' : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono tabular-nums text-white">
                            {formatCurrency(cityTour.totalUsd)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemoveCityTour(cityTour.cityTourId)}
                            aria-label={`Remove ${cityTour.title}`}
                            className="text-slate-400 hover:text-white cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Attached Activities */}
              {bookedActivities.length > 0 && (
                <div className="mt-4 rounded-2xl border border-blue-400/25 bg-blue-950/35 p-4 text-xs">
                  <p className="inline-flex items-center gap-1.5 font-medium text-blue-200">
                    <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reserved Experiences ({bookedActivities.length})</span>
                  </p>
                  <ul className="mt-2 space-y-2">
                    {bookedActivities.map((act) => (
                      <li
                        key={act.activityId}
                        className="flex items-start justify-between gap-2 text-slate-200"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-white">{act.title}</p>
                          <p className="text-[11px] text-slate-400">
                            {act.date} · {act.timeSlot} · {act.guests} guests
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono tabular-nums text-white">
                            {formatCurrency(act.totalUsd)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemoveActivity(act.activityId)}
                            aria-label={`Remove ${act.title}`}
                            className="text-slate-400 hover:text-white cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {appliedPromoCode && (
                <div className="mt-4 rounded-2xl border border-emerald-400/25 bg-emerald-950/25 px-4 py-3 text-xs">
                  <p className="font-mono text-[11px] font-semibold text-emerald-300">
                    Offer Code Applied: {appliedPromoCode}
                  </p>
                </div>
              )}

              {isCustomTour ? (
                <div className="mt-6 border-t border-white/10 pt-5">
                  <div className="rounded-2xl border border-blue-400/30 bg-blue-950/35 p-4 text-xs leading-relaxed">
                    <p className="font-semibold text-blue-200">
                      Custom Tour Quotation — No Automatic Pricing
                    </p>
                    <p className="mt-1.5 text-slate-300">
                      We do not show automatic prices for custom tours. Book online, message us on
                      WhatsApp, or email us and our agent will contact you as soon as possible with
                      your tailored quote.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mt-6 border-t border-white/10 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-slate-400">
                      Combined Estimated Total
                    </span>
                    <div className="flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.03] p-0.5">
                      {(['USD', 'LKR', 'EUR', 'GBP', 'AUD'] as SupportedCurrency[]).map(
                        (code) => (
                          <button
                            key={code}
                            type="button"
                            onClick={() => setCurrency(code)}
                            className={`rounded-md px-2 py-1 font-mono text-[10px] font-medium transition-colors cursor-pointer ${
                              currency === code
                                ? 'bg-blue-600 text-white'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            {code}
                          </button>
                        ),
                      )}
                    </div>
                  </div>

                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="font-mono text-xs tabular-nums text-blue-200/90">
                      {currency !== 'USD' ? `Base: ${formatCurrency(grandTotal)} USD` : 'Live FX ready'}
                    </span>
                    <span className="font-mono text-2xl font-medium tabular-nums text-white">
                      {formatMoney(grandTotal)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Direct Colombo & Galle Studios + WhatsApp & Email Desk */}
            <div className="glass-surface rounded-3xl p-6 sm:p-8">
              <p className="text-xs font-medium text-blue-200/90">
                Direct Concierge Desk
              </p>
              <div className="mt-4 space-y-4 text-sm text-slate-300">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-300" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-white">Colombo & Galle Fort</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {siteContent.officeAddress}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 shrink-0 text-blue-300" aria-hidden="true" />
                  <a
                    href={emailDispatchUrl}
                    className="transition-colors hover:text-white"
                  >
                    {siteContent.conciergeEmail}
                  </a>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 shrink-0 text-blue-300" aria-hidden="true" />
                  <span className="font-mono text-xs tabular-nums text-slate-200">
                    {siteContent.conciergePhone}
                  </span>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-2.5 border-t border-white/10 pt-5 sm:grid-cols-2">
                <a
                  href={whatsappDispatchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-2 text-xs font-medium text-emerald-100 transition-colors hover:bg-emerald-500/25 whitespace-nowrap"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                  <span>WhatsApp Concierge</span>
                </a>
                <a
                  href={emailDispatchUrl}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-blue-400/35 bg-blue-600/20 px-4 py-2 text-xs font-medium text-blue-100 transition-colors hover:bg-blue-600/35 whitespace-nowrap"
                >
                  <Mail className="h-4 w-4 text-blue-300" aria-hidden="true" />
                  <span>Email Concierge</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right column: Booking Submission Form */}
          <div className="glass-panel rounded-3xl p-6 sm:p-8 lg:col-span-7">
            {submittedRef ? (
              <div className="py-6">
                <div className="flex items-center gap-3 text-blue-300">
                  <CheckCircle2 className="h-7 w-7 shrink-0" aria-hidden="true" />
                  <span className="font-mono text-sm tabular-nums">
                    Dossier {submittedRef} Confirmed
                  </span>
                </div>
                <h3 className="mt-4 font-display text-3xl font-medium text-white">
                  Thank you, {fullName.trim()}.
                </h3>
                <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-300">
                  Your Sri Lankan journey dossier has been registered for{' '}
                  <span className="text-white">
                    {guests} {guests === 1 ? 'guest' : 'guests'}
                  </span>
                  . A complete flight, villa, transfer, and excursion plan will arrive at{' '}
                  <span className="text-white">{email.trim()}</span>.
                </p>

                <div className="mt-6 space-y-2 rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-sm text-slate-300">
                  <p className="font-medium text-white">
                    {selectedPackage ? selectedPackage.name : 'Custom Island Circuit'}
                  </p>
                  <p className="text-xs text-slate-400">
                    Destinations:{' '}
                    {selectedDestinationNames.length > 0
                      ? selectedDestinationNames.join(', ')
                      : 'Curated by advisor'}
                  </p>
                  {isCustomTour && customStopsSummaryLines.length > 0 && (
                    <ul className="mt-2 space-y-1 border-t border-white/10 pt-2 text-xs text-slate-300">
                      {customStopsSummaryLines.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  )}
                  {reservedTransfer && (
                    <p className="text-xs text-blue-200">
                      Transfer: {reservedTransfer.pickupLabel} → {reservedTransfer.dropoffLabel} (
                      {reservedTransfer.vehicleName})
                    </p>
                  )}
                  {bookedCityTours.length > 0 && (
                    <p className="text-xs text-blue-200">
                      City Tours: {bookedCityTours.map((c) => c.title).join(', ')}
                    </p>
                  )}
                  {bookedActivities.length > 0 && (
                    <p className="text-xs text-blue-200">
                      Activities: {bookedActivities.map((a) => a.title).join(', ')}
                    </p>
                  )}
                  {isCustomTour ? (
                    <p className="pt-1 text-xs font-medium text-blue-200">
                      Pricing: Custom Quote — Our travel agent will contact you as soon as possible
                      via WhatsApp or Email.
                    </p>
                  ) : (
                    <p className="pt-1 font-mono text-sm tabular-nums text-white">
                      Combined Estimate: {formatCurrency(grandTotal)}
                    </p>
                  )}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      downloadBookingPdf({
                        referenceCode: submittedRef,
                        status: 'pending',
                        customerName: fullName.trim(),
                        customerEmail: email.trim(),
                        customerPhone: phone.trim(),
                        packageName: selectedPackage
                          ? selectedPackage.name
                          : 'Custom Island Circuit',
                        guests,
                        destinations: selectedDestinationNames,
                        customStops: isCustomTour
                          ? customStops.map((s) => ({
                              name: s.name,
                              address: s.address,
                              nights: s.nights,
                              activities: formatStopActivitiesSummary(s) || undefined,
                            }))
                          : undefined,
                        isCustomQuote: isCustomTour,
                        transferSummary: reservedTransfer
                          ? `${reservedTransfer.pickupLabel} -> ${reservedTransfer.dropoffLabel} (${reservedTransfer.vehicleName})`
                          : undefined,
                        transferKm: reservedTransfer?.distanceKm,
                        transferUsd: reservedTransfer?.totalUsd,
                        cityToursSummary: cityToursLine || undefined,
                        activitiesSummary: activitiesLine || undefined,
                        totalUsd: isCustomTour ? 0 : grandTotal,
                        formattedLocalTotal: isCustomTour
                          ? undefined
                          : formatMoney(grandTotal),
                        currencyCode: currency,
                        notes: [
                          `Confirmation Channel: ${preferredChannel}`,
                          appliedPromoCode ? `Offer Code: ${appliedPromoCode}` : '',
                          notes.trim(),
                        ]
                          .filter(Boolean)
                          .join(' | '),
                        conciergeEmail: siteContent.conciergeEmail,
                        conciergePhone: siteContent.conciergePhone,
                        conciergeWhatsapp: siteContent.conciergeWhatsapp,
                        officeAddress: siteContent.officeAddress,
                        audience: 'customer',
                      })
                    }
                    style={
                      isFull ? { backgroundColor: activeSeason.palette.accentHex } : undefined
                    }
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-[0_6px_22px_rgba(37,99,235,0.4)] transition-all hover:brightness-110 cursor-pointer"
                  >
                    <FileDown className="h-4 w-4" aria-hidden="true" />
                    <span>Download Booking PDF</span>
                  </button>
                  <a
                    href={whatsappDispatchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-600/25 px-5 py-2.5 text-sm font-medium text-emerald-100 transition-colors hover:bg-emerald-600/35"
                  >
                    <MessageCircle className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                    <span>Send Booking via WhatsApp</span>
                  </a>
                  <a
                    href={emailDispatchUrl}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-blue-400/40 bg-blue-600/25 px-5 py-2.5 text-sm font-medium text-blue-100 transition-colors hover:bg-blue-600/35"
                  >
                    <Mail className="h-4 w-4 text-blue-300" aria-hidden="true" />
                    <span>Send Copy via Email</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setSubmittedRef(null)}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/10 cursor-pointer"
                  >
                    Modify Booking
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-6">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="booking-name"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Full Name
                    </label>
                    <input
                      id="booking-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Amaya Perera"
                      className="mt-2 w-full rounded-xl border border-white/15 bg-[#040B1A]/75 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="booking-email"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Email Address
                    </label>
                    <input
                      id="booking-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="amaya@domain.com"
                      className="mt-2 w-full rounded-xl border border-white/15 bg-[#040B1A]/75 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="booking-phone"
                      className="block text-xs font-medium text-slate-300"
                    >
                      WhatsApp / Phone (Optional)
                    </label>
                    <input
                      id="booking-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+94 77 123 4567"
                      className="mt-2 w-full rounded-xl border border-white/15 bg-[#040B1A]/75 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-slate-300">
                      Number of Guests
                    </span>
                    <div className="mt-2 flex h-[46px] items-center justify-between rounded-xl border border-white/15 bg-[#040B1A]/75 px-3">
                      <button
                        type="button"
                        onClick={() => setGuests((g) => Math.max(1, g - 1))}
                        aria-label="Decrease guests"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="font-mono text-sm font-medium tabular-nums text-white">
                        {guests} {guests === 1 ? 'Guest' : 'Guests'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setGuests((g) => Math.min(12, g + 1))}
                        aria-label="Increase guests"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="booking-package"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Tour Mode
                  </label>
                  <select
                    id="booking-package"
                    value={selectedPackageId}
                    onChange={(e) => onChangePackageId(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-white/15 bg-[#06122B] px-4 py-3 text-sm text-white focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  >
                    <option value="custom">Custom Tour Builder Circuit</option>
                    {packages.map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.name} ({pkg.duration})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Destination Search, Curated Picks, Nights & Activities per Stop */}
                {isCustomTour ? (
                  <div className="space-y-4 rounded-2xl border border-white/12 bg-white/[0.025] p-4 sm:p-5">
                    <DestinationSearchControl
                      hasMapsKey={hasMapsKey}
                      inputId="booking-destination-search"
                      label="Search & Select Destination or Google Location"
                      onAddGoogleStop={handleAddGoogleStop}
                      onSelectCuratedDestination={(dest) => {
                        if (!customStops.some((s) => s.id === dest.id)) {
                          onToggleDestination(dest.id);
                        }
                      }}
                    />

                    <div>
                      <span className="block text-xs font-medium text-slate-300">
                        Quick-Select Sri Lanka Destinations
                      </span>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {destinations.map((dest) => {
                          const active = customTourState.stopIds.includes(dest.id);
                          return (
                            <button
                              key={dest.id}
                              type="button"
                              onClick={() => onToggleDestination(dest.id)}
                              aria-pressed={active}
                              className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                                active
                                  ? 'border-blue-400/50 bg-blue-600/30 text-white'
                                  : 'border-white/12 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white'
                              }`}
                            >
                              {dest.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {onChangeCustomTourState && (
                      <div className="border-t border-white/10 pt-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-blue-200">
                            Selected Destinations — Nights & Planned Activities
                          </span>
                          <span className="font-mono text-[11px] tabular-nums text-slate-300">
                            {customStops.length} {customStops.length === 1 ? 'Stop' : 'Stops'} ·{' '}
                            {totalCustomNights} {totalCustomNights === 1 ? 'Night' : 'Nights'}
                          </span>
                        </div>
                        <CustomStopsPlannerList
                          compact
                          stops={customStops}
                          catalog={catalog}
                          onChangeStops={(nextStops) =>
                            onChangeCustomTourState(
                              syncTourStateWithStops(resolvedCustomState, nextStops),
                            )
                          }
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <span className="block text-xs font-medium text-slate-300">
                      Destinations in Dossier
                    </span>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {destinations.map((dest) => {
                        const active = customTourState.stopIds.includes(dest.id);
                        return (
                          <button
                            key={dest.id}
                            type="button"
                            onClick={() => onToggleDestination(dest.id)}
                            aria-pressed={active}
                            className={`min-h-[38px] rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                              active
                                ? 'border-blue-400/50 bg-blue-600/30 text-white'
                                : 'border-white/12 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white'
                            }`}
                          >
                            {dest.name}
                          </button>
                        );
                      })}
                      {customGoogleStops.map((gStop) => (
                        <span
                          key={gStop.id}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-400/45 bg-emerald-600/20 px-3 py-1.5 text-xs font-medium text-emerald-100 whitespace-nowrap shrink-0"
                        >
                          <MapPin className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                          <span>
                            {gStop.name} ({gStop.nights}N)
                          </span>
                          {onChangeCustomTourState && (
                            <button
                              type="button"
                              onClick={() =>
                                onChangeCustomTourState(
                                  syncTourStateWithStops(
                                    resolvedCustomState,
                                    customStops.filter((s) => s.id !== gStop.id),
                                  ),
                                )
                              }
                              aria-label={`Remove ${gStop.name}`}
                              className="ml-0.5 text-emerald-200/80 hover:text-white cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Preferred Confirmation Channel */}
                <div>
                  <span className="block text-xs font-medium text-slate-300">
                    Confirmation & Dispatch Option
                  </span>
                  <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {(
                      [
                        { id: 'Online & WhatsApp', label: 'Online + WhatsApp' },
                        { id: 'Online & Email', label: 'Online + Email' },
                        { id: 'WhatsApp & Email', label: 'Both WhatsApp & Email' },
                      ] as const
                    ).map((opt) => {
                      const active = preferredChannel === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPreferredChannel(opt.id)}
                          aria-pressed={active}
                          className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'border-blue-400/55 bg-blue-600/30 text-white'
                              : 'border-white/12 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="booking-notes"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Private Requests & Pace Notes
                  </label>
                  <textarea
                    id="booking-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Seaplane preferences, dietary notes, surf skill level, or celebration milestones..."
                    className="mt-2 w-full rounded-xl border border-white/15 bg-[#040B1A]/75 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>

                {errorMsg && (
                  <p
                    role="alert"
                    className="rounded-xl border border-red-400/30 bg-red-950/40 px-4 py-2.5 text-xs font-medium text-red-200"
                  >
                    {errorMsg}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={whatsappDispatchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-2 text-xs font-medium text-emerald-100 transition-colors hover:bg-emerald-500/25 whitespace-nowrap"
                    >
                      <MessageCircle className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                      <span>Book on WhatsApp</span>
                    </a>
                    <a
                      href={emailDispatchUrl}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white whitespace-nowrap"
                    >
                      <Mail className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
                      <span>Book via Email</span>
                    </a>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    style={
                      isFull ? { backgroundColor: activeSeason.palette.accentHex } : undefined
                    }
                    className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-blue-600 px-7 py-3 text-sm font-medium text-white shadow-[0_8px_28px_rgba(37,99,235,0.45)] transition-all duration-150 hover:brightness-110 active:scale-[0.99] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
                  >
                    {submitting ? 'Confirming Booking...' : 'Confirm Online Booking'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
