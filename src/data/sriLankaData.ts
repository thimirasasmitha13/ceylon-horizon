export type DestinationCategory = 'All' | 'Highlands' | 'Coast' | 'Heritage' | 'Wildlife';

export interface Destination {
  id: string;
  name: string;
  region: string;
  category: Exclude<DestinationCategory, 'All'>;
  coordinates: string;
  elevationOrCoast: string;
  bestSeason: string;
  tagline: string;
  description: string;
  highlights: string[];
  stayStyle: string;
  image?: string;
  imageAlt: string;
  svgContourType?: 'highlands' | 'ocean';
}

export interface ExperienceItem {
  id: 'wildlife' | 'beaches' | 'culture';
  title: string;
  kicker: string;
  headline: string;
  description: string;
  accessNote: string;
  duration: string;
  regions: string;
  image: string;
  imageAlt: string;
  moments: {
    index: string;
    title: string;
    detail: string;
  }[];
  linkedDestinations: string[];
}

export interface TourPackage {
  id: string;
  name: string;
  duration: string;
  route: string;
  guests: string;
  pricePerGuest: number;
  summary: string;
  image: string;
  imageAlt: string;
  inclusions: string[];
  destinationIds: string[];
}

export const HERO_IMAGE = '/src/assets/images/hero_sigiriya_twilight_1796904502928.jpg';

