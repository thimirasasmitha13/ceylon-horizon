import { jsPDF } from 'jspdf';
import { BookingStatus } from '../services/firestoreService';

export interface BookingPdfCustomStop {
  name: string;
  address?: string;
  nights: number;
  activities?: string;
}

export interface BookingPdfPayload {
  referenceCode: string;
  status?: BookingStatus;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  packageName: string;
  guests: number;
  destinations: string[];
  customStops?: BookingPdfCustomStop[];
  isCustomQuote?: boolean;
  transferSummary?: string;
  transferKm?: number;
  transferUsd?: number;
  cityToursSummary?: string;
  activitiesSummary?: string;
  totalUsd: number;
  formattedLocalTotal?: string;
  currencyCode?: string;
  notes?: string;
  conciergeEmail?: string;
  conciergePhone?: string;
  conciergeWhatsapp?: string;
  officeAddress?: string;
  audience: 'customer' | 'admin';
}

function cleanText(value?: string | null): string {
  if (!value) return '';
  // Replace arrow/special symbols that standard Helvetica font renders poorly
  return value
    .replace(/→/g, '->')
    .replace(/·/g, ' | ')
    .replace(/—/g, '-')
    .replace(/–/g, '-')
    .replace(/[^\x20-\x7E\n]/g, '')
    .trim();
}

function sanitizePdfNotes(raw?: string): string {
  if (!raw) return '';
  return raw
    .split(/\s*[·|]\s*/)
    .filter((segment) => {
      const s = segment.trim();
      if (!s) return false;
      return !/^(Occasion Edition|Season Edition|Seasonal Edition)\s*:/i.test(s);
    })
    .join(' | ')
    .trim();
}

function formatStatusLabel(status?: BookingStatus): string {
  switch (status) {
    case 'confirmed':
      return 'CONFIRMED / ACCEPTED';
    case 'in_progress':
      return 'IN PROGRESS';
    case 'completed':
      return 'COMPLETED';
    case 'cancelled':
      return 'CANCELLED';
    case 'pending':
    default:
      return 'PENDING CONCIERGE REVIEW';
  }
}

