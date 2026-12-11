import { useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { CalendarCheck, Mail, MessageCircle } from 'lucide-react';
import { AboutSection } from './components/AboutSection';
import { BookedActivityEntry } from './components/ActivitiesBookingSection';
import { AdminPortal } from './components/admin/AdminPortal';
import { BookingSection } from './components/BookingSection';
import { BookedCityTourEntry } from './components/CityToursSection';
import {
  createCuratedCustomStop,
  CustomTourState,
  syncTourStateWithStops,
} from './components/CustomTourBuilderSection';
import { DestinationExplorer } from './components/DestinationExplorer';
import { ExperiencesSection } from './components/ExperiencesSection';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { DashboardTab, JourneyDashboard } from './components/JourneyDashboard';
import { Navbar } from './components/Navbar';
import { OccasionLoader } from './components/OccasionLoader';
import { OccasionPromoBanner } from './components/OccasionPromoBanner';
import {
  SeasonalAtmosphere,
  VisitorOccasionPreferences,
} from './components/SeasonalAtmosphere';
import { SeasonalSpotlight } from './components/SeasonalSpotlight';
import { ToursSubTab } from './components/ToursWorkspace';
import { ReservedTransfer } from './components/TransferBookingSection';
import { VisitorOccasionControls } from './components/VisitorOccasionControls';
import {
  BUILTIN_OCCASION_THEMES,
  getTypographyFontFamily,
  resolveActiveOccasionTheme,
} from './config/specialOccasions';
import { DEFAULT_CATALOG_CONFIG } from './config/catalogConfig';
import { useCatalog } from './context/CatalogContext';
import { DESTINATIONS, TourPackage } from './data/sriLankaData';
import { buildMailtoUrl, buildWhatsappUrl } from './utils/conciergeLinks';
import { occasionAudio } from './utils/occasionAudio';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string) || '';

