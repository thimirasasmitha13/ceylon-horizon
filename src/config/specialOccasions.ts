// Complete Special Occasion & Sri Lankan Cultural Festival Theme System
// Manual Admin Activation Only — Zero Automatic Date Switching

export type BuiltinOccasionId =
  | 'default'
  // International Celebrations (20)
  | 'christmas'
  | 'new_year'
  | 'valentines'
  | 'halloween'
  | 'easter'
  | 'thanksgiving'
  | 'spring'
  | 'summer'
  | 'autumn'
  | 'winter_wonderland'
  | 'carnival'
  | 'birthday'
  | 'black_friday'
  | 'cyber_monday'
  | 'mothers_day'
  | 'fathers_day'
  | 'graduation'
  | 'chinese_new_year'
  | 'diwali'
  | 'earth_day'
  // Sri Lankan Festival Collection (7)
  | 'vesak'
  | 'esala_perahera'
  | 'sinhala_tamil_new_year'
  | 'poson'
  | 'sri_lanka_diwali'
  | 'thai_pongal'
  | 'thai_pusam';

export type OccasionId = BuiltinOccasionId | (string & {});

export type OccasionCategory =
  | 'Original'
  | 'Sri Lankan Festival'
  | 'International Holiday'
  | 'Seasonal'
  | 'Custom Occasion';

export type OccasionDisplayMode = 'full' | 'subtle';
export type AnimationSpeed = 'slow' | 'normal' | 'festive';
export type TypographyPreset = 'editorial_serif' | 'modern_sans' | 'heritage_royal';

export type OccasionSceneKind =
  | 'none'
  | 'christmas_wonderland'
  | 'new_year_fireworks'
  | 'valentines_romance'
  | 'halloween_spooky'
  | 'easter_meadow'
  | 'thanksgiving_harvest'
  | 'spring_blossoms'
  | 'summer_tropical'
  | 'autumn_foliage'
  | 'winter_crystals'
  | 'carnival_parade'
  | 'birthday_celebration'
  | 'black_friday_luxe'
  | 'cyber_monday_tech'
  | 'mothers_floral'
  | 'fathers_heritage'
  | 'graduation_honors'
  | 'chinese_dragon'
  | 'diwali_lights'
  | 'earth_sanctuary'
  | 'vesak_lanterns'
  | 'esala_perahera'
  | 'avurudu_heritage'
  | 'poson_mihintale'
  | 'srilanka_deepavali'
  | 'thai_pongal_harvest'
  | 'thai_pusam_devotion'
  | 'custom_upload';

export interface OccasionThemeVisualEffects {
  particlesEnabled: boolean;
  cornerDecorationsEnabled: boolean;
  heroSceneEnabled: boolean;
  promoBannerEnabled: boolean;
  spotlightSectionEnabled: boolean;
  loadingSplashEnabled: boolean;
  musicEnabled: boolean;
  musicMood: 'none' | 'winter_bells' | 'festive_chimes' | 'lotus_calm' | 'royal_drums' | 'romantic_strings';
  animationSpeed: AnimationSpeed;
  intensityPercent: number; // 15 - 100
}

export interface OccasionResponsiveConfig {
  desktopParticles: boolean;
  desktopDecorations: boolean;
  desktopPromoBanner: boolean;
  mobileAnimationsEnabled: boolean;
  mobileDecorationsEnabled: boolean;
  mobilePromoBanner: boolean;
}

export interface OccasionPromoOffer {
  enabled: boolean;
  badgeText: string;
  headline: string;
  subtext: string;
  offerCode: string;
  ctaLabel: string;
  countdownTargetIso: string; // Optional ISO target date e.g. '2027-01-01T00:00:00'
}

export interface OccasionPalette {
  bgHex: string;
  secondaryBgHex: string;
  surfaceTint: string;
  panelBorder: string;
  glowPrimary: string;
  glowSecondary: string;
  accentHex: string;
  accentHoverHex: string;
  textHighlightHex: string;
  navBgHex: string;
  footerBgHex: string;
  previewSwatches: [string, string, string];
}

export interface SpecialOccasionTheme {
  id: OccasionId;
  name: string;
  shortLabel: string;
  category: OccasionCategory;
  occasionWindow: string;
  description: string;
  culturalSummary: string;
  defaultGreeting: string;
  heroCtaBadge: string;
  heroHeadlineOverride: string;
  typography: TypographyPreset;
  sceneKind: OccasionSceneKind;
  customHeroImageUrl: string;
  customHeroOverlayOpacity: number; // 0.15 - 0.90
  customDecorationImageUrl: string;
  palette: OccasionPalette;
  effects: OccasionThemeVisualEffects;
  responsive: OccasionResponsiveConfig;
  promo: OccasionPromoOffer;
  // Ceylon Horizon luxury travel signature fields
  signatureTagline: string;
  signatureRitual: { title: string; detail: string };
  signatureCuisine: string;
  signatureKeepsake: string;
  signatureSoundtrack: string;
  signatureEtiquette: string;
  signatureWeather: string;
  offerNote: string;
  seasonalExperiences: [string, string, string];
  recommendedDestinations: Array<{
    id:
      | 'sigiriya'
      | 'ella'
      | 'galle'
      | 'kandy'
      | 'mirissa'
      | 'yala'
      | 'nuwara-eliya'
      | 'trincomalee';
    label: string;
    highlight: string;
  }>;
  // Admin studio metadata
  isCustom?: boolean;
  published?: boolean;
  hasUnpublishedChanges?: boolean;
  templateBaseId?: string;
}

const DEFAULT_RESPONSIVE: OccasionResponsiveConfig = {
  desktopParticles: true,
  desktopDecorations: true,
  desktopPromoBanner: true,
  mobileAnimationsEnabled: true,
  mobileDecorationsEnabled: true,
  mobilePromoBanner: true,
};

function makeTheme(
  partial: Omit<
    SpecialOccasionTheme,
    | 'heroHeadlineOverride'
    | 'typography'
    | 'customHeroImageUrl'
    | 'customHeroOverlayOpacity'
    | 'customDecorationImageUrl'
    | 'responsive'
    | 'effects'
    | 'promo'
  > & {
    heroHeadlineOverride?: string;
    typography?: TypographyPreset;
    customHeroImageUrl?: string;
    customHeroOverlayOpacity?: number;
    customDecorationImageUrl?: string;
    responsive?: Partial<OccasionResponsiveConfig>;
    effects?: Partial<OccasionThemeVisualEffects>;
    promo?: Partial<OccasionPromoOffer>;
  },
): SpecialOccasionTheme {
  return {
    ...partial,
    heroHeadlineOverride: partial.heroHeadlineOverride ?? '',
    typography: partial.typography ?? 'editorial_serif',
    customHeroImageUrl: partial.customHeroImageUrl ?? '',
    customHeroOverlayOpacity: partial.customHeroOverlayOpacity ?? 0.52,
    customDecorationImageUrl: partial.customDecorationImageUrl ?? '',
    responsive: {
      ...DEFAULT_RESPONSIVE,
      ...partial.responsive,
    },
    effects: {
      particlesEnabled: partial.id !== 'default',
      cornerDecorationsEnabled: partial.id !== 'default',
      heroSceneEnabled: partial.id !== 'default',
      promoBannerEnabled: partial.id !== 'default',
      spotlightSectionEnabled: partial.id !== 'default',
      loadingSplashEnabled: partial.id !== 'default',
      musicEnabled: false,
      musicMood: 'none',
      animationSpeed: 'normal',
      intensityPercent: 75,
      ...partial.effects,
    },
    promo: {
      enabled: partial.id !== 'default',
      badgeText: partial.heroCtaBadge || partial.shortLabel,
      headline: partial.defaultGreeting,
      subtext: partial.offerNote,
      offerCode: '',
      ctaLabel: `Book ${partial.shortLabel} Journey`,
      countdownTargetIso: '',
      ...partial.promo,
    },
  };
}

