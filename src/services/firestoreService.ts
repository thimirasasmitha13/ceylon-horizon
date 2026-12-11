import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ActivityItem,
  CatalogConfig,
  CityTourItem,
  DEFAULT_CATALOG_CONFIG,
  TransferVehicle,
} from '../config/catalogConfig';
import {
  DESTINATIONS,
  Destination,
  TOUR_PACKAGES,
  TourPackage,
} from '../data/sriLankaData';
import {
  BUILTIN_OCCASION_THEMES,
  OccasionDisplayMode,
  SpecialOccasionTheme,
} from '../config/specialOccasions';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { AdminProfile } from '../context/AuthContext';
import { SupportedCurrency } from '../context/CurrencyContext';

export const DEFAULT_BRAND_LOGO =
  '/src/assets/images/ceylon_horizon_logo_1796909123548.jpg';

export interface SiteContentConfig {
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  aboutTitle: string;
  aboutSubtitle: string;
  conciergeEmail: string;
  conciergePhone: string;
  conciergeWhatsapp: string;
  officeAddress: string;
  brandLogoUrl: string;
  activeOccasionId: string;
  occasionDisplayMode: OccasionDisplayMode;
  seasonalMode: string;
  seasonalModeEnabled: boolean;
  seasonalAutoSchedule: boolean;
  seasonalEffectsEnabled: boolean;
  seasonalSpotlightEnabled: boolean;
  seasonalBannerText: string;
}

export const DEFAULT_SITE_CONTENT: SiteContentConfig = {
  heroEyebrow: 'Sri Lanka · Private Editions',
  heroTitle: 'Beyond Travel, Discover Sri Lanka',
  heroSubtitle:
    'Private seaplane routes, secluded tea-country estates, and after-hours access to ancient citadels—curated across Sri Lanka with quiet architectural precision.',
  aboutTitle: 'Curated With Architectural Precision',
  aboutSubtitle:
    'From Colombo studios to Galle Fort courtyards, our aviation, wildlife, and estate specialists orchestrate seamless private journeys across Sri Lanka.',
  conciergeEmail: 'concierge@ceylonhorizon.lk',
  conciergePhone: '+94 11 269 4800',
  conciergeWhatsapp: '+94 77 123 4567',
  officeAddress: '42 Ward Place, Colombo 07 · Lighthouse Street, Galle Fort',
  brandLogoUrl: DEFAULT_BRAND_LOGO,
  activeOccasionId: 'default',
  occasionDisplayMode: 'full',
  seasonalMode: 'default',
  seasonalModeEnabled: false,
  seasonalAutoSchedule: false,
  seasonalEffectsEnabled: true,
  seasonalSpotlightEnabled: true,
  seasonalBannerText: '',
};

export interface AdminFleetVehicle extends TransferVehicle {
  active: boolean;
  sortOrder: number;
}

export interface AdminTourPackage extends TourPackage {
  active: boolean;
}

export interface AdminCityTour extends CityTourItem {
  active: boolean;
}

export interface AdminActivity extends ActivityItem {
  active: boolean;
}

export interface AdminDestination extends Destination {
  recommendedNights: number;
  nightlyEstateUsd: number;
  lat: number;
  lng: number;
  active: boolean;
}

