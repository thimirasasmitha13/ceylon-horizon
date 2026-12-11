import {
  AccommodationTier,
  ActivityItem,
  CatalogConfig,
  CityTourItem,
  TransferVehicle,
  TransportOption,
} from '../config/catalogConfig';

export interface TransferFareBreakdown {
  distanceKm: number;
  baseFareUsd: number;
  distanceChargeUsd: number;
  airportMeetGreetUsd: number;
  roundTripDiscountUsd: number;
  totalUsd: number;
}

export function calculateTransferFare(params: {
  distanceKm: number;
  vehicle: TransferVehicle;
  isAirportPickup: boolean;
  isRoundTrip: boolean;
  roundTripDiscountRate: number;
}): TransferFareBreakdown {
  const safeKm = Math.max(0, Math.round(params.distanceKm * 10) / 10);
  const oneWayDistanceCharge = safeKm * params.vehicle.perKmUsd;
  const oneWayBase = params.vehicle.baseFareUsd;
  const airportFee = params.isAirportPickup ? params.vehicle.airportMeetGreetUsd : 0;

  const multiplier = params.isRoundTrip ? 2 : 1;
  const grossFare = (oneWayBase + oneWayDistanceCharge) * multiplier + airportFee;
  const roundTripDiscountUsd = params.isRoundTrip
    ? Math.round(grossFare * params.roundTripDiscountRate)
    : 0;

  const totalUsd = Math.round(grossFare - roundTripDiscountUsd);

  return {
    distanceKm: safeKm,
    baseFareUsd: Math.round(oneWayBase * multiplier),
    distanceChargeUsd: Math.round(oneWayDistanceCharge * multiplier),
    airportMeetGreetUsd: airportFee,
    roundTripDiscountUsd,
    totalUsd,
  };
}

export interface CustomTourBreakdown {
  totalNights: number;
  accommodationUsd: number;
  logisticsUsd: number;
  transportUsd: number;
  activitiesUsd: number;
  totalUsd: number;
  perGuestUsd: number;
}

export function calculateCustomTourCost(params: {
  stopIds: string[];
  nightsByStop: Record<string, number>;
  tier: AccommodationTier;
  transport: TransportOption;
  guests: number;
  selectedActivityIds: string[];
  config: CatalogConfig;
}): CustomTourBreakdown {
  const { stopIds, nightsByStop, tier, transport, guests, selectedActivityIds, config } = params;

  let totalNights = 0;
  let baseEstateSum = 0;

  for (const id of stopIds) {
    const pricing = config.tourBuilder.destinationPricing[id];
    const nights = nightsByStop[id] ?? pricing?.recommendedNights ?? 2;
    const nightlyRate = pricing?.nightlyEstateUsd ?? 450;
    totalNights += nights;
    baseEstateSum += nights * nightlyRate;
  }

  // Extra guest surcharge applies beyond 2 double-occupancy base guests
  const extraGuests = Math.max(0, guests - 2);
  const extraGuestCost =
    extraGuests * totalNights * config.tourBuilder.additionalGuestPerNightUsd;

  const accommodationUsd = Math.round(baseEstateSum * tier.multiplier + extraGuestCost);
  const logisticsUsd =
    stopIds.length > 0
      ? Math.round(totalNights * config.tourBuilder.baseLogisticsPerDayUsd)
      : 0;
  const transportUsd = stopIds.length > 0 ? transport.flatAddonUsd : 0;

  const activitiesUsd = selectedActivityIds.reduce((acc, actId) => {
    const act = config.activities.find((a) => a.id === actId);
    if (!act) return acc;
    return acc + act.pricePerGuestUsd * guests;
  }, 0);

  const totalUsd = accommodationUsd + logisticsUsd + transportUsd + activitiesUsd;
  const perGuestUsd = guests > 0 ? Math.round(totalUsd / guests) : totalUsd;

  return {
    totalNights,
    accommodationUsd,
    logisticsUsd,
    transportUsd,
    activitiesUsd,
    totalUsd,
    perGuestUsd,
  };
}

export function calculateActivityCost(params: {
  activity: ActivityItem;
  guests: number;
  isPrivate: boolean;
}): number {
  const base = params.activity.pricePerGuestUsd * params.guests;
  return base + (params.isPrivate ? params.activity.privateCharterAddonUsd : 0);
}

export function calculateCityTourCost(params: {
  cityTour: CityTourItem;
  guests: number;
  isPrivateVehicle: boolean;
}): number {
  const base = params.cityTour.pricePerGuestUsd * params.guests;
  return base + (params.isPrivateVehicle ? params.cityTour.privateVehicleAddonUsd : 0);
}

export function formatCurrency(amount: number): string {
  return `$${Math.round(amount).toLocaleString('en-US')}`;
}