export const DESTINATIONS: Destination[] = [
  {
    id: 'sigiriya',
    name: 'Sigiriya',
    region: 'Cultural Triangle',
    category: 'Heritage',
    coordinates: '07.9570° N, 80.7603° E',
    elevationOrCoast: '349 m Monolith',
    bestSeason: 'Jan – Apr · Jul – Sep',
    tagline: 'Fifth-century sky citadel rising out of emerald mist.',
    description:
      'Ascend the ancient granite monolith before dawn with a private archaeologist, exploring water gardens, mirror walls, and frescoes bathed in early morning light above the central plains.',
    highlights: [
      'Private sunrise ascent with resident historian',
      'Hot-air balloon drift over Dambulla canopy',
      'Candlelit pavilion dining overlooking the rock',
    ],
    stayStyle: 'Secluded jungle pool pavilions',
    image: '/src/assets/images/hero_sigiriya_twilight_1796904502928.jpg',
    imageAlt: 'Aerial twilight panorama of Sigiriya Lion Rock rising above misty Sri Lankan forest',
  },
  {
    id: 'ella',
    name: 'Ella',
    region: 'Uva Highlands',
    category: 'Highlands',
    coordinates: '06.8667° N, 81.0466° E',
    elevationOrCoast: '1,041 m Elevation',
    bestSeason: 'Jan – May',
    tagline: 'Cloud-draped tea valleys and stone viaducts.',
    description:
      'Wake above rolling silver-tip tea slopes as morning mist lifts off the Nine Arch Bridge. Traverse ridge trails to Little Adam’s Peak and taste single-estate harvests with master planters.',
    highlights: [
      'Private chartered observation carriage through tea country',
      'Guided dawn hike across Ella Rock ridgeline',
      'Single-estate white tea tasting in a hillside bungalow',
    ],
    stayStyle: 'Cantilevered glass mountain villas',
    image: '/src/assets/images/dest_ella_highlands_1796904503809.jpg',
    imageAlt: 'Misty emerald tea plantations and the stone Nine Arch Bridge in Ella highlands, Sri Lanka',
  },
  {
    id: 'galle',
    name: 'Galle',
    region: 'Southern Coast',
    category: 'Heritage',
    coordinates: '06.0329° N, 80.2168° E',
    elevationOrCoast: 'UNESCO Sea Bastion',
    bestSeason: 'Dec – Apr',
    tagline: 'Seventeenth-century coral ramparts above sapphire swells.',
    description:
      'Stroll lantern-lit cobblestone lanes inside the Dutch Fort where Dutch-colonial townhouses hide serene courtyard pools, independent ateliers, and sunset bastions over the Indian Ocean.',
    highlights: [
      'Private architectural walk with conservation curator',
      'Sunset champagne tasting on Flag Rock bastion',
      'Bespoke Ceylon sapphire & spice gallery visits',
    ],
    stayStyle: 'Restored seventeenth-century courtyard mansions',
    image: '/src/assets/images/dest_galle_fort_1796904503646.jpg',
    imageAlt: 'Galle Dutch Fort ramparts and white lighthouse overlooking deep blue Indian Ocean waves at dusk',
  },
  {
    id: 'kandy',
    name: 'Kandy',
    region: 'Central Hills',
    category: 'Heritage',
    coordinates: '07.2906° N, 80.6337° E',
    elevationOrCoast: '500 m Valley Basin',
    bestSeason: 'Dec – Apr',
    tagline: 'Sacred lakeside capital framed by mist and ceremony.',
    description:
      'Set beside a mirror-calm royal lake in the central hills, Kandy preserves centuries of sacred temple rituals, botanical sanctuaries, and tranquil hillside estates above the city.',
    highlights: [
      'Evening ceremonial drumming viewing at Temple of the Tooth',
      'Private walk through Peradeniya Royal Botanical Gardens',
      'Artisan brass and handloom studio patronage',
    ],
    stayStyle: 'Private hilltop heritage estates',
    image: '/src/assets/images/dest_kandy_hills_1796904503691.jpg',
    imageAlt: 'Kandy Lake reflecting illuminated Kandyan pavilions surrounded by misty hills at blue hour',
  },
  {
    id: 'mirissa',
    name: 'Mirissa',
    region: 'Southern Sapphire Bay',
    category: 'Coast',
    coordinates: '05.9483° N, 80.4716° E',
    elevationOrCoast: 'Pelagic Shelf Coast',
    bestSeason: 'Nov – Apr',
    tagline: 'Crescent palm coves and deep-water whale migrations.',
    description:
      'Sail at first light aboard a private catamaran where the continental shelf drops close to shore, drawing blue whales and spinner dolphins along a quiet, palm-rimmed bay.',
    highlights: [
      'Private marine-biologist-led blue whale voyage',
      'Twilight beachfront dining lit by brass lanterns',
      'Private headland surf & freediving sessions',
    ],
    stayStyle: 'Oceanfront cliffside suites',
    image: '/src/assets/images/dest_mirissa_coast_1796904503312.jpg',
    imageAlt: 'Mirissa crescent bay with palm shoreline and deep sapphire Indian Ocean at dusk',
  },
  {
    id: 'yala',
    name: 'Yala',
    region: 'Southeast Wilderness',
    category: 'Wildlife',
    coordinates: '06.3728° N, 81.5169° E',
    elevationOrCoast: 'Coastal Scrub & Lagoons',
    bestSeason: 'Feb – Jul',
    tagline: 'Granite outcrops and the highest leopard density on earth.',
    description:
      'Explore quiet private-border tracks through thorn forest, freshwater tanks, and coastal dunes in custom open-top Land Cruisers guided by Sri Lanka’s foremost wildlife trackers.',
    highlights: [
      'Dawn & dusk game drives in custom photographic vehicles',
      'Private naturalist briefing under desert stars',
      'Secluded coastal dune breakfast overlooking the surf',
    ],
    stayStyle: 'Architectural tented safari sanctuaries',
    image: '/src/assets/images/dest_yala_leopard_1796904504124.jpg',
    imageAlt: 'Wild Sri Lankan leopard resting on a weathered granite boulder at twilight in Yala National Park',
  },
  {
    id: 'nuwara-eliya',
    name: 'Nuwara Eliya',
    region: 'Highland Plateaus',
    category: 'Highlands',
    coordinates: '06.9497° N, 80.7891° E',
    elevationOrCoast: '1,868 m Alpine Plateau',
    bestSeason: 'Jan – May',
    tagline: 'Crisp mountain air, cloud forests, and historic tea trails.',
    description:
      'At nearly two thousand meters above sea level, Horton Plains and high-grown tea estates unfold in cool silver mist, offering serene lake mornings and fireside evenings.',
    highlights: [
      'Dawn walk to World’s End escarpment in Horton Plains',
      'Seaplane landing directly onto Lake Gregory',
      'Private dinner in an 1890s planter’s manor',
    ],
    stayStyle: 'High-altitude colonial tea bungalows',
    imageAlt: 'Topographical elevation map of Nuwara Eliya alpine tea plateaus',
    svgContourType: 'highlands',
  },
  {
    id: 'trincomalee',
    name: 'Trincomalee',
    region: 'Northeast Coast',
    category: 'Coast',
    coordinates: '08.5874° N, 81.2152° E',
    elevationOrCoast: 'Natural Deep Harbor',
    bestSeason: 'May – Oct',
    tagline: 'Glassy eastern reefs and sunlit coral sanctuaries.',
    description:
      'During the southwest monsoon, Sri Lanka’s northeast coast shines in calm cerulean clarity—ideal for private snorkeling off Pigeon Island and cliffside temple views at Koneswaram.',
    highlights: [
      'Private yacht anchorage off Pigeon Island coral reef',
      'Sunrise visit to clifftop Koneswaram sanctuary',
      'Offshore pelagic dolphin & sperm whale sightings',
    ],
    stayStyle: 'Minimalist white-sand coastal sanctuaries',
    imageAlt: 'Bathymetric contour chart of Trincomalee harbor and coral bay',
    svgContourType: 'ocean',
  },
];

