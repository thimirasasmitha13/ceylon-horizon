import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Ban,
  Calculator,
  Check,
  CheckCircle2,
  Clock,
  Database,
  ExternalLink,
  FileDown,
  Mail,
  MessageSquare,
  Play,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { CatalogConfig } from '../../config/catalogConfig';
import { useAuth } from '../../context/AuthContext';
import { useCatalog } from '../../context/CatalogContext';
import {
  SupportedCurrency,
  useCurrency,
} from '../../context/CurrencyContext';
import {
  AdminOperationalSettings,
  BookingRecord,
  BookingStatus,
  CustomerRecord,
  deleteBookingAdmin,
  deleteCustomerAdmin,
  sanitizeId,
  saveCustomerAdmin,
  savePricingSiteConfig,
  seedDefaultCatalogToFirestore,
  updateBookingAdmin,
} from '../../services/firestoreService';
import {
  buildMailtoUrl,
  buildWhatsappUrl,
} from '../../utils/conciergeLinks';
import { downloadBookingPdf } from '../../utils/bookingPdf';
import { resolveActiveOccasionTheme } from '../../config/specialOccasions';
import { calculateCustomTourCost } from '../../utils/pricingEngine';

const BOOKING_STATUS_META: Record<
  BookingStatus,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    cardClass: string;
    accentText: string;
  }
> = {
  pending: {
    label: 'Pending Review',
    shortLabel: 'Pending',
    badgeClass: 'border-amber-400/35 bg-amber-500/15 text-amber-200',
    cardClass: 'border-amber-400/25 bg-amber-950/20 hover:border-amber-400/50',
    accentText: 'text-amber-300',
  },
  confirmed: {
    label: 'Confirmed / Accepted',
    shortLabel: 'Accepted',
    badgeClass: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
    cardClass: 'border-emerald-400/25 bg-emerald-950/20 hover:border-emerald-400/50',
    accentText: 'text-emerald-300',
  },
  in_progress: {
    label: 'In Progress',
    shortLabel: 'In Progress',
    badgeClass: 'border-blue-400/35 bg-blue-500/20 text-blue-200',
    cardClass: 'border-blue-400/25 bg-blue-950/25 hover:border-blue-400/50',
    accentText: 'text-blue-300',
  },
  completed: {
    label: 'Completed',
    shortLabel: 'Completed',
    badgeClass: 'border-cyan-400/35 bg-cyan-500/15 text-cyan-200',
    cardClass: 'border-cyan-400/25 bg-cyan-950/20 hover:border-cyan-400/50',
    accentText: 'text-cyan-300',
  },
  cancelled: {
    label: 'Cancelled',
    shortLabel: 'Cancelled',
    badgeClass: 'border-red-400/35 bg-red-500/15 text-red-200',
    cardClass: 'border-red-400/25 bg-red-950/20 hover:border-red-400/50',
    accentText: 'text-red-300',
  },
};