export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface BookingRecord {
  id: string;
  referenceCode: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  packageId: string;
  packageName: string;
  travelWindow: string;
  guests: number;
  destinations: string[];
  transferSummary?: string;
  transferKm?: number;
  transferUsd?: number;
  cityToursSummary?: string;
  activitiesSummary?: string;
  totalUsd: number;
  currencyCode: SupportedCurrency;
  notes?: string;
  status: BookingStatus;
  customerId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CustomerRecord {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  country?: string;
  preferredCurrency: SupportedCurrency;
  vipTier: 'Standard' | 'Priority' | 'Sovereign';
  bookingsCount: number;
  lifetimeValueUsd: number;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MediaAssetRecord {
  id: string;
  title: string;
  category: 'Hero' | 'Destination' | 'Tour' | 'Activity' | 'Fleet' | 'Occasion';
  url: string;
  storagePath: string;
  altText: string;
  mimeType: string;
  sizeBytes: number;
  uploadedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OccasionThemeStudioRecord {
  id: string;
  name: string;
  category: SpecialOccasionTheme['category'];
  isCustom: boolean;
  published: boolean;
  hasUnpublishedChanges: boolean;
  publishedTheme: SpecialOccasionTheme;
  draftTheme: SpecialOccasionTheme;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminOperationalSettings {
  id: string;
  defaultCurrency: SupportedCurrency;
  exchangeMarkupPercent: number;
  emailNotificationsEnabled: boolean;
  alertRecipientEmail: string;
  whatsappNotificationsEnabled: boolean;
  whatsappBusinessNumber: string;
  autoReplyTemplate: string;
}

export const DEFAULT_ADMIN_SETTINGS: AdminOperationalSettings = {
  id: 'operations',
  defaultCurrency: 'USD',
  exchangeMarkupPercent: 0,
  emailNotificationsEnabled: true,
  alertRecipientEmail: 'concierge@ceylonhorizon.lk',
  whatsappNotificationsEnabled: false,
  whatsappBusinessNumber: '+94771234567',
  autoReplyTemplate:
    'Ayubowan from Ceylon Horizon. Your Sri Lanka itinerary dossier has been received by our Colombo desk.',
};

export function sanitizeId(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned.length >= 2 ? cleaned : `item-${Date.now()}`;
}

function clampStr(val: string | undefined, max: number, fallback = ''): string {
  const s = (val ?? fallback).trim();
  return s.slice(0, max);
}

// ---------------------------------------------------------------------------
// Public Storefront Catalog Loader (Graceful Defaults + Firestore Overlay)
// ---------------------------------------------------------------------------
export interface LoadedStorefrontCatalog {
  config: CatalogConfig;
  packages: TourPackage[];
  destinations: Destination[];
  siteContent: SiteContentConfig;
  customThemesMap: Record<string, SpecialOccasionTheme>;
  fromFirestore: boolean;
}

export async function loadPublishedCatalog(): Promise<LoadedStorefrontCatalog> {
  const nextConfig: CatalogConfig = {
    ...DEFAULT_CATALOG_CONFIG,
    transfer: { ...DEFAULT_CATALOG_CONFIG.transfer },
    tourBuilder: {
      ...DEFAULT_CATALOG_CONFIG.tourBuilder,
      destinationPricing: {
        ...DEFAULT_CATALOG_CONFIG.tourBuilder.destinationPricing,
      },
    },
  };
  let nextPackages = [...TOUR_PACKAGES];
  let nextDestinations = [...DESTINATIONS];
  let nextContent = { ...DEFAULT_SITE_CONTENT };
  const customThemesMap: Record<string, SpecialOccasionTheme> = {};
  let fromFirestore = false;

  try {
    const [
      fleetSnap,
      pkgSnap,
      citySnap,
      actSnap,
      destSnap,
      pricingSnap,
      contentSnap,
      themesSnap,
    ] = await Promise.all([
      getDocs(query(collection(db, 'fleetVehicles'), where('active', '==', true), limit(25))),
      getDocs(query(collection(db, 'tourPackages'), where('active', '==', true), limit(25))),
      getDocs(query(collection(db, 'cityTours'), where('active', '==', true), limit(25))),
      getDocs(query(collection(db, 'activities'), where('active', '==', true), limit(50))),
      getDocs(query(collection(db, 'destinations'), where('active', '==', true), limit(30))),
      getDoc(doc(db, 'siteConfig', 'pricing')),
      getDoc(doc(db, 'siteConfig', 'content')),
      getDocs(query(collection(db, 'specialOccasionThemes'), where('published', '==', true), limit(80))),
    ]);

    if (!fleetSnap.empty) {
      fromFirestore = true;
      nextConfig.transfer.vehicles = fleetSnap.docs
        .map((d) => d.data() as AdminFleetVehicle)
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    }

    if (!pkgSnap.empty) {
      fromFirestore = true;
      nextPackages = pkgSnap.docs.map((d) => d.data() as AdminTourPackage);
    }

    if (!citySnap.empty) {
      fromFirestore = true;
      nextConfig.cityTours = citySnap.docs.map((d) => d.data() as AdminCityTour);
    }

    if (!actSnap.empty) {
      fromFirestore = true;
      nextConfig.activities = actSnap.docs.map((d) => d.data() as AdminActivity);
    }

    if (!destSnap.empty) {
      fromFirestore = true;
      const loadedDests = destSnap.docs.map((d) => d.data() as AdminDestination);
      nextDestinations = loadedDests.map((d) => ({
        ...d,
        svgContourType:
          d.svgContourType === 'highlands' || d.svgContourType === 'ocean'
            ? d.svgContourType
            : undefined,
      }));
      const pricingMap: typeof nextConfig.tourBuilder.destinationPricing = {};
      for (const d of loadedDests) {
        pricingMap[d.id] = {
          destinationId: d.id,
          recommendedNights: d.recommendedNights,
          nightlyEstateUsd: d.nightlyEstateUsd,
          lat: d.lat,
          lng: d.lng,
        };
      }
      nextConfig.tourBuilder.destinationPricing = pricingMap;
    }

    if (pricingSnap.exists()) {
      fromFirestore = true;
      const p = pricingSnap.data();
      if (typeof p.roundTripDiscountRate === 'number') {
        nextConfig.transfer.roundTripDiscountRate = p.roundTripDiscountRate;
      }
      if (typeof p.baseLogisticsPerDayUsd === 'number') {
        nextConfig.tourBuilder.baseLogisticsPerDayUsd = p.baseLogisticsPerDayUsd;
      }
      if (typeof p.additionalGuestPerNightUsd === 'number') {
        nextConfig.tourBuilder.additionalGuestPerNightUsd =
          p.additionalGuestPerNightUsd;
      }
      if (Array.isArray(p.accommodationTiers) && p.accommodationTiers.length > 0) {
        nextConfig.tourBuilder.accommodationTiers = p.accommodationTiers;
      }
      if (Array.isArray(p.transportOptions) && p.transportOptions.length > 0) {
        nextConfig.tourBuilder.transportOptions = p.transportOptions;
      }
    }

    if (!themesSnap.empty) {
      fromFirestore = true;
      for (const docSnap of themesSnap.docs) {
        const d = docSnap.data() as { publishedJson?: string };
        if (typeof d.publishedJson === 'string') {
          try {
            const parsed = JSON.parse(d.publishedJson) as SpecialOccasionTheme;
            if (parsed && parsed.id) {
              customThemesMap[parsed.id] = { ...parsed, published: true };
            }
          } catch {
            // Skip malformed stored theme JSON
          }
        }
      }
    }

    if (contentSnap.exists()) {
      fromFirestore = true;
      const c = contentSnap.data() as Partial<SiteContentConfig>;
      const resolvedId =
        c.activeOccasionId ||
        (c.seasonalModeEnabled === false ? 'default' : c.seasonalMode) ||
        'default';
      nextContent = {
        heroEyebrow: c.heroEyebrow || nextContent.heroEyebrow,
        heroTitle: c.heroTitle || nextContent.heroTitle,
        heroSubtitle: c.heroSubtitle || nextContent.heroSubtitle,
        aboutTitle: c.aboutTitle || nextContent.aboutTitle,
        aboutSubtitle: c.aboutSubtitle || nextContent.aboutSubtitle,
        conciergeEmail: c.conciergeEmail || nextContent.conciergeEmail,
        conciergePhone: c.conciergePhone || nextContent.conciergePhone,
        conciergeWhatsapp:
          c.conciergeWhatsapp || c.conciergePhone || nextContent.conciergeWhatsapp,
        officeAddress: c.officeAddress || nextContent.officeAddress,
        brandLogoUrl: c.brandLogoUrl || nextContent.brandLogoUrl,
        activeOccasionId:
          c.seasonalModeEnabled === false ? 'default' : resolvedId,
        occasionDisplayMode:
          c.occasionDisplayMode === 'subtle' ? 'subtle' : 'full',
        seasonalMode: c.seasonalMode || resolvedId,
        seasonalModeEnabled:
          typeof c.seasonalModeEnabled === 'boolean'
            ? c.seasonalModeEnabled
            : resolvedId !== 'default',
        seasonalAutoSchedule: false,
        seasonalEffectsEnabled:
          typeof c.seasonalEffectsEnabled === 'boolean'
            ? c.seasonalEffectsEnabled
            : nextContent.seasonalEffectsEnabled,
        seasonalSpotlightEnabled:
          typeof c.seasonalSpotlightEnabled === 'boolean'
            ? c.seasonalSpotlightEnabled
            : nextContent.seasonalSpotlightEnabled,
        seasonalBannerText:
          typeof c.seasonalBannerText === 'string'
            ? c.seasonalBannerText
            : nextContent.seasonalBannerText,
      };
    }
  } catch (err) {
    // Storefront gracefully stays functional with built-in catalog defaults on network interruption
    console.warn('Catalog loaded with local defaults:', err);
  }

  return {
    config: nextConfig,
    packages: nextPackages,
    destinations: nextDestinations,
    siteContent: nextContent,
    customThemesMap,
    fromFirestore,
  };
}

// ---------------------------------------------------------------------------
// Public Booking Submission (Strict Pending Create-Only)
// ---------------------------------------------------------------------------
export async function submitPublicBooking(input: {
  referenceCode: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  packageId: string;
  packageName: string;
  travelWindow: string;
  guests: number;
  destinations: string[];
  transferSummary?: string;
  transferKm?: number;
  transferUsd?: number;
  cityToursSummary?: string;
  activitiesSummary?: string;
  totalUsd: number;
  currencyCode: SupportedCurrency;
  notes?: string;
}): Promise<string> {
  const bookingId = sanitizeId(`bk-${Date.now()}-${Math.floor(Math.random() * 1000)}`);
  const payload = {
    id: bookingId,
    referenceCode: clampStr(input.referenceCode, 32, 'CH-BOOKING'),
    customerName: clampStr(input.customerName, 120, 'Guest'),
    customerEmail: clampStr(input.customerEmail, 160, 'guest@example.com'),
    customerPhone: clampStr(input.customerPhone, 40),
    packageId: clampStr(input.packageId, 80, 'custom'),
    packageName: clampStr(input.packageName, 140, 'Custom Island Circuit'),
    travelWindow: clampStr(input.travelWindow, 120, 'Flexible'),
    guests: Math.max(1, Math.min(30, Math.round(input.guests))),
    destinations: input.destinations.slice(0, 12).map((d) => clampStr(d, 60)),
    transferSummary: clampStr(input.transferSummary, 300),
    transferKm: Math.max(0, Math.min(5000, Math.round(input.transferKm ?? 0))),
    transferUsd: Math.max(0, Math.min(50000, Math.round(input.transferUsd ?? 0))),
    cityToursSummary: clampStr(input.cityToursSummary, 400),
    activitiesSummary: clampStr(input.activitiesSummary, 400),
    totalUsd: Math.max(0, Math.min(500000, Math.round(input.totalUsd))),
    currencyCode: input.currencyCode,
    notes: clampStr(input.notes, 1000),
    status: 'pending',
    customerId: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'bookings', bookingId), payload);
    return bookingId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `bookings/${bookingId}`);
  }
}

// ---------------------------------------------------------------------------
// Explicit Admin Database Seed (Publishes Initial Sri Lanka Catalog Once)
// ---------------------------------------------------------------------------
export async function seedDefaultCatalogToFirestore(): Promise<void> {
  try {
    const batch = writeBatch(db);

    DEFAULT_CATALOG_CONFIG.transfer.vehicles.forEach((v, idx) => {
      const ref = doc(db, 'fleetVehicles', v.id);
      batch.set(ref, {
        ...v,
        active: true,
        sortOrder: idx,
        updatedAt: serverTimestamp(),
      });
    });

    TOUR_PACKAGES.forEach((pkg) => {
      const ref = doc(db, 'tourPackages', pkg.id);
      batch.set(ref, {
        ...pkg,
        active: true,
        updatedAt: serverTimestamp(),
      });
    });

    DEFAULT_CATALOG_CONFIG.cityTours.forEach((cityTour) => {
      const ref = doc(db, 'cityTours', cityTour.id);
      batch.set(ref, {
        ...cityTour,
        active: true,
        updatedAt: serverTimestamp(),
      });
    });

    DEFAULT_CATALOG_CONFIG.activities.forEach((act) => {
      const ref = doc(db, 'activities', act.id);
      batch.set(ref, {
        ...act,
        active: true,
        updatedAt: serverTimestamp(),
      });
    });

    DESTINATIONS.forEach((dest) => {
      const p = DEFAULT_CATALOG_CONFIG.tourBuilder.destinationPricing[dest.id];
      const ref = doc(db, 'destinations', dest.id);
      batch.set(ref, {
        id: dest.id,
        name: dest.name,
        region: dest.region,
        category: dest.category,
        coordinates: dest.coordinates,
        elevationOrCoast: dest.elevationOrCoast,
        bestSeason: dest.bestSeason,
        tagline: dest.tagline,
        description: dest.description,
        highlights: dest.highlights,
        stayStyle: dest.stayStyle,
        image: dest.image ?? '',
        imageAlt: dest.imageAlt,
        svgContourType: dest.svgContourType ?? 'none',
        recommendedNights: p?.recommendedNights ?? 2,
        nightlyEstateUsd: p?.nightlyEstateUsd ?? 450,
        lat: p?.lat ?? 7.2906,
        lng: p?.lng ?? 80.6337,
        active: true,
        updatedAt: serverTimestamp(),
      });
    });

    batch.set(doc(db, 'siteConfig', 'pricing'), {
      configType: 'pricing',
      roundTripDiscountRate: DEFAULT_CATALOG_CONFIG.transfer.roundTripDiscountRate,
      baseLogisticsPerDayUsd: DEFAULT_CATALOG_CONFIG.tourBuilder.baseLogisticsPerDayUsd,
      additionalGuestPerNightUsd:
        DEFAULT_CATALOG_CONFIG.tourBuilder.additionalGuestPerNightUsd,
      accommodationTiers: DEFAULT_CATALOG_CONFIG.tourBuilder.accommodationTiers,
      transportOptions: DEFAULT_CATALOG_CONFIG.tourBuilder.transportOptions,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'siteConfig', 'content'), {
      configType: 'content',
      ...DEFAULT_SITE_CONTENT,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'adminSettings', 'operations'), {
      ...DEFAULT_ADMIN_SETTINGS,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'catalog-seed');
  }
}

// ---------------------------------------------------------------------------
// Admin Fetch Helpers (Bounded Queries)
// ---------------------------------------------------------------------------
export async function fetchAllAdminFleet(): Promise<AdminFleetVehicle[]> {
  try {
    const snap = await getDocs(query(collection(db, 'fleetVehicles'), limit(40)));
    return snap.docs
      .map((d) => d.data() as AdminFleetVehicle)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'fleetVehicles');
  }
}

export async function fetchAllAdminPackages(): Promise<AdminTourPackage[]> {
  try {
    const snap = await getDocs(query(collection(db, 'tourPackages'), limit(40)));
    return snap.docs.map((d) => d.data() as AdminTourPackage);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'tourPackages');
  }
}