export default function App() {
  const { catalog, destinations, siteContent, customThemesMap, previewTheme, setPreviewTheme } =
    useCatalog();
  const [routePath, setRoutePath] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/',
  );
  const [activeDashboardTab, setActiveDashboardTab] =
    useState<DashboardTab>('taxi');
  const [activeToursSubTab, setActiveToursSubTab] =
    useState<ToursSubTab>('tours');
  const [activeExplorerId, setActiveExplorerId] = useState<string>('sigiriya');
  const [selectedPackageId, setSelectedPackageId] = useState<string>('custom');
  const [appliedPromoCode, setAppliedPromoCode] = useState<string>('');
  const [customTourState, setCustomTourState] = useState<CustomTourState>(() => {
    const initialIds = ['sigiriya', 'ella', 'galle'];
    const initialStops = initialIds
      .map((id) => {
        const dest = DESTINATIONS.find((d) => d.id === id);
        return dest ? createCuratedCustomStop(dest, DEFAULT_CATALOG_CONFIG, 2) : null;
      })
      .filter((s): s is NonNullable<typeof s> => s !== null);
    return {
      stopIds: initialIds,
      nightsByStop: { sigiriya: 2, ella: 2, galle: 2 },
      stops: initialStops,
      tierId: 'heritage-luxury',
      transportId: 'chauffeur-suv',
      guests: 2,
    };
  });
  const [reservedTransfer, setReservedTransfer] =
    useState<ReservedTransfer | null>(null);
  const [bookedActivities, setBookedActivities] = useState<
    BookedActivityEntry[]
  >([]);
  const [bookedCityTours, setBookedCityTours] = useState<BookedCityTourEntry[]>(
    [],
  );
  const [quotaExceeded, setQuotaExceeded] = useState<boolean>(false);

  const [visitorPrefs, setVisitorPrefs] = useState<VisitorOccasionPreferences>(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return {
      animationsDisabled: prefersReduced,
      effectsDisabled: false,
      musicMuted: true,
    };
  });

  useEffect(() => {
    const logoUrl = siteContent.brandLogoUrl;
    if (!logoUrl || typeof document === 'undefined') return;
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = logoUrl;
  }, [siteContent.brandLogoUrl]);

  const isAdminRoute = routePath.startsWith('/admin');
  const activeOccasion = resolveActiveOccasionTheme({
    activeOccasionId: siteContent.activeOccasionId || siteContent.seasonalMode,
    customThemesMap,
    previewTheme,
  });
  const displayMode = siteContent.occasionDisplayMode || 'full';

  // Apply theme CSS custom properties globally on storefront (never touch Admin desk)
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const theme = isAdminRoute ? BUILTIN_OCCASION_THEMES.default : activeOccasion;
    const isThemed = !isAdminRoute && theme.id !== 'default';
    const isFull = isThemed && displayMode === 'full';

    root.setAttribute('data-occasion-active', isThemed ? 'true' : 'false');
    root.setAttribute('data-occasion-mode', isFull ? 'full' : 'subtle');

    root.style.backgroundColor = isFull ? theme.palette.bgHex : '#040B1A';
    root.style.setProperty('--occasion-bg', isFull ? theme.palette.bgHex : '#040B1A');
    root.style.setProperty(
      '--occasion-secondary-bg',
      isFull ? theme.palette.secondaryBgHex : 'rgba(6, 16, 38, 0.86)',
    );
    root.style.setProperty('--season-surface', theme.palette.surfaceTint);
    root.style.setProperty('--season-border', theme.palette.panelBorder);
    root.style.setProperty('--season-glow-primary', theme.palette.glowPrimary);
    root.style.setProperty('--season-glow-secondary', theme.palette.glowSecondary);
    root.style.setProperty('--occasion-accent', theme.palette.accentHex);
    root.style.setProperty('--occasion-accent-hover', theme.palette.accentHoverHex);
    root.style.setProperty('--occasion-highlight', theme.palette.textHighlightHex);
    root.style.setProperty(
      '--occasion-display-font',
      isFull
        ? getTypographyFontFamily(theme.typography)
        : '"Cormorant Garamond", Georgia, serif',
    );
  }, [activeOccasion, displayMode, isAdminRoute]);

  // Synchronize optional gentle celebration audio with visitor mute toggle
  useEffect(() => {
    if (
      isAdminRoute ||
      activeOccasion.id === 'default' ||
      !activeOccasion.effects.musicEnabled ||
      activeOccasion.effects.musicMood === 'none' ||
      visitorPrefs.musicMuted ||
      visitorPrefs.effectsDisabled
    ) {
      occasionAudio.stop();
      return;
    }
    occasionAudio.start(activeOccasion.effects.musicMood);
    return () => occasionAudio.stop();
  }, [
    isAdminRoute,
    activeOccasion.id,
    activeOccasion.effects.musicEnabled,
    activeOccasion.effects.musicMood,
    visitorPrefs.musicMuted,
    visitorPrefs.effectsDisabled,
  ]);

  useEffect(() => {
    const handleQuotaExceeded = () => setQuotaExceeded(true);
    const handlePopState = () => setRoutePath(window.location.pathname);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const navigateTo = (nextPath: string) => {
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
      setRoutePath(nextPath);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenDashboardTab = (tab: DashboardTab, subTab?: ToursSubTab) => {
    setActiveDashboardTab(tab);
    if (tab === 'tours' && subTab) {
      setActiveToursSubTab(subTab);
    }
    scrollToSection('dashboard');
  };

  const handleToggleDestination = (id: string) => {
    setCustomTourState((prev) => {
      const exists = prev.stops.some((s) => s.id === id);
      if (exists) {
        return syncTourStateWithStops(
          prev,
          prev.stops.filter((s) => s.id !== id),
        );
      }
      const dest = destinations.find((d) => d.id === id);
      if (!dest) return prev;
      const newStop = createCuratedCustomStop(dest, catalog, prev.nightsByStop[id]);
      return syncTourStateWithStops(prev, [...prev.stops, newStop]);
    });
  };

  const handleSelectPackage = (pkg: TourPackage) => {
    setSelectedPackageId(pkg.id);
    setCustomTourState((prev) => ({
      ...prev,
      stopIds: pkg.destinationIds,
    }));
    scrollToSection('contact');
  };

  const handleCustomizePackage = (pkg: TourPackage) => {
    setSelectedPackageId('custom');
    setCustomTourState((prev) => {
      const nextStops = pkg.destinationIds
        .map((stopId) => {
          const existing = prev.stops.find((s) => s.id === stopId);
          if (existing) return existing;
          const dest = destinations.find((d) => d.id === stopId);
          return dest ? createCuratedCustomStop(dest, catalog, 2) : null;
        })
        .filter((s): s is NonNullable<typeof s> => s !== null);
      return syncTourStateWithStops(prev, nextStops);
    });
    setActiveDashboardTab('tours');
    setActiveToursSubTab('customize');
  };

  const handleLockCustomTourIntoBooking = () => {
    setSelectedPackageId('custom');
    scrollToSection('contact');
  };

  const handleExploreFromExperience = (destinationId: string) => {
    setActiveExplorerId(destinationId);
    scrollToSection('destinations');
  };

  const handleToggleActivityReservation = (entry: BookedActivityEntry) => {
    setBookedActivities((prev) => {
      const exists = prev.some((item) => item.activityId === entry.activityId);
      if (exists) {
        return prev.filter((item) => item.activityId !== entry.activityId);
      }
      return [...prev, entry];
    });
  };

  const handleRemoveActivity = (activityId: string) => {
    setBookedActivities((prev) =>
      prev.filter((item) => item.activityId !== activityId),
    );
  };

  const handleToggleCityTour = (entry: BookedCityTourEntry) => {
    setBookedCityTours((prev) => {
      const exists = prev.some((item) => item.cityTourId === entry.cityTourId);
      if (exists) {
        return prev.filter((item) => item.cityTourId !== entry.cityTourId);
      }
      return [...prev, entry];
    });
  };

  const handleRemoveCityTour = (cityTourId: string) => {
    setBookedCityTours((prev) =>
      prev.filter((item) => item.cityTourId !== cityTourId),
    );
  };

  const handleBookTransferOnline = (transfer: ReservedTransfer) => {
    setReservedTransfer(transfer);
    scrollToSection('contact');
  };

  const handleBookCityTourOnline = (entry: BookedCityTourEntry) => {
    setBookedCityTours((prev) => {
      const others = prev.filter((item) => item.cityTourId !== entry.cityTourId);
      return [...others, entry];
    });
    scrollToSection('contact');
  };

  const handleBookActivityOnline = (entry: BookedActivityEntry) => {
    setBookedActivities((prev) => {
      const others = prev.filter((item) => item.activityId !== entry.activityId);
      return [...others, entry];
    });
    scrollToSection('contact');
  };

  const handleBookDestinationOnline = (destinationId: string) => {
    setSelectedPackageId('custom');
    setCustomTourState((prev) => {
      if (prev.stops.some((s) => s.id === destinationId)) return prev;
      const dest = destinations.find((d) => d.id === destinationId);
      if (!dest) return prev;
      return syncTourStateWithStops(prev, [
        ...prev.stops,
        createCuratedCustomStop(dest, catalog, 2),
      ]);
    });
    scrollToSection('contact');
  };

  const quickWhatsappHref = buildWhatsappUrl(
    siteContent.conciergeWhatsapp || siteContent.conciergePhone,
    `Ayubowan Ceylon Horizon, I would like to book a Sri Lanka itinerary (${customTourState.stopIds.length} stops, ${customTourState.guests} guests).`,
  );
  const quickEmailHref = buildMailtoUrl(
    siteContent.conciergeEmail,
    'Online Booking Inquiry — Ceylon Horizon',
    `Ayubowan Ceylon Horizon,\n\nI would like to book a Sri Lanka itinerary (${customTourState.stopIds.length} stops, ${customTourState.guests} guests).`,
  );

  const toursSummary =
    bookedCityTours.length > 0
      ? `${customTourState.stopIds.length} stops · ${bookedCityTours.length} city`
      : '3 tour modes';

  const isFullActive = activeOccasion.id !== 'default' && displayMode === 'full';

  const content = (
    <div
      className="relative min-h-screen text-slate-50 transition-colors duration-500"
      style={{
        backgroundColor: isFullActive ? activeOccasion.palette.bgHex : '#040B1A',
      }}
    >
      <OccasionLoader theme={activeOccasion} visitorPrefs={visitorPrefs} />

      <SeasonalAtmosphere
        theme={activeOccasion}
        displayMode={displayMode}
        enabled={siteContent.seasonalEffectsEnabled !== false}
        visitorPrefs={visitorPrefs}
      />

      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Navbar
        displayMode={displayMode}
        onBookClick={() => scrollToSection('contact')}
        onSelectDashboardTab={handleOpenDashboardTab}
      />

      <main>
        <Hero
          displayMode={displayMode}
          onExploreClick={() => scrollToSection('destinations')}
          onReserveClick={() => scrollToSection('contact')}
          activeTab={activeDashboardTab}
          onSelectDashboardTab={handleOpenDashboardTab}
          taxiSummary={
            reservedTransfer
              ? `$${reservedTransfer.totalUsd.toLocaleString()} attached`
              : 'Live map & KM'
          }
          toursSummary={toursSummary}
          activitiesSummary={
            bookedActivities.length > 0
              ? `${bookedActivities.length} reserved`
              : '8 experiences'
          }
        />

        <OccasionPromoBanner
          theme={activeOccasion}
          displayMode={displayMode}
          onApplyOfferAndBook={(code) => {
            if (code) setAppliedPromoCode(code);
            scrollToSection('contact');
          }}
        />

        <SeasonalSpotlight
          theme={activeOccasion}
          displayMode={displayMode}
          bannerText={siteContent.seasonalBannerText}
          enabled={siteContent.seasonalSpotlightEnabled !== false}
          onExploreDestination={handleExploreFromExperience}
          onBookSeasonal={() => scrollToSection('contact')}
        />

        <JourneyDashboard
          activeTab={activeDashboardTab}
          activeToursSubTab={activeToursSubTab}
          onChangeToursSubTab={setActiveToursSubTab}
          hasMapsKey={Boolean(MAPS_API_KEY)}
          reservedTransfer={reservedTransfer}
          onReserveTransfer={(transfer) => setReservedTransfer(transfer)}
          onBookTransferOnline={handleBookTransferOnline}
          selectedPackageId={selectedPackageId}
          onSelectPackage={handleSelectPackage}
          onCustomizePackage={handleCustomizePackage}
          customTourState={customTourState}
          onChangeTourState={setCustomTourState}
          onLockTourIntoBooking={handleLockCustomTourIntoBooking}
          bookedActivities={bookedActivities}
          onToggleActivityReservation={handleToggleActivityReservation}
          onBookActivityOnline={handleBookActivityOnline}
          bookedCityTours={bookedCityTours}
          onToggleCityTour={handleToggleCityTour}
          onBookCityTourOnline={handleBookCityTourOnline}
        />

        <DestinationExplorer
          activeDestinationId={activeExplorerId}
          onSelectDestinationId={setActiveExplorerId}
          selectedDestinationIds={customTourState.stopIds}
          onToggleDestination={handleToggleDestination}
          onProceedToBooking={() => handleOpenDashboardTab('tours', 'customize')}
          onBookDestinationOnline={handleBookDestinationOnline}
        />

        <ExperiencesSection
          onExploreDestination={handleExploreFromExperience}
          onBookExperienceOnline={handleBookDestinationOnline}
        />

        <AboutSection displayMode={displayMode} />

        <BookingSection
          hasMapsKey={Boolean(MAPS_API_KEY)}
          selectedPackageId={selectedPackageId}
          onChangePackageId={setSelectedPackageId}
          customTourState={customTourState}
          onChangeCustomTourState={setCustomTourState}
          onToggleDestination={handleToggleDestination}
          reservedTransfer={reservedTransfer}
          onClearTransfer={() => setReservedTransfer(null)}
          bookedActivities={bookedActivities}
          onRemoveActivity={handleRemoveActivity}
          bookedCityTours={bookedCityTours}
          onRemoveCityTour={handleRemoveCityTour}
          appliedPromoCode={appliedPromoCode}
        />
      </main>

      <Footer
        displayMode={displayMode}
        onSelectDashboardTab={handleOpenDashboardTab}
        onOpenAdmin={() => navigateTo('/admin')}
      />

      <VisitorOccasionControls
        theme={activeOccasion}
        visitorPrefs={visitorPrefs}
        onChangePrefs={setVisitorPrefs}
        isPreviewActive={Boolean(previewTheme)}
        onExitPreviewToAdmin={() => {
          setPreviewTheme(null);
          navigateTo('/admin');
        }}
      />

      {/* Persistent Public Concierge Dock: WhatsApp, Email & Online Booking */}
      <div
        aria-label="Quick online booking and concierge channels"
        className="fixed right-4 bottom-4 z-40 flex items-center gap-2 rounded-2xl border border-white/15 bg-[#06122B]/85 p-1.5 shadow-[0_14px_40px_rgba(2,8,23,0.75)] backdrop-blur-xl sm:right-6 sm:bottom-6"
      >
        <a
          href={quickWhatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat or book via WhatsApp"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-xs font-medium text-emerald-100 transition-colors hover:bg-emerald-500/30 whitespace-nowrap"
        >
          <MessageCircle className="h-4 w-4 text-emerald-300" aria-hidden="true" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>
        <a
          href={quickEmailHref}
          aria-label="Send booking inquiry via Email"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/15 hover:text-white whitespace-nowrap"
        >
          <Mail className="h-4 w-4 text-blue-300" aria-hidden="true" />
          <span className="hidden sm:inline">Email</span>
        </a>
        <button
          type="button"
          onClick={() => scrollToSection('contact')}
          style={
            isFullActive
              ? { backgroundColor: activeOccasion.palette.accentHex }
              : undefined
          }
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-medium text-white shadow-[0_4px_16px_rgba(37,99,235,0.45)] transition-all hover:brightness-110 whitespace-nowrap cursor-pointer"
        >
          <CalendarCheck className="h-4 w-4" aria-hidden="true" />
          <span>Book Online</span>
        </button>
      </div>
    </div>
  );

  const activeView = isAdminRoute ? (
    <AdminPortal
      hasMapsKey={Boolean(MAPS_API_KEY)}
      onExitToSite={() => navigateTo('/')}
    />
  ) : (
    content
  );

  if (!MAPS_API_KEY) {
    return activeView;
  }

  return (
    <APIProvider apiKey={MAPS_API_KEY} language="en" region="LK">
      {activeView}
    </APIProvider>
  );
}