export const BUILTIN_OCCASION_THEMES: Record<BuiltinOccasionId, SpecialOccasionTheme> = {
  default: makeTheme({
    id: 'default',
    name: 'Original Ceylon Royal Navy',
    shortLabel: 'Original Design',
    category: 'Original',
    occasionWindow: 'Standard Design',
    description:
      'Clean midnight navy and sapphire architectural aesthetic with zero seasonal overlays.',
    culturalSummary:
      'Signature Ceylon Horizon interface inspired by Sri Lanka’s deep sapphire waters, night-lit colonial courtyards, and private aviation.',
    defaultGreeting: 'Sri Lanka · Private Editions',
    heroCtaBadge: '',
    sceneKind: 'none',
    palette: {
      bgHex: '#040B1A',
      secondaryBgHex: '#06122B',
      surfaceTint: 'rgba(13, 30, 66, 0.72)',
      panelBorder: 'rgba(147, 197, 253, 0.16)',
      glowPrimary: 'rgba(37, 99, 235, 0.22)',
      glowSecondary: 'rgba(56, 189, 248, 0.12)',
      accentHex: '#2563EB',
      accentHoverHex: '#3B82F6',
      textHighlightHex: '#93C5FD',
      navBgHex: 'rgba(6, 18, 43, 0.72)',
      footerBgHex: '#030814',
      previewSwatches: ['#040B1A', '#2563EB', '#93C5FD'],
    },
    signatureTagline: 'Architectural Calm & Private Aviation Precision',
    signatureRitual: {
      title: 'Silk Route BIA Tarmac Meet & Cold King Coconut Welcome',
      detail:
        'Chilled king coconut infused with Ceylon lemongrass and cold towels waiting inside your executive cabin.',
    },
    signatureCuisine: 'Single-Estate Silver Tips Tea · Negombo Lagoon Prawns & Jaffna Crab',
    signatureKeepsake: 'Embossed Navy Travel Dossier & Brass Compass Tag',
    signatureSoundtrack: 'Acoustic Ceylon sitar & gentle Indian Ocean horizon swell',
    signatureEtiquette: 'Light breathable linen across lowlands; shawl for sacred shrines.',
    signatureWeather: 'Colombo & South: 28°C · Tea Highlands: 17°C Crisp Mist',
    offerNote: 'Complimentary airport fast-track welcome on multi-region Sri Lanka bookings.',
    seasonalExperiences: [
      'Private Colombo airport executive lounge & chauffeur meet-and-greet',
      'Custom Cultural Triangle, Tea Country & Southern Coast pacing',
      'On-demand domestic helicopter & Cinnamon Air charter quotes',
    ],
    recommendedDestinations: [
      { id: 'sigiriya', label: 'Sigiriya Citadel', highlight: 'Sunrise ascent above royal water gardens' },
      { id: 'galle', label: 'Galle Fort', highlight: 'Private rampart walks & heritage townhouses' },
    ],
  }),

  // =========================================================================
  // 20 INTERNATIONAL CELEBRATION THEMES
  // =========================================================================
  christmas: makeTheme({
    id: 'christmas',
    name: 'Christmas Wonderland',
    shortLabel: 'Christmas',
    category: 'International Holiday',
    occasionWindow: 'December Festive Season',
    description:
      'Santa Claus flying across the starry skyline with reindeer, glowing Christmas trees, realistic falling snow, bells, gift boxes, and festive lights.',
    culturalSummary:
      'Experience Sri Lanka’s tropical-meets-highland Christmas—misty fireside evenings in Nuwara Eliya alongside sun-drenched Galle Fort villa banquets.',
    defaultGreeting: 'Merry Christmas · Highland Tea Estates & Festive Coastal Villas',
    heroCtaBadge: 'Christmas Wonderland Edition',
    typography: 'editorial_serif',
    sceneKind: 'christmas_wonderland',
    effects: {
      musicEnabled: true,
      musicMood: 'winter_bells',
      animationSpeed: 'normal',
      intensityPercent: 85,
    },
    promo: {
      enabled: true,
      badgeText: 'Christmas Gift Edition',
      headline: 'Christmas Wonderland Escapes Across Sri Lanka',
      subtext: 'Includes complimentary Christmas Eve gala dining setup & festive spice hamper.',
      offerCode: 'CEYLONXMAS',
      ctaLabel: 'Book Christmas Escape',
    },
    palette: {
      bgHex: '#041414',
      secondaryBgHex: '#072220',
      surfaceTint: 'rgba(8, 36, 33, 0.78)',
      panelBorder: 'rgba(251, 191, 36, 0.28)',
      glowPrimary: 'rgba(22, 163, 74, 0.26)',
      glowSecondary: 'rgba(220, 38, 38, 0.20)',
      accentHex: '#B91C1C',
      accentHoverHex: '#DC2626',
      textHighlightHex: '#FDE68A',
      navBgHex: 'rgba(6, 28, 26, 0.78)',
      footerBgHex: '#020C0C',
      previewSwatches: ['#041414', '#B91C1C', '#FBBF24'],
    },
    signatureTagline: 'Little England Firesides, Santa Sleighs & Golden Lights',
    signatureRitual: {
      title: 'Fireside Nuwara Eliya High Tea & Cinnamon-Spiced Feast',
      detail:
        'Gather beside crackling eucalyptus hearths in historic tea bungalows before descending to sunny southern beaches.',
    },
    signatureCuisine: 'Traditional Sri Lankan Rich Christmas Cake · Mulled Cinnamon Wine',
    signatureKeepsake: 'Hand-Painted Ornament & Ceylon Mulled Spice Tin',
    signatureSoundtrack: 'Celesta sleigh bells & cozy winter chime arrangement',
    signatureEtiquette: 'Warm knitwear for 12°C Nuwara Eliya nights; white linen by the coast.',
    signatureWeather: 'Southern Coast: 29°C Sun · Hill Country: 12°C Winter Chill',
    offerNote: 'Guaranteed festive executive chauffeur fleet & complimentary Christmas hamper.',
    seasonalExperiences: [
      'Christmas Eve private courtyard banquet inside 17th-century Galle Fort villas',
      'Colonial fireplace afternoon high tea amid misty Nuwara Eliya hills',
      'Private Colombo BIA executive fast-track arrivals straight to coastal resorts',
    ],
    recommendedDestinations: [
      { id: 'nuwara-eliya', label: 'Nuwara Eliya', highlight: 'Mist-shrouded winter bungalows & roaring fireplaces' },
      { id: 'galle', label: 'Galle Fort', highlight: 'Sun-lit coral ramparts & candlelit festive feasts' },
    ],
  }),

  new_year: makeTheme({
    id: 'new_year',
    name: 'New Year Celebration',
    shortLabel: 'New Year',
    category: 'International Holiday',
    occasionWindow: 'Turn of the Year',
    description:
      'Animated multi-burst fireworks, golden confetti ribbons, configurable live countdown clock, and luminous champagne midnight elegance.',
    culturalSummary:
      'Ring in the New Year above turquoise southern bays in Mirissa and Galle Fort with midnight firework displays and private sunset charters.',
    defaultGreeting: 'Happy New Year · Champagne Oceanfront Villas & Highland Escapes',
    heroCtaBadge: 'New Year Midnight Edition',
    typography: 'heritage_royal',
    sceneKind: 'new_year_fireworks',
    effects: {
      musicEnabled: true,
      musicMood: 'festive_chimes',
      animationSpeed: 'festive',
      intensityPercent: 90,
    },
    promo: {
      enabled: true,
      badgeText: 'New Year Countdown Offer',
      headline: 'Celebrate the New Year on Sri Lanka’s Southern Riviera',
      subtext: 'Priority private villa midnight tables & New Year’s Day late-checkout included.',
      offerCode: 'NEWYEAR27',
      ctaLabel: 'Reserve New Year Villa',
      countdownTargetIso: '2027-01-01T00:00:00',
    },
    palette: {
      bgHex: '#050817',
      secondaryBgHex: '#0C1433',
      surfaceTint: 'rgba(15, 23, 58, 0.78)',
      panelBorder: 'rgba(250, 204, 21, 0.34)',
      glowPrimary: 'rgba(250, 204, 21, 0.25)',
      glowSecondary: 'rgba(59, 130, 246, 0.25)',
      accentHex: '#D97706',
      accentHoverHex: '#F59E0B',
      textHighlightHex: '#FDE047',
      navBgHex: 'rgba(10, 16, 44, 0.80)',
      footerBgHex: '#03050F',
      previewSwatches: ['#050817', '#FACC15', '#3B82F6'],
    },
    signatureTagline: 'Gold Fireworks, Countdown Chimes & Lighthouse Galas',
    signatureRitual: {
      title: 'Galle Rampart Sky-Lantern & Midnight Champagne Toast',
      detail: 'Private oceanfront bastion dining beneath midnight fireworks.',
    },
    signatureCuisine: 'Chilled Vintage Champagne · Cinnamon Shortbread & Tropical Sorbet',
    signatureKeepsake: 'Engraved Brass Champagne Stopper & Gold Island Calendar',
    signatureSoundtrack: 'Celebratory champagne chimes & warm coastal jazz',
    signatureEtiquette: 'Evening resort chic along the south coast.',
    signatureWeather: 'South Coast Peak Dry: 29°C · Clear Starlit Sky',
    offerNote: 'Includes New Year countdown concierge desk & complimentary late checkout.',
    seasonalExperiences: [
      'Private oceanfront New Year’s Eve villa chef menus in Galle & Weligama',
      'First sunrise champagne breakfast overlooking Ella Gap',
      'Guaranteed peak-season executive airport pickup & helicopter options',
    ],
    recommendedDestinations: [
      { id: 'mirissa', label: 'Mirissa Coast', highlight: 'Calm dry-season bays & private celebration yachts' },
      { id: 'galle', label: 'Galle Fort', highlight: 'Historic ramparts lit by golden midnight fireworks' },
    ],
  }),

  valentines: makeTheme({
    id: 'valentines',
    name: 'Valentine’s Day Romance',
    shortLabel: 'Valentine’s Day',
    category: 'International Holiday',
    occasionWindow: 'Romance & Honeymoon',
    description:
      'Floating velvet hearts, blooming rose illustrations, warm fairy string lights, floral borders, and deep claret romantic glow.',
    culturalSummary:
      'Tailored for couples and honeymooners seeking private clifftop tea bungalows in Ella, candlelit Galle mansions, and sunset catamaran sails.',
    defaultGreeting: 'Valentine’s Edition · Secluded Honeymoon Villas & Candlelit Dining',
    heroCtaBadge: 'Valentine’s Romantic Edition',
    typography: 'editorial_serif',
    sceneKind: 'valentines_romance',
    effects: {
      musicEnabled: true,
      musicMood: 'romantic_strings',
      animationSpeed: 'slow',
      intensityPercent: 75,
    },
    promo: {
      enabled: true,
      badgeText: 'Couples Concierge',
      headline: 'Complimentary Private Candlelit Terrace Setup for Two',
      subtext: 'Reserve any 4+ night couples circuit for bespoke floral turn-down & sunset sail priority.',
      offerCode: 'ROMANCE',
      ctaLabel: 'Plan Couples Escape',
    },
    palette: {
      bgHex: '#140611',
      secondaryBgHex: '#240B1E',
      surfaceTint: 'rgba(46, 14, 38, 0.78)',
      panelBorder: 'rgba(244, 114, 182, 0.30)',
      glowPrimary: 'rgba(225, 29, 72, 0.25)',
      glowSecondary: 'rgba(244, 114, 182, 0.20)',
      accentHex: '#BE185D',
      accentHoverHex: '#DB2777',
      textHighlightHex: '#FBCFE8',
      navBgHex: 'rgba(32, 10, 26, 0.80)',
      footerBgHex: '#0A0308',
      previewSwatches: ['#140611', '#BE185D', '#F9A8D4'],
    },
    signatureTagline: 'Velvet Roses, Jasmine Turn-Downs & Private Sunsets',
    signatureRitual: {
      title: 'Private Lantern-Lit Tea Ridge & Catamaran Sundowner',
      detail: 'Clifftop pavilion strewn with wild Ceylon jasmine above Ella canyon.',
    },
    signatureCuisine: 'Passionfruit Bellinis · Grilled Rock Lobster & Dark Cacao Rose Tart',
    signatureKeepsake: 'Pure Ceylon Cinnamon & Jasmine Botanical Oil Duo',
    signatureSoundtrack: 'Warm romantic strings & twilight ocean breeze',
    signatureEtiquette: 'Private couple-only veranda dining upon request.',
    signatureWeather: 'South Coast Calm: 30°C · Ella Mist Evenings: 20°C',
    offerNote: 'Complimentary floral candlelit table setup on 4+ night romantic stays.',
    seasonalExperiences: [
      'Private sunset catamaran cruise off Mirissa and Weligama headlands',
      'Secluded tea-estate pool villa stay in Ella Highlands',
      'Couples Ayurvedic botanical spa ritual inside historic Galle Fort',
    ],
    recommendedDestinations: [
      { id: 'ella', label: 'Ella Highlands', highlight: 'Misty mountain ridge suites made for privacy' },
      { id: 'galle', label: 'Galle Fort', highlight: 'Candlelit heritage courtyards & coastal charm' },
    ],
  }),

  halloween: makeTheme({
    id: 'halloween',
    name: 'Halloween Twilight',
    shortLabel: 'Halloween',
    category: 'International Holiday',
    occasionWindow: 'All Hallows’ Eve',
    description:
      'Silhouetted bats gliding across moonlit mist, friendly floating ghosts, carved jack-o’-lanterns, delicate corner spiderwebs, and drifting twilight fog.',
    culturalSummary:
      'Atmospheric after-dark folklore walks through Galle Fort’s 400-year-old Dutch bastions and fireside planter stories in misty Nuwara Eliya.',
    defaultGreeting: 'All Hallows’ Twilight · Candlelit Fort Bastions & Planter Mysteries',
    heroCtaBadge: 'Halloween Twilight Mode',
    typography: 'editorial_serif',
    sceneKind: 'halloween_spooky',
    effects: { animationSpeed: 'normal', intensityPercent: 80 },
    promo: {
      enabled: true,
      badgeText: 'Twilight Legends',
      headline: 'Complimentary Lantern Historian Rampart Walk in Galle Fort',
      subtext: 'Available with any Southern Coast or Hill Country estate itinerary.',
      offerCode: 'TWILIGHT',
      ctaLabel: 'Book Twilight Tour',
    },
    palette: {
      bgHex: '#0C0615',
      secondaryBgHex: '#1B0D2B',
      surfaceTint: 'rgba(30, 14, 48, 0.80)',
      panelBorder: 'rgba(249, 115, 22, 0.30)',
      glowPrimary: 'rgba(249, 115, 22, 0.25)',
      glowSecondary: 'rgba(139, 92, 246, 0.22)',
      accentHex: '#EA580C',
      accentHoverHex: '#F97316',
      textHighlightHex: '#FDBA74',
      navBgHex: 'rgba(18, 9, 32, 0.82)',
      footerBgHex: '#06030C',
      previewSwatches: ['#0C0615', '#EA580C', '#A855F7'],
    },
    signatureTagline: 'Moonlit Bats, Cobweb Lace & Hurricane Lantern Walks',
    signatureRitual: {
      title: 'After-Hours Galle Bastion & Planter Bungalow Folklore',
      detail: 'Explore 17th-century coastal vaults by antique brass lantern.',
    },
    signatureCuisine: 'Smoked Black Pepper Cocktail · Spiced Pumpkin & Dark Cacao Tart',
    signatureKeepsake: 'Antique-Finish Brass Hurricane Pocket Lantern',
    signatureSoundtrack: 'Twilight night-jar chorus & drifting hearth embers',
    signatureEtiquette: 'Smart evening layers recommended for brisk mountain mist.',
    signatureWeather: 'Shoulder Twilight: 26°C · Misty Mountain Nights 15°C',
    offerNote: 'Exclusive evening lantern historian tour included in Galle Fort.',
    seasonalExperiences: [
      'After-dark Dutch dungeon & rampart heritage circuit in Galle Fort',
      'Fireside tastings in 19th-century colonial hill-station estates',
      'Secluded jungle edge lodges near Yala sanctuary',
    ],
    recommendedDestinations: [
      { id: 'galle', label: 'Galle Fort', highlight: 'Lantern-lit maritime folklore inside coral walls' },
      { id: 'nuwara-eliya', label: 'Nuwara Eliya', highlight: 'Atmospheric misty highlands & heritage manors' },
    ],
  }),

  easter: makeTheme({
    id: 'easter',
    name: 'Easter Meadow',
    shortLabel: 'Easter',
    category: 'International Holiday',
    occasionWindow: 'Spring Easter Holidays',
    description:
      'Pastel-painted Easter eggs, playful hopping rabbit contours, fluttering spring butterflies, and botanical blossoms.',
    culturalSummary:
      'Celebrate spring family holidays across sun-lit southern beaches, wildlife safaris in Yala, and garden high teas in the hill country.',
    defaultGreeting: 'Happy Easter · Family Villa Escapes & Spring Safari Journeys',
    heroCtaBadge: 'Easter Spring Celebration',
    typography: 'editorial_serif',
    sceneKind: 'easter_meadow',
    effects: { animationSpeed: 'normal', intensityPercent: 75 },
    promo: {
      enabled: true,
      badgeText: 'Family Spring Edition',
      headline: 'Easter Family Villa & Private Leopard Safari Privileges',
      subtext: 'Includes garden tea hunt setups for families at partner estates.',
      offerCode: 'EASTERSPRING',
      ctaLabel: 'Book Family Holiday',
    },
    palette: {
      bgHex: '#091521',
      secondaryBgHex: '#102438',
      surfaceTint: 'rgba(18, 39, 61, 0.76)',
      panelBorder: 'rgba(167, 243, 208, 0.28)',
      glowPrimary: 'rgba(192, 132, 252, 0.22)',
      glowSecondary: 'rgba(52, 211, 153, 0.20)',
      accentHex: '#9333EA',
      accentHoverHex: '#A855F7',
      textHighlightHex: '#F9A8D4',
      navBgHex: 'rgba(12, 27, 44, 0.78)',
      footerBgHex: '#050C14',
      previewSwatches: ['#091521', '#9333EA', '#6EE7B7'],
    },
    signatureTagline: 'Pastel Gardens, Spring Butterflies & Family Villas',
    signatureRitual: {
      title: 'Kandy Botanical Meadow High Tea & Island Egg Hunt',
      detail: 'Private lawn picnics overlooking royal gardens and sunny ocean coves.',
    },
    signatureCuisine: 'Passionfruit Pavlova · Single-Origin Cacao Eggs & Fresh Fruit Platter',
    signatureKeepsake: 'Hand-Lacquered Pastel Sri Lankan Keepsake Egg',
    signatureSoundtrack: 'Acoustic garden harp & cheerful morning songbirds',
    signatureEtiquette: 'Light pastel resort attire welcome across island estates.',
    signatureWeather: 'Warm April Sunshine: 29°C Coast · 21°C Garden Highlands',
    offerNote: 'Complimentary family villa picnic basket on 5+ night bookings.',
    seasonalExperiences: [
      'Multi-bedroom private beachfront villas with child-friendly calm bays',
      'Early-morning Yala jeep safaris tailored for young wildlife spotters',
      'Guided butterfly & orchard walks in Kandy hills',
    ],
    recommendedDestinations: [
      { id: 'mirissa', label: 'Mirissa Coast', highlight: 'Gentle coastal swimming coves & villa lawns' },
      { id: 'yala', label: 'Yala Wilderness', highlight: 'Unforgettable family leopard & elephant drives' },
    ],
  }),

  thanksgiving: makeTheme({
    id: 'thanksgiving',
    name: 'Thanksgiving Harvest',
    shortLabel: 'Thanksgiving',
    category: 'International Holiday',
    occasionWindow: 'Late November Harvest',
    description:
      'Drifting amber maple leaves, warm harvest pumpkins, golden fairy illumination, and spice-toned culinary elegance.',
    culturalSummary:
      'Gather family and loved ones in a private Sri Lankan spice plantation or hillside villa for an unforgettable November feast.',
    defaultGreeting: 'Thanksgiving Harvest · Private Plantation Feasts & Gratitude Retreats',
    heroCtaBadge: 'Thanksgiving Harvest Mode',
    typography: 'editorial_serif',
    sceneKind: 'thanksgiving_harvest',
    effects: { animationSpeed: 'slow', intensityPercent: 75 },
    promo: {
      enabled: true,
      badgeText: 'Harvest Gathering',
      headline: 'Private Chef Harvest Dinner at Any Partner Villa',
      subtext: 'Curated Sri Lankan spice-infused feast for family & small-group bookings.',
      offerCode: 'HARVEST',
      ctaLabel: 'Book Family Gathering',
    },
    palette: {
      bgHex: '#160C05',
      secondaryBgHex: '#281609',
      surfaceTint: 'rgba(46, 26, 12, 0.78)',
      panelBorder: 'rgba(245, 158, 11, 0.30)',
      glowPrimary: 'rgba(217, 119, 6, 0.25)',
      glowSecondary: 'rgba(180, 83, 9, 0.22)',
      accentHex: '#C2410C',
      accentHoverHex: '#EA580C',
      textHighlightHex: '#FCD34D',
      navBgHex: 'rgba(28, 15, 7, 0.80)',
      footerBgHex: '#0C0602',
      previewSwatches: ['#160C05', '#C2410C', '#FBBF24'],
    },
    signatureTagline: 'Golden Spice Plantations & Candlelit Family Tables',
    signatureRitual: {
      title: 'Cinnamon & Cardamom Estate Harvest Table',
      detail: 'Long-table candlelight dinner beneath spice canopy trees.',
    },
    signatureCuisine: 'Spiced Ceylon Pumpkin Bisque · Roast Chicken with Tamarind Glaze',
    signatureKeepsake: 'Handwoven Cane Basket of Fresh Matale Spices',
    signatureSoundtrack: 'Acoustic guitar warmth & soft autumn embers',
    signatureEtiquette: 'Casual earth-toned dinner attire.',
    signatureWeather: 'Transition Season: 27°C Lowlands · Crisp Evening Breeze',
    offerNote: 'Complimentary spice-estate harvest tasting & private chef setup.',
    seasonalExperiences: [
      'Whole-villa buyouts in Galle, Kandy, and Cultural Triangle',
      'Private Matale spice plantation tour with resident herbalist',
      'Scenic train & chauffeur-driven highland family circuits',
    ],
    recommendedDestinations: [
      { id: 'kandy', label: 'Kandy Estates', highlight: 'Lush spice hills & gracious manor dining halls' },
      { id: 'ella', label: 'Ella Highlands', highlight: 'Panoramic mountain lodges for group gatherings' },
    ],
  }),

  spring: makeTheme({
    id: 'spring',
    name: 'Spring Cherry Blossom',
    shortLabel: 'Spring',
    category: 'Seasonal',
    occasionWindow: 'Spring Season',
    description:
      'Soft cherry-blossom petals drifting in gentle gusts, delicate butterflies, blooming botanical arches, and fresh dawn ambiance.',
    culturalSummary:
      'Nuwara Eliya’s botanical gardens and Hakgala bloom with spring roses and blossoms, making the central highlands feel crisp and vibrant.',
    defaultGreeting: 'Spring Bloom Edition · Highland Botanical Gardens & Coastal Calm',
    heroCtaBadge: 'Spring Blossom Season',
    typography: 'editorial_serif',
    sceneKind: 'spring_blossoms',
    effects: { animationSpeed: 'slow', intensityPercent: 75 },
    palette: {
      bgHex: '#07141F',
      secondaryBgHex: '#0D2234',
      surfaceTint: 'rgba(16, 38, 56, 0.74)',
      panelBorder: 'rgba(249, 168, 212, 0.28)',
      glowPrimary: 'rgba(244, 114, 182, 0.22)',
      glowSecondary: 'rgba(56, 189, 248, 0.20)',
      accentHex: '#DB2777',
      accentHoverHex: '#EC4899',
      textHighlightHex: '#FBCFE8',
      navBgHex: 'rgba(10, 26, 40, 0.78)',
      footerBgHex: '#040C14',
      previewSwatches: ['#07141F', '#EC4899', '#A7F3D0'],
    },
    signatureTagline: 'Drifting Sakura Petals & Blooming Hakgala Hills',
    signatureRitual: {
      title: 'Private Dawn Walk in Peradeniya & Hakgala Botanical Gardens',
      detail: 'Stroll beneath flowering Tabebuia and mountain blossoms before doors open.',
    },
    signatureCuisine: 'Rose-Petal White Tea · Strawberry Tart & Highland Herb Salad',
    signatureKeepsake: 'Pressed Botanical Herbarium Card Set',
    signatureSoundtrack: 'Light flute & hillside stream',
    signatureEtiquette: 'Layered garden attire.',
    signatureWeather: 'Clear 24°C Kandy · Crisp 18°C Nuwara Eliya',
    offerNote: 'Includes private botanical guide in Peradeniya or Hakgala.',
    seasonalExperiences: [
      'Private botanist-led walk through Peradeniya Royal Gardens',
      'Scenic highland flower-estate bungalow stays',
      'Calm turquoise morning dips along Southern bays',
    ],
    recommendedDestinations: [
      { id: 'nuwara-eliya', label: 'Nuwara Eliya', highlight: 'Peak Victoria Park & Hakgala spring blooms' },
      { id: 'kandy', label: 'Kandy Gardens', highlight: 'Blossoming canopy avenues & lakeside calm' },
    ],
  }),

  summer: makeTheme({
    id: 'summer',
    name: 'Summer Tropical Paradise',
    shortLabel: 'Summer',
    category: 'Seasonal',
    occasionWindow: 'Tropical Sun Season',
    description:
      'Golden sunburst rays, swaying tropical palm silhouettes, turquoise ocean wave ripples, and sun-soaked East Coast coastal warmth.',
    culturalSummary:
      'Follow the endless Indian Ocean sun to Trincomalee and Pasikudah’s powder-white reefs alongside thrilling wildlife gatherings in Minneriya.',
    defaultGreeting: 'Endless Summer · East Coast Turquoise Reefs & Yacht Charters',
    heroCtaBadge: 'Tropical Summer Mode',
    typography: 'modern_sans',
    sceneKind: 'summer_tropical',
    effects: { animationSpeed: 'normal', intensityPercent: 80 },
    palette: {
      bgHex: '#041422',
      secondaryBgHex: '#072438',
      surfaceTint: 'rgba(8, 42, 62, 0.74)',
      panelBorder: 'rgba(56, 189, 248, 0.30)',
      glowPrimary: 'rgba(245, 158, 11, 0.24)',
      glowSecondary: 'rgba(14, 165, 233, 0.24)',
      accentHex: '#0284C7',
      accentHoverHex: '#0EA5E9',
      textHighlightHex: '#FDE047',
      navBgHex: 'rgba(6, 30, 48, 0.78)',
      footerBgHex: '#020B14',
      previewSwatches: ['#041422', '#0EA5E9', '#FBBF24'],
    },
    signatureTagline: 'Sun-Drenched East Coast & Coral Lagoon Cruises',
    signatureRitual: {
      title: 'Private Pigeon Island Snorkel & Champagne Sandbar Lunch',
      detail: 'Anchor over crystal coral gardens in Trincomalee under radiant summer skies.',
    },
    signatureCuisine: 'Chilled King Coconut · Charcoal-Grilled Reef Calamari & Mango Sorbet',
    signatureKeepsake: 'UV Coastal Linen Pareo & Waterproof Field Map',
    signatureSoundtrack: 'Sunlit coastal acoustic & turquoise lagoon swell',
    signatureEtiquette: 'Reef-safe mineral sunblock; breezy cottons.',
    signatureWeather: 'East Coast Sun: 31°C · Crystal 20m Reef Visibility',
    offerNote: 'Complimentary snorkeling gear & private boat transfers in Trincomalee.',
    seasonalExperiences: [
      'Private ocean yacht day charters from Trincomalee & Nilaveli',
      'Dry-season Elephant Gathering safaris near Sigiriya',
      'Sunrise hot-air ballooning & beachfront villas',
    ],
    recommendedDestinations: [
      { id: 'trincomalee', label: 'Trincomalee Coast', highlight: 'Radiant summer beaches & snorkeling bays' },
      { id: 'sigiriya', label: 'Sigiriya Sanctuary', highlight: 'Pair sunlit heritage rocks with Minneriya safaris' },
    ],
  }),

  autumn: makeTheme({
    id: 'autumn',
    name: 'Autumn Woodland Gold',
    shortLabel: 'Autumn',
    category: 'Seasonal',
    occasionWindow: 'Golden Autumn Season',
    description:
      'Rich burnt sienna, russet maple leaves drifting quietly across the screen, and warm amber forest serenity.',
    culturalSummary:
      'Golden afternoon light over ancient stupas in the Cultural Triangle and serene tea hills as quiet shoulder-season elegance settles across Sri Lanka.',
    defaultGreeting: 'Golden Autumn · Serene Cultural Triangle & Uncrowded Estates',
    heroCtaBadge: 'Autumn Serenity Edition',
    typography: 'editorial_serif',
    sceneKind: 'autumn_foliage',
    effects: { animationSpeed: 'slow', intensityPercent: 75 },
    palette: {
      bgHex: '#150B07',
      secondaryBgHex: '#24130C',
      surfaceTint: 'rgba(42, 22, 14, 0.76)',
      panelBorder: 'rgba(249, 115, 22, 0.28)',
      glowPrimary: 'rgba(234, 88, 12, 0.24)',
      glowSecondary: 'rgba(245, 158, 11, 0.18)',
      accentHex: '#D97706',
      accentHoverHex: '#F59E0B',
      textHighlightHex: '#FDBA74',
      navBgHex: 'rgba(26, 14, 8, 0.78)',
      footerBgHex: '#0B0503',
      previewSwatches: ['#150B07', '#D97706', '#EA580C'],
    },
    signatureTagline: 'Amber Tea Canopies & Quiet Heritage Mornings',
    signatureRitual: {
      title: 'Golden-Hour Sigiriya & Pidurangala Horizon Picnic',
      detail: 'Unhurried autumn light bathing ancient royal reservoirs.',
    },
    signatureCuisine: 'Roasted Ceylon Cashews · Slow-Braised Spice Lamb & Amber Oolong',
    signatureKeepsake: 'Handcrafted Kitul Wood Notebook',
    signatureSoundtrack: 'Warm solo cello & rustling highland leaves',
    signatureEtiquette: 'Earth-toned layers for quiet evening walks.',
    signatureWeather: 'Mild Shoulder Comfort: 26°C',
    offerNote: 'Shoulder-season suite upgrades at select heritage bungalows.',
    seasonalExperiences: [
      'Crowd-free morning ascents up Sigiriya Lion Rock',
      'Artisan single-estate autumn tea tasting in Hatton & Ella',
      'Private photography safaris across Yala parks',
    ],
    recommendedDestinations: [
      { id: 'sigiriya', label: 'Sigiriya Citadel', highlight: 'Golden afternoon light on ancient terracotta brick' },
      { id: 'ella', label: 'Ella Highlands', highlight: 'Crisp canyon air & peaceful boutique tea estates' },
    ],
  }),

  winter_wonderland: makeTheme({
    id: 'winter_wonderland',
    name: 'Winter Wonderland',
    shortLabel: 'Winter Frost',
    category: 'Seasonal',
    occasionWindow: 'Alpine & Winter Escape',
    description:
      'Multi-depth crystal snowfall, sharp geometric frost snowflakes, icy sapphire borders, and shimmering frozen landscape shimmer.',
    culturalSummary:
      'Swap sub-zero northern winters for crisp mountain air in Nuwara Eliya by day and warm sun-kissed southern Indian Ocean beaches by afternoon.',
    defaultGreeting: 'Winter Escape · Trade Frost for Misty Highlands & Warm Southern Seas',
    heroCtaBadge: 'Winter Wonderland Edition',
    typography: 'editorial_serif',
    sceneKind: 'winter_crystals',
    effects: {
      musicEnabled: true,
      musicMood: 'winter_bells',
      animationSpeed: 'normal',
      intensityPercent: 85,
    },
    palette: {
      bgHex: '#041022',
      secondaryBgHex: '#091E3C',
      surfaceTint: 'rgba(11, 31, 64, 0.78)',
      panelBorder: 'rgba(186, 230, 253, 0.30)',
      glowPrimary: 'rgba(125, 211, 252, 0.24)',
      glowSecondary: 'rgba(56, 189, 248, 0.20)',
      accentHex: '#0284C7',
      accentHoverHex: '#38BDF8',
      textHighlightHex: '#E0F2FE',
      navBgHex: 'rgba(8, 24, 52, 0.80)',
      footerBgHex: '#020814',
      previewSwatches: ['#041022', '#38BDF8', '#E0F2FE'],
    },
    signatureTagline: 'Frost Crystals Meet Tropical Winter Sanctuary',
    signatureRitual: {
      title: 'Frosted Winter Escape · Direct BIA Transfer to Southern Sun',
      detail: 'Step straight out of winter coats into chilled lemongrass towels & 29°C breeze.',
    },
    signatureCuisine: 'Hot Ginger-Cardamom Highland Tea · Tropical Passionfruit Tart',
    signatureKeepsake: 'Hand-Cut Blue Sapphire Crystal Coaster Pair',
    signatureSoundtrack: 'Shimmering crystalline chimes & soft wind harp',
    signatureEtiquette: 'Pack light summer linens plus one cozy sweater for misty highlands.',
    signatureWeather: 'Colombo/Galle: 29°C Sun · Horton Plains Frost Mornings: 8°C',
    offerNote: 'Extended winter-escape chauffeur packages with multi-stop savings.',
    seasonalExperiences: [
      'Early-morning Horton Plains frost meadows before heading to warm coasts',
      'Direct private winter-sun villa stays in Mirissa & Galle',
      'Peak whale-watching season kickoff',
    ],
    recommendedDestinations: [
      { id: 'nuwara-eliya', label: 'Nuwara Eliya', highlight: 'Crisp alpine winter mornings at 1,868m altitude' },
      { id: 'mirissa', label: 'Mirissa Coast', highlight: 'Immediate tropical winter sun & azure bays' },
    ],
  }),

  carnival: makeTheme({
    id: 'carnival',
    name: 'Carnival Fiesta',
    shortLabel: 'Carnival',
    category: 'International Holiday',
    occasionWindow: 'Carnival Parade Season',
    description:
      'Vibrant colourful confetti showers, rising party balloons, festive parade streamers, and energetic celebratory brilliance.',
    culturalSummary:
      'High-spirited beachfront dinners, tropical cocktail tastings, and vibrant Sri Lankan music evenings along Colombo and Galle.',
    defaultGreeting: 'Carnival Celebration · Vibrant Coastal Nights & Island Festivities',
    heroCtaBadge: 'Carnival Celebration Mode',
    typography: 'modern_sans',
    sceneKind: 'carnival_parade',
    effects: {
      musicEnabled: true,
      musicMood: 'festive_chimes',
      animationSpeed: 'festive',
      intensityPercent: 90,
    },
    palette: {
      bgHex: '#100722',
      secondaryBgHex: '#1D0C3D',
      surfaceTint: 'rgba(30, 14, 62, 0.78)',
      panelBorder: 'rgba(250, 204, 21, 0.30)',
      glowPrimary: 'rgba(236, 72, 153, 0.26)',
      glowSecondary: 'rgba(14, 165, 233, 0.24)',
      accentHex: '#DB2777',
      accentHoverHex: '#F43F5E',
      textHighlightHex: '#FDE047',
      navBgHex: 'rgba(22, 10, 48, 0.80)',
      footerBgHex: '#080314',
      previewSwatches: ['#100722', '#EC4899', '#FACC15'],
    },
    signatureTagline: 'Balloon Parades, Tropical Streamers & Starlight',
    signatureRitual: {
      title: 'Private Colombo & Galle Waterfront Fiesta Tasting',
      detail: 'Vibrant island percussion & sunset signature cocktails by the sea.',
    },
    signatureCuisine: 'Spiced Pineapple Mojito · Street-Artisanal Kottu & Tropical Sorbet Trio',
    signatureKeepsake: 'Hand-Painted Traditional Ambalangoda Kolam Mini Mask',
    signatureSoundtrack: 'Joyful tropical marimba & festive brass chords',
    signatureEtiquette: 'Colourful festive island wear celebrated.',
    signatureWeather: 'Warm Coastal Night: 28°C',
    offerNote: 'Complimentary Ambalangoda mask artisan studio stop on coastal drives.',
    seasonalExperiences: [
      'Ambalangoda traditional mask workshop & coastal villa fiesta',
      'Private sunset beach BBQ & acoustic band in Mirissa',
      'Colombo vibrant rooftop & heritage club evening circuit',
    ],
    recommendedDestinations: [
      { id: 'galle', label: 'Galle Coast', highlight: 'Lively evening courtyards & historic port charm' },
      { id: 'mirissa', label: 'Mirissa Beach', highlight: 'Oceanfront celebrations under tropical stars' },
    ],
  }),

  birthday: makeTheme({
    id: 'birthday',
    name: 'Birthday Celebration',
    shortLabel: 'Birthday',
    category: 'International Holiday',
    occasionWindow: 'Private Milestone Edition',
    description:
      'Festive layered birthday cakes, floating celebratory balloons, golden sparkles, and bespoke milestone celebration accents.',
    culturalSummary:
      'Make milestone birthdays unforgettable—private villa parties, celebratory chef cakes, yacht charters, and personalized island surprises.',
    defaultGreeting: 'Celebrate Milestones in Sri Lanka · Private Villas & Yachts',
    heroCtaBadge: 'Milestone Birthday Mode',
    typography: 'editorial_serif',
    sceneKind: 'birthday_celebration',
    effects: { animationSpeed: 'normal', intensityPercent: 80 },
    promo: {
      enabled: true,
      badgeText: 'Birthday Privilege',
      headline: 'Complimentary Artisan Celebration Cake & Champagne Toast',
      subtext: 'Included on any private birthday itinerary booked through our concierge desk.',
      offerCode: 'BDAYVIP',
      ctaLabel: 'Book Birthday Trip',
    },
    palette: {
      bgHex: '#090D24',
      secondaryBgHex: '#12183F',
      surfaceTint: 'rgba(18, 25, 64, 0.78)',
      panelBorder: 'rgba(251, 191, 36, 0.30)',
      glowPrimary: 'rgba(244, 63, 94, 0.24)',
      glowSecondary: 'rgba(59, 130, 246, 0.24)',
      accentHex: '#E11D48',
      accentHoverHex: '#F43F5E',
      textHighlightHex: '#FDE68A',
      navBgHex: 'rgba(12, 16, 46, 0.80)',
      footerBgHex: '#050714',
      previewSwatches: ['#090D24', '#E11D48', '#FBBF24'],
    },
    signatureTagline: 'Balloon Bouquets, Chef Cakes & Private Yacht Toasts',
    signatureRitual: {
      title: 'Surprise Starlight Villa Cake & Sparkler Toast',
      detail: 'Bespoke patisserie celebration cake staged on a flower-strewn terrace.',
    },
    signatureCuisine: 'Artisan Belgian Chocolate & Ceylon Vanilla Celebration Cake · Champagne',
    signatureKeepsake: 'Personalized Calligraphy Journey Album & Brass Keyring',
    signatureSoundtrack: 'Celebratory chimes & bespoke acoustic dinner set',
    signatureEtiquette: 'Specify guest-of-honor favorite flavors in booking notes.',
    signatureWeather: 'Year-Round Island Warmth: 28°C',
    offerNote: 'Complimentary custom celebration cake & champagne upgrade.',
    seasonalExperiences: [
      'Private multi-bedroom oceanfront villas ideal for friend & family milestones',
      'Sunset yacht party cruise along Weligama Bay',
      'Private elephant & leopard charter day in Yala',
    ],
    recommendedDestinations: [
      { id: 'mirissa', label: 'Mirissa Villas', highlight: 'Host private birthday dinners beside Indian Ocean waves' },
      { id: 'yala', label: 'Yala Luxury Camps', highlight: 'Tented safari camp celebration under starlight' },
    ],
  }),

  black_friday: makeTheme({
    id: 'black_friday',
    name: 'Black Friday Private Privilege',
    shortLabel: 'Black Friday',
    category: 'International Holiday',
    occasionWindow: 'Limited Offer Window',
    description:
      'Ultra-luxury obsidian midnight backdrop, brushed gold discount shimmer badges, sale ribbons, and high-impact promotional offer section.',
    culturalSummary:
      'Rare seasonal privileges on private Sri Lanka chauffeur transfers, whole-villa buyouts, and Signature multi-day tours.',
    defaultGreeting: 'Black Friday Private Release · Rare Villa & Chauffeur Privileges',
    heroCtaBadge: 'Black Friday Limited Offer',
    typography: 'modern_sans',
    sceneKind: 'black_friday_luxe',
    effects: { animationSpeed: 'festive', intensityPercent: 80 },
    promo: {
      enabled: true,
      badgeText: 'BLACK FRIDAY EXCLUSIVE',
      headline: 'Up to 20% Concierge Privilege on 7+ Night Custom Tours & Airport VIP',
      subtext: 'Valid on bookings confirmed during this promotional release.',
      offerCode: 'HORIZONBF20',
      ctaLabel: 'Claim Black Friday Rate',
      countdownTargetIso: '2026-12-31T23:59:59',
    },
    palette: {
      bgHex: '#050507',
      secondaryBgHex: '#101014',
      surfaceTint: 'rgba(18, 18, 22, 0.85)',
      panelBorder: 'rgba(250, 204, 21, 0.36)',
      glowPrimary: 'rgba(234, 179, 8, 0.24)',
      glowSecondary: 'rgba(220, 38, 38, 0.18)',
      accentHex: '#CA8A04',
      accentHoverHex: '#EAB308',
      textHighlightHex: '#FEF08A',
      navBgHex: 'rgba(10, 10, 14, 0.88)',
      footerBgHex: '#020203',
      previewSwatches: ['#050507', '#CA8A04', '#DC2626'],
    },
    signatureTagline: 'Obsidian & Gold · Limited-Release Journey Privileges',
    signatureRitual: {
      title: 'Complimentary Silk Route Airport Lounge Upgrade',
      detail: 'VIP arrival tarmac transfer included automatically with Black Friday bookings.',
    },
    signatureCuisine: 'Gold-Leaf Single-Estate Espresso & Dark Cacao Truffles',
    signatureKeepsake: 'Black-on-Black Leather Luggage Tag Set',
    signatureSoundtrack: 'Minimalist modern ambient pulse',
    signatureEtiquette: 'Quote promo code HORIZONBF20 in notes for priority lock.',
    signatureWeather: 'Prime Early Winter Travel Conditions',
    offerNote: 'Complimentary Silk Route airport lounge & transfer upgrade.',
    seasonalExperiences: [
      'Private Signature Expedition upgrades across Cultural Triangle & Highlands',
      'Preferred flat per-kilometer Mercedes V-Class rates',
      'Flexible travel dates locked for 12 months',
    ],
    recommendedDestinations: [
      { id: 'sigiriya', label: 'Sigiriya Suites', highlight: 'Preferred seasonal rates on 5-star sanctuary villas' },
      { id: 'galle', label: 'Galle Mansions', highlight: 'Exclusive Fort townhouse offers for winter travel' },
    ],
  }),

  cyber_monday: makeTheme({
    id: 'cyber_monday',
    name: 'Cyber Monday Digital Reserve',
    shortLabel: 'Cyber Monday',
    category: 'International Holiday',
    occasionWindow: 'Online Instant Release',
    description:
      'Electric cyan circuit geometry, sleek neo-midnight grid lighting, digital pulse particles, and instant online booking banners.',
    culturalSummary:
      'Instant online route pricing with live Google Maps distance quotes, multi-currency checkout, and digital e-concierge dispatch.',
    defaultGreeting: 'Cyber Monday Instant Booking · Real-Time Route & Transfer Perks',
    heroCtaBadge: 'Cyber Monday Digital Release',
    typography: 'modern_sans',
    sceneKind: 'cyber_monday_tech',
    effects: { animationSpeed: 'festive', intensityPercent: 80 },
    promo: {
      enabled: true,
      badgeText: 'CYBER MONDAY ONLINE',
      headline: 'Free Colombo BIA Meet & Greet + Instant Online KM Pricing Bonus',
      subtext: 'Automatically applied on digital online reservations & WhatsApp instant confirmations.',
      offerCode: 'CYBERCEYLON',
      ctaLabel: 'Reserve Online Now',
    },
    palette: {
      bgHex: '#030816',
      secondaryBgHex: '#07142C',
      surfaceTint: 'rgba(7, 22, 52, 0.80)',
      panelBorder: 'rgba(34, 211, 238, 0.34)',
      glowPrimary: 'rgba(6, 182, 212, 0.28)',
      glowSecondary: 'rgba(99, 102, 241, 0.24)',
      accentHex: '#0891B2',
      accentHoverHex: '#06B6D4',
      textHighlightHex: '#67E8F9',
      navBgHex: 'rgba(4, 14, 34, 0.85)',
      footerBgHex: '#02050E',
      previewSwatches: ['#030816', '#06B6D4', '#818CF8'],
    },
    signatureTagline: 'Electric Cyan Precision & Seamless Digital Concierge',
    signatureRitual: {
      title: 'Instant Digital Boarding & In-Car High-Speed Wi-Fi Capsule',
      detail: 'Dedicated unlimited 5G mobile hotspot & digital itinerary concierge.',
    },
    signatureCuisine: 'Cold-Brew Ceylon Highland Coffee & Spiced Matcha Elixir',
    signatureKeepsake: 'RFID-Protected Aluminum Travel Card Holder',
    signatureSoundtrack: 'Ambient futuristic synth calm',
    signatureEtiquette: 'Instant WhatsApp & e-ticket boarding confirmation.',
    signatureWeather: 'Clear Island Skies: 28°C',
    offerNote: 'Complimentary unlimited in-vehicle Starlink/5G Wi-Fi router.',
    seasonalExperiences: [
      'Real-time Google Maps inter-city transfer & helicopter charter calculation',
      'Multi-currency LKR/USD/EUR/GBP live conversion transparency',
      'Express 1-hour digital concierge WhatsApp response',
    ],
    recommendedDestinations: [
      { id: 'sigiriya', label: 'Sigiriya Air Link', highlight: 'Quick online helicopter & private SUV booking' },
      { id: 'galle', label: 'Colombo – Galle Express', highlight: 'Instant highway transfer quotes in seconds' },
    ],
  }),

  mothers_day: makeTheme({
    id: 'mothers_day',
    name: 'Mother’s Day Garden Grace',
    shortLabel: 'Mother’s Day',
    category: 'International Holiday',
    occasionWindow: 'Family Appreciation',
    description:
      'Delicate blooming roses, botanical floral corners, floating soft heart highlights, and gentle pearl-rose radiance.',
    culturalSummary:
      'Celebrate mothers with serene Ayurvedic spa days, high tea amidst misty tea gardens, and unhurried coastal luxury.',
    defaultGreeting: 'Mother’s Day Tribute · Tea Country Wellness & Botanical Villas',
    heroCtaBadge: 'Mother’s Day Edition',
    typography: 'editorial_serif',
    sceneKind: 'mothers_floral',
    effects: {
      musicEnabled: true,
      musicMood: 'romantic_strings',
      animationSpeed: 'slow',
      intensityPercent: 70,
    },
    promo: {
      enabled: true,
      badgeText: 'With Gratitude',
      headline: 'Complimentary 60-Minute Ayurvedic Wellness Ritual for Mom',
      subtext: 'Included on family journeys celebrating Mother’s Day across Sri Lanka.',
      offerCode: 'GRACEMOM',
      ctaLabel: 'Book Family Wellness Trip',
    },
    palette: {
      bgHex: '#130914',
      secondaryBgHex: '#211024',
      surfaceTint: 'rgba(38, 18, 42, 0.76)',
      panelBorder: 'rgba(244, 114, 182, 0.28)',
      glowPrimary: 'rgba(236, 72, 153, 0.22)',
      glowSecondary: 'rgba(251, 191, 36, 0.14)',
      accentHex: '#C026D3',
      accentHoverHex: '#D946EF',
      textHighlightHex: '#F9A8D4',
      navBgHex: 'rgba(24, 12, 28, 0.80)',
      footerBgHex: '#09040A',
      previewSwatches: ['#130914', '#D946EF', '#FBCFE8'],
    },
    signatureTagline: 'Ceylon Tea Roses, Spa Serenity & High Tea Gardens',
    signatureRitual: {
      title: 'Private Rose-Garden Afternoon Tea & Aromatherapy Massage',
      detail: 'Heirloom porcelain high tea followed by warm herbal oil treatment.',
    },
    signatureCuisine: 'White Silver Tips Tea · Rosewater Scones & Fresh Berry Tartlets',
    signatureKeepsake: 'Hand-Loomed Silk Shawl in Rose Blush',
    signatureSoundtrack: 'Gentle harp & garden birdsong',
    signatureEtiquette: 'Unhurried scenic pacing with step-free villa options.',
    signatureWeather: 'Pleasant Highland Mist & Calm Bays: 25°C',
    offerNote: 'Complimentary spa ritual & hand-tied floral bouquet at check-in.',
    seasonalExperiences: [
      'Private garden tea tasting in Nuwara Eliya estates',
      'Relaxing coastal wellness sanctuary stays in Galle',
      'Scenic gentle train rides through green tea valleys',
    ],
    recommendedDestinations: [
      { id: 'nuwara-eliya', label: 'Nuwara Eliya', highlight: 'Graceful colonial gardens & tranquil estate teas' },
      { id: 'galle', label: 'Galle Sanctuary', highlight: 'Peaceful courtyard spas & seaside breeze' },
    ],
  }),

  fathers_day: makeTheme({
    id: 'fathers_day',
    name: 'Father’s Day Heritage Reserve',
    shortLabel: 'Father’s Day',
    category: 'International Holiday',
    occasionWindow: 'Heritage & Adventure',
    description:
      'Burnished brass-amber highlights over deep tailored sapphire slate with crisp heritage compass embellishments.',
    culturalSummary:
      'Designed for explorers—private tea-factory masterclasses, classic Land Rover leopard safaris in Yala, and scenic golf or deep-sea fishing.',
    defaultGreeting: 'Father’s Day Reserve · Yala Land Rovers, Vintage Estates & Golf',
    heroCtaBadge: 'Father’s Day Tribute',
    typography: 'heritage_royal',
    sceneKind: 'fathers_heritage',
    effects: { animationSpeed: 'slow', intensityPercent: 65 },
    promo: {
      enabled: true,
      badgeText: 'Heritage Explorer',
      headline: 'Complimentary Private Tea Planter’s Tasting & Yala Naturalist Guide',
      subtext: 'Tailored adventure circuits for fathers and multi-generational families.',
      offerCode: 'HERITAGEDAD',
      ctaLabel: 'Book Explorer Trip',
    },
    palette: {
      bgHex: '#060F1E',
      secondaryBgHex: '#0D1C36',
      surfaceTint: 'rgba(13, 28, 54, 0.78)',
      panelBorder: 'rgba(217, 119, 6, 0.30)',
      glowPrimary: 'rgba(217, 119, 6, 0.22)',
      glowSecondary: 'rgba(37, 99, 235, 0.22)',
      accentHex: '#B45309',
      accentHoverHex: '#D97706',
      textHighlightHex: '#FCD34D',
      navBgHex: 'rgba(9, 20, 40, 0.82)',
      footerBgHex: '#030812',
      previewSwatches: ['#060F1E', '#B45309', '#FCD34D'],
    },
    signatureTagline: 'Classic Brass Compass, Single-Origin Tea & Leopard Trails',
    signatureRitual: {
      title: 'Dawn Defender Expedition & Master Tea Planter Walk',
      detail: 'Head out at first light in a private safari Defender with senior trackers.',
    },
    signatureCuisine: 'Aged Ceylon Estate Arrack Flight · Chargrilled Lagoon Prawns',
    signatureKeepsake: 'Engraved Brass Pocket Compass',
    signatureSoundtrack: 'Deep acoustic guitar & highland evening stillness',
    signatureEtiquette: 'Relaxed khaki & linen explorer dress.',
    signatureWeather: 'Dry Yala Plains: 29°C · Crisp Highland Mornings',
    offerNote: 'Complimentary senior wildlife tracker upgrade in Yala.',
    seasonalExperiences: [
      'Full-day bespoke Yala & Bundala photography safaris',
      'Private championship golf tee times in Nuwara Eliya & Victoria Kandy',
      'Behind-the-scenes artisan tea-rolling factory tour',
    ],
    recommendedDestinations: [
      { id: 'yala', label: 'Yala Wilderness', highlight: 'Private Defender wildlife expeditions at sunrise' },
      { id: 'kandy', label: 'Kandy Highlands', highlight: 'Scenic Victoria Golf & historic planter clubs' },
    ],
  }),

  graduation: makeTheme({
    id: 'graduation',
    name: 'Graduation Honors',
    shortLabel: 'Graduation',
    category: 'International Holiday',
    occasionWindow: 'Academic Milestone',
    description:
      'Tossed graduation caps, floating golden honor confetti, and distinguished laurel wreath framing.',
    culturalSummary:
      'Celebrate academic milestones with an inspiring Sri Lankan gap-year discovery trip, highland treks, surf coaching, and safari drives.',
    defaultGreeting: 'Congratulations Graduate · Milestone Island Expeditions',
    heroCtaBadge: 'Graduation Celebration',
    typography: 'modern_sans',
    sceneKind: 'graduation_honors',
    effects: { animationSpeed: 'normal', intensityPercent: 80 },
    palette: {
      bgHex: '#050C1F',
      secondaryBgHex: '#0C1A3D',
      surfaceTint: 'rgba(13, 27, 64, 0.78)',
      panelBorder: 'rgba(250, 204, 21, 0.30)',
      glowPrimary: 'rgba(37, 99, 235, 0.24)',
      glowSecondary: 'rgba(250, 204, 21, 0.20)',
      accentHex: '#2563EB',
      accentHoverHex: '#3B82F6',
      textHighlightHex: '#FDE047',
      navBgHex: 'rgba(8, 18, 46, 0.80)',
      footerBgHex: '#020612',
      previewSwatches: ['#050C1F', '#2563EB', '#FACC15'],
    },
    signatureTagline: 'Laurel Honors, Surf Horizons & Mountain Summits',
    signatureRitual: {
      title: 'Summit Hike at Ella Rock & Celebration Surf Session',
      detail: 'Conquer breathtaking ridge trails followed by ocean surf lessons.',
    },
    signatureCuisine: 'Celebration Surf-Deck Feast · Fresh Tropical Bowls & Mocktails',
    signatureKeepsake: 'Gold-Foil Embossed Travel Journal',
    signatureSoundtrack: 'Uplifting modern acoustic',
    signatureEtiquette: 'Active outdoor gear & coastal swimwear.',
    signatureWeather: 'Crisp Morning Trails & Warm Coast: 27°C',
    offerNote: 'Complimentary private surf photography reel in Mirissa/Weligama.',
    seasonalExperiences: [
      'Guided sunrise hike up Ella Rock or Adam’s Peak foothills',
      'Private surf coaching in Weligama & Mirissa bays',
      'Full-day cultural exploration of ancient Sigiriya citadel',
    ],
    recommendedDestinations: [
      { id: 'ella', label: 'Ella Trails', highlight: 'Rewarding mountain treks & cliffside viewpoints' },
      { id: 'mirissa', label: 'Mirissa Coast', highlight: 'Warm surf waves & coastal graduation dinners' },
    ],
  }),

  chinese_new_year: makeTheme({
    id: 'chinese_new_year',
    name: 'Chinese New Year Prosperity',
    shortLabel: 'Lunar New Year',
    category: 'International Holiday',
    occasionWindow: 'Lunar New Year',
    description:
      'Glowing crimson silk lanterns, auspicious golden coin ornaments, flowing imperial dragon artwork, and traditional fretwork borders.',
    culturalSummary:
      'Welcome auspicious Lunar New Year fortunes along Sri Lanka’s sapphire south coast, Colombo fine-dining suites, and gem heritage routes in Ratnapura & Galle.',
    defaultGreeting: 'Gong Xi Fa Cai · Auspicious Island Luxury & Private Villas',
    heroCtaBadge: 'Lunar New Year Edition',
    typography: 'heritage_royal',
    sceneKind: 'chinese_dragon',
    effects: {
      musicEnabled: true,
      musicMood: 'festive_chimes',
      animationSpeed: 'normal',
      intensityPercent: 85,
    },
    promo: {
      enabled: true,
      badgeText: 'Auspicious Prosperity',
      headline: 'Red Envelope Privilege · Complimentary Suite & Dining Upgrade',
      subtext: 'Celebrated across partner Colombo, Kandy & Galle properties.',
      offerCode: 'LUNARGOLD',
      ctaLabel: 'Book Prosperity Journey',
    },
    palette: {
      bgHex: '#180508',
      secondaryBgHex: '#2C0A10',
      surfaceTint: 'rgba(54, 12, 18, 0.80)',
      panelBorder: 'rgba(250, 204, 21, 0.36)',
      glowPrimary: 'rgba(220, 38, 38, 0.28)',
      glowSecondary: 'rgba(250, 204, 21, 0.22)',
      accentHex: '#DC2626',
      accentHoverHex: '#EF4444',
      textHighlightHex: '#FDE047',
      navBgHex: 'rgba(34, 8, 12, 0.82)',
      footerBgHex: '#0D0204',
      previewSwatches: ['#180508', '#DC2626', '#FACC15'],
    },
    signatureTagline: 'Red Silk Lanterns, Golden Dragon & Auspicious Voyages',
    signatureRitual: {
      title: 'Auspicious Tangerine & Crimson Silk Welcome Ritual',
      detail: 'Fresh citrus prosperity bowl & red-seal welcome dossier presented at arrival.',
    },
    signatureCuisine: 'Whole Steamed Reef Snapper · Chili Lagoon Crab & Golden Pineapples',
    signatureKeepsake: 'Gold-Leaf Silk Tassel Bookmark & Red Envelopes',
    signatureSoundtrack: 'Traditional Guzheng strings & celebratory temple chimes',
    signatureEtiquette: 'Red and gold attire warmly celebrated for luck.',
    signatureWeather: 'Southern Peak Sun: 29°C Calm Bays',
    offerNote: 'Includes Red Envelope dining privilege on private multi-day tours.',
    seasonalExperiences: [
      'Private chef seafood banquet in Colombo & Galle Fort',
      'Ethically guided Ceylon blue sapphire gem heritage experience',
      'Private yacht blue-whale voyage off Mirissa',
    ],
    recommendedDestinations: [
      { id: 'mirissa', label: 'Mirissa Coast', highlight: 'Peak sunshine, turquoise seas & oceanfront luxury' },
      { id: 'galle', label: 'Galle Fort', highlight: 'Historic maritime spice-route gem heritage' },
    ],
  }),

  diwali: makeTheme({
    id: 'diwali',
    name: 'Diwali Festival of Lights',
    shortLabel: 'Diwali',
    category: 'International Holiday',
    occasionWindow: 'Festival of Lights',
    description:
      'Glowing terracotta Diya lamps, shimmering light sparks, symmetric Rangoli floral mandalas, and jewel-toned midnight violet & saffron ambiance.',
    culturalSummary:
      'Celebrate the global Festival of Lights across illuminated courtyards, joyful candlelit feasts, and vibrant lantern nights.',
    defaultGreeting: 'Happy Diwali · Luminous Villa Courtyards & Golden Festivities',
    heroCtaBadge: 'Diwali Festival of Lights',
    typography: 'heritage_royal',
    sceneKind: 'diwali_lights',
    effects: {
      musicEnabled: true,
      musicMood: 'festive_chimes',
      animationSpeed: 'normal',
      intensityPercent: 85,
    },
    palette: {
      bgHex: '#110718',
      secondaryBgHex: '#200D2E',
      surfaceTint: 'rgba(36, 15, 52, 0.78)',
      panelBorder: 'rgba(251, 191, 36, 0.34)',
      glowPrimary: 'rgba(245, 158, 11, 0.28)',
      glowSecondary: 'rgba(168, 85, 247, 0.24)',
      accentHex: '#D97706',
      accentHoverHex: '#F59E0B',
      textHighlightHex: '#FDE68A',
      navBgHex: 'rgba(24, 10, 36, 0.82)',
      footerBgHex: '#08030C',
      previewSwatches: ['#110718', '#F59E0B', '#A855F7'],
    },
    signatureTagline: 'Golden Diyas, Lotus Rangoli & Saffron Luminance',
    signatureRitual: {
      title: '108 Clay Diya Courtyard Illumination',
      detail: 'Dusk oil-lamp lighting ceremony alongside intricate marigold Rangoli.',
    },
    signatureCuisine: 'Saffron Pistachio Barfi · Spiced Biryani & Cardamom Rose Milk',
    signatureKeepsake: 'Hand-Thrown Terracotta Diya Pair & Artisan Mithai Box',
    signatureSoundtrack: 'Serene sitar & twilight evening chimes',
    signatureEtiquette: 'Festive jewel-toned evening wear encouraged.',
    signatureWeather: 'Pleasant Dusk Breeze: 27°C',
    offerNote: 'Complimentary artisan Mithai sweet chest on arrival.',
    seasonalExperiences: [
      'Private Diwali illumination dinner at villa estates',
      'Colombo festive city & historic temple architectural drive',
      'Hill-country tea ridge mornings',
    ],
    recommendedDestinations: [
      { id: 'nuwara-eliya', label: 'Tea Highlands', highlight: 'Sparkling hillside lamp nights amid cool mist' },
      { id: 'kandy', label: 'Kandy Cultural Hub', highlight: 'Luminous temple precincts & spice cuisine' },
    ],
  }),

  earth_day: makeTheme({
    id: 'earth_day',
    name: 'Earth Day Conservation',
    shortLabel: 'Earth Day',
    category: 'International Holiday',
    occasionWindow: 'Eco-Stewardship Edition',
    description:
      'Drifting rainforest leaves, fluttering island butterflies, lush emerald mist contours, and sustainable luxury travel accents.',
    culturalSummary:
      'Spotlight Sri Lanka’s pioneering conservation lodges—ethical leopard tracking, marine whale research, and carbon-offset private journeys.',
    defaultGreeting: 'Earth Day Sanctuary · Conservation Safaris & Rainforest Lodges',
    heroCtaBadge: 'Earth Day Conservation Mode',
    typography: 'modern_sans',
    sceneKind: 'earth_sanctuary',
    effects: { animationSpeed: 'slow', intensityPercent: 75 },
    promo: {
      enabled: true,
      badgeText: '100% Carbon Offset',
      headline: 'Every Earth Day Booking Plants 25 Native Endemic Rainforest Trees',
      subtext: 'Partnered with Sri Lanka wildlife and reef conservation initiatives.',
      offerCode: 'EARTHCEYLON',
      ctaLabel: 'Book Eco-Luxury Journey',
    },
    palette: {
      bgHex: '#031310',
      secondaryBgHex: '#06241E',
      surfaceTint: 'rgba(6, 38, 32, 0.78)',
      panelBorder: 'rgba(52, 211, 153, 0.30)',
      glowPrimary: 'rgba(16, 185, 129, 0.24)',
      glowSecondary: 'rgba(6, 182, 212, 0.18)',
      accentHex: '#059669',
      accentHoverHex: '#10B981',
      textHighlightHex: '#6EE7B7',
      navBgHex: 'rgba(4, 24, 20, 0.80)',
      footerBgHex: '#020A08',
      previewSwatches: ['#031310', '#10B981', '#6EE7B7'],
    },
    signatureTagline: 'Endemic Rainforests, Marine Stewardship & Wild Yala',
    signatureRitual: {
      title: 'Zero-Plastic Conservation Naturalist Trail',
      detail: 'Led by field researchers protecting endemic flora & leopard corridors.',
    },
    signatureCuisine: '100% Farm-to-Table Heirloom Red Rice & Jackfruit Harvest Menu',
    signatureKeepsake: 'Native Tree Certificate & Stainless Safari Flask',
    signatureSoundtrack: 'Sri Lankan rainforest canopy chorus & distant waterfall',
    signatureEtiquette: 'Zero single-use plastics; quiet wildlife observation distance.',
    signatureWeather: 'Lush Emerald Island Climate: 26°C',
    offerNote: '100% transfer emissions offset + 25 planted rainforest saplings.',
    seasonalExperiences: [
      'Naturalist-guided wildlife research drives in Yala',
      'Ethical blue-whale marine biologist day sail off Mirissa',
      'Solar-powered forest eco-lodge stays near Ella & highlands',
    ],
    recommendedDestinations: [
      { id: 'yala', label: 'Yala Reserve', highlight: 'Ethical wildlife viewing in premier leopard habitat' },
      { id: 'ella', label: 'Cloud Forests', highlight: 'Sustainable zero-footprint mountain sanctuaries' },
    ],
  }),

  // =========================================================================
  // 7 SPECIAL SRI LANKAN FESTIVAL COLLECTION (Respectful & Culturally Authentic)
  // =========================================================================
  vesak: makeTheme({
    id: 'vesak',
    name: 'Vesak Festival of Peace',
    shortLabel: 'Vesak Festival',
    category: 'Sri Lankan Festival',
    occasionWindow: 'Vesak Full Moon Poya',
    description:
      'Respectful, serene nighttime indigo with traditional octagonal Atapattam & lotus Vesak lanterns, subtle illuminated Pandol geometry, and calm floating saffron lights.',
    culturalSummary:
      'Commemorating the birth, enlightenment, and passing of the Buddha, Vesak fills Sri Lanka with handcrafted paper lanterns, serene lakeside displays, and peaceful hospitality.',
    defaultGreeting: 'Vesak Serenity · Handcrafted Lanterns & Sacred Heritage Journeys',
    heroCtaBadge: 'Sri Lankan Vesak Edition',
    typography: 'editorial_serif',
    sceneKind: 'vesak_lanterns',
    effects: {
      musicEnabled: true,
      musicMood: 'lotus_calm',
      animationSpeed: 'slow',
      intensityPercent: 75,
    },
    promo: {
      enabled: true,
      badgeText: 'Vesak Poya Heritage',
      headline: 'Complimentary Evening Chauffeur Vesak Lantern Illumination Tour',
      subtext: 'Peaceful private dusk circuit across Colombo 07, Beira Lake & Kandy streets.',
      ctaLabel: 'Explore Vesak Journeys',
    },
    palette: {
      bgHex: '#070B1E',
      secondaryBgHex: '#0F1638',
      surfaceTint: 'rgba(18, 25, 62, 0.78)',
      panelBorder: 'rgba(245, 158, 11, 0.30)',
      glowPrimary: 'rgba(245, 158, 11, 0.24)',
      glowSecondary: 'rgba(99, 102, 241, 0.20)',
      accentHex: '#D97706',
      accentHoverHex: '#F59E0B',
      textHighlightHex: '#FDE68A',
      navBgHex: 'rgba(10, 15, 42, 0.82)',
      footerBgHex: '#040612',
      previewSwatches: ['#070B1E', '#F59E0B', '#A5B4FC'],
    },
    signatureTagline: 'Atapattam Paper Lanterns, Sacred Calm & Lotus Reflections',
    signatureRitual: {
      title: 'Private Dusk Atapattam Lantern & Lake Reflection Circuit',
      detail:
        'Glide quietly past illuminated lakeside pandols and handcrafted white-and-gold lanterns across Kandy and Colombo.',
    },
    signatureCuisine: 'Lotus-Seed & Belimal Herbal Tea · Traditional Plant-Based Rice Curry',
    signatureKeepsake: 'Hand-Tied Bamboo & Rice-Paper Mini Atapattam Lantern',
    signatureSoundtrack: 'Tranquil pentatonic flute & soft temple bells',
    signatureEtiquette: 'Wear modest white linen on Poya evenings; quiet respectful photography.',
    signatureWeather: 'Warm May Evenings: 28°C · Luminous Full Moon Sky',
    offerNote: 'Includes respectful dusk chauffeur lantern-illumination route in Kandy or Colombo.',
    seasonalExperiences: [
      'Private dusk chauffeur circuit along illuminated Kandy & Colombo avenues',
      'Full-moon peaceful architectural heritage walks in Sigiriya & Dambulla',
      'Tranquil lakeside retreats with vegetarian artisan menus',
    ],
    recommendedDestinations: [
      { id: 'kandy', label: 'Kandy Sanctuary', highlight: 'Sacred lakefront softly lit by glowing lanterns' },
      { id: 'sigiriya', label: 'Cultural Triangle', highlight: 'Serene pilgrimage atmosphere & ancient rock temples' },
    ],
  }),

  esala_perahera: makeTheme({
    id: 'esala_perahera',
    name: 'Kandy Esala Perahera / Dalada Perahera',
    shortLabel: 'Esala Perahera',
    category: 'Sri Lankan Festival',
    occasionWindow: 'Esala Pageant Season',
    description:
      'Regal Kandyan crimson-gold nighttime splendor featuring traditional Getabera drummers, Ves dancer silhouettes, ceremonial decorated elephant frieze, Makara temple arches, and glowing Pandam torchlight embers.',
    culturalSummary:
      'One of Asia’s most revered cultural pageants honors the Sacred Tooth Relic in Kandy through ten unforgettable nights of Kandyan drumming, ceremonial dance, torchbearers, and caparisoned tuskers.',
    defaultGreeting:
      'Kandy Esala Perahera · Private Viewing Pavilions & Royal Heritage Circuits',
    heroCtaBadge: 'Dalada Perahera Royal Collection',
    typography: 'heritage_royal',
    sceneKind: 'esala_perahera',
    effects: {
      musicEnabled: true,
      musicMood: 'royal_drums',
      animationSpeed: 'normal',
      intensityPercent: 85,
    },
    promo: {
      enabled: true,
      badgeText: 'Dalada Perahera VIP',
      headline: 'Reserved Private Balcony Viewing Along Dalada Veediya',
      subtext: 'Guaranteed elevated colonial veranda seats & historian escort for Kumbal & Randoli nights.',
      ctaLabel: 'Book Perahera Pavilion',
    },
    palette: {
      bgHex: '#120614',
      secondaryBgHex: '#250D1D',
      surfaceTint: 'rgba(42, 14, 30, 0.80)',
      panelBorder: 'rgba(251, 191, 36, 0.36)',
      glowPrimary: 'rgba(225, 29, 72, 0.28)',
      glowSecondary: 'rgba(245, 158, 11, 0.24)',
      accentHex: '#E11D48',
      accentHoverHex: '#F43F5E',
      textHighlightHex: '#FDE047',
      navBgHex: 'rgba(26, 8, 22, 0.84)',
      footerBgHex: '#09030A',
      previewSwatches: ['#120614', '#E11D48', '#FACC15'],
    },
    signatureTagline: 'Pandam Torchlight, Getabera Drums & Sacred Tusker Procession',
    signatureRitual: {
      title: 'Private Randoli Maha Perahera Balcony Pavilion & Historian Brief',
      detail:
        'Elevated private gallery seating overlooking Kandy streets as drummers, Ves dancers, whip-crackers, and richly dressed ceremonial tuskers process by torchlight.',
    },
    signatureCuisine: 'Royal Kandyan Spice Banquet · Bamboo Sticky Rice & Kitul Treacle',
    signatureKeepsake: 'Handwoven Dumbara Textiles Scarf & Miniature Kandyan Brass Bell',
    signatureSoundtrack: 'Deep resonant Getabera ceremonial rhythm & Horanawa flute',
    signatureEtiquette: 'Stand quietly with respect when the Sacred Casket tusker passes; zero flash photography.',
    signatureWeather: 'Kandy Evenings: 23°C · Clear East Coast Sun 31°C',
    offerNote: 'Priority reserved private pavilion seats on Dalada Veediya with chauffeur shuttle.',
    seasonalExperiences: [
      'Reserved private gallery seating for Kumbal and Grand Randoli Perahera nights',
      'Pre-procession private visit to traditional Kandyan drum-craft & brass workshops',
      'Seamless flight or executive transfer to sunny Trincomalee or Minneriya Elephant Gathering',
    ],
    recommendedDestinations: [
      { id: 'kandy', label: 'Kandy Royal Capital', highlight: 'The historic heart of the Dalada Esala Perahera' },
      { id: 'trincomalee', label: 'Trincomalee Coast', highlight: 'Calm dry August eastern waters just beyond Kandy' },
    ],
  }),

  sinhala_tamil_new_year: makeTheme({
    id: 'sinhala_tamil_new_year',
    name: 'Sinhala & Tamil New Year (Aluth Avurudu)',
    shortLabel: 'Avurudu / Puthandu',
    category: 'Sri Lankan Festival',
    occasionWindow: 'April Spring Festival',
    description:
      'Royal Sri Lankan burgundy & brass-gold radiance featuring Rabana drum motifs, Surya sunburst geometry, traditional oil lamps, and vibrant heritage festivity.',
    culturalSummary:
      'Uniting Sinhala and Tamil families as the sun moves into Aries (Mesha), celebrating renewal with milk boiling rituals, Rabana folk drumming, Kiribath, and warm hospitality.',
    defaultGreeting:
      'Suba Aluth Avurudhak Wewa · Puthandu Vazthukkal — Cultural Heritage Tours',
    heroCtaBadge: 'Aluth Avurudu & Puthandu',
    typography: 'heritage_royal',
    sceneKind: 'avurudu_heritage',
    effects: {
      musicEnabled: true,
      musicMood: 'festive_chimes',
      animationSpeed: 'normal',
      intensityPercent: 80,
    },
    promo: {
      enabled: true,
      badgeText: 'Avurudu Welcome',
      headline: 'Traditional Avurudu Sweet Table & Guaranteed Private Drivers',
      subtext: 'Enjoy authentic Kevum & Kokis tastings and reliable transfers throughout the holiday week.',
      ctaLabel: 'Book Cultural Journey',
    },
    palette: {
      bgHex: '#14060D',
      secondaryBgHex: '#280C1A',
      surfaceTint: 'rgba(46, 15, 28, 0.80)',
      panelBorder: 'rgba(234, 179, 8, 0.34)',
      glowPrimary: 'rgba(234, 179, 8, 0.26)',
      glowSecondary: 'rgba(190, 24, 93, 0.22)',
      accentHex: '#CA8A04',
      accentHoverHex: '#EAB308',
      textHighlightHex: '#FDE047',
      navBgHex: 'rgba(30, 10, 18, 0.82)',
      footerBgHex: '#0A0306',
      previewSwatches: ['#14060D', '#CA8A04', '#BE185D'],
    },
    signatureTagline: 'Auspicious Nekath Times, Rabana Drums & Kevum Hospitality',
    signatureRitual: {
      title: 'Auspicious Hearth Lighting & Milk Boiling Ceremony',
      detail:
        'Witness traditional brass Pahana oil-lamp lighting and coconut-milk boiling at Nekath.',
    },
    signatureCuisine: 'Ceremonial Kiribath & Lunu Miris · Konda Kevum, Kokis & Aluwa',
    signatureKeepsake: 'Hand-Beaten Matale Brass Oil Lamp & Woven Reed Tray',
    signatureSoundtrack: 'Koha spring birdsong & cheerful Rabana drumming',
    signatureEtiquette: 'Offer a sheaf of betel leaves with both hands when greeting village elders.',
    signatureWeather: 'Warm Spring Sun: 30°C · Blossoming Crimson Erabadu Trees',
    offerNote: 'Guaranteed pre-allocated chauffeur fleet throughout Avurudu holiday week.',
    seasonalExperiences: [
      'Private village Avurudu breakfast hosting with fresh Kiribath & sweetmeats',
      'Quiet heritage palace walks in Kandy & Sigiriya',
      'Wildlife safaris along lotus lakes in dry countryside',
    ],
    recommendedDestinations: [
      { id: 'kandy', label: 'Kandy Heritage', highlight: 'Royal spring ceremonies & serene hill stays' },
      { id: 'sigiriya', label: 'Sigiriya Countryside', highlight: 'Village trails framed by scarlet Erabadu blooms' },
    ],
  }),

  poson: makeTheme({
    id: 'poson',
    name: 'Poson Festival',
    shortLabel: 'Poson Poya',
    category: 'Sri Lankan Festival',
    occasionWindow: 'Poson Full Moon Poya',
    description:
      'Peaceful Buddhist-inspired heritage motifs featuring respectful Mihintale rock-hill silhouettes, sunlit stupa geometry, serene paper lanterns, and tranquil night indigo.',
    culturalSummary:
      'Marking the historic arrival of Buddhism to Sri Lanka at sacred Mihintale in 236 BCE, Poson inspires serene contemplation, illuminated heritage monuments, and peaceful hospitality.',
    defaultGreeting: 'Poson Serenity · Sacred Triangle Heritage & Mihintale Landscapes',
    heroCtaBadge: 'Poson Poya Collection',
    typography: 'editorial_serif',
    sceneKind: 'poson_mihintale',
    effects: {
      musicEnabled: true,
      musicMood: 'lotus_calm',
      animationSpeed: 'slow',
      intensityPercent: 70,
    },
    palette: {
      bgHex: '#060D1E',
      secondaryBgHex: '#0E1938',
      surfaceTint: 'rgba(15, 27, 60, 0.78)',
      panelBorder: 'rgba(253, 224, 71, 0.28)',
      glowPrimary: 'rgba(251, 191, 36, 0.22)',
      glowSecondary: 'rgba(56, 189, 248, 0.18)',
      accentHex: '#D97706',
      accentHoverHex: '#F59E0B',
      textHighlightHex: '#FEF08A',
      navBgHex: 'rgba(10, 18, 44, 0.82)',
      footerBgHex: '#030712',
      previewSwatches: ['#060D1E', '#F59E0B', '#E0F2FE'],
    },
    signatureTagline: 'Mihintale Dawn Steps & Illuminated Poson Lanterns',
    signatureRitual: {
      title: 'Sunrise Historian Ascent Through Ancient Cultural Triangle',
      detail: 'Quiet dawn tour across Dambulla, Sigiriya & sacred monastic reservoirs.',
    },
    signatureCuisine: 'Chilled Herbal Coriander & Ginger Infusion · Heirloom Vegetable Curry',
    signatureKeepsake: 'Natural Sandstone Stupa Relief Paperweight',
    signatureSoundtrack: 'Serene temple evening chime & highland breeze',
    signatureEtiquette: 'Wear white linen and remove footwear respectfully at sacred shrines.',
    signatureWeather: 'Cultural Triangle: 29°C Clear Dawn · Sunny East Coast',
    offerNote: 'Guided archaeological heritage escort across ancient monuments.',
    seasonalExperiences: [
      'Private sunrise archaeological walk across ancient rock monasteries',
      'Tranquil evening Poson lantern-lit countryside drives',
      'Easy transfer onward to clear June Trincomalee reefs',
    ],
    recommendedDestinations: [
      { id: 'sigiriya', label: 'Cultural Triangle', highlight: 'Peaceful monastic heritage & calm morning light' },
      { id: 'trincomalee', label: 'Trincomalee Coast', highlight: 'Crystal-clear East Coast continuation after heritage visits' },
    ],
  }),

  sri_lanka_diwali: makeTheme({
    id: 'sri_lanka_diwali',
    name: 'Deepavali in Sri Lanka',
    shortLabel: 'SL Deepavali',
    category: 'Sri Lankan Festival',
    occasionWindow: 'Sri Lankan Deepavali',
    description:
      'Traditional terracotta oil lamps, symmetric Sri Lankan floral Kolam & Rangoli art, gentle Kovil spire silhouettes, and radiant saffron-plum illumination.',
    culturalSummary:
      'Observed warmly across Colombo, Kandy, Hatton tea estates, and Jaffna, Sri Lankan Deepavali illuminates verandas with clay lamps and shared festive hospitality.',
    defaultGreeting:
      'Iniya Deepavali Nalvazhthukkal · Luminous Temples & Tea Estate Celebrations',
    heroCtaBadge: 'Sri Lankan Deepavali Edition',
    typography: 'heritage_royal',
    sceneKind: 'srilanka_deepavali',
    effects: {
      musicEnabled: true,
      musicMood: 'festive_chimes',
      animationSpeed: 'normal',
      intensityPercent: 80,
    },
    palette: {
      bgHex: '#130719',
      secondaryBgHex: '#240E30',
      surfaceTint: 'rgba(38, 16, 52, 0.78)',
      panelBorder: 'rgba(251, 191, 36, 0.34)',
      glowPrimary: 'rgba(245, 158, 11, 0.26)',
      glowSecondary: 'rgba(217, 70, 239, 0.20)',
      accentHex: '#D97706',
      accentHoverHex: '#F59E0B',
      textHighlightHex: '#FDE68A',
      navBgHex: 'rgba(26, 10, 36, 0.82)',
      footerBgHex: '#09030D',
      previewSwatches: ['#130719', '#F59E0B', '#D946EF'],
    },
    signatureTagline: 'Clay Lamps, Hill-Estate Rangoli & Kovil Lights',
    signatureRitual: {
      title: 'Hill-Country Tea Estate Lamp Lighting & Evening Kovil Drive',
      detail: 'Hundreds of terracotta oil lamps shimmering across misty Hatton terraces.',
    },
    signatureCuisine: 'Cardamom Kesari · Vadai, Masala Dosa & Fresh Mango Lassi',
    signatureKeepsake: 'Handcrafted Clay Diya Lamps & Sri Lankan Spice Mithai Box',
    signatureSoundtrack: 'Classical Veena strings & joyful dusk bells',
    signatureEtiquette: 'Modest respectful attire when entering historic Hindu Kovils.',
    signatureWeather: 'November Crisp Hills: 16°C · Colombo Warm Dusk 27°C',
    offerNote: 'Complimentary Mithai sweet box & Colombo heritage illumination drive.',
    seasonalExperiences: [
      'Evening architectural drive past illuminated Colombo & Kandy temples',
      'Deepavali lamp-lighting dinners at secluded tea bungalows',
      'Guided culinary spice-market walk',
    ],
    recommendedDestinations: [
      { id: 'nuwara-eliya', label: 'Nuwara Eliya Hills', highlight: 'Misty tea terraces aglow with Deepavali lamps' },
      { id: 'kandy', label: 'Kandy Cultural Circuit', highlight: 'Vibrant Kovil festivities & hill-city warmth' },
    ],
  }),

  thai_pongal: makeTheme({
    id: 'thai_pongal',
    name: 'Thai Pongal Harvest',
    shortLabel: 'Thai Pongal',
    category: 'Sri Lankan Festival',
    occasionWindow: 'January Harvest Festival',
    description:
      'Decorated clay Pongal pots, vibrant geometric rice-flour Kolam patterns, sugarcane & golden sunrise rays honoring Tamil harvest gratitude.',
    culturalSummary:
      'Observed with deep gratitude across Northern, Central, and Western Sri Lanka, giving thanks to the sun god Surya with sweet milk-rice pots and vibrant doorstep Kolam geometry.',
    defaultGreeting:
      'Iniya Thai Pongal Nalvazhthukkal · Sunlit Harvest & Cultural Heritage',
    heroCtaBadge: 'Thai Pongal Festival',
    typography: 'heritage_royal',
    sceneKind: 'thai_pongal_harvest',
    effects: { animationSpeed: 'normal', intensityPercent: 80 },
    palette: {
      bgHex: '#120A05',
      secondaryBgHex: '#24140A',
      surfaceTint: 'rgba(44, 24, 12, 0.78)',
      panelBorder: 'rgba(245, 158, 11, 0.34)',
      glowPrimary: 'rgba(245, 158, 11, 0.26)',
      glowSecondary: 'rgba(217, 119, 6, 0.20)',
      accentHex: '#D97706',
      accentHoverHex: '#F59E0B',
      textHighlightHex: '#FDE68A',
      navBgHex: 'rgba(28, 15, 8, 0.82)',
      footerBgHex: '#0A0502',
      previewSwatches: ['#120A05', '#D97706', '#FCD34D'],
    },
    signatureTagline: 'Clay Pongal Pots, Rice-Flour Kolam & Surya Dawn',
    signatureRitual: {
      title: 'Dawn Sakkarai Pongal Clay-Pot Boiling Ceremony',
      detail: 'Watch sweet harvest milk-rice boil over decorated clay pots at sunrise.',
    },
    signatureCuisine: 'Jaggery Sakkarai Pongal · Cashew Payasam & Spiced Masala Chai',
    signatureKeepsake: 'Handcrafted Kolam Art Print & Matale Brass Spoon',
    signatureSoundtrack: 'Traditional Nadaswaram & joyful harvest bells',
    signatureEtiquette: 'Modest shoulder & knee coverage for temple Kovil visits.',
    signatureWeather: 'Clear Sunny January: 28°C Lowlands · 15°C Clear Hills',
    offerNote: 'Curated cultural mornings with heritage Kovil escort & Pongal tasting.',
    seasonalExperiences: [
      'Guided morning visits to Colombo & hill-country Pongal celebrations',
      'Sweet Sakkarai Pongal welcome with spice-estate hosts',
      'Crisp sunshine tea-country photography days',
    ],
    recommendedDestinations: [
      { id: 'kandy', label: 'Kandy Highlands', highlight: 'Cultural celebrations amid clear mountain air' },
      { id: 'nuwara-eliya', label: 'Tea Country', highlight: 'Estate harvest rituals & golden morning slopes' },
    ],
  }),

  thai_pusam: makeTheme({
    id: 'thai_pusam',
    name: 'Thai Pusam Sacred Devotion',
    shortLabel: 'Thai Pusam',
    category: 'Sri Lankan Festival',
    occasionWindow: 'Thai Full Moon Festival',
    description:
      'Respectful golden bronze radiance featuring graceful peacock-feather & Vel-inspired sacred architectural motifs, serene saffron warmth, and reverent stillness.',
    culturalSummary:
      'A deeply spiritual Tamil festival observed at historic shrines across Kataragama, Colombo, and the hill country—honored respectfully with golden devotional geometry and calm pacing.',
    defaultGreeting:
      'Thai Pusam Heritage · Sacred Shrine Journeys & Cultural Stewardship',
    heroCtaBadge: 'Thai Pusam Cultural Edition',
    typography: 'editorial_serif',
    sceneKind: 'thai_pusam_devotion',
    effects: {
      musicEnabled: true,
      musicMood: 'lotus_calm',
      animationSpeed: 'slow',
      intensityPercent: 65,
    },
    palette: {
      bgHex: '#100B06',
      secondaryBgHex: '#1F150B',
      surfaceTint: 'rgba(38, 26, 12, 0.78)',
      panelBorder: 'rgba(251, 191, 36, 0.30)',
      glowPrimary: 'rgba(217, 119, 6, 0.24)',
      glowSecondary: 'rgba(234, 179, 8, 0.18)',
      accentHex: '#B45309',
      accentHoverHex: '#D97706',
      textHighlightHex: '#FDE68A',
      navBgHex: 'rgba(24, 16, 8, 0.82)',
      footerBgHex: '#080502',
      previewSwatches: ['#100B06', '#B45309', '#FDE68A'],
    },
    signatureTagline: 'Sacred Saffron Bronze, Temple Lamps & Reverent Calm',
    signatureRitual: {
      title: 'Private Dusk Escort to Historic Kataragama & Colombo Kovils',
      detail: 'Thoughtfully guided cultural immersion led by a local heritage specialist.',
    },
    signatureCuisine: 'Pure Vegetarian Saffron Prasad · Spiced Tender Coconut & Fruit',
    signatureKeepsake: 'Pure Brass Temple Oil Lamp',
    signatureSoundtrack: 'Reverent acoustic Veena & quiet twilight chimes',
    signatureEtiquette: 'Respectful temple dress & serene demeanor observed at all sacred sites.',
    signatureWeather: 'Warm Southern Sun: 28°C',
    offerNote: 'Guided cultural etiquette orientation before temple visits.',
    seasonalExperiences: [
      'Respectful dusk heritage tour of sacred Kataragama & Yala region shrines',
      'Private vegetarian spice-harvest culinary experiences',
      'Seamless sanctuary retreat pairing in southern wildlife country',
    ],
    recommendedDestinations: [
      { id: 'yala', label: 'Yala & Kataragama', highlight: 'Nearby sacred heritage shrines & wild sanctuary' },
      { id: 'kandy', label: 'Kandy Heritage', highlight: 'Ancient sacred traditions & hill tranquillity' },
    ],
  }),
};