export async function fetchAllAdminCityTours(): Promise<AdminCityTour[]> {
  try {
    const snap = await getDocs(query(collection(db, 'cityTours'), limit(40)));
    return snap.docs.map((d) => d.data() as AdminCityTour);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'cityTours');
  }
}

export async function fetchAllAdminActivities(): Promise<AdminActivity[]> {
  try {
    const snap = await getDocs(query(collection(db, 'activities'), limit(60)));
    return snap.docs.map((d) => d.data() as AdminActivity);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'activities');
  }
}

export async function fetchAllAdminDestinations(): Promise<AdminDestination[]> {
  try {
    const snap = await getDocs(query(collection(db, 'destinations'), limit(40)));
    return snap.docs.map((d) => d.data() as AdminDestination);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'destinations');
  }
}

export async function fetchBookingsAdmin(): Promise<BookingRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'bookings'), orderBy('createdAt', 'desc'), limit(100)),
    );
    return snap.docs.map((d) => d.data() as BookingRecord);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'bookings');
  }
}

export async function fetchCustomersAdmin(): Promise<CustomerRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'customers'), orderBy('updatedAt', 'desc'), limit(100)),
    );
    return snap.docs.map((d) => d.data() as CustomerRecord);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'customers');
  }
}

export async function fetchMediaAssetsAdmin(): Promise<MediaAssetRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'mediaAssets'), orderBy('createdAt', 'desc'), limit(100)),
    );
    return snap.docs.map((d) => d.data() as MediaAssetRecord);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'mediaAssets');
  }
}

