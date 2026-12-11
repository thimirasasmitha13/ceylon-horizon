export function normalizeWhatsappDigits(raw: string): string {
  const digits = raw.replace(/\D+/g, '');
  return digits.length >= 7 ? digits : '94771234567';
}

export function buildWhatsappUrl(phone: string, message: string): string {
  const digits = normalizeWhatsappDigits(phone);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildMailtoUrl(
  email: string,
  subject: string,
  body: string,
): string {
  const target = (email || 'concierge@ceylonhorizon.lk').trim();
  return `mailto:${encodeURIComponent(target)}?subject=${encodeURIComponent(
    subject,
  )}&body=${encodeURIComponent(body)}`;
}

export function buildBookingSummaryText(params: {
  referenceCode?: string | null;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  preferredChannel?: 'Online & Email' | 'Online & WhatsApp' | 'WhatsApp & Email';
  packageName: string;
  guests: number;
  destinations: string[];
  customStopsSummary?: string[];
  transferLine?: string;
  cityToursLine?: string;
  activitiesLine?: string;
  formattedTotal?: string;
  isCustomQuote?: boolean;
  notes?: string;
}): string {
  const lines = [
    params.referenceCode
      ? `Ceylon Horizon Online Booking (${params.referenceCode})`
      : 'Ceylon Horizon Online Booking Inquiry',
    '----------------------------------------',
    params.customerName ? `Guest: ${params.customerName}` : null,
    params.customerEmail ? `Email: ${params.customerEmail}` : null,
    params.customerPhone ? `Phone / WhatsApp: ${params.customerPhone}` : null,
    params.preferredChannel
      ? `Confirmation Preference: ${params.preferredChannel}`
      : null,
    `Tour Edition: ${params.packageName}`,
    `Party Size: ${params.guests} ${params.guests === 1 ? 'Guest' : 'Guests'}`,
    `Destinations: ${
      params.destinations.length > 0
        ? params.destinations.join(', ')
        : 'Curated by concierge'
    }`,
    params.customStopsSummary && params.customStopsSummary.length > 0
      ? `Custom Itinerary:\n${params.customStopsSummary.map((line) => `  - ${line}`).join('\n')}`
      : null,
    params.transferLine ? `Transfer: ${params.transferLine}` : null,
    params.cityToursLine ? `City Tours: ${params.cityToursLine}` : null,
    params.activitiesLine ? `Activities: ${params.activitiesLine}` : null,
    params.isCustomQuote
      ? 'Pricing: Custom Quote — Please contact me as soon as possible with tailored pricing.'
      : params.formattedTotal
        ? `Estimated Total: ${params.formattedTotal}`
        : null,
    params.notes ? `Notes: ${params.notes}` : null,
  ].filter(Boolean);

  return lines.join('\n');
}
