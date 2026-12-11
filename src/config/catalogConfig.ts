export interface TransferVehicle {
  id: string;
  name: string;
  category: string;
  seats: number;
  luggage: number;
  baseFareUsd: number;
  perKmUsd: number;
  airportMeetGreetUsd: number;
  description: string;
  amenities: string[];
}

export interface TransferHub {
  id: string;
  label: string;
  shortName: string;
  type: 'airport' | 'heritage' | 'highlands' | 'coast' | 'wildlife' | 'city';
  lat: number;
  lng: number;
}

export interface AccommodationTier {
  id: 'boutique' | 'heritage-luxury' | 'private-villa';
  name: string;
  multiplier: number;
  description: string;
}

export interface TransportOption {
  id: 'chauffeur-suv' | 'scenic-rail-suv' | 'seaplane-hops';
  name: string;
  flatAddonUsd: number;
  description: string;
}

export interface DestinationPricing {
  destinationId: string;
  recommendedNights: number;
  nightlyEstateUsd: number;
  lat: number;
  lng: number;
}

export type ActivityCategory = 'Safari' | 'Surfing' | 'Culture' | 'Ocean';

export interface ActivityItem {
  id: string;
  title: string;
  category: ActivityCategory;
  region: string;
  destinationId: string;
  duration: string;
  pricePerGuestUsd: number;
  privateCharterAddonUsd: number;
  minGuests: number;
  maxGuests: number;
  timeSlots: string[];
  description: string;
  highlights: string[];
  image: string;
  imageAlt: string;
}

export interface CityTourItem {
  id: string;
  city: string;
  title: string;
  duration: string;
  pricePerGuestUsd: number;
  privateVehicleAddonUsd: number;
  startTimes: string[];
  routeStops: string[];
  description: string;
  image: string;
  imageAlt: string;
}

export interface CatalogConfig {
  version: string;
  currency: 'USD';
  transfer: {
    roundTripDiscountRate: number;
    vehicles: TransferVehicle[];
    presetHubs: TransferHub[];
  };
  tourBuilder: {
    baseLogisticsPerDayUsd: number;
    additionalGuestPerNightUsd: number;
    accommodationTiers: AccommodationTier[];
    transportOptions: TransportOption[];
    destinationPricing: Record<string, DestinationPricing>;
  };
  activities: ActivityItem[];
  cityTours: CityTourItem[];
}