export async function fetchAdminTeam(): Promise<AdminProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(30)));
    return snap.docs.map((d) => d.data() as AdminProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'admins');
  }
}

export async function fetchAdminSettings(): Promise<AdminOperationalSettings> {
  try {
    const snap = await getDoc(doc(db, 'adminSettings', 'operations'));
    if (snap.exists()) {
      return snap.data() as AdminOperationalSettings;
    }
    return DEFAULT_ADMIN_SETTINGS;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'adminSettings/operations');
  }
}

// ---------------------------------------------------------------------------
// Admin Mutation Helpers (Strictly Key-Validated)
// ---------------------------------------------------------------------------
export async function saveFleetVehicle(vehicle: AdminFleetVehicle): Promise<void> {
  const id = sanitizeId(vehicle.id);
  const path = `fleetVehicles/${id}`;
  try {
    await setDoc(doc(db, 'fleetVehicles', id), {
      id,
      name: clampStr(vehicle.name, 120),
      category: clampStr(vehicle.category, 60),
      seats: Math.max(1, Math.min(24, Number(vehicle.seats) || 2)),
      luggage: Math.max(0, Math.min(30, Number(vehicle.luggage) || 2)),
      baseFareUsd: Math.max(0, Math.min(5000, Number(vehicle.baseFareUsd) || 0)),
      perKmUsd: Math.max(0, Math.min(100, Number(vehicle.perKmUsd) || 0)),
      airportMeetGreetUsd: Math.max(
        0,
        Math.min(1000, Number(vehicle.airportMeetGreetUsd) || 0),
      ),
      description: clampStr(vehicle.description, 400),
      amenities: vehicle.amenities.slice(0, 10).map((a) => clampStr(a, 80)),
      active: Boolean(vehicle.active),
      sortOrder: Number(vehicle.sortOrder) || 0,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteFleetVehicle(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'fleetVehicles', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `fleetVehicles/${id}`);
  }
}

export async function saveTourPackage(pkg: AdminTourPackage): Promise<void> {
  const id = sanitizeId(pkg.id);
  try {
    await setDoc(doc(db, 'tourPackages', id), {
      id,
      name: clampStr(pkg.name, 140),
      duration: clampStr(pkg.duration, 60),
      route: clampStr(pkg.route, 200),
      guests: clampStr(pkg.guests, 60),
      pricePerGuest: Math.max(0, Math.min(100000, Number(pkg.pricePerGuest) || 0)),
      summary: clampStr(pkg.summary, 500),
      image: clampStr(pkg.image, 500, '/src/assets/images/dest_ella_highlands_1796904503809.jpg'),
      imageAlt: clampStr(pkg.imageAlt, 240, pkg.name),
      inclusions: (pkg.inclusions.length > 0 ? pkg.inclusions : ['Private chauffeur'])
        .slice(0, 12)
        .map((i) => clampStr(i, 160)),
      destinationIds: (pkg.destinationIds.length > 0 ? pkg.destinationIds : ['sigiriya'])
        .slice(0, 12)
        .map((d) => sanitizeId(d)),
      active: Boolean(pkg.active),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `tourPackages/${id}`);
  }
}

export async function deleteTourPackage(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'tourPackages', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `tourPackages/${id}`);
  }
}

export async function saveCityTour(tour: AdminCityTour): Promise<void> {
  const id = sanitizeId(tour.id);
  try {
    await setDoc(doc(db, 'cityTours', id), {
      id,
      city: clampStr(tour.city, 80),
      title: clampStr(tour.title, 140),
      duration: clampStr(tour.duration, 80),
      pricePerGuestUsd: Math.max(0, Math.min(10000, Number(tour.pricePerGuestUsd) || 0)),
      privateVehicleAddonUsd: Math.max(
        0,
        Math.min(5000, Number(tour.privateVehicleAddonUsd) || 0),
      ),
      startTimes: (tour.startTimes.length > 0 ? tour.startTimes : ['09:00 AM'])
        .slice(0, 6)
        .map((s) => clampStr(s, 60)),
      routeStops: (tour.routeStops.length > 0 ? tour.routeStops : [tour.city])
        .slice(0, 10)
        .map((s) => clampStr(s, 100)),
      description: clampStr(tour.description, 500),
      image: clampStr(tour.image, 500, '/src/assets/images/dest_galle_fort_1796904503646.jpg'),
      imageAlt: clampStr(tour.imageAlt, 240, tour.title),
      active: Boolean(tour.active),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `cityTours/${id}`);
  }
}

export async function deleteCityTour(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'cityTours', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `cityTours/${id}`);
  }
}