export const BUILTIN_OCCASION_LIST: SpecialOccasionTheme[] = [
  BUILTIN_OCCASION_THEMES.default,
  // Sri Lankan Festival Collection
  BUILTIN_OCCASION_THEMES.vesak,
  BUILTIN_OCCASION_THEMES.esala_perahera,
  BUILTIN_OCCASION_THEMES.sinhala_tamil_new_year,
  BUILTIN_OCCASION_THEMES.poson,
  BUILTIN_OCCASION_THEMES.sri_lanka_diwali,
  BUILTIN_OCCASION_THEMES.thai_pongal,
  BUILTIN_OCCASION_THEMES.thai_pusam,
  // International Celebrations
  BUILTIN_OCCASION_THEMES.christmas,
  BUILTIN_OCCASION_THEMES.new_year,
  BUILTIN_OCCASION_THEMES.valentines,
  BUILTIN_OCCASION_THEMES.halloween,
  BUILTIN_OCCASION_THEMES.easter,
  BUILTIN_OCCASION_THEMES.thanksgiving,
  BUILTIN_OCCASION_THEMES.spring,
  BUILTIN_OCCASION_THEMES.summer,
  BUILTIN_OCCASION_THEMES.autumn,
  BUILTIN_OCCASION_THEMES.winter_wonderland,
  BUILTIN_OCCASION_THEMES.carnival,
  BUILTIN_OCCASION_THEMES.birthday,
  BUILTIN_OCCASION_THEMES.black_friday,
  BUILTIN_OCCASION_THEMES.cyber_monday,
  BUILTIN_OCCASION_THEMES.mothers_day,
  BUILTIN_OCCASION_THEMES.fathers_day,
  BUILTIN_OCCASION_THEMES.graduation,
  BUILTIN_OCCASION_THEMES.chinese_new_year,
  BUILTIN_OCCASION_THEMES.diwali,
  BUILTIN_OCCASION_THEMES.earth_day,
];