export const DEFAULT_CATALOG_CONFIG: CatalogConfig = {
  version: '2026.1',
  currency: 'USD',
  transfer: {
    roundTripDiscountRate: 0.08,
    vehicles: [
      {
        id: 'executive-sedan',
        name: 'Executive Hybrid Sedan',
        category: '1 – 3 Guests',
        seats: 3,
        luggage: 3,
        baseFareUsd: 35,
        perKmUsd: 0.85,
        airportMeetGreetUsd: 25,
        description: 'Quiet long-wheelbase cabin for solo travelers or couples.',
        amenities: ['Chilled bottled water', 'Onboard Wi-Fi', 'English-speaking chauffeur'],
      },
      {
        id: 'luxury-suv',
        name: 'Luxury 4x4 SUV',
        category: '1 – 4 Guests',
        seats: 4,
        luggage: 4,
        baseFareUsd: 55,
        perKmUsd: 1.25,
        airportMeetGreetUsd: 30,
        description: 'Air-suspended Land Cruiser Prado tailored for highland climbs & estates.',
        amenities: ['Leather captain seating', 'Cooler box & espresso', 'Luggage handling'],
      },
      {
        id: 'vip-mercedes-van',
        name: 'Private VIP Lounge Van',
        category: '4 – 8 Guests',
        seats: 8,
        luggage: 8,
        baseFareUsd: 75,
        perKmUsd: 1.55,
        airportMeetGreetUsd: 40,
        description: 'Spacious touring lounge with reclining seats for families & private groups.',
        amenities: ['Reclining lounge chairs', 'USB-C & Wi-Fi', 'Dedicated luggage bay'],
      },
    ],
    presetHubs: [
      {
        id: 'cmb-airport',
        label: 'Bandaranaike Intl Airport (CMB), Katunayake',
        shortName: 'CMB Airport',
        type: 'airport',
        lat: 7.1808,
        lng: 79.8841,
      },
      {
        id: 'hri-airport',
        label: 'Mattala Rajapaksa Intl Airport (HRI)',
        shortName: 'HRI Airport',
        type: 'airport',
        lat: 6.2845,
        lng: 81.1241,
      },
      {
        id: 'colombo-city',
        label: 'Colombo Fort & Galle Face, Colombo',
        shortName: 'Colombo',
        type: 'city',
        lat: 6.9271,
        lng: 79.8612,
      },
      {
        id: 'galle-fort',
        label: 'Galle Dutch Fort Lighthouse, Galle',
        shortName: 'Galle Fort',
        type: 'coast',
        lat: 6.0244,
        lng: 80.2194,
      },
      {
        id: 'mirissa-bay',
        label: 'Mirissa Crescent Bay, Matara',
        shortName: 'Mirissa',
        type: 'coast',
        lat: 5.9483,
        lng: 80.4716,
      },
      {
        id: 'ella-highlands',
        label: 'Ella Nine Arch & Tea Hills, Badulla',
        shortName: 'Ella',
        type: 'highlands',
        lat: 6.8667,
        lng: 81.0466,
      },
      {
        id: 'sigiriya-rock',
        label: 'Sigiriya Lion Rock Fortress, Matale',
        shortName: 'Sigiriya',
        type: 'heritage',
        lat: 7.957,
        lng: 80.7603,
      },
      {
        id: 'kandy-lake',
        label: 'Kandy Lake & Sacred Precinct, Kandy',
        shortName: 'Kandy',
        type: 'heritage',
        lat: 7.2906,
        lng: 80.6337,
      },
      {
        id: 'yala-gate',
        label: 'Yala National Park Palatupana Sanctuary',
        shortName: 'Yala',
        type: 'wildlife',
        lat: 6.2654,
        lng: 81.3982,
      },
      {
        id: 'nuwara-eliya',
        label: 'Lake Gregory & Tea Plateaus, Nuwara Eliya',
        shortName: 'Nuwara Eliya',
        type: 'highlands',
        lat: 6.9497,
        lng: 80.7891,
      },
      {
        id: 'trincomalee-bay',
        label: 'Nilaveli & Koneswaram Coast, Trincomalee',
        shortName: 'Trincomalee',
        type: 'coast',
        lat: 8.5874,
        lng: 81.2152,
      },
    ],
  },
  tourBuilder: {
    baseLogisticsPerDayUsd: 240,
    additionalGuestPerNightUsd: 110,
    accommodationTiers: [
      {
        id: 'boutique',
        name: 'Boutique Design Estates',
        multiplier: 1.0,
        description: 'Intimate architectural bungalows and cliffside boutique suites.',
      },
      {
        id: 'heritage-luxury',
        name: 'Heritage Luxury Collection',
        multiplier: 1.35,
        description: 'Five-star colonial mansions, tented camps, and iconic tea trails.',
      },
      {
        id: 'private-villa',
        name: 'Exclusive Private Villas',
        multiplier: 1.75,
        description: 'Full-estate buyouts with private butler, chef, and infinity pools.',
      },
    ],
    transportOptions: [
      {
        id: 'chauffeur-suv',
        name: 'Private Luxury 4x4 Chauffeur',
        flatAddonUsd: 0,
        description: 'Dedicated SUV and driver-guide across your full island arc.',
      },
      {
        id: 'scenic-rail-suv',
        name: 'Chauffeur SUV + Observation Rail',
        flatAddonUsd: 380,
        description: 'First-class highland rail charter from Kandy to Ella with luggage transfer.',
      },
      {
        id: 'seaplane-hops',
        name: 'Private Seaplane Air Transfers',
        flatAddonUsd: 1850,
        description: 'Cinnamon Air / private floatplane hops linking Colombo, Sigiriya, Kandy & South.',
      },
    ],
    destinationPricing: {
      sigiriya: { destinationId: 'sigiriya', recommendedNights: 2, nightlyEstateUsd: 460, lat: 7.957, lng: 80.7603 },
      ella: { destinationId: 'ella', recommendedNights: 2, nightlyEstateUsd: 440, lat: 6.8667, lng: 81.0466 },
      galle: { destinationId: 'galle', recommendedNights: 2, nightlyEstateUsd: 520, lat: 6.0329, lng: 80.2168 },
      kandy: { destinationId: 'kandy', recommendedNights: 2, nightlyEstateUsd: 420, lat: 7.2906, lng: 80.6337 },
      mirissa: { destinationId: 'mirissa', recommendedNights: 3, nightlyEstateUsd: 490, lat: 5.9483, lng: 80.4716 },
      yala: { destinationId: 'yala', recommendedNights: 2, nightlyEstateUsd: 580, lat: 6.3728, lng: 81.5169 },
      'nuwara-eliya': { destinationId: 'nuwara-eliya', recommendedNights: 2, nightlyEstateUsd: 450, lat: 6.9497, lng: 80.7891 },
      trincomalee: { destinationId: 'trincomalee', recommendedNights: 3, nightlyEstateUsd: 470, lat: 8.5874, lng: 81.2152 },
    },
  },
  activities: [
    {
      id: 'yala-dawn-leopard-safari',
      title: 'Yala Dawn Leopard Tracking',
      category: 'Safari',
      region: 'Yala National Park',
      destinationId: 'yala',
      duration: '4.5 Hours · Private 4x4',
      pricePerGuestUsd: 185,
      privateCharterAddonUsd: 160,
      minGuests: 1,
      maxGuests: 6,
      timeSlots: ['05:30 AM Dawn', '02:30 PM Golden Hour'],
      description:
        'Enter less-traveled Palatupana and Block 5 corridors in a custom photographic Defender with a senior leopard tracker and chilled bush breakfast.',
      highlights: ['Dedicated park tracker', 'Gourmet field breakfast', 'Binoculars & beanbags'],
      image: '/src/assets/images/dest_yala_leopard_1796904504124.jpg',
      imageAlt: 'Wild Sri Lankan leopard resting on a granite outcrop at twilight in Yala',
    },
    {
      id: 'weligama-private-surf',
      title: 'Southern Reef & Point Surf Coaching',
      category: 'Surfing',
      region: 'Mirissa & Weligama',
      destinationId: 'mirissa',
      duration: '3 Hours · ISA Coach',
      pricePerGuestUsd: 115,
      privateCharterAddonUsd: 95,
      minGuests: 1,
      maxGuests: 6,
      timeSlots: ['06:30 AM Glassy Swell', '04:00 PM Sunset Tide'],
      description:
        'Tailored wave selection across Weligama sandbars or Kabalana reef breaks with video stroke analysis, custom fibreglass boards, and fresh king coconut.',
      highlights: ['1-on-1 ISA coaching', 'Quiver of handcrafted boards', 'Drone/water footage'],
      image: '/src/assets/images/dest_mirissa_coast_1796904503312.jpg',
      imageAlt: 'Mirissa crescent shoreline and sapphire Indian Ocean swells',
    },
    {
      id: 'mirissa-whale-yacht',
      title: 'Pelagic Blue Whale Yacht Expedition',
      category: 'Ocean',
      region: 'Mirissa Continental Shelf',
      destinationId: 'mirissa',
      duration: '5 Hours · Sail Catamaran',
      pricePerGuestUsd: 260,
      privateCharterAddonUsd: 420,
      minGuests: 2,
      maxGuests: 10,
      timeSlots: ['06:00 AM Offshore Departure'],
      description:
        'Glide quietly past the southern continental shelf drop-off alongside marine biologists to observe blue whales and spinner dolphins away from tour boats.',
      highlights: ['Marine biologist onboard', 'Chef-prepared breakfast', 'Hydrophone listening'],
      image: '/src/assets/images/dest_mirissa_coast_1796904503312.jpg',
      imageAlt: 'Calm sapphire ocean waters off Mirissa coast at dawn',
    },
    {
      id: 'sigiriya-archaeologist-ascent',
      title: 'Sigiriya Citadel & Balloon Sunrise',
      category: 'Culture',
      region: 'Cultural Triangle',
      destinationId: 'sigiriya',
      duration: '4 Hours · Historian Guided',
      pricePerGuestUsd: 165,
      privateCharterAddonUsd: 140,
      minGuests: 1,
      maxGuests: 8,
      timeSlots: ['05:45 AM First Gate', '03:30 PM Twilight Ascent'],
      description:
        'Trace fifth-century hydraulic gardens, mirror walls, and royal sky-palace foundations with a Sri Lankan archaeologist before the heat rises.',
      highlights: ['Resident historian guide', 'Express heritage entry', 'Estate tea refreshments'],
      image: '/src/assets/images/hero_sigiriya_twilight_1796904502928.jpg',
      imageAlt: 'Sigiriya Lion Rock ancient sky fortress surrounded by emerald mist',
    },
    {
      id: 'kandy-sacred-tea-immersion',
      title: 'Kandy Sacred Sanctuary & Planter Walk',
      category: 'Culture',
      region: 'Central Hills',
      destinationId: 'kandy',
      duration: '4 Hours · Evening Ceremony',
      pricePerGuestUsd: 135,
      privateCharterAddonUsd: 110,
      minGuests: 1,
      maxGuests: 6,
      timeSlots: ['09:00 AM Botanical & Tea', '05:15 PM Temple Ceremony'],
      description:
        'Combine a private curator walk beside Kandy Lake with reserved evening ritual viewing at the Temple of the Tooth and artisan brass ateliers.',
      highlights: ['Reserved sanctuary seating', 'Single-origin tasting', 'Private vehicle transfer'],
      image: '/src/assets/images/dest_kandy_hills_1796904503691.jpg',
      imageAlt: 'Illuminated Temple of the Tooth reflecting across Kandy Lake',
    },
    {
      id: 'galle-fort-curator-walk',
      title: 'Galle Bastions, Spices & Sapphires',
      category: 'Culture',
      region: 'Galle Dutch Fort',
      destinationId: 'galle',
      duration: '3.5 Hours · Twilight Walk',
      pricePerGuestUsd: 120,
      privateCharterAddonUsd: 90,
      minGuests: 1,
      maxGuests: 6,
      timeSlots: ['04:00 PM Rampart Golden Hour'],
      description:
        'Explore 17th-century coral-stone mansions, private gemologists, and sunset bastion aperitifs overlooking the Galle Lighthouse.',
      highlights: ['Architecture historian', 'Certified gemologist studio', 'Flag Rock sunset toast'],
      image: '/src/assets/images/dest_galle_fort_1796904503646.jpg',
      imageAlt: 'Galle Dutch Fort ramparts and lighthouse at twilight',
    },
    {
      id: 'ella-ridge-tea-expedition',
      title: 'Ella Cloud-Ridge & Nine Arch Rail',
      category: 'Surfing',
      region: 'Uva Highlands',
      destinationId: 'ella',
      duration: '5 Hours · Highland Trail',
      pricePerGuestUsd: 140,
      privateCharterAddonUsd: 120,
      minGuests: 1,
      maxGuests: 6,
      timeSlots: ['07:00 AM Morning Mist'],
      description:
        'Hike quiet tea-picker paths across Ella’s emerald ridges before watching the highland train cross the Nine Arch Viaduct with a private planter brunch.',
      highlights: ['Private trail naturalist', 'Silver-tip tea tasting', 'Observation rail tickets'],
      image: '/src/assets/images/dest_ella_highlands_1796904503809.jpg',
      imageAlt: 'Ella misty emerald tea plantations and Nine Arch Bridge',
    },
    {
      id: 'minneriya-elephant-safari',
      title: 'Minneriya Wild Elephant Gathering',
      category: 'Safari',
      region: 'North Central Plains',
      destinationId: 'sigiriya',
      duration: '4 Hours · Lake Reserve',
      pricePerGuestUsd: 155,
      privateCharterAddonUsd: 130,
      minGuests: 1,
      maxGuests: 6,
      timeSlots: ['02:30 PM Afternoon Gathering'],
      description:
        'Observe wild Asian elephant herds gathering along ancient reservoir shores in an open-air safari vehicle led by an elephant behavioral specialist.',
      highlights: ['Wildlife conservationist', 'Private reserve entry', 'Sunset lake refreshments'],
      image: '/src/assets/images/dest_yala_leopard_1796904504124.jpg',
      imageAlt: 'Sri Lankan wildlife reserve landscape at golden hour',
    },
  ],
  cityTours: [
    {
      id: 'colombo-bawa-city-tour',
      city: 'Colombo',
      title: 'Colombo Modernism, Art & Cinnamon Gardens',
      duration: '4.5 Hours · Half-Day Private',
      pricePerGuestUsd: 110,
      privateVehicleAddonUsd: 75,
      startTimes: ['09:00 AM Morning Circuit', '03:00 PM Twilight City'],
      routeStops: [
        'Geoffrey Bawa Residence (Number 11)',
        'Gangaramaya Lake Temple',
        'Pettah Dutch Museum & Spice Market',
        'Galle Face Sunset Promenade',
      ],
      description:
        'Discover Colombo’s tropical modernist architecture, contemporary art galleries, colonial fort facades, and waterfront dining in a private chauffeured sedan.',
      image: '/src/assets/images/dest_galle_fort_1796904503646.jpg',
      imageAlt: 'Colonial heritage facade and coastal promenade in Sri Lanka at twilight',
    },
    {
      id: 'galle-fort-city-tour',
      city: 'Galle',
      title: 'Galle Dutch Fort Bastions & Sapphire Lanes',
      duration: '4 Hours · Walking & Chauffeur',
      pricePerGuestUsd: 125,
      privateVehicleAddonUsd: 65,
      startTimes: ['08:30 AM Morning Light', '04:00 PM Sunset Ramparts'],
      routeStops: [
        'Utrecht Bastion & Galle Lighthouse',
        'Dutch Reformed Church & Pedlar Street',
        'Private Ceylon Sapphire Atelier',
        'Flag Rock Sunset Aperitif',
      ],
      description:
        'Step inside 17th-century coral-walled courtyards, boutique design ateliers, and ocean ramparts guided by a Galle heritage conservationist.',
      image: '/src/assets/images/dest_galle_fort_1796904503646.jpg',
      imageAlt: 'Galle Dutch Fort lighthouse and stone ramparts overlooking the ocean',
    },
    {
      id: 'kandy-royal-city-tour',
      city: 'Kandy',
      title: 'Kandy Sacred Lake, Temples & Botanical Gardens',
      duration: '6 Hours · Full-Day Private',
      pricePerGuestUsd: 145,
      privateVehicleAddonUsd: 85,
      startTimes: ['08:30 AM Full-Day Heritage'],
      routeStops: [
        'Peradeniya Royal Botanical Gardens',
        'Kandy Lake & Upper Viewpoint',
        'Temple of the Sacred Tooth Relic',
        'Kandyan Brass & Handloom Studios',
      ],
      description:
        'A serene circuit around Sri Lanka’s final royal hill capital linking giant bamboo avenues, artisan workshops, and dusk temple rituals.',
      image: '/src/assets/images/dest_kandy_hills_1796904503691.jpg',
      imageAlt: 'Kandy Lake and traditional Kandyan temple roofs at dusk',
    },
    {
      id: 'ella-highland-town-tour',
      city: 'Ella',
      title: 'Ella Viaduct, Tea Factory & Waterfall Circuit',
      duration: '5 Hours · Highland Chauffeur',
      pricePerGuestUsd: 135,
      privateVehicleAddonUsd: 80,
      startTimes: ['07:30 AM Highland Mist', '01:30 PM Golden Ridge'],
      routeStops: [
        'Nine Arch Stone Viaduct',
        'Halpewatte Heritage Tea Estate',
        'Little Adam’s Peak Ridgeline',
        'Ravana Falls Terrace',
      ],
      description:
        'Pair a crisp morning stroll across the Nine Arch Bridge with a private single-estate tea grading session and highland ridge viewpoints.',
      image: '/src/assets/images/dest_ella_highlands_1796904503809.jpg',
      imageAlt: 'Ella misty tea hills and Nine Arch Bridge in Sri Lanka',
    },
  ],
};