export async function saveActivity(act: AdminActivity): Promise<void> {
  const id = sanitizeId(act.id);
  try {
    await setDoc(doc(db, 'activities', id), {
      id,
      title: clampStr(act.title, 140),
      category: act.category,
      region: clampStr(act.region, 100),
      destinationId: sanitizeId(act.destinationId || 'yala'),
      duration: clampStr(act.duration, 80),
      pricePerGuestUsd: Math.max(0, Math.min(25000, Number(act.pricePerGuestUsd) || 0)),
      privateCharterAddonUsd: Math.max(
        0,
        Math.min(25000, Number(act.privateCharterAddonUsd) || 0),
      ),
      minGuests: Math.max(1, Math.min(20, Number(act.minGuests) || 1)),
      maxGuests: Math.max(1, Math.min(40, Number(act.maxGuests) || 6)),
      timeSlots: (act.timeSlots.length > 0 ? act.timeSlots : ['06:00 AM'])
        .slice(0, 6)
        .map((s) => clampStr(s, 60)),
      description: clampStr(act.description, 500),
      highlights: (act.highlights.length > 0 ? act.highlights : ['Private naturalist'])
        .slice(0, 10)
        .map((h) => clampStr(h, 120)),
      image: clampStr(act.image, 500, '/src/assets/images/dest_yala_leopard_1796904504124.jpg'),
      imageAlt: clampStr(act.imageAlt, 240, act.title),
      active: Boolean(act.active),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `activities/${id}`);
  }
}

export async function deleteActivity(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'activities', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `activities/${id}`);
  }
}

