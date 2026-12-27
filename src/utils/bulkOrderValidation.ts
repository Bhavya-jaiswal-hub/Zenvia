import type { BulkOrderPayload, BusinessType, FormFieldErrors } from '../types/forms';

export const BUSINESS_TYPE_OPTIONS: ReadonlyArray<{
  value: BusinessType;
  label: string;
}> = [
  { value: 'theka', label: 'Theka' },
  { value: 'hotel', label: 'Hotel' },
  { value: 'restaurant', label: 'Restaurant' },
  { value: 'shop', label: 'Shop' },
  { value: 'event', label: 'Event' },
  { value: 'other', label: 'Other' },
];

const VALID_BUSINESS_TYPES = new Set<string>(
  BUSINESS_TYPE_OPTIONS.map((option) => option.value),
);

/**
 * Return today's calendar date (YYYY-MM-DD) in Asia/Kolkata (IST).
 */
export function getTodayISTDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/**
 * Normalize an Indian mobile number (accepts 10 digits or +91/91/0 prefix) into 10 digits.
 */
export function normalizeIndianMobile(raw: string): string | null {
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

/**
 * Validate and return a 6-digit Indian pincode.
 */
export function normalizeIndianPincode(raw: string): string | null {
  const digits = raw.replace(/\s+/g, '');
  return /^[1-9]\d{5}$/.test(digits) ? digits : null;
}

/**
 * Parse a pack quantity (empty -> 0, otherwise a non-negative safe integer with no upper business cap).
 */
export function parsePackQuantity(raw: unknown): { valid: boolean; value: number } {
  if (raw === undefined || raw === null) {
    return { valid: true, value: 0 };
  }
  if (typeof raw === 'number') {
    return Number.isSafeInteger(raw) && raw >= 0
      ? { valid: true, value: raw }
      : { valid: false, value: 0 };
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed === '') {
      return { valid: true, value: 0 };
    }
    if (!/^\d+$/.test(trimmed)) {
      return { valid: false, value: 0 };
    }
    const parsed = Number(trimmed);
    return Number.isSafeInteger(parsed) && parsed >= 0
      ? { valid: true, value: parsed }
      : { valid: false, value: 0 };
  }
  return { valid: false, value: 0 };
}

/**
 * Verify YYYY-MM-DD is a real calendar date (e.g. rejects 2026-02-30).
 */
