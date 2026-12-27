export const SUBMISSION_ID_REGEX = /^[A-Za-z0-9_-]{16,64}$/;
export const BATCH_CODE_REGEX = /^[A-Z0-9-]{2,32}$/;

/**
 * Validate a client-generated idempotency key.
 */
export function isValidSubmissionId(raw: unknown): raw is string {
  return typeof raw === 'string' && SUBMISSION_ID_REGEX.test(raw.trim());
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
 * Normalize a batch code input by removing whitespace and uppercasing.
 */
export function normalizeBatchCodeInput(raw: string): string {
  return raw.replace(/\s+/g, '').trim().toUpperCase();
}

/**
 * Validate a normalized batch code (2-32 alphanumeric or hyphen characters).
 */
export function isValidBatchCode(normalizedBatchCode: string): boolean {
  return BATCH_CODE_REGEX.test(normalizedBatchCode);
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
