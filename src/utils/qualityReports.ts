import type { PurificationStep, QualityReport, QualityTestType } from '../types/quality';

/**
 * Normalize a batch code for forgiving matching: ignores case and all extra spaces.
 */
export function normalizeBatchCode(value: string): string {
  return value.replace(/\s+/g, '').trim().toUpperCase();
}

/**
 * Find the first quality report whose batches list matches the normalized query.
 */
export function findReportByBatch(
  reports: readonly QualityReport[],
  query: string,
): QualityReport | null {
  const target = normalizeBatchCode(query);
  if (!target) return null;

  for (const report of reports) {
    if (report.batches.some((batch) => normalizeBatchCode(batch) === target)) {
      return report;
    }
  }
  return null;
}

/**
 * Return the most recent quality report sorted by testDate descending (array order tie-breaker).
 */
export function getLatestReport(reports: readonly QualityReport[]): QualityReport | null {
  if (reports.length === 0) return null;

  let latest = reports[0];
  for (let i = 1; i < reports.length; i += 1) {
    if (reports[i].testDate > latest.testDate) {
      latest = reports[i];
    }
  }
  return latest;
}

export function formatTestType(testType: QualityTestType): string {
  return testType === 'in-house' ? 'In-house lab' : 'External lab';
}

export function formatReportDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function getVisiblePurificationSteps(
  steps: readonly PurificationStep[],
): PurificationStep[] {
  return steps.filter(
    (step) => step.title.trim().length > 0 && step.description.trim().length > 0,
  );
}

/**
 * Build a WhatsApp click-to-chat URL when a valid (>=10 digits) WhatsApp number is configured.
 */
export function getWhatsAppContactHref(
  whatsappDigits: string,
  prefillText?: string,
): string | null {
  const digits = whatsappDigits.replace(/\D/g, '');
  if (digits.length < 10) return null;
  if (prefillText && prefillText.trim().length > 0) {
    return `https://wa.me/${digits}?text=${encodeURIComponent(prefillText.trim())}`;
  }
  return `https://wa.me/${digits}`;
}

function parsePhoneNumber(
  rawPhone: string,
): { display: string; href: string } | null {
  const trimmed = rawPhone.trim();
  const digits = trimmed.replace(/\D/g, '');
  let tenDigits: string | null = null;

  if (digits.length === 10) {
    tenDigits = digits;
  } else if (digits.length === 11 && digits.startsWith('0')) {
    tenDigits = digits.slice(1);
  } else if (digits.length === 12 && digits.startsWith('91')) {
    tenDigits = digits.slice(2);
  }

  if (tenDigits) {
    return {
      display: `+91 ${tenDigits}`,
      href: `tel:+91${tenDigits}`,
    };
  }

  if (trimmed.startsWith('+') && digits.length >= 7) {
    return {
      display: `+${digits}`,
      href: `tel:+${digits}`,
    };
  }

  return null;
}

/**
 * Format a configured Indian phone number as "+91 XXXXXXXXXX", or return null if empty/invalid.
 */
export function formatIndianPhoneDisplay(rawPhone: string): string | null {
  return parsePhoneNumber(rawPhone)?.display ?? null;
}

/**
 * Build a safe "tel:" URI for a configured phone number, or return null if empty/invalid.
 */
export function getTelHref(rawPhone: string): string | null {
  return parsePhoneNumber(rawPhone)?.href ?? null;
}

/**
 * Build a safe "mailto:" URI for a configured email address, or return null if empty/invalid.
 */
export function getMailtoHref(rawEmail: string): string | null {
  const trimmed = rawEmail.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return null;
  return `mailto:${trimmed}`;
}

/**
 * Validate and return an external https:// URL, or null if empty/unsafe.
 */
export function getSafeExternalUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}