export function isValidCalendarDate(isoDate: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Return true when city is provided and not Agra (case-insensitive).
 */
export function isOutsideAgra(city: string): boolean {
  const trimmed = city.trim().toLowerCase();
  return trimmed.length > 0 && trimmed !== 'agra';
}

/**
 * Normalize control characters and guard against spreadsheet formula injection (=, +, -, @, tab, CR).
 */
export function sanitizeSpreadsheetCell(raw: string, allowNewlines = false): string {
  const cleaned = allowNewlines
    ? raw.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    : raw.replace(/[\r\n\t]+/g, ' ').replace(/[\u0000-\u001F\u007F]/g, '');

  const trimmed = cleaned.trim();
  if (!trimmed) return '';

  const leadingTrimmed = trimmed.replace(/^[\s\u00A0]+/, '');
  if (/^[=+\-@\t\r]/.test(trimmed) || /^[=+\-@]/.test(leadingTrimmed)) {
    return `'${trimmed}`;
  }
  return trimmed;
}

export function formatBusinessTypeLabel(value: BusinessType): string {
  const found = BUSINESS_TYPE_OPTIONS.find((option) => option.value === value);
  return found ? found.label : value;
}

export interface ValidatedBulkOrderResult {
  valid: true;
  data: BulkOrderPayload & {
    totalPacks: number;
    outsideAgra: boolean;
    deliveryCheck: string;
  };
}

export interface InvalidBulkOrderResult {
  valid: false;
  error: string;
  fieldErrors: FormFieldErrors;
}

/**
 * Validate and normalize bulk order inputs consistently across client and server.
 */
export function validateBulkOrderInput(
  input: Record<string, unknown>,
  todayIST: string = getTodayISTDate(),
): ValidatedBulkOrderResult | InvalidBulkOrderResult {
  const fieldErrors: FormFieldErrors = {};

  const submissionId =
    typeof input.submissionId === 'string' ? input.submissionId.trim() : '';
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(submissionId)) {
    fieldErrors.submissionId = 'Refresh the page and try submitting again.';
  }

  const nameRaw = typeof input.name === 'string' ? input.name.trim() : '';
  if (nameRaw.length < 2 || nameRaw.length > 120) {
    fieldErrors.name = 'Enter your full name or business name (2–120 characters).';
  }

  const phoneRaw = typeof input.phone === 'string' ? input.phone : '';
  const phone = normalizeIndianMobile(phoneRaw);
  if (!phone) {
    fieldErrors.phone = 'Enter a valid 10-digit Indian mobile number.';
  }

  const businessTypeRaw =
    typeof input.businessType === 'string' ? input.businessType.trim() : '';
  if (!VALID_BUSINESS_TYPES.has(businessTypeRaw)) {
    fieldErrors.businessType = 'Select your business type.';
  }

  const p1L = parsePackQuantity(input.pack1L);
  const p500 = parsePackQuantity(input.pack500ml);
  const p200 = parsePackQuantity(input.pack200ml);

  if (!p1L.valid) {
    fieldErrors.pack1L = 'Enter a valid whole number (0 or more).';
  }
  if (!p500.valid) {
    fieldErrors.pack500ml = 'Enter a valid whole number (0 or more).';
  }
  if (!p200.valid) {
    fieldErrors.pack200ml = 'Enter a valid whole number (0 or more).';
  }

  const totalPacks = p1L.value + p500.value + p200.value;
  if (p1L.valid && p500.valid && p200.valid && totalPacks < 1) {
    fieldErrors.packs =
      'Enter at least 1 pack in total across 1 litre, 500 ml, or 200 ml.';
  }

  const dateNeededRaw =
    typeof input.dateNeeded === 'string' ? input.dateNeeded.trim() : '';
  if (!isValidCalendarDate(dateNeededRaw)) {
    fieldErrors.dateNeeded = 'Select a valid delivery date.';
  } else if (dateNeededRaw < todayIST) {
    fieldErrors.dateNeeded = 'Date needed cannot be in the past.';
  }

  const cityRaw = typeof input.city === 'string' ? input.city.trim() : '';
  if (cityRaw.length < 2 || cityRaw.length > 80) {
    fieldErrors.city = 'Enter your delivery city (2–80 characters).';
  }

  const addressRaw = typeof input.address === 'string' ? input.address.trim() : '';
  if (addressRaw.length < 5 || addressRaw.length > 300) {
    fieldErrors.address = 'Enter your area and street address (5–300 characters).';
  }

  const pincodeRaw = typeof input.pincode === 'string' ? input.pincode : '';
  const pincode = normalizeIndianPincode(pincodeRaw);
  if (!pincode) {
    fieldErrors.pincode = 'Enter a valid 6-digit Indian pincode.';
  }

  const notesRaw = typeof input.notes === 'string' ? input.notes.trim() : '';
  if (notesRaw.length > 500) {
    fieldErrors.notes = 'Notes must be 500 characters or fewer.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      valid: false,
      error: 'Please check the highlighted order details and try again.',
      fieldErrors,
    };
  }

  const outsideAgra = isOutsideAgra(cityRaw);

  return {
    valid: true,
    data: {
      formType: 'bulk-order',
      submissionId,
      name: nameRaw,
      phone: phone as string,
      businessType: businessTypeRaw as BusinessType,
      pack1L: p1L.value,
      pack500ml: p500.value,
      pack200ml: p200.value,
      totalPacks,
      dateNeeded: dateNeededRaw,
      city: cityRaw,
      outsideAgra,
      deliveryCheck: outsideAgra ? 'Confirm delivery availability' : 'Agra',
      address: addressRaw,
      pincode: pincode as string,
      notes: notesRaw,
      website: typeof input.website === 'string' ? input.website : '',
    },
  };
}
