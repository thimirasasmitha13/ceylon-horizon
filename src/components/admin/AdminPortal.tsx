import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calculator,
  CalendarCheck,
  Car,
  Coins,
  Compass,
  FileText,
  Image as ImageIcon,
  Landmark,
  LayoutDashboard,
  Lock,
  LogOut,
  MapPin,
  Menu,
  RefreshCw,
  Settings,
  ShieldAlert,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DEFAULT_CATALOG_CONFIG } from '../../config/catalogConfig';
import { AdminProfile, useAuth } from '../../context/AuthContext';
import { useCatalog } from '../../context/CatalogContext';
import { useCurrency } from '../../context/CurrencyContext';
import { DESTINATIONS, TOUR_PACKAGES } from '../../data/sriLankaData';
import {
  AdminActivity,
  AdminCityTour,
  AdminDestination,
  AdminFleetVehicle,
  AdminOperationalSettings,
  AdminTourPackage,
  BookingRecord,
  BookingStatus,
  CustomerRecord,
  DEFAULT_ADMIN_SETTINGS,
  DEFAULT_BRAND_LOGO,
  fetchAdminSettings,
  fetchAdminTeam,
  fetchAllAdminActivities,
  fetchAllAdminCityTours,
  fetchAllAdminDestinations,
  fetchAllAdminFleet,
  fetchAllAdminPackages,
  fetchBookingsAdmin,
  fetchCustomersAdmin,
  fetchMediaAssetsAdmin,
  MediaAssetRecord,
  updateBookingAdmin,
} from '../../services/firestoreService';
import {
  AdminBookingsModule,
  AdminCustomersModule,
  AdminOverviewModule,
  AdminPricingModule,
} from './AdminBookingsAndCrm';
import {
  AdminActivitiesModule,
  AdminDestinationsModule,
  AdminTaxiModule,
  AdminToursModule,
} from './AdminCatalogModules';
import {
  AdminContentModule,
  AdminCurrenciesModule,
  AdminMediaModule,
  AdminSettingsModule,
} from './AdminSystemModules';
import { SpecialOccasionStudio } from './SpecialOccasionStudio';

type AdminModuleId =
  | 'overview'
  | 'bookings'
  | 'customers'
  | 'taxi'
  | 'tours'
  | 'activities'
  | 'destinations'
  | 'pricing'
  | 'currencies'
  | 'media'
  | 'content'
  | 'seasonal'
  | 'settings';

const SIDEBAR_ITEMS: Array<{
  id: AdminModuleId;
  label: string;
  group: 'Operations' | 'Catalog' | 'Platform';
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', group: 'Operations', icon: LayoutDashboard },
  { id: 'bookings', label: 'Bookings', group: 'Operations', icon: CalendarCheck },
  { id: 'customers', label: 'Customers CRM', group: 'Operations', icon: Users },
  { id: 'taxi', label: 'Taxi & Transfers', group: 'Catalog', icon: Car },
  { id: 'tours', label: 'Tours & City Tours', group: 'Catalog', icon: Landmark },
  { id: 'activities', label: 'Activities', group: 'Catalog', icon: Compass },
  { id: 'destinations', label: 'Destinations', group: 'Catalog', icon: MapPin },
  { id: 'pricing', label: 'Pricing & Calculator', group: 'Platform', icon: Calculator },
  { id: 'currencies', label: 'Live Currencies', group: 'Platform', icon: Coins },
  { id: 'media', label: 'Media Storage', group: 'Platform', icon: ImageIcon },
  { id: 'content', label: 'Logo & Content', group: 'Platform', icon: FileText },
  { id: 'seasonal', label: 'Special Occasion Studio', group: 'Platform', icon: Sparkles },
  { id: 'settings', label: 'Settings & Team', group: 'Platform', icon: Settings },
];