export const SCENE_KIND_OPTIONS: Array<{
  id: OccasionSceneKind;
  label: string;
}> = [
  { id: 'none', label: 'Clean Architectural (No Particles)' },
  { id: 'vesak_lanterns', label: 'Vesak Glowing Lanterns & Calm Lights' },
  { id: 'esala_perahera', label: 'Esala Perahera Drummers, Tuskers & Torchlight' },
  { id: 'avurudu_heritage', label: 'Avurudu / Puthandu Rabana & Surya Sunburst' },
  { id: 'poson_mihintale', label: 'Poson Mihintale Sanctuary & Lanterns' },
  { id: 'srilanka_deepavali', label: 'Sri Lankan Deepavali Diyas & Rangoli' },
  { id: 'thai_pongal_harvest', label: 'Thai Pongal Clay Pots & Kolam' },
  { id: 'thai_pusam_devotion', label: 'Thai Pusam Devotional Bronze & Lamps' },
  { id: 'christmas_wonderland', label: 'Christmas Santa Sleigh, Snow, Trees & Gifts' },
  { id: 'new_year_fireworks', label: 'New Year Animated Fireworks & Gold Confetti' },
  { id: 'valentines_romance', label: 'Valentine’s Floating Hearts & Roses' },
  { id: 'halloween_spooky', label: 'Halloween Bats, Ghosts, Pumpkins & Fog' },
  { id: 'easter_meadow', label: 'Easter Eggs, Rabbits, Butterflies & Flowers' },
  { id: 'thanksgiving_harvest', label: 'Thanksgiving Autumn Leaves & Pumpkins' },
  { id: 'spring_blossoms', label: 'Spring Falling Cherry Blossoms & Butterflies' },
  { id: 'summer_tropical', label: 'Summer Palm Silhouettes, Sunrays & Waves' },
  { id: 'autumn_foliage', label: 'Autumn Drifting Woodland Leaves' },
  { id: 'winter_crystals', label: 'Winter Snowfall & Ice Crystals' },
  { id: 'carnival_parade', label: 'Carnival Confetti, Balloons & Streamers' },
  { id: 'birthday_celebration', label: 'Birthday Cakes, Balloons & Confetti' },
  { id: 'black_friday_luxe', label: 'Black Friday Luxe Gold Ribbons & Offer Shimmer' },
  { id: 'cyber_monday_tech', label: 'Cyber Monday Digital Matrix & Neon Pulse' },
  { id: 'mothers_floral', label: 'Mother’s Day Roses, Flowers & Gentle Hearts' },
  { id: 'fathers_heritage', label: 'Father’s Day Compass & Brass Shimmer' },
  { id: 'graduation_honors', label: 'Graduation Mortarboard Caps & Confetti' },
  { id: 'chinese_dragon', label: 'Chinese New Year Dragon, Red Lanterns & Gold' },
  { id: 'diwali_lights', label: 'Diwali Terracotta Oil Lamps & Rangoli' },
  { id: 'earth_sanctuary', label: 'Earth Day Floating Leaves & Butterflies' },
  { id: 'custom_upload', label: 'Custom Uploaded Decoration Overlay + Sparkles' },
];