function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const meta = BOOKING_STATUS_META[status] ?? BOOKING_STATUS_META.pending;
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${meta.badgeClass}`}
    >
      {meta.shortLabel}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Overview Module (Overall View + Instant Booking Triage)
// ---------------------------------------------------------------------------
export function AdminOverviewModule({
  bookings,
  customers,
  fleetCount,
  packagesCount,
  cityToursCount = 0,
  activitiesCount,
  destinationsCount,
  onNavigate,
  onInspectBooking,
  onQuickUpdateStatus,
  onReload,
  onStatus,
}: {
  bookings: BookingRecord[];
  customers: CustomerRecord[];
  fleetCount: number;
  packagesCount: number;
  cityToursCount?: number;
  activitiesCount: number;
  destinationsCount: number;
  onNavigate: (module: string) => void;
  onInspectBooking?: (
    bookingId: string | null,
    filter?: 'all' | BookingStatus,
  ) => void;
  onQuickUpdateStatus?: (
    booking: BookingRecord,
    nextStatus: BookingStatus,
  ) => Promise<void>;
  onReload: () => Promise<void>;
  onStatus: (msg: string) => void;
}) {
  const { catalogSource, siteContent, customThemesMap, refreshCatalog } = useCatalog();
  const { formatMoney, rates, rateSource } = useCurrency();
  const activeSeason = resolveActiveOccasionTheme({
    activeOccasionId: siteContent.activeOccasionId || siteContent.seasonalMode,
    customThemesMap,
  });
  const [seeding, setSeeding] = useState(false);
  const [mutatingId, setMutatingId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const byStatus: Record<BookingStatus, { count: number; usd: number }> = {
      pending: { count: 0, usd: 0 },
      confirmed: { count: 0, usd: 0 },
      in_progress: { count: 0, usd: 0 },
      completed: { count: 0, usd: 0 },
      cancelled: { count: 0, usd: 0 },
    };

    let totalGuests = 0;
    let transfersAttached = 0;
    let cityToursAttached = 0;
    let activitiesAttached = 0;
    const destinationCounts: Record<string, number> = {};

    for (const b of bookings) {
      const st = byStatus[b.status] ? b.status : 'pending';
      byStatus[st].count += 1;
      byStatus[st].usd += b.totalUsd || 0;
      if (b.status !== 'cancelled') {
        totalGuests += Number(b.guests) || 0;
      }
      if (b.transferSummary || (b.transferKm ?? 0) > 0) transfersAttached += 1;
      if (b.cityToursSummary) cityToursAttached += 1;
      if (b.activitiesSummary) activitiesAttached += 1;
      for (const dest of b.destinations || []) {
        const key = dest.trim();
        if (key) {
          destinationCounts[key] = (destinationCounts[key] || 0) + 1;
        }
      }
    }

    const confirmedRevenueUsd =
      byStatus.confirmed.usd + byStatus.in_progress.usd + byStatus.completed.usd;
    const confirmedBookingsCount =
      byStatus.confirmed.count +
      byStatus.in_progress.count +
      byStatus.completed.count;
    const activePipelineUsd = confirmedRevenueUsd + byStatus.pending.usd;
    const topDestinations = Object.entries(destinationCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return {
      byStatus,
      confirmedRevenueUsd,
      confirmedBookingsCount,
      activePipelineUsd,
      totalGuests,
      transfersAttached,
      cityToursAttached,
      activitiesAttached,
      topDestinations,
    };
  }, [bookings]);

  const handleSeedCloud = async () => {
    setSeeding(true);
    try {
      await seedDefaultCatalogToFirestore();
      await refreshCatalog();
      await onReload();
      onStatus(
        'Published all Sri Lanka fleet, tours, activities, and destinations to Firestore.',
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleQuickAction = async (
    booking: BookingRecord,
    nextStatus: BookingStatus,
  ) => {
    setMutatingId(booking.id);
    try {
      if (onQuickUpdateStatus) {
        await onQuickUpdateStatus(booking, nextStatus);
      } else {
        await updateBookingAdmin(booking.id, { status: nextStatus });
        await onReload();
        onStatus(
          `Booking ${booking.referenceCode} marked as ${BOOKING_STATUS_META[nextStatus].shortLabel}.`,
        );
      }
    } finally {
      setMutatingId(null);
    }
  };

  const openBookingsWith = (
    bookingId: string | null,
    filter: 'all' | BookingStatus = 'all',
  ) => {
    if (onInspectBooking) {
      onInspectBooking(bookingId, filter);
    } else {
      onNavigate('bookings');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-medium text-white">
            Executive Command Overview
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Complete bird’s-eye view of reservations, revenue pipeline, service demand, and live catalog health.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => openBookingsWith(null, 'pending')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/15 px-3.5 py-2 text-xs font-medium text-amber-100 hover:bg-amber-500/25 whitespace-nowrap cursor-pointer"
          >
            <Clock className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            <span>Pending Queue ({stats.byStatus.pending.count})</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSeedCloud()}
            disabled={seeding}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-blue-400/35 bg-blue-600/20 px-4 py-2 text-xs font-medium text-blue-100 hover:bg-blue-600/35 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Database className="h-4 w-4 text-blue-300" aria-hidden="true" />
            <span>
              {seeding
                ? 'Syncing Catalog...'
                : catalogSource === 'firestore'
                  ? 'Re-Sync Starter Defaults'
                  : 'Initialize Cloud Database'}
            </span>
          </button>
        </div>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-panel rounded-2xl p-5">
          <p className="text-xs text-slate-400">Confirmed & Active Revenue</p>
          <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-white">
            ${stats.confirmedRevenueUsd.toLocaleString()}
          </p>
          <p className="mt-1 font-mono text-xs tabular-nums text-emerald-300">
            {formatMoney(stats.confirmedRevenueUsd, 'LKR')} ·{' '}
            {stats.confirmedBookingsCount} accepted
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <p className="text-xs text-slate-400">Pending Approval Value</p>
          <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-amber-200">
            ${stats.byStatus.pending.usd.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-300">
            {stats.byStatus.pending.count} awaiting accept / cancel
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <p className="text-xs text-slate-400">Total Dossiers & Travelers</p>
          <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-white">
            {bookings.length}{' '}
            <span className="text-sm font-normal text-slate-400">
              / {stats.totalGuests} guests
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-300">
            {customers.length} CRM traveler profiles · Active pipeline $
            {stats.activePipelineUsd.toLocaleString()}
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <p className="text-xs text-slate-400">Live FX Reference (1 USD)</p>
          <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-white">
            LKR {rates.LKR?.toFixed(2)}
          </p>
          <p className="mt-1 font-mono text-xs tabular-nums text-blue-200">
            EUR {rates.EUR?.toFixed(2)} · GBP {rates.GBP?.toFixed(2)} ({rateSource})
          </p>
        </div>
      </div>

      {/* Interactive Status Breakdown Strip */}
      <div className="glass-panel rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Booking Pipeline by Status
            </h3>
            <p className="text-xs text-slate-400">
              Click any status stage to open and manage matching bookings.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openBookingsWith(null, 'all')}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-300 hover:text-white cursor-pointer"
          >
            <span>Manage All ({bookings.length})</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {(
            [
              'pending',
              'confirmed',
              'in_progress',
              'completed',
              'cancelled',
            ] as BookingStatus[]
          ).map((statusKey) => {
            const meta = BOOKING_STATUS_META[statusKey];
            const bucket = stats.byStatus[statusKey];
            return (
              <button
                key={statusKey}
                type="button"
                onClick={() => openBookingsWith(null, statusKey)}
                className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${meta.cardClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-medium ${meta.accentText}`}>
                    {meta.shortLabel}
                  </span>
                  <span className="font-mono text-lg font-semibold tabular-nums text-white">
                    {bucket.count}
                  </span>
                </div>
                <p className="mt-1.5 font-mono text-xs tabular-nums text-slate-300">
                  ${bucket.usd.toLocaleString()}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Actionable Recent Bookings + Service Mix / Shortcuts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="glass-panel rounded-2xl p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <h3 className="font-display text-2xl font-medium text-white">
                Recent Bookings & Quick Triage
              </h3>
              <p className="text-xs text-slate-400">
                Accept or cancel pending inquiries directly, or inspect any dossier.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openBookingsWith(null, 'all')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-300 hover:text-white cursor-pointer"
            >
              <span>Open All</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {bookings.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No traveler booking dossiers saved yet. Submit an online booking on the public site to
              review, accept, or cancel it here.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-slate-400">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Ref & Guest</th>
                    <th className="py-2 pr-3 font-medium">Itinerary</th>
                    <th className="py-2 pr-3 font-medium text-right">Estimate</th>
                    <th className="py-2 pr-3 font-medium text-center">Status</th>
                    <th className="py-2 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {bookings.slice(0, 8).map((b) => {
                    const busy = mutatingId === b.id;
                    return (
                      <tr key={b.id} className="hover:bg-white/[0.03]">
                        <td className="py-3 pr-3">
                          <button
                            type="button"
                            onClick={() => openBookingsWith(b.id, 'all')}
                            className="text-left cursor-pointer group"
                          >
                            <p className="font-mono text-[11px] tabular-nums text-blue-300 group-hover:underline">
                              {b.referenceCode}
                            </p>
                            <p className="font-medium text-white">
                              {b.customerName}
                            </p>
                          </button>
                        </td>
                        <td className="py-3 pr-3 text-slate-300">
                          <p className="max-w-[170px] truncate text-white/90">
                            {b.packageName}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {b.guests} {b.guests === 1 ? 'guest' : 'guests'}
                            {b.travelWindow &&
                            b.travelWindow !== 'Flexible' &&
                            b.travelWindow !== 'Flexible / Upon Request'
                              ? ` · ${b.travelWindow}`
                              : ''}
                          </p>
                        </td>
                        <td className="py-3 pr-3 text-right font-mono tabular-nums text-white whitespace-nowrap">
                          {b.totalUsd > 0 ? (
                            `$${b.totalUsd.toLocaleString()}`
                          ) : (
                            <span className="text-[11px] font-sans text-amber-200">
                              Custom Quote
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-3 text-center">
                          <BookingStatusBadge status={b.status} />
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {b.status === 'pending' && (
                              <button
                                type="button"
                                disabled={busy}
                                title="Accept Booking"
                                onClick={() =>
                                  void handleQuickAction(b, 'confirmed')
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/20 px-2.5 py-1 text-[11px] font-medium text-emerald-100 hover:bg-emerald-500/35 disabled:opacity-50 cursor-pointer"
                              >
                                <Check className="h-3 w-3" aria-hidden="true" />
                                <span>Accept</span>
                              </button>
                            )}
                            {(b.status === 'pending' ||
                              b.status === 'confirmed') && (
                              <button
                                type="button"
                                disabled={busy}
                                title="Cancel Booking"
                                onClick={() =>
                                  void handleQuickAction(b, 'cancelled')
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-red-400/30 bg-red-950/35 px-2 py-1 text-[11px] font-medium text-red-200 hover:bg-red-950/60 disabled:opacity-50 cursor-pointer"
                              >
                                <Ban className="h-3 w-3" aria-hidden="true" />
                                <span>Cancel</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openBookingsWith(b.id, 'all')}
                              className="inline-flex items-center rounded-lg border border-white/15 bg-white/[0.04] px-2 py-1 text-[11px] text-slate-200 hover:bg-white/10 cursor-pointer"
                            >
                              Open
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Column: Service Mix, Destinations & Shortcuts */}
        <div className="space-y-6 lg:col-span-5">
          <div className="glass-surface rounded-2xl p-6">
            <h3 className="font-display text-2xl font-medium text-white">
              Service Mix & Island Coverage
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <p className="text-slate-400">Taxi / Transfers</p>
                <p className="mt-1 font-mono text-lg font-medium text-white">
                  {stats.transfersAttached}{' '}
                  <span className="text-xs font-normal text-slate-400">
                    booked ({fleetCount} fleet)
                  </span>
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <p className="text-slate-400">City Tours</p>
                <p className="mt-1 font-mono text-lg font-medium text-white">
                  {stats.cityToursAttached}{' '}
                  <span className="text-xs font-normal text-slate-400">
                    booked ({cityToursCount} active)
                  </span>
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <p className="text-slate-400">Signature & Custom Tours</p>
                <p className="mt-1 font-mono text-lg font-medium text-white">
                  {packagesCount}{' '}
                  <span className="text-xs font-normal text-slate-400">
                    editions live
                  </span>
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <p className="text-slate-400">Yala & Coast Activities</p>
                <p className="mt-1 font-mono text-lg font-medium text-white">
                  {stats.activitiesAttached}{' '}
                  <span className="text-xs font-normal text-slate-400">
                    booked ({activitiesCount} active)
                  </span>
                </p>
              </div>
            </div>

            <div className="mt-4 border-t border-white/10 pt-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">
                  Most Requested Destinations ({destinationsCount} published)
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('destinations')}
                  className="text-blue-300 hover:text-white cursor-pointer"
                >
                  Edit Regions
                </button>
              </div>
              {stats.topDestinations.length === 0 ? (
                <p className="mt-2 text-xs text-slate-400">
                  Destination demand stats will populate as travelers submit routes.
                </p>
              ) : (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {stats.topDestinations.map(([name, count]) => (
                    <span
                      key={name}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-blue-400/25 bg-blue-950/35 px-2.5 py-1 text-xs text-blue-100"
                    >
                      <span>{name}</span>
                      <span className="font-mono text-[11px] text-blue-300">
                        ×{count}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="glass-surface rounded-2xl p-6">
            <h3 className="font-display text-2xl font-medium text-white">
              Operational Shortcuts
            </h3>
            <div className="mt-4 space-y-2.5">
              {[
                {
                  id: 'taxi',
                  title: 'Edit Per-KM Taxi Tariffs',
                  sub: 'Update fleet rates & Google Maps KM preview',
                },
                {
                  id: 'tours',
                  title: 'Manage Tours & City Circuits',
                  sub: 'Signature packages & private city outings',
                },
                {
                  id: 'activities',
                  title: 'Update Yala & Coast Activities',
                  sub: 'Safari slots, surfing & whale charters',
                },
                {
                  id: 'pricing',
                  title: 'Tour Builder Pricing & Calculator',
                  sub: 'Daily logistics, villa tiers & FX quotes',
                },
                {
                  id: 'seasonal',
                  title: `Special Occasion Studio (${activeSeason.shortLabel})`,
                  sub: 'Vesak, Esala Perahera, Avurudu, Christmas, Diwali & custom themes',
                },
                {
                  id: 'content',
                  title: 'Change Website Logo & Copy',
                  sub: 'Upload a custom brand emblem, Hero & studio contact copy',
                },
                {
                  id: 'settings',
                  title: 'Security, Team & Notifications',
                  sub: 'Admin allowlist, WhatsApp & Email dispatch',
                },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-left transition-colors hover:border-blue-400/40 hover:bg-blue-950/35 cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-medium text-white">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">{item.sub}</p>
                  </div>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-blue-300"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Bookings Module + Accept/Cancel Triage + Notification Dispatch
// ---------------------------------------------------------------------------
export function AdminBookingsModule({
  bookings,
  settings,
  initialStatusFilter = 'all',
  initialBookingId = null,
  onReload,
  onStatus,
}: {
  bookings: BookingRecord[];
  settings: AdminOperationalSettings;
  initialStatusFilter?: 'all' | BookingStatus;
  initialBookingId?: string | null;
  onReload: () => Promise<void>;
  onStatus: (msg: string) => void;
}) {
  const { getIdToken } = useAuth();
  const { formatMoney } = useCurrency();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>(
    initialStatusFilter,
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    initialBookingId ?? bookings[0]?.id ?? null,
  );
  const [notesDraft, setNotesDraft] = useState<string>('');
  const [statusDraft, setStatusDraft] = useState<BookingStatus>('pending');
  const [totalDraftUsd, setTotalDraftUsd] = useState<number>(0);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [dispatchPreview, setDispatchPreview] = useState<{
    channel: string;
    formattedMessage: string;
    dispatchUrl: string;
  } | null>(null);

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  useEffect(() => {
    if (initialBookingId) {
      setSelectedId(initialBookingId);
    }
  }, [initialBookingId]);

  const statusCounts = useMemo(() => {
    const counts: Record<'all' | BookingStatus, number> = {
      all: bookings.length,
      pending: 0,
      confirmed: 0,
      in_progress: 0,
      completed: 0,
      cancelled: 0,
    };
    for (const b of bookings) {
      if (counts[b.status] !== undefined) {
        counts[b.status] += 1;
      }
    }
    return counts;
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.referenceCode.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.customerEmail.toLowerCase().includes(q) ||
        (b.customerPhone ?? '').toLowerCase().includes(q) ||
        b.packageName.toLowerCase().includes(q) ||
        b.destinations.join(' ').toLowerCase().includes(q)
      );
    });
  }, [bookings, search, statusFilter]);

  const selected = useMemo(
    () =>
      filtered.find((b) => b.id === selectedId) ??
      bookings.find((b) => b.id === selectedId) ??
      filtered[0] ??
      null,
    [bookings, filtered, selectedId],
  );

  useEffect(() => {
    if (selected) {
      setNotesDraft(selected.notes ?? '');
      setStatusDraft(selected.status);
      setTotalDraftUsd(selected.totalUsd ?? 0);
      setConfirmDeleteId(null);
      setDispatchPreview(null);
    }
  }, [selected?.id, selected?.status, selected?.notes, selected?.totalUsd]);

  const handleSelect = (b: BookingRecord) => {
    setSelectedId(b.id);
    setConfirmDeleteId(null);
    setDispatchPreview(null);
  };

  const applyStatusUpdate = async (
    target: BookingRecord,
    nextStatus: BookingStatus,
    includeDraftEdits = false,
  ) => {
    setSaving(true);
    try {
      await updateBookingAdmin(target.id, {
        status: nextStatus,
        notes: includeDraftEdits ? notesDraft : target.notes ?? '',
        totalUsd: includeDraftEdits ? totalDraftUsd : target.totalUsd,
      });
      setSelectedId(target.id);
      setStatusDraft(nextStatus);
      await onReload();
      const label = BOOKING_STATUS_META[nextStatus].shortLabel;
      onStatus(`Booking ${target.referenceCode} updated to ${label}.`);
    } finally {
      setSaving(false);
    }
  };

  const handlePromoteToCustomer = async (b: BookingRecord) => {
    setSaving(true);
    try {
      const custId = sanitizeId(`cust-${b.customerEmail.split('@')[0]}`);
      await saveCustomerAdmin({
        id: custId,
        fullName: b.customerName,
        email: b.customerEmail,
        phone: b.customerPhone ?? '',
        country: 'International',
        preferredCurrency: b.currencyCode || 'USD',
        vipTier: (totalDraftUsd || b.totalUsd) >= 7500 ? 'Sovereign' : 'Priority',
        bookingsCount: 1,
        lifetimeValueUsd: totalDraftUsd || b.totalUsd,
        notes: `Linked from dossier ${b.referenceCode}`,
      });
      await updateBookingAdmin(b.id, {
        status: statusDraft,
        notes: notesDraft,
        totalUsd: totalDraftUsd,
        customerId: custId,
      });
      await onReload();
      onStatus(`Synced "${b.customerName}" into Customers CRM.`);
    } finally {
      setSaving(false);
    }
  };

  const buildCustomerDispatchMessage = (b: BookingRecord) => {
    const statusText =
      b.status === 'confirmed'
        ? 'ACCEPTED & CONFIRMED'
        : b.status === 'cancelled'
          ? 'CANCELLED'
          : BOOKING_STATUS_META[b.status].label.toUpperCase();
    return [
      `Ayubowan ${b.customerName},`,
      `Your Ceylon Horizon booking (${b.referenceCode}) is now: ${statusText}.`,
      `Edition: ${b.packageName}`,
      b.travelWindow &&
      b.travelWindow !== 'Flexible' &&
      b.travelWindow !== 'Flexible / Upon Request'
        ? `Travel Window: ${b.travelWindow} · ${b.guests} guests`
        : `Party Size: ${b.guests} ${b.guests === 1 ? 'guest' : 'guests'}`,
      (totalDraftUsd || b.totalUsd) > 0
        ? `Agreed Total: $${(totalDraftUsd || b.totalUsd).toLocaleString()} USD (${formatMoney(totalDraftUsd || b.totalUsd, 'LKR')})`
        : 'Pricing: Custom Quote Under Concierge Review',
      notesDraft ? `Concierge Note: ${notesDraft}` : null,
      `Reply anytime if you would like adjustments.`,
    ]
      .filter(Boolean)
      .join('\n');
  };

  const handlePrepareNotification = async (channel: 'email' | 'whatsapp') => {
    if (!selected) return;
    const message = buildCustomerDispatchMessage(selected);
    const fallbackUrl =
      channel === 'whatsapp'
        ? buildWhatsappUrl(
            selected.customerPhone || settings.whatsappBusinessNumber,
            message,
          )
        : buildMailtoUrl(
            selected.customerEmail,
            `Ceylon Horizon Booking ${selected.referenceCode} — ${BOOKING_STATUS_META[selected.status].shortLabel}`,
            message,
          );

    try {
      const token = await getIdToken();
      if (token) {
        const res = await fetch('/api/notifications/preview', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            channel,
            referenceCode: selected.referenceCode,
            customerName: selected.customerName,
            recipient:
              channel === 'whatsapp'
                ? selected.customerPhone || settings.whatsappBusinessNumber
                : selected.customerEmail,
            summaryText: `${BOOKING_STATUS_META[selected.status].shortLabel} · ${selected.packageName} · ${selected.guests} guests · $${(totalDraftUsd || selected.totalUsd).toLocaleString()} USD`,
          }),
        });
        if (res.ok) {
          const json = (await res.json()) as {
            channel: string;
            formattedMessage: string;
            dispatchUrl: string;
          };
          setDispatchPreview(json);
          return;
        }
      }
    } catch {
      // Fall back to direct client concierge dispatch links cleanly
    }

    setDispatchPreview({
      channel,
      formattedMessage: message,
      dispatchUrl: fallbackUrl,
    });
  };

  const directEmailUrl = selected
    ? buildMailtoUrl(
        selected.customerEmail,
        `Ceylon Horizon Booking ${selected.referenceCode} (${BOOKING_STATUS_META[selected.status].shortLabel})`,
        buildCustomerDispatchMessage(selected),
      )
    : '#';

  const directWhatsappUrl = selected
    ? buildWhatsappUrl(
        selected.customerPhone || settings.whatsappBusinessNumber,
        buildCustomerDispatchMessage(selected),
      )
    : '#';

  const { siteContent } = useCatalog();

  const handleDownloadPdf = (b: BookingRecord, useEditedInspector = false) => {
    const resolvedTotalUsd = useEditedInspector
      ? totalDraftUsd || b.totalUsd
      : b.totalUsd;
    const resolvedStatus = useEditedInspector ? statusDraft : b.status;
    const resolvedNotes = useEditedInspector ? notesDraft : b.notes;
    const localCode = b.currencyCode || 'LKR';
    downloadBookingPdf({
      referenceCode: b.referenceCode,
      status: resolvedStatus,
      customerName: b.customerName,
      customerEmail: b.customerEmail,
      customerPhone: b.customerPhone,
      packageName: b.packageName,
      guests: b.guests,
      destinations: b.destinations,
      isCustomQuote: b.packageId === 'custom' && resolvedTotalUsd <= 0,
      transferSummary: b.transferSummary,
      transferKm: b.transferKm,
      transferUsd: b.transferUsd,
      cityToursSummary: b.cityToursSummary,
      activitiesSummary: b.activitiesSummary,
      totalUsd: resolvedTotalUsd,
      formattedLocalTotal: formatMoney(resolvedTotalUsd, localCode),
      currencyCode: localCode,
      notes: resolvedNotes,
      conciergeEmail: siteContent.conciergeEmail,
      conciergePhone: siteContent.conciergePhone,
      conciergeWhatsapp: settings.whatsappBusinessNumber || siteContent.conciergeWhatsapp,
      officeAddress: siteContent.officeAddress,
      audience: 'admin',
    });
    onStatus(`Downloaded PDF dossier for ${b.referenceCode}.`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-medium text-white">
            Bookings & Dossiers
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Accept or cancel incoming bookings, adjust concierge quotes, and notify guests via WhatsApp or Email.
          </p>
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ref, traveler, email, destination..."
            className="w-64 rounded-xl border border-white/15 bg-[#040B1A]/80 py-2 pr-3 pl-9 text-xs text-white focus:border-blue-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Clickable Status Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all', label: 'All Bookings' },
            { id: 'pending', label: 'Pending' },
            { id: 'confirmed', label: 'Accepted' },
            { id: 'in_progress', label: 'In Progress' },
            { id: 'completed', label: 'Completed' },
            { id: 'cancelled', label: 'Cancelled' },
          ] as Array<{ id: 'all' | BookingStatus; label: string }>
        ).map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'border-blue-400/50 bg-blue-600 text-white'
                  : 'border-white/12 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07] hover:text-white'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                  active ? 'bg-white/20 text-white' : 'bg-white/10 text-slate-300'
                }`}
              >
                {statusCounts[tab.id]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="glass-panel overflow-hidden rounded-2xl lg:col-span-7">
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-400">
              No matching booking records found for this filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 bg-white/[0.02] text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Ref & Guest</th>
                    <th className="px-4 py-3 font-medium">Itinerary</th>
                    <th className="px-4 py-3 font-medium text-right">Total</th>
                    <th className="px-4 py-3 font-medium text-center">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {filtered.map((b) => {
                    const isSelected = selected?.id === b.id;
                    return (
                      <tr
                        key={b.id}
                        onClick={() => handleSelect(b)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-900/35' : 'hover:bg-white/[0.03]'
                        }`}
                      >
                        <td className="px-4 py-3">
                          <p className="font-mono text-[11px] tabular-nums text-blue-200 whitespace-nowrap">
                            {b.referenceCode}
                          </p>
                          <p className="font-medium text-white">{b.customerName}</p>
                          <p className="text-[11px] text-slate-400">
                            {b.customerEmail}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-slate-300">
                          <p className="max-w-[170px] truncate text-white/90">
                            {b.packageName}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {b.guests} {b.guests === 1 ? 'guest' : 'guests'}
                            {b.travelWindow &&
                            b.travelWindow !== 'Flexible' &&
                            b.travelWindow !== 'Flexible / Upon Request'
                              ? ` · ${b.travelWindow}`
                              : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-white whitespace-nowrap">
                          {b.totalUsd > 0 ? (
                            `$${b.totalUsd.toLocaleString()}`
                          ) : (
                            <span className="text-[11px] font-sans text-amber-200">
                              Custom Quote
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center whitespace-nowrap">
                          <BookingStatusBadge status={b.status} />
                        </td>
                        <td
                          className="px-4 py-3 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {b.status === 'pending' && (
                              <button
                                type="button"
                                disabled={saving}
                                title="Accept Booking"
                                onClick={() =>
                                  void applyStatusUpdate(b, 'confirmed', false)
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/20 px-2 py-1 text-[11px] font-medium text-emerald-100 hover:bg-emerald-500/35 disabled:opacity-50 cursor-pointer"
                              >
                                <Check className="h-3 w-3" aria-hidden="true" />
                                <span>Accept</span>
                              </button>
                            )}
                            {(b.status === 'pending' ||
                              b.status === 'confirmed') && (
                              <button
                                type="button"
                                disabled={saving}
                                title="Cancel Booking"
                                onClick={() =>
                                  void applyStatusUpdate(b, 'cancelled', false)
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-red-400/30 bg-red-950/35 px-2 py-1 text-[11px] font-medium text-red-200 hover:bg-red-950/60 disabled:opacity-50 cursor-pointer"
                              >
                                <Ban className="h-3 w-3" aria-hidden="true" />
                                <span>Cancel</span>
                              </button>
                            )}
                            {b.status !== 'pending' &&
                              b.status !== 'confirmed' && (
                                <button
                                  type="button"
                                  onClick={() => handleSelect(b)}
                                  className="inline-flex items-center rounded-lg border border-white/15 bg-white/[0.04] px-2 py-1 text-[11px] text-slate-300 hover:bg-white/10 cursor-pointer"
                                >
                                  Inspect
                                </button>
                              )}
                            <button
                              type="button"
                              title="Download Booking PDF"
                              onClick={() => handleDownloadPdf(b, false)}
                              className="inline-flex items-center gap-1 rounded-lg border border-blue-400/30 bg-blue-600/15 px-2 py-1 text-[11px] font-medium text-blue-100 hover:bg-blue-600/30 cursor-pointer"
                            >
                              <FileDown className="h-3 w-3" aria-hidden="true" />
                              <span>PDF</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Selected Dossier Inspector */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-5">
          {!selected ? (
            <p className="py-12 text-center text-sm text-slate-400">
              Select a booking row to inspect details, accept or cancel, and send guest confirmations.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-mono text-xs tabular-nums text-blue-300">
                      {selected.referenceCode}
                    </p>
                    <BookingStatusBadge status={selected.status} />
                  </div>
                  <h3 className="mt-1.5 font-display text-2xl font-medium text-white">
                    {selected.customerName}
                  </h3>
                  <p className="text-xs text-slate-300">{selected.customerEmail}</p>
                  {selected.customerPhone && (
                    <p className="text-xs text-slate-400">
                      Phone / WhatsApp: {selected.customerPhone}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  {selected.totalUsd > 0 ? (
                    <>
                      <p className="font-mono text-xl font-medium tabular-nums text-white">
                        ${selected.totalUsd.toLocaleString()}
                      </p>
                      <p className="font-mono text-xs tabular-nums text-blue-200">
                        {formatMoney(selected.totalUsd, 'LKR')}
                      </p>
                    </>
                  ) : (
                    <p className="font-mono text-sm font-medium text-amber-200">
                      Custom Quote Pending
                    </p>
                  )}
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {selected.guests} {selected.guests === 1 ? 'guest' : 'guests'}
                    {selected.travelWindow &&
                    selected.travelWindow !== 'Flexible' &&
                    selected.travelWindow !== 'Flexible / Upon Request'
                      ? ` · ${selected.travelWindow}`
                      : ''}
                  </p>
                </div>
              </div>

              {/* Itinerary Details */}
              <div className="space-y-1.5 rounded-xl border border-white/10 bg-white/[0.02] p-3.5 text-xs text-slate-300">
                <p>
                  <span className="text-slate-400">Edition:</span>{' '}
                  <span className="text-white">{selected.packageName}</span>
                </p>
                <p>
                  <span className="text-slate-400">Destinations:</span>{' '}
                  {selected.destinations.length > 0
                    ? selected.destinations.join(', ')
                    : 'Flexible'}
                </p>
                {selected.transferSummary && (
                  <p>
                    <span className="text-slate-400">Transfer:</span>{' '}
                    {selected.transferSummary} ({selected.transferKm ?? 0} km · $
                    {selected.transferUsd ?? 0})
                  </p>
                )}
                {selected.cityToursSummary && (
                  <p>
                    <span className="text-slate-400">City Tours:</span>{' '}
                    {selected.cityToursSummary}
                  </p>
                )}
                {selected.activitiesSummary && (
                  <p>
                    <span className="text-slate-400">Activities:</span>{' '}
                    {selected.activitiesSummary}
                  </p>
                )}
              </div>

              {/* One-Click Admin Decision Actions */}
              <div className="space-y-2 border-t border-white/10 pt-3">
                <p className="text-xs font-medium text-blue-200">
                  Admin Booking Decision
                </p>
                <div className="flex flex-wrap gap-2">
                  {selected.status !== 'confirmed' && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        void applyStatusUpdate(selected, 'confirmed', true)
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Accept Booking</span>
                    </button>
                  )}

                  {(selected.status === 'confirmed' ||
                    selected.status === 'pending') && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        void applyStatusUpdate(selected, 'in_progress', true)
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-blue-400/35 bg-blue-600/25 px-3.5 py-2 text-xs font-medium text-blue-100 hover:bg-blue-600/40 disabled:opacity-50 cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Start Trip</span>
                    </button>
                  )}

                  {(selected.status === 'confirmed' ||
                    selected.status === 'in_progress') && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        void applyStatusUpdate(selected, 'completed', true)
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-600/20 px-3.5 py-2 text-xs font-medium text-cyan-100 hover:bg-cyan-600/35 disabled:opacity-50 cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Mark Completed</span>
                    </button>
                  )}

                  {selected.status !== 'cancelled' && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        void applyStatusUpdate(selected, 'cancelled', true)
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-red-400/35 bg-red-950/40 px-3.5 py-2 text-xs font-medium text-red-200 hover:bg-red-950/70 disabled:opacity-50 cursor-pointer"
                    >
                      <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Cancel Booking</span>
                    </button>
                  )}

                  {(selected.status === 'cancelled' ||
                    selected.status === 'completed') && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        void applyStatusUpdate(selected, 'pending', true)
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-50 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reopen as Pending</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Editable Price, Workflow & Notes */}
              <div className="border-t border-white/10 pt-3 space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Workflow Status
                    </label>
                    <select
                      value={statusDraft}
                      onChange={(e) =>
                        setStatusDraft(e.target.value as BookingStatus)
                      }
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#06122B] px-3 py-2 text-xs text-white focus:border-blue-400 focus:outline-none"
                    >
                      <option value="pending">Pending Review</option>
                      <option value="confirmed">Confirmed / Accepted</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Agreed Total (USD)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={500000}
                      value={totalDraftUsd}
                      onChange={(e) =>
                        setTotalDraftUsd(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3 py-2 font-mono text-xs text-white focus:border-blue-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Concierge Notes
                  </label>
                  <textarea
                    rows={3}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    placeholder="Driver assignment, flight arrival time, special dietary or cancellation notes..."
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2 text-xs text-white focus:border-blue-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void applyStatusUpdate(selected, statusDraft, true)
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save Changes</span>
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handlePromoteToCustomer(selected)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-50 cursor-pointer"
                >
                  <UserPlus className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
                  <span>Save to CRM</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDownloadPdf(selected, true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-blue-400/35 bg-blue-600/20 px-3.5 py-2 text-xs font-medium text-blue-100 hover:bg-blue-600/35 cursor-pointer"
                >
                  <FileDown className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
                  <span>Download PDF</span>
                </button>

                {confirmDeleteId === selected.id ? (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={async () => {
                        setSaving(true);
                        try {
                          await deleteBookingAdmin(selected.id);
                          setSelectedId(null);
                          setConfirmDeleteId(null);
                          await onReload();
                          onStatus(`Booking ${selected.referenceCode} removed.`);
                        } finally {
                          setSaving(false);
                        }
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-500 cursor-pointer"
                    >
                      <span>Confirm Delete</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="inline-flex min-h-[38px] items-center rounded-xl border border-white/15 px-3 py-2 text-xs text-slate-300 hover:bg-white/10 cursor-pointer"
                    >
                      Keep
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setConfirmDeleteId(selected.id)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-red-400/25 bg-red-950/30 px-3.5 py-2 text-xs font-medium text-red-200 hover:bg-red-950/50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                )}
              </div>

              {/* Guest WhatsApp & Email Confirmation Dispatch */}
              <div className="border-t border-white/10 pt-4">
                <p className="text-xs font-medium text-blue-200">
                  Notify Guest (WhatsApp & Email)
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <a
                    href={directWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-medium text-emerald-100 hover:bg-emerald-500/25"
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                    <span>Send WhatsApp Update</span>
                    <ExternalLink className="h-3 w-3 opacity-75" aria-hidden="true" />
                  </a>

                  <a
                    href={directEmailUrl}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-blue-400/35 bg-blue-600/20 px-3.5 py-1.5 text-xs font-medium text-blue-100 hover:bg-blue-600/35"
                  >
                    <Mail className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
                    <span>Send Email Update</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => void handlePrepareNotification('whatsapp')}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10 cursor-pointer"
                  >
                    <span>Preview Template</span>
                  </button>
                </div>

                {dispatchPreview && (
                  <div className="mt-3 rounded-xl border border-blue-400/30 bg-blue-950/40 p-3 text-xs">
                    <p className="whitespace-pre-line text-slate-200">
                      {dispatchPreview.formattedMessage}
                    </p>
                    <a
                      href={dispatchPreview.dispatchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 font-medium text-blue-300 underline hover:text-white"
                    >
                      <span>Open {dispatchPreview.channel.toUpperCase()} Dispatch Link</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Customers CRM Module
// ---------------------------------------------------------------------------
export function AdminCustomersModule({
  customers,
  onReload,
  onStatus,
}: {
  customers: CustomerRecord[];
  onReload: () => Promise<void>;
  onStatus: (msg: string) => void;
}) {
  const { formatMoney } = useCurrency();
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState<CustomerRecord>(
    customers[0] ?? {
      id: `cust-${Date.now()}`,
      fullName: '',
      email: '',
      phone: '',
      country: 'United Kingdom',
      preferredCurrency: 'USD',
      vipTier: 'Priority',
      bookingsCount: 1,
      lifetimeValueUsd: 4850,
      notes: '',
    },
  );
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter(
      (c) =>
        !q ||
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.country ?? '').toLowerCase().includes(q),
    );
  }, [customers, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-medium text-white">
            Customers CRM
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Maintain private guest preferences, VIP tiers, currency profiles, and lifetime value.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter guests..."
            className="rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2 text-xs text-white focus:border-blue-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() =>
              setDraft({
                id: `cust-${Date.now()}`,
                fullName: 'New Guest',
                email: 'guest@example.com',
                phone: '',
                country: 'Switzerland',
                preferredCurrency: 'USD',
                vipTier: 'Priority',
                bookingsCount: 0,
                lifetimeValueUsd: 0,
                notes: '',
              })
            }
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="glass-panel overflow-hidden rounded-2xl lg:col-span-7">
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-400">
              No customer records yet. Add a client profile or sync from Bookings.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 bg-white/[0.02] text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Client</th>
                    <th className="px-4 py-3 font-medium">Tier</th>
                    <th className="px-4 py-3 font-medium">Currency</th>
                    <th className="px-4 py-3 font-medium text-right">LTV</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {filtered.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => setDraft(c)}
                      className={`cursor-pointer ${
                        draft.id === c.id ? 'bg-blue-900/35' : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <td className="px-4 py-3">
                        <p className="font-medium text-white">{c.fullName}</p>
                        <p className="text-[11px] text-slate-400">{c.email}</p>
                      </td>
                      <td className="px-4 py-3 text-blue-200">{c.vipTier}</td>
                      <td className="px-4 py-3 font-mono text-slate-300">
                        {c.preferredCurrency}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-white">
                        ${c.lifetimeValueUsd.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="glass-panel rounded-2xl p-6 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-white/10 pb-3">
            <Users className="h-4 w-4 text-blue-300" aria-hidden="true" />
            <h3 className="font-display text-2xl font-medium text-white">
              {draft.fullName || 'Guest Profile'}
            </h3>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">Full Name</label>
              <input
                type="text"
                value={draft.fullName}
                onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3 py-2 text-sm text-white focus:border-blue-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Email</label>
              <input
                type="email"
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3 py-2 text-sm text-white focus:border-blue-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">VIP Tier</label>
              <select
                value={draft.vipTier}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    vipTier: e.target.value as CustomerRecord['vipTier'],
                  })
                }
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#06122B] px-3 py-2 text-sm text-white focus:border-blue-400 focus:outline-none"
              >
                <option value="Standard">Standard</option>
                <option value="Priority">Priority</option>
                <option value="Sovereign">Sovereign</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Preferred Currency
              </label>
              <select
                value={draft.preferredCurrency}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    preferredCurrency: e.target.value as SupportedCurrency,
                  })
                }
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#06122B] px-3 py-2 text-sm text-white focus:border-blue-400 focus:outline-none"
              >
                <option value="USD">USD</option>
                <option value="LKR">LKR</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="AUD">AUD</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Lifetime Spend (USD)
              </label>
              <input
                type="number"
                min={0}
                value={draft.lifetimeValueUsd}
                onChange={(e) =>
                  setDraft({ ...draft, lifetimeValueUsd: Number(e.target.value) || 0 })
                }
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3 py-2 font-mono text-sm tabular-nums text-white focus:border-blue-400 focus:outline-none"
              />
              <p className="mt-1 font-mono text-[11px] text-blue-200">
                {formatMoney(draft.lifetimeValueUsd, 'LKR')}
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Country</label>
              <input
                type="text"
                value={draft.country ?? ''}
                onChange={(e) => setDraft({ ...draft, country: e.target.value })}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3 py-2 text-sm text-white focus:border-blue-400 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300">Notes</label>
              <textarea
                rows={2}
                value={draft.notes ?? ''}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3 py-2 text-xs text-white focus:border-blue-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                try {
                  await deleteCustomerAdmin(draft.id);
                  await onReload();
                  onStatus('Customer deleted.');
                } finally {
                  setSaving(false);
                }
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-400/25 bg-red-950/30 px-3.5 py-2 text-xs text-red-200 hover:bg-red-950/50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete</span>
            </button>
            <button
              type="button"
              disabled={saving || !draft.fullName.trim() || !draft.email.includes('@')}
              onClick={async () => {
                setSaving(true);
                try {
                  await saveCustomerAdmin(draft);
                  await onReload();
                  onStatus(`Saved customer "${draft.fullName}".`);
                } finally {
                  setSaving(false);
                }
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save Customer'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Pricing & Integrated Multi-Currency Tour Calculator
// ---------------------------------------------------------------------------
export function AdminPricingModule({
  onStatus,
}: {
  onStatus: (msg: string) => void;
}) {
  const { catalog, refreshCatalog } = useCatalog();
  const { formatMoney } = useCurrency();

  const [draft, setDraft] = useState<CatalogConfig>(catalog);
  const [saving, setSaving] = useState(false);

  // Simulator controls
  const [simStops, setSimStops] = useState<string[]>(['sigiriya', 'ella', 'galle']);
  const [simGuests, setSimGuests] = useState<number>(2);
  const [simTierIdx, setSimTierIdx] = useState<number>(1);
  const [simTransportIdx, setSimTransportIdx] = useState<number>(0);

  const simResult = useMemo(() => {
    const tier =
      draft.tourBuilder.accommodationTiers[simTierIdx] ??
      draft.tourBuilder.accommodationTiers[0];
    const transport =
      draft.tourBuilder.transportOptions[simTransportIdx] ??
      draft.tourBuilder.transportOptions[0];

    return calculateCustomTourCost({
      stopIds: simStops,
      nightsByStop: { sigiriya: 2, ella: 2, galle: 2, yala: 2, kandy: 2 },
      tier,
      transport,
      guests: simGuests,
      selectedActivityIds: ['yala-dawn-leopard-safari'],
      config: draft,
    });
  }, [draft, simStops, simGuests, simTierIdx, simTransportIdx]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await savePricingSiteConfig(draft);
      await refreshCatalog();
      onStatus('Global Custom Tour pricing matrix saved and synced.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-medium text-white">
            Pricing Architecture & Quote Calculator
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Configure Tour Builder daily logistics, tier multipliers, transport add-ons, and test
            live multi-currency quotes.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? 'Saving...' : 'Publish Pricing Rules'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Editable Pricing Controls */}
        <div className="glass-panel space-y-6 rounded-2xl p-6 lg:col-span-7">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Daily Concierge & Logistics (USD / night)
              </label>
              <input
                type="number"
                min={0}
                value={draft.tourBuilder.baseLogisticsPerDayUsd}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    tourBuilder: {
                      ...draft.tourBuilder,
                      baseLogisticsPerDayUsd: Number(e.target.value) || 0,
                    },
                  })
                }
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 font-mono text-sm tabular-nums text-white focus:border-blue-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Extra Guest Surcharge (USD / guest / night)
              </label>
              <input
                type="number"
                min={0}
                value={draft.tourBuilder.additionalGuestPerNightUsd}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    tourBuilder: {
                      ...draft.tourBuilder,
                      additionalGuestPerNightUsd: Number(e.target.value) || 0,
                    },
                  })
                }
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3.5 py-2.5 font-mono text-sm tabular-nums text-white focus:border-blue-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="border-t border-white/10 pt-5">
            <h3 className="text-sm font-medium text-blue-200">
              Accommodation Tier Multipliers
            </h3>
            <div className="mt-3 space-y-3">
              {draft.tourBuilder.accommodationTiers.map((tier, idx) => (
                <div
                  key={tier.id}
                  className="grid grid-cols-1 items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3 sm:grid-cols-12"
                >
                  <div className="sm:col-span-7">
                    <input
                      type="text"
                      value={tier.name}
                      onChange={(e) => {
                        const next = [...draft.tourBuilder.accommodationTiers];
                        next[idx] = { ...tier, name: e.target.value };
                        setDraft({
                          ...draft,
                          tourBuilder: { ...draft.tourBuilder, accommodationTiers: next },
                        });
                      }}
                      className="w-full rounded-lg border border-white/10 bg-[#040B1A]/70 px-3 py-1.5 text-xs font-medium text-white"
                    />
                  </div>
                  <div className="sm:col-span-5 flex items-center gap-2">
                    <span className="text-xs text-slate-400">Multiplier</span>
                    <input
                      type="number"
                      step="0.05"
                      min="0.5"
                      max="5"
                      value={tier.multiplier}
                      onChange={(e) => {
                        const next = [...draft.tourBuilder.accommodationTiers];
                        next[idx] = { ...tier, multiplier: Number(e.target.value) || 1 };
                        setDraft({
                          ...draft,
                          tourBuilder: { ...draft.tourBuilder, accommodationTiers: next },
                        });
                      }}
                      className="w-24 rounded-lg border border-blue-400/30 bg-[#040B1A]/80 px-2.5 py-1.5 font-mono text-xs tabular-nums text-white"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-white/10 pt-5">
            <h3 className="text-sm font-medium text-blue-200">
              Island Transport Add-Ons (Flat USD)
            </h3>
            <div className="mt-3 space-y-3">
              {draft.tourBuilder.transportOptions.map((opt, idx) => (
                <div
                  key={opt.id}
                  className="grid grid-cols-1 items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3 sm:grid-cols-12"
                >
                  <div className="sm:col-span-7">
                    <input
                      type="text"
                      value={opt.name}
                      onChange={(e) => {
                        const next = [...draft.tourBuilder.transportOptions];
                        next[idx] = { ...opt, name: e.target.value };
                        setDraft({
                          ...draft,
                          tourBuilder: { ...draft.tourBuilder, transportOptions: next },
                        });
                      }}
                      className="w-full rounded-lg border border-white/10 bg-[#040B1A]/70 px-3 py-1.5 text-xs font-medium text-white"
                    />
                  </div>
                  <div className="sm:col-span-5 flex items-center gap-2">
                    <span className="text-xs text-slate-400">Flat USD</span>
                    <input
                      type="number"
                      step="50"
                      min="0"
                      value={opt.flatAddonUsd}
                      onChange={(e) => {
                        const next = [...draft.tourBuilder.transportOptions];
                        next[idx] = { ...opt, flatAddonUsd: Number(e.target.value) || 0 };
                        setDraft({
                          ...draft,
                          tourBuilder: { ...draft.tourBuilder, transportOptions: next },
                        });
                      }}
                      className="w-28 rounded-lg border border-blue-400/30 bg-[#040B1A]/80 px-2.5 py-1.5 font-mono text-xs tabular-nums text-white"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Multi-Currency Tour Quote Simulator */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-white/10 pb-3">
            <Calculator className="h-4 w-4 text-blue-300" aria-hidden="true" />
            <h3 className="font-display text-2xl font-medium text-white">
              Live Quote Simulator
            </h3>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <p className="text-xs font-medium text-slate-300">Sample Regions</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {['sigiriya', 'ella', 'galle', 'yala', 'kandy'].map((stop) => {
                  const active = simStops.includes(stop);
                  return (
                    <button
                      key={stop}
                      type="button"
                      onClick={() =>
                        setSimStops((prev) =>
                          prev.includes(stop)
                            ? prev.filter((s) => s !== stop)
                            : [...prev, stop],
                        )
                      }
                      className={`rounded-lg border px-3 py-1 text-xs capitalize cursor-pointer ${
                        active
                          ? 'border-blue-400/50 bg-blue-600/30 text-white'
                          : 'border-white/12 text-slate-400'
                      }`}
                    >
                      {stop}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300">Guests</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={simGuests}
                  onChange={(e) => setSimGuests(Math.max(1, Number(e.target.value) || 1))}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#040B1A]/80 px-3 py-2 font-mono text-sm tabular-nums text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300">Tier</label>
                <select
                  value={simTierIdx}
                  onChange={(e) => setSimTierIdx(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#06122B] px-3 py-2 text-xs text-white"
                >
                  {draft.tourBuilder.accommodationTiers.map((t, i) => (
                    <option key={t.id} value={i}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-300">Transport Mode</label>
              <select
                value={simTransportIdx}
                onChange={(e) => setSimTransportIdx(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#06122B] px-3 py-2 text-xs text-white"
              >
                {draft.tourBuilder.transportOptions.map((o, i) => (
                  <option key={o.id} value={i}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 border-t border-white/10 pt-4 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>Estates ({simResult.totalNights} nights)</span>
                <span className="font-mono tabular-nums text-white">
                  ${simResult.accommodationUsd.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Concierge & Logistics</span>
                <span className="font-mono tabular-nums text-white">
                  ${simResult.logisticsUsd.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Transport Mode</span>
                <span className="font-mono tabular-nums text-white">
                  ${simResult.transportUsd.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-3 text-sm font-medium text-white">
                <span>Total (USD)</span>
                <span className="font-mono text-xl tabular-nums text-white">
                  ${simResult.totalUsd.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-1.5 text-xs">
              <p className="font-medium text-blue-200">Live Multi-Currency Equivalents</p>
              <div className="grid grid-cols-2 gap-2 pt-1 font-mono tabular-nums text-slate-200">
                <span>LKR: {formatMoney(simResult.totalUsd, 'LKR')}</span>
                <span>EUR: {formatMoney(simResult.totalUsd, 'EUR')}</span>
                <span>GBP: {formatMoney(simResult.totalUsd, 'GBP')}</span>
                <span>AUD: {formatMoney(simResult.totalUsd, 'AUD')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