export function AdminPortal({
  hasMapsKey,
  onExitToSite,
}: {
  hasMapsKey: boolean;
  onExitToSite: () => void;
}) {
  const {
    authReady,
    user,
    adminProfile,
    isAdmin,
    signingIn,
    authError,
    signInWithGoogle,
    signOutAdmin,
  } = useAuth();
  const { siteContent, refreshCatalog, setPreviewTheme } = useCatalog();
  const { setMarkupPercent } = useCurrency();
  const brandLogo = siteContent.brandLogoUrl || DEFAULT_BRAND_LOGO;

  const [activeModule, setActiveModule] = useState<AdminModuleId>('overview');
  const [bookingFilter, setBookingFilter] = useState<'all' | BookingStatus>('all');
  const [focusBookingId, setFocusBookingId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const [fleet, setFleet] = useState<AdminFleetVehicle[]>(() =>
    DEFAULT_CATALOG_CONFIG.transfer.vehicles.map((v, i) => ({
      ...v,
      active: true,
      sortOrder: i,
    })),
  );
  const [packages, setPackages] = useState<AdminTourPackage[]>(() =>
    TOUR_PACKAGES.map((p) => ({ ...p, active: true })),
  );
  const [cityTours, setCityTours] = useState<AdminCityTour[]>(() =>
    DEFAULT_CATALOG_CONFIG.cityTours.map((c) => ({ ...c, active: true })),
  );
  const [activities, setActivities] = useState<AdminActivity[]>(() =>
    DEFAULT_CATALOG_CONFIG.activities.map((a) => ({ ...a, active: true })),
  );
  const [destinations, setDestinations] = useState<AdminDestination[]>(() =>
    DESTINATIONS.map((d) => {
      const p = DEFAULT_CATALOG_CONFIG.tourBuilder.destinationPricing[d.id];
      return {
        ...d,
        recommendedNights: p?.recommendedNights ?? 2,
        nightlyEstateUsd: p?.nightlyEstateUsd ?? 450,
        lat: p?.lat ?? 7.29,
        lng: p?.lng ?? 80.63,
        active: true,
      };
    }),
  );
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAssetRecord[]>([]);
  const [team, setTeam] = useState<AdminProfile[]>([]);
  const [settings, setSettings] = useState<AdminOperationalSettings>(
    DEFAULT_ADMIN_SETTINGS,
  );

  const loadAllAdminData = useCallback(async () => {
    if (!authReady || !isAdmin) return;
    setLoadingData(true);
    try {
      const [
        fleetDocs,
        pkgDocs,
        cityDocs,
        actDocs,
        destDocs,
        bookingDocs,
        custDocs,
        mediaDocs,
        teamDocs,
        settingsDoc,
      ] = await Promise.all([
        fetchAllAdminFleet(),
        fetchAllAdminPackages(),
        fetchAllAdminCityTours(),
        fetchAllAdminActivities(),
        fetchAllAdminDestinations(),
        fetchBookingsAdmin(),
        fetchCustomersAdmin(),
        fetchMediaAssetsAdmin(),
        fetchAdminTeam(),
        fetchAdminSettings(),
      ]);

      if (fleetDocs.length > 0) setFleet(fleetDocs);
      if (pkgDocs.length > 0) setPackages(pkgDocs);
      if (cityDocs.length > 0) setCityTours(cityDocs);
      if (actDocs.length > 0) setActivities(actDocs);
      if (destDocs.length > 0) setDestinations(destDocs);
      setBookings(bookingDocs);
      setCustomers(custDocs);
      setMediaAssets(mediaDocs);
      setTeam(teamDocs);
      setSettings(settingsDoc);
      setMarkupPercent(settingsDoc.exchangeMarkupPercent || 0);
      await refreshCatalog();
    } finally {
      setLoadingData(false);
    }
  }, [authReady, isAdmin, refreshCatalog, setMarkupPercent]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAllAdminData();
    }
  }, [authReady, isAdmin, loadAllAdminData]);

  const showStatus = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => {
      setStatusBanner((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const handleInspectBooking = (
    bookingId: string | null,
    filter: 'all' | BookingStatus = 'all',
  ) => {
    setBookingFilter(filter);
    setFocusBookingId(bookingId);
    setActiveModule('bookings');
  };

  const handleQuickBookingStatus = async (
    booking: BookingRecord,
    nextStatus: BookingStatus,
  ) => {
    await updateBookingAdmin(booking.id, { status: nextStatus });
    await loadAllAdminData();
    const label =
      nextStatus === 'confirmed'
        ? 'Accepted'
        : nextStatus === 'cancelled'
          ? 'Cancelled'
          : nextStatus.replace('_', ' ');
    showStatus(`Booking ${booking.referenceCode} marked as ${label}.`);
  };

  const pendingBookingsCount = bookings.filter((b) => b.status === 'pending').length;

  // Gate 1: Auth State Loading
  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#040B1A] px-6 text-slate-200">
        <div className="glass-panel rounded-3xl px-8 py-6 text-sm">
          Verifying administrator session...
        </div>
      </div>
    );
  }

  // Gate 2: Unauthenticated Visitor -> Private Login Screen
  if (!user) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#040B1A] px-4 py-16 text-slate-100">
        <div aria-hidden="true" className="royal-ambient-glow pointer-events-none absolute inset-0" />
        <div className="glass-panel relative z-10 w-full max-w-md rounded-3xl p-8 text-center">
          <img
            src={brandLogo}
            alt="Ceylon Horizon emblem"
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.src = DEFAULT_BRAND_LOGO;
            }}
            className="mx-auto h-16 w-16 rounded-2xl border border-blue-400/35 object-cover shadow-[0_8px_28px_rgba(37,99,235,0.35)]"
          />
          <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-blue-300">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ceylon Horizon · Private Administration</span>
          </p>
          <h1 className="mt-2 font-display text-3xl font-medium text-white">
            Concierge Command Portal
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Protected by Google Identity verification and server-side Firestore security rules.
            Sign in with an authorized administrator account to manage pricing, fleet rates, and
            traveler dossiers.
          </p>

          {authError && (
            <p className="mt-4 rounded-xl border border-red-400/30 bg-red-950/40 px-4 py-2.5 text-xs text-red-200">
              {authError}
            </p>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={() => void signInWithGoogle()}
            className="mt-6 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-medium text-white shadow-[0_8px_28px_rgba(37,99,235,0.45)] transition-colors hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
          >
            <span>{signingIn ? 'Authenticating...' : 'Sign In with Google'}</span>
          </button>

          <button
            type="button"
            onClick={onExitToSite}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Return to Public Website</span>
          </button>
        </div>
      </div>
    );
  }

  // Gate 3: Authenticated Non-Admin User -> Explicit Authorization Rejection
  if (!isAdmin) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#040B1A] px-4 py-16 text-slate-100">
        <div className="glass-panel w-full max-w-md rounded-3xl p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-950/60 text-red-300">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-3xl font-medium text-white">
            Authorization Required
          </h1>
          <p className="mt-2 text-xs font-mono text-blue-200">{user.email}</p>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Your Google account does not have active administrator permissions in Ceylon Horizon’s
            security allowlist. Contact your Super Admin to grant access to this UID:
          </p>
          <p className="mt-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 font-mono text-xs text-slate-200 select-all">
            {user.uid}
          </p>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => void signOutAdmin()}
              className="flex min-h-[42px] flex-1 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-white hover:bg-white/10 cursor-pointer"
            >
              Sign Out & Switch Account
            </button>
            <button
              type="button"
              onClick={onExitToSite}
              className="flex min-h-[42px] flex-1 items-center justify-center rounded-xl bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-500 cursor-pointer"
            >
              Public Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeNavMeta = SIDEBAR_ITEMS.find((i) => i.id === activeModule) ?? SIDEBAR_ITEMS[0];

  return (
    <div className="flex min-h-screen bg-[#040B1A] text-slate-100">
      {/* Desktop Sidebar (256px) */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-white/10 bg-[#050F24]/95 p-5 lg:flex">
        <div>
          <div className="flex items-center gap-3 px-2 pb-5 border-b border-white/10">
            <img
              src={brandLogo}
              alt="Ceylon Horizon emblem"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.src = DEFAULT_BRAND_LOGO;
              }}
              className="h-9 w-9 rounded-xl border border-blue-400/30 object-cover shrink-0"
            />
            <div className="min-w-0">
              <p className="font-display text-lg font-semibold leading-tight tracking-tight text-white truncate">
                Ceylon Horizon
              </p>
              <p className="mt-0.5 text-[11px] text-blue-300/90">Private Admin Desk</p>
            </div>
          </div>

          <nav aria-label="Admin sidebar navigation" className="mt-5 space-y-6">
            {(['Operations', 'Catalog', 'Platform'] as const).map((group) => (
              <div key={group}>
                <p className="px-2.5 text-[11px] font-medium text-slate-400">
                  {group}
                </p>
                <div className="mt-1.5 space-y-1">
                  {SIDEBAR_ITEMS.filter((item) => item.group === group).map((item) => {
                    const Icon = item.icon;
                    const active = activeModule === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveModule(item.id)}
                        className={`flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-blue-600 text-white shadow-[0_4px_16px_rgba(37,99,235,0.4)]'
                            : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="flex-1 text-left">{item.label}</span>
                        {item.id === 'bookings' && pendingBookingsCount > 0 && (
                          <span className="rounded-md bg-amber-500/25 px-1.5 py-0.5 font-mono text-[10px] text-amber-200">
                            {pendingBookingsCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        <div className="border-t border-white/10 pt-4 text-xs">
          <p className="truncate font-medium text-white">{adminProfile?.displayName}</p>
          <p className="truncate text-[11px] text-slate-400">
            {adminProfile?.email} · {adminProfile?.role}
          </p>
          <button
            type="button"
            onClick={() => void signOutAdmin()}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.03] px-3 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col justify-between border-r border-white/15 bg-[#050F24] p-5">
            <div className="overflow-y-auto">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2.5">
                  <img
                    src={brandLogo}
                    alt="Ceylon Horizon emblem"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.src = DEFAULT_BRAND_LOGO;
                    }}
                    className="h-8 w-8 rounded-lg border border-blue-400/30 object-cover shrink-0"
                  />
                  <span className="font-display text-xl font-semibold text-white">
                    Ceylon Horizon
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close sidebar"
                  className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <div className="mt-4 space-y-1">
                {SIDEBAR_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeModule === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveModule(item.id);
                        setSidebarOpen(false);
                      }}
                      className={`flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium cursor-pointer ${
                        active
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void signOutAdmin()}
              className="mt-4 flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 text-xs text-slate-200 cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Contextual Breadcrumb Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-white/10 bg-[#040B1A]/85 px-4 py-3.5 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-400 truncate">
              <span className="hidden sm:inline">Ceylon Horizon Admin</span>
              <span className="hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-white truncate">
                {activeNavMeta.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void loadAllAdminData()}
              disabled={loadingData}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={onExitToSite}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Public Website</span>
            </button>
          </div>
        </header>

        <main className="relative flex-1 p-4 sm:p-8">
          <div aria-hidden="true" className="royal-ambient-glow pointer-events-none absolute inset-0" />

          <div className="relative z-10 mx-auto max-w-6xl">
            {statusBanner && (
              <div
                role="status"
                className="mb-6 rounded-xl border border-blue-400/35 bg-blue-950/60 px-4 py-3 text-xs font-medium text-blue-100"
              >
                {statusBanner}
              </div>
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={activeModule}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeModule === 'overview' && (
                  <AdminOverviewModule
                    bookings={bookings}
                    customers={customers}
                    fleetCount={fleet.length}
                    packagesCount={packages.length}
                    cityToursCount={cityTours.length}
                    activitiesCount={activities.length}
                    destinationsCount={destinations.length}
                    onNavigate={(m) => setActiveModule(m as AdminModuleId)}
                    onInspectBooking={handleInspectBooking}
                    onQuickUpdateStatus={handleQuickBookingStatus}
                    onReload={loadAllAdminData}
                    onStatus={showStatus}
                  />
                )}

                {activeModule === 'bookings' && (
                  <AdminBookingsModule
                    bookings={bookings}
                    settings={settings}
                    initialStatusFilter={bookingFilter}
                    initialBookingId={focusBookingId}
                    onReload={loadAllAdminData}
                    onStatus={showStatus}
                  />
                )}

                {activeModule === 'customers' && (
                  <AdminCustomersModule
                    customers={customers}
                    onReload={loadAllAdminData}
                    onStatus={showStatus}
                  />
                )}

                {activeModule === 'taxi' && (
                  <AdminTaxiModule
                    vehicles={fleet}
                    hasMapsKey={hasMapsKey}
                    onReload={loadAllAdminData}
                    onStatus={showStatus}
                  />
                )}

                {activeModule === 'tours' && (
                  <AdminToursModule
                    packages={packages}
                    cityTours={cityTours}
                    mediaAssets={mediaAssets}
                    onReload={loadAllAdminData}
                    onStatus={showStatus}
                  />
                )}

                {activeModule === 'activities' && (
                  <AdminActivitiesModule
                    activities={activities}
                    destinations={destinations}
                    mediaAssets={mediaAssets}
                    onReload={loadAllAdminData}
                    onStatus={showStatus}
                  />
                )}

                {activeModule === 'destinations' && (
                  <AdminDestinationsModule
                    destinations={destinations}
                    mediaAssets={mediaAssets}
                    onReload={loadAllAdminData}
                    onStatus={showStatus}
                  />
                )}

                {activeModule === 'pricing' && (
                  <AdminPricingModule onStatus={showStatus} />
                )}

                {activeModule === 'currencies' && (
                  <AdminCurrenciesModule
                    settings={settings}
                    onReload={loadAllAdminData}
                    onStatus={showStatus}
                  />
                )}

                {activeModule === 'media' && (
                  <AdminMediaModule
                    mediaAssets={mediaAssets}
                    onReload={loadAllAdminData}
                    onStatus={showStatus}
                  />
                )}

                {activeModule === 'content' && (
                  <AdminContentModule
                    mediaAssets={mediaAssets}
                    onReload={loadAllAdminData}
                    onStatus={showStatus}
                  />
                )}

                {activeModule === 'seasonal' && (
                  <SpecialOccasionStudio
                    mediaAssets={mediaAssets}
                    onReload={loadAllAdminData}
                    onStatus={showStatus}
                    onPreviewLiveSite={(theme) => {
                      setPreviewTheme(theme);
                      onExitToSite();
                    }}
                  />
                )}

                {activeModule === 'settings' && (
                  <AdminSettingsModule
                    settings={settings}
                    team={team}
                    onReload={loadAllAdminData}
                    onStatus={showStatus}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
}