export async function saveDestination(dest: AdminDestination): Promise<void> {
  const id = sanitizeId(dest.id);
  try {
    await setDoc(doc(db, 'destinations', id), {
      id,
      name: clampStr(dest.name, 100),
      region: clampStr(dest.region, 100),
      category: dest.category,
      coordinates: clampStr(dest.coordinates, 80),
      elevationOrCoast: clampStr(dest.elevationOrCoast, 80),
      bestSeason: clampStr(dest.bestSeason, 80),
      tagline: clampStr(dest.tagline, 200),
      description: clampStr(dest.description, 700),
      highlights: (dest.highlights.length > 0 ? dest.highlights : ['Private curation'])
        .slice(0, 10)
        .map((h) => clampStr(h, 140)),
      stayStyle: clampStr(dest.stayStyle, 140),
      image: clampStr(dest.image, 500),
      imageAlt: clampStr(dest.imageAlt, 240, dest.name),
      svgContourType:
        dest.svgContourType === 'highlands' || dest.svgContourType === 'ocean'
          ? dest.svgContourType
          : 'none',
      recommendedNights: Math.max(1, Math.min(14, Number(dest.recommendedNights) || 2)),
      nightlyEstateUsd: Math.max(50, Math.min(20000, Number(dest.nightlyEstateUsd) || 450)),
      lat: Math.max(5.5, Math.min(10.5, Number(dest.lat) || 7.29)),
      lng: Math.max(79.4, Math.min(82.2, Number(dest.lng) || 80.63)),
      active: Boolean(dest.active),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `destinations/${id}`);
  }
}

export async function deleteDestination(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'destinations', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `destinations/${id}`);
  }
}

export async function savePricingSiteConfig(config: CatalogConfig): Promise<void> {
  try {
    await setDoc(doc(db, 'siteConfig', 'pricing'), {
      configType: 'pricing',
      roundTripDiscountRate: Math.max(
        0,
        Math.min(0.5, Number(config.transfer.roundTripDiscountRate) || 0),
      ),
      baseLogisticsPerDayUsd: Math.max(
        0,
        Math.min(5000, Number(config.tourBuilder.baseLogisticsPerDayUsd) || 0),
      ),
      additionalGuestPerNightUsd: Math.max(
        0,
        Math.min(5000, Number(config.tourBuilder.additionalGuestPerNightUsd) || 0),
      ),
      accommodationTiers: config.tourBuilder.accommodationTiers.slice(0, 6),
      transportOptions: config.tourBuilder.transportOptions.slice(0, 6),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'siteConfig/pricing');
  }
}

export async function saveContentSiteConfig(content: SiteContentConfig): Promise<void> {
  try {
    await setDoc(doc(db, 'siteConfig', 'content'), {
      configType: 'content',
      heroEyebrow: clampStr(content.heroEyebrow, 120),
      heroTitle: clampStr(content.heroTitle, 180),
      heroSubtitle: clampStr(content.heroSubtitle, 400),
      aboutTitle: clampStr(content.aboutTitle, 180),
      aboutSubtitle: clampStr(content.aboutSubtitle, 500),
      conciergeEmail: clampStr(content.conciergeEmail, 140),
      conciergePhone: clampStr(content.conciergePhone, 60),
      conciergeWhatsapp: clampStr(
        content.conciergeWhatsapp || content.conciergePhone,
        60,
        '+94 77 123 4567',
      ),
      officeAddress: clampStr(content.officeAddress, 200),
      brandLogoUrl: clampStr(
        content.brandLogoUrl || DEFAULT_BRAND_LOGO,
        800,
        DEFAULT_BRAND_LOGO,
      ),
      activeOccasionId: clampStr(
        content.activeOccasionId || content.seasonalMode || 'default',
        100,
        'default',
      ),
      occasionDisplayMode:
        content.occasionDisplayMode === 'subtle' ? 'subtle' : 'full',
      seasonalMode: clampStr(
        content.activeOccasionId || content.seasonalMode || 'default',
        100,
        'default',
      ),
      seasonalModeEnabled: content.seasonalModeEnabled !== false,
      seasonalAutoSchedule: false,
      seasonalEffectsEnabled: content.seasonalEffectsEnabled !== false,
      seasonalSpotlightEnabled: content.seasonalSpotlightEnabled !== false,
      seasonalBannerText: clampStr(content.seasonalBannerText, 200, ''),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'siteConfig/content');
  }
}

// ---------------------------------------------------------------------------
// Special Occasion Studio Persistence (Drafts, Publish, Custom Themes, Restore)
// ---------------------------------------------------------------------------
export async function fetchAllOccasionThemesAdmin(): Promise<OccasionThemeStudioRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'specialOccasionThemes'), limit(100)),
    );
    const list: OccasionThemeStudioRecord[] = [];
    for (const docSnap of snap.docs) {
      const raw = docSnap.data() as {
        id: string;
        name: string;
        category: SpecialOccasionTheme['category'];
        isCustom: boolean;
        published: boolean;
        hasUnpublishedChanges: boolean;
        publishedJson: string;
        draftJson: string;
        createdAt?: unknown;
        updatedAt?: unknown;
      };
      try {
        const publishedTheme = JSON.parse(raw.publishedJson) as SpecialOccasionTheme;
        const draftTheme = JSON.parse(raw.draftJson) as SpecialOccasionTheme;
        list.push({
          id: raw.id,
          name: raw.name,
          category: raw.category,
          isCustom: Boolean(raw.isCustom),
          published: Boolean(raw.published),
          hasUnpublishedChanges: Boolean(raw.hasUnpublishedChanges),
          publishedTheme,
          draftTheme,
          createdAt: raw.createdAt,
          updatedAt: raw.updatedAt,
        });
      } catch {
        // Ignore corrupted doc
      }
    }
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'specialOccasionThemes');
  }
}