/**
 * Resolves the active theme purely from manual admin selection.
 * Never activates a theme automatically by calendar date.
 */
export function resolveActiveOccasionTheme(params: {
  activeOccasionId?: string;
  customThemesMap?: Record<string, SpecialOccasionTheme>;
  previewTheme?: SpecialOccasionTheme | null;
}): SpecialOccasionTheme {
  if (params.previewTheme) {
    return params.previewTheme;
  }
  const id = params.activeOccasionId || 'default';
  if (id === 'default') {
    return BUILTIN_OCCASION_THEMES.default;
  }
  if (params.customThemesMap && params.customThemesMap[id]) {
    return params.customThemesMap[id];
  }
  if (id in BUILTIN_OCCASION_THEMES) {
    return BUILTIN_OCCASION_THEMES[id as BuiltinOccasionId];
  }
  return BUILTIN_OCCASION_THEMES.default;
}

export function getTypographyFontFamily(preset: TypographyPreset): string {
  switch (preset) {
    case 'modern_sans':
      return '"Plus Jakarta Sans", system-ui, sans-serif';
    case 'heritage_royal':
      return '"Cormorant Garamond", "Cinzel", Georgia, serif';
    case 'editorial_serif':
    default:
      return '"Cormorant Garamond", Georgia, serif';
  }
}

export function cloneOccasionThemeAsCustom(
  source: SpecialOccasionTheme,
  newId: string,
  newName: string,
): SpecialOccasionTheme {
  return {
    ...JSON.parse(JSON.stringify(source)) as SpecialOccasionTheme,
    id: newId,
    name: newName,
    shortLabel: newName.slice(0, 22),
    category: 'Custom Occasion',
    occasionWindow: 'Custom Admin Schedule',
    isCustom: true,
    published: false,
    hasUnpublishedChanges: true,
    templateBaseId: source.id,
  };
}