export function downloadBookingPdf(payload: BookingPdfPayload): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentW = pageW - margin * 2;

  // Header Banner (Royal Ceylon Navy)
  doc.setFillColor(4, 11, 26);
  doc.rect(0, 0, pageW, 44, 'F');

  // Gold Accent Rule
  doc.setFillColor(217, 155, 38);
  doc.rect(0, 44, pageW, 1.4, 'F');

  doc.setTextColor(253, 230, 138);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(
    payload.audience === 'admin'
      ? 'CEYLON HORIZON  |  ADMIN OPERATIONS COPY'
      : 'CEYLON HORIZON  |  OFFICIAL BOOKING DOSSIER',
    margin,
    14,
  );

  doc.setTextColor(255, 255, 255);
  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.text('Private Sri Lanka Journey Dossier', margin, 25);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Reference: ${cleanText(payload.referenceCode)}   |   Status: ${formatStatusLabel(payload.status)}`,
    margin,
    34,
  );

  const issuedDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  doc.setFontSize(8.5);
  doc.text(`Issued: ${issuedDate}`, pageW - margin, 34, { align: 'right' });

  let y = 55;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageH - 26) {
      doc.addPage();
      y = 20;
    }
  };

  const drawSectionTitle = (title: string) => {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 64, 175);
    doc.text(title.toUpperCase(), margin, y);
    y += 2;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.4);
    doc.line(margin, y, pageW - margin, y);
    y += 6;
  };

  const drawRow = (label: string, value: string) => {
    const safeVal = cleanText(value) || '-';
    const wrapped = doc.splitTextToSize(safeVal, contentW - 48) as string[];
    ensureSpace(wrapped.length * 5 + 3);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(label, margin, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(wrapped, margin + 48, y);
    y += Math.max(6, wrapped.length * 4.8 + 2);
  };

  // Section 1: Traveler Details
  drawSectionTitle('Guest & Reservation Details');
  drawRow('Lead Traveler', payload.customerName);
  drawRow('Email Address', payload.customerEmail);
  drawRow('Phone / WhatsApp', payload.customerPhone || 'Not provided');
  drawRow('Party Size', `${payload.guests} ${payload.guests === 1 ? 'Guest' : 'Guests'}`);

  y += 4;

  // Section 2: Curated Itinerary Components
  drawSectionTitle('Itinerary & Booked Services');
  drawRow('Journey Edition', payload.packageName);
  drawRow(
    'Island Destinations',
    payload.destinations.length > 0
      ? payload.destinations.join(', ')
      : 'Curated flexibly with advisor',
  );
  if (payload.transferSummary) {
    const kmInfo = payload.transferKm ? ` (${payload.transferKm} km` : '';
    const usdInfo =
      typeof payload.transferUsd === 'number' && payload.transferUsd > 0
        ? `, $${payload.transferUsd.toLocaleString()} USD)`
        : kmInfo
          ? ')'
          : '';
    drawRow('Private Transfer', `${payload.transferSummary}${kmInfo}${usdInfo}`);
  }
  if (payload.cityToursSummary) {
    drawRow('Private City Tours', payload.cityToursSummary);
  }
  if (payload.activitiesSummary) {
    drawRow('Safaris & Activities', payload.activitiesSummary);
  }

  if (payload.customStops && payload.customStops.length > 0) {
    y += 2;
    drawSectionTitle('Custom Route, Stays & Planned Activities');
    payload.customStops.forEach((stop, idx) => {
      const titleLine = `${idx + 1}. ${cleanText(stop.name)} (${stop.nights} ${
        stop.nights === 1 ? 'Night' : 'Nights'
      })`;
      const detailParts = [
        stop.address ? cleanText(stop.address) : '',
        stop.activities ? `Activities: ${cleanText(stop.activities)}` : '',
      ].filter(Boolean);
      drawRow(titleLine, detailParts.join(' | ') || 'Curated with specialist');
    });
  }

  y += 4;

  // Section 3: Pricing Summary Card
  const showCustomQuoteNotice = Boolean(payload.isCustomQuote) || payload.totalUsd <= 0;
  ensureSpace(28);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentW, 22, 3, 3, 'FD');

  if (showCustomQuoteNotice) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 64, 175);
    doc.text('CUSTOM TOUR QUOTATION STATUS', margin + 5, y + 8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(4, 11, 26);
    doc.text('Custom Quote Upon Agent Review', margin + 5, y + 15.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(
      'Our travel agent will contact you ASAP via WhatsApp or Email.',
      pageW - margin - 5,
      y + 15.5,
      { align: 'right' },
    );
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text('ESTIMATED / AGREED JOURNEY INVESTMENT', margin + 5, y + 8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(4, 11, 26);
    doc.text(`$${payload.totalUsd.toLocaleString()} USD`, margin + 5, y + 16);

    if (payload.formattedLocalTotal && payload.currencyCode && payload.currencyCode !== 'USD') {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 64, 175);
      doc.text(
        `Converted Estimate (${payload.currencyCode}): ${cleanText(payload.formattedLocalTotal)}`,
        pageW - margin - 5,
        y + 16,
        { align: 'right' },
      );
    }
  }

  y += 30;

  // Section 4: Notes
  const cleanedNotes = sanitizePdfNotes(payload.notes);
  if (cleanedNotes) {
    drawSectionTitle('Concierge Notes & Preferences');
    const noteLines = doc.splitTextToSize(cleanText(cleanedNotes), contentW) as string[];
    ensureSpace(noteLines.length * 5 + 6);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    doc.text(noteLines, margin, y);
    y += noteLines.length * 5 + 6;
  }

  // Footer
  const footerY = pageH - 18;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.4);
  doc.line(margin, footerY - 4, pageW - margin, footerY - 4);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Ceylon Horizon Private Concierge', margin, footerY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  const contactLine = [
    payload.officeAddress || 'Colombo 03 & Galle Fort, Sri Lanka',
    payload.conciergeEmail || 'concierge@ceylonhorizon.lk',
    payload.conciergeWhatsapp || payload.conciergePhone || '+94 77 123 4567',
  ]
    .map(cleanText)
    .join('  |  ');
  doc.text(contactLine, margin, footerY + 4.5);

  const safeRef = payload.referenceCode.replace(/[^a-zA-Z0-9_-]/g, '') || 'Dossier';
  const fileSuffix = payload.audience === 'admin' ? '-Admin' : '';
  doc.save(`Ceylon-Horizon-Booking-${safeRef}${fileSuffix}.pdf`);
}