export async function saveOccasionThemeStudio(
  theme: SpecialOccasionTheme,
  opts: { publishNow: boolean },
): Promise<void> {
  const id = sanitizeId(theme.id);
  const cleanTheme: SpecialOccasionTheme = {
    ...theme,
    id,
    published: opts.publishNow ? true : Boolean(theme.published),
    hasUnpublishedChanges: !opts.publishNow,
  };
  const docRef = doc(db, 'specialOccasionThemes', id);
  const existing = await getDoc(docRef);
  const draftJson = JSON.stringify(cleanTheme).slice(0, 23800);

  let publishedJson = draftJson;
  let isPublished = opts.publishNow;
  if (!opts.publishNow && existing.exists()) {
    const prev = existing.data() as { publishedJson?: string; published?: boolean };
    if (prev.publishedJson) publishedJson = prev.publishedJson;
    isPublished = Boolean(prev.published);
  } else if (!opts.publishNow && id in BUILTIN_OCCASION_THEMES) {
    const base = BUILTIN_OCCASION_THEMES[id as keyof typeof BUILTIN_OCCASION_THEMES];
    publishedJson = JSON.stringify(base).slice(0, 23800);
  }

  try {
    if (existing.exists()) {
      await updateDoc(docRef, {
        name: clampStr(cleanTheme.name, 120, 'Custom Occasion'),
        category: cleanTheme.category,
        published: isPublished,
        hasUnpublishedChanges: !opts.publishNow,
        publishedJson,
        draftJson,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        id,
        name: clampStr(cleanTheme.name, 120, 'Custom Occasion'),
        category: cleanTheme.category,
        isCustom: Boolean(cleanTheme.isCustom || !(id in BUILTIN_OCCASION_THEMES)),
        published: isPublished,
        hasUnpublishedChanges: !opts.publishNow,
        publishedJson,
        draftJson,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `specialOccasionThemes/${id}`);
  }
}

export async function publishOccasionThemeById(themeId: string): Promise<void> {
  const id = sanitizeId(themeId);
  const docRef = doc(db, 'specialOccasionThemes', id);
  const existing = await getDoc(docRef);
  if (!existing.exists()) return;
  const raw = existing.data() as { draftJson?: string; name?: string };
  let parsed: SpecialOccasionTheme | null = null;
  try {
    if (raw.draftJson) {
      parsed = JSON.parse(raw.draftJson) as SpecialOccasionTheme;
      parsed.published = true;
      parsed.hasUnpublishedChanges = false;
    }
  } catch {
    parsed = null;
  }
  const nextJson = parsed ? JSON.stringify(parsed).slice(0, 23800) : raw.draftJson || '{}';
  try {
    await updateDoc(docRef, {
      published: true,
      hasUnpublishedChanges: false,
      publishedJson: nextJson,
      draftJson: nextJson,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `specialOccasionThemes/${id}`);
  }
}

export async function deleteOccasionThemeAdmin(themeId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'specialOccasionThemes', themeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `specialOccasionThemes/${themeId}`);
  }
}

export async function activateOccasionOnSite(params: {
  siteContent: SiteContentConfig;
  occasionId: string;
  displayMode: OccasionDisplayMode;
}): Promise<void> {
  const isDefault = params.occasionId === 'default';
  await saveContentSiteConfig({
    ...params.siteContent,
    activeOccasionId: params.occasionId,
    seasonalMode: params.occasionId,
    occasionDisplayMode: params.displayMode,
    seasonalModeEnabled: !isDefault,
    seasonalAutoSchedule: false,
  });
}

export async function restoreOriginalWebsiteDesign(
  siteContent: SiteContentConfig,
): Promise<void> {
  await saveContentSiteConfig({
    ...siteContent,
    activeOccasionId: 'default',
    seasonalMode: 'default',
    seasonalModeEnabled: false,
    seasonalAutoSchedule: false,
    seasonalBannerText: '',
  });
}

export async function saveMediaAsset(
  asset: Omit<MediaAssetRecord, 'createdAt' | 'updatedAt'>,
): Promise<void> {
  const id = sanitizeId(asset.id);
  try {
    await setDoc(doc(db, 'mediaAssets', id), {
      id,
      title: clampStr(asset.title, 120),
      category: asset.category,
      url: clampStr(asset.url, 800),
      storagePath: clampStr(asset.storagePath, 300),
      altText: clampStr(asset.altText, 240, asset.title),
      mimeType: clampStr(asset.mimeType, 80, 'image/jpeg'),
      sizeBytes: Math.max(0, Math.min(52428800, Number(asset.sizeBytes) || 0)),
      uploadedBy: clampStr(asset.uploadedBy, 128, 'admin'),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `mediaAssets/${id}`);
  }
}

export async function deleteMediaAsset(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'mediaAssets', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `mediaAssets/${id}`);
  }
}