export const EXPERIENCES: ExperienceItem[] = [
  {
    id: 'wildlife',
    title: 'Wildlife',
    kicker: 'Private Conservation Safaris',
    headline: 'Track leopards across granite boulders and wild elephants by quiet lagoons.',
    description:
      'Avoid crowded park gates with custom-modified expedition vehicles, conservationist trackers, and luxury tented camps positioned beside secluded park boundaries.',
    accessNote: 'Private 4x4 & Resident Naturalist',
    duration: '2 – 4 Nights Recommended',
    regions: 'Yala · Wilpattu · Minneriya',
    image: '/src/assets/images/dest_yala_leopard_1796904504124.jpg',
    imageAlt: 'Sri Lankan leopard on granite rock in Yala National Park at dusk',
    moments: [
      {
        index: '01.',
        title: 'First-Light Leopard Tracking',
        detail: 'Enter lesser-visited park sectors at sunrise when leopards patrol open granite outcrops.',
      },
      {
        index: '02.',
        title: 'The Great Gathering',
        detail: 'Witness hundreds of Asian elephants converging on ancient Minneriya reservoir shores.',
      },
      {
        index: '03.',
        title: 'Starglit Bush Dining',
        detail: 'Dine beside lantern-lit dunes listening to Indian Ocean surf and nocturnal calls.',
      },
    ],
    linkedDestinations: ['yala', 'sigiriya'],
  },
  {
    id: 'beaches',
    title: 'Beaches',
    kicker: 'Sapphire Ocean Sanctuaries',
    headline: 'Sail beside migrating blue whales and unwind in private headland villas.',
    description:
      'Follow the island’s dual-monsoon calendar so you always meet calm, crystalline water—chartering private yachts in Mirissa during winter or Trincomalee all summer.',
    accessNote: 'Private Catamaran & Cliff Villas',
    duration: '3 – 5 Nights Recommended',
    regions: 'Mirissa · Galle · Trincomalee',
    image: '/src/assets/images/dest_mirissa_coast_1796904503312.jpg',
    imageAlt: 'Mirissa crescent beach and sapphire waters at twilight',
    moments: [
      {
        index: '01.',
        title: 'Pelagic Blue Whale Voyages',
        detail: 'Venture beyond the continental shelf with marine researchers aboard a private yacht.',
      },
      {
        index: '02.',
        title: 'Coral Reef Freediving',
        detail: 'Swim above sea turtles and reef sharks along protected eastern and southern coves.',
      },
      {
        index: '03.',
        title: 'Twilight Cove Suppers',
        detail: 'Chef-prepared Indian Ocean seafood served directly on secluded candlelit sand.',
      },
    ],
    linkedDestinations: ['mirissa', 'galle', 'trincomalee'],
  },
  {
    id: 'culture',
    title: 'Culture',
    kicker: 'Living Kingdoms & Tea Estates',
    headline: 'Walk ancient sky fortresses and step inside centuries-old hill ceremonies.',
    description:
      'Gain intimate access to Sri Lanka’s layered heritage—from fifth-century hydraulic citadels and Kandyan sacred temples to colonial ramparts and highland tea bungalows.',
    accessNote: 'Curated Historians & Estate Hosts',
    duration: '4 – 6 Nights Recommended',
    regions: 'Sigiriya · Kandy · Galle · Ella',
    image: '/src/assets/images/dest_kandy_hills_1796904503691.jpg',
    imageAlt: 'Illuminated Kandy Lake and sacred pavilions nestled in emerald hills',
    moments: [
      {
        index: '01.',
        title: 'Archaeologist-Led Monoliths',
        detail: 'Explore Sigiriya and Polonnaruwa royal complexes away from midday crowds.',
      },
      {
        index: '02.',
        title: 'Sacred Hill Rituals',
        detail: 'Experience dusk drumming ceremonies beside Kandy Lake with private sanctuary seating.',
      },
      {
        index: '03.',
        title: 'Architectural Heritage Walks',
        detail: 'Meet contemporary Sri Lankan architects and Geoffrey Bawa estate custodians.',
      },
    ],
    linkedDestinations: ['sigiriya', 'kandy', 'galle', 'ella'],
  },
];