export async function updateBookingAdmin(
  bookingId: string,
  updates: {
    status: BookingStatus;
    notes?: string;
    totalUsd?: number;
    currencyCode?: SupportedCurrency;
    customerId?: string;
  },
): Promise<void> {
  try {
    const payload: Record<string, unknown> = {
      status: updates.status,
      updatedAt: serverTimestamp(),
    };
    if (updates.notes !== undefined) payload.notes = clampStr(updates.notes, 1000);
    if (updates.totalUsd !== undefined) {
      payload.totalUsd = Math.max(0, Math.min(500000, Math.round(updates.totalUsd)));
    }
    if (updates.currencyCode !== undefined) {
      payload.currencyCode = updates.currencyCode;
    }
    if (updates.customerId !== undefined) {
      payload.customerId = clampStr(updates.customerId, 120);
    }

    await updateDoc(doc(db, 'bookings', bookingId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `bookings/${bookingId}`);
  }
}

export async function deleteBookingAdmin(bookingId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'bookings', bookingId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `bookings/${bookingId}`);
  }
}

export async function saveCustomerAdmin(customer: CustomerRecord): Promise<void> {
  const id = sanitizeId(customer.id);
  const existing = await getDoc(doc(db, 'customers', id));
  try {
    if (existing.exists()) {
      await updateDoc(doc(db, 'customers', id), {
        fullName: clampStr(customer.fullName, 120),
        email: clampStr(customer.email, 160),
        phone: clampStr(customer.phone, 40),
        country: clampStr(customer.country, 80),
        preferredCurrency: customer.preferredCurrency,
        vipTier: customer.vipTier,
        bookingsCount: Math.max(0, Math.min(1000, Number(customer.bookingsCount) || 0)),
        lifetimeValueUsd: Math.max(
          0,
          Math.min(5000000, Number(customer.lifetimeValueUsd) || 0),
        ),
        notes: clampStr(customer.notes, 600),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'customers', id), {
        id,
        fullName: clampStr(customer.fullName, 120),
        email: clampStr(customer.email, 160),
        phone: clampStr(customer.phone, 40),
        country: clampStr(customer.country, 80),
        preferredCurrency: customer.preferredCurrency,
        vipTier: customer.vipTier,
        bookingsCount: Math.max(0, Math.min(1000, Number(customer.bookingsCount) || 0)),
        lifetimeValueUsd: Math.max(
          0,
          Math.min(5000000, Number(customer.lifetimeValueUsd) || 0),
        ),
        notes: clampStr(customer.notes, 600),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `customers/${id}`);
  }
}

export async function deleteCustomerAdmin(customerId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'customers', customerId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `customers/${customerId}`);
  }
}

export async function saveAdminOperationalSettings(
  settings: AdminOperationalSettings,
): Promise<void> {
  try {
    await setDoc(doc(db, 'adminSettings', 'operations'), {
      id: 'operations',
      defaultCurrency: settings.defaultCurrency,
      exchangeMarkupPercent: Math.max(
        0,
        Math.min(25, Number(settings.exchangeMarkupPercent) || 0),
      ),
      emailNotificationsEnabled: Boolean(settings.emailNotificationsEnabled),
      alertRecipientEmail: clampStr(settings.alertRecipientEmail, 160),
      whatsappNotificationsEnabled: Boolean(settings.whatsappNotificationsEnabled),
      whatsappBusinessNumber: clampStr(settings.whatsappBusinessNumber, 40),
      autoReplyTemplate: clampStr(settings.autoReplyTemplate, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'adminSettings/operations');
  }
}

export async function saveAdminTeamMember(member: AdminProfile): Promise<void> {
  const uid = member.uid.trim();
  const existing = await getDoc(doc(db, 'admins', uid));
  try {
    if (existing.exists()) {
      await updateDoc(doc(db, 'admins', uid), {
        displayName: clampStr(member.displayName, 100),
        role: member.role,
        status: member.status,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'admins', uid), {
        uid,
        email: clampStr(member.email, 160),
        displayName: clampStr(member.displayName, 100),
        role: member.role,
        status: member.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `admins/${uid}`);
  }
}

export async function removeAdminTeamMember(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `admins/${uid}`);
  }
}