export const TOUR_PACKAGES: TourPackage[] = [
  {
    id: 'sovereign-highlands',
    name: 'Sovereign Highlands & Fort',
    duration: '8 Nights',
    route: 'Sigiriya · Kandy · Ella · Galle',
    guests: '2 – 6 Guests',
    pricePerGuest: 4850,
    summary:
      'An architectural arc linking fifth-century monoliths, misty tea estates, and the candlelit coral bastions of Galle Fort.',
    image: '/src/assets/images/dest_ella_highlands_1796904503809.jpg',
    imageAlt: 'Ella misty highlands and Nine Arch Bridge in Sri Lanka',
    inclusions: [
      'Private chauffeur-driven luxury SUV & scenic rail charter',
      'Boutique tea bungalow & historic fort villa stays',
      'Resident historian at Sigiriya & Galle Fort',
    ],
    destinationIds: ['sigiriya', 'kandy', 'ella', 'galle'],
  },
  {
    id: 'wild-sapphire',
    name: 'Wild Ceylon & Sapphire Coast',
    duration: '9 Nights',
    route: 'Yala · Mirissa · Galle',
    guests: '2 – 4 Guests',
    pricePerGuest: 5400,
    summary:
      'Designed for ocean and wildlife purists—dawn leopard tracking paired with private whale-watching charters and cliffside villas.',
    image: '/src/assets/images/dest_galle_fort_1796904503646.jpg',
    imageAlt: 'Galle Fort lighthouse overlooking sapphire Indian Ocean waves',
    inclusions: [
      'Four private game drives in Yala with lead naturalist',
      'Full-day private catamaran charter off Mirissa',
      'All-inclusive tented safari sanctuary & coastal dining',
    ],
    destinationIds: ['yala', 'mirissa', 'galle'],
  },
  {
    id: 'grand-ceylon-circuit',
    name: 'Grand Ceylon Private Circuit',
    duration: '14 Nights',
    route: 'Sigiriya · Nuwara Eliya · Ella · Yala · Mirissa · Galle',
    guests: '2 – 8 Guests',
    pricePerGuest: 8900,
    summary:
      'Our flagship island-wide expedition combining private seaplane hops, highland estates, wildlife reserves, and coastal sanctuaries.',
    image: '/src/assets/images/hero_sigiriya_twilight_1796904502928.jpg',
    imageAlt: 'Sigiriya Lion Rock rising out of morning mist in Sri Lanka',
    inclusions: [
      'Scenic domestic seaplane transfers saving 14 hours of road travel',
      'Dedicated trip concierge and private culinary experiences',
      'Handpicked five-star villas across all six signature regions',
    ],
    destinationIds: ['sigiriya', 'nuwara-eliya', 'ella', 'yala', 'mirissa', 'galle'],
  },
];
