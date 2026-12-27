/**
 * Single Vercel Serverless Function for all ZENVIA forms (/api/submit).
 * Kept self-contained (zero relative imports) so Vercel's Node ESM ("type": "module")
 * runtime loads it cleanly without cross-directory module resolution errors.
 * Validation rules mirror src/utils/bulkOrderValidation.ts, feedbackValidation.ts,
 * and distributorValidation.ts.
 */

declare const process: {
  env: Record<string, string | undefined>;
};

interface ApiRequest {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
  [Symbol.asyncIterator]?: () => AsyncIterator<Uint8Array | string>;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  setHeader: (name: string, value: string) => void;
  json: (body: unknown) => void;
}

const MAX_BODY_BYTES = 16 * 1024;
const APPS_SCRIPT_TIMEOUT_MS = 12000;
const REF_ID_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const VALID_BUSINESS_TYPES = new Set([
  'theka',
  'hotel',
  'restaurant',
  'shop',
  'event',
  'other',
]);
const VALID_FEEDBACK_TOPICS = new Set([
  'general',
  'seal',
  'bottle',
  'taste',
  'retail',
]);
const VALID_DISTRIBUTOR_VOLUMES = new Set(['100-300', '300-1000', '1000+']);

function generateReferenceId(prefix: string): string {
  const bytes = new Uint8Array(6);
  globalThis.crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += REF_ID_ALPHABET[bytes[i] % REF_ID_ALPHABET.length];
  }
  return `${prefix}-${suffix}`;
}

function getTodayISTDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

function formatISTTimestamp(now: Date = new Date()): string {
  const formatted = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(now);
  return `${formatted} IST`;
}

function normalizeIndianMobile(raw: string): string | null {
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

function normalizeIndianPincode(raw: string): string | null {
  const digits = raw.replace(/\s+/g, '');
  return /^[1-9]\d{5}$/.test(digits) ? digits : null;
}

function normalizeBatchCodeInput(raw: string): string {
  return raw.replace(/\s+/g, '').trim().toUpperCase();
}

function isValidBatchCode(normalizedBatchCode: string): boolean {
  return /^[A-Z0-9-]{2,32}$/.test(normalizedBatchCode);
}

function parsePackQuantity(raw: unknown): { valid: boolean; value: number } {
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

function isValidCalendarDate(isoDate: string): boolean {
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

function sanitizeSpreadsheetCell(raw: string, allowNewlines = false): string {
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

async function readJsonBody(
  req: ApiRequest,
): Promise<
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; status: number; error: string }
> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object' && !Array.isArray(req.body)) {
      return { ok: true, data: req.body as Record<string, unknown> };
    }
    if (typeof req.body === 'string') {
      if (req.body.length > MAX_BODY_BYTES) {
        return { ok: false, status: 413, error: 'Request payload is too large.' };
      }
      try {
        const parsed = JSON.parse(req.body) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return { ok: true, data: parsed as Record<string, unknown> };
        }
      } catch {
        return { ok: false, status: 400, error: 'Invalid JSON request body.' };
      }
    }
    return { ok: false, status: 400, error: 'Invalid request payload.' };
  }

  if (typeof req[Symbol.asyncIterator] !== 'function') {
    return { ok: false, status: 400, error: 'Missing request body.' };
  }

  const chunks: string[] = [];
  let totalBytes = 0;
  const decoder = new TextDecoder();

  for await (const chunk of req as AsyncIterable<Uint8Array | string>) {
    const text =
      typeof chunk === 'string' ? chunk : decoder.decode(chunk, { stream: true });
    totalBytes += text.length;
    if (totalBytes > MAX_BODY_BYTES) {
      return { ok: false, status: 413, error: 'Request payload is too large.' };
    }
    chunks.push(text);
  }

  try {
    const parsed = JSON.parse(chunks.join('')) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, status: 400, error: 'Invalid JSON object payload.' };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, status: 400, error: 'Invalid JSON request body.' };
  }
}

interface PreparedSubmission {
  formType: 'bulk-order' | 'feedback' | 'distributor';
  sheetTab: 'BulkOrders' | 'Feedback' | 'Distributors';
  submissionId: string;
  referenceId: string;
  data: Record<string, unknown>;
}

type FormHandler = (
  body: Record<string, unknown>,
) =>
  | { ok: true; submission: PreparedSubmission }
  | { ok: false; status: number; error: string; fieldErrors?: Record<string, string> };

/**
 * Registry of supported form handlers.
 */
const FORM_HANDLERS: Record<string, FormHandler> = {
  'bulk-order': (body) => {
    const fieldErrors: Record<string, string> = {};

    const submissionId =
      typeof body.submissionId === 'string' ? body.submissionId.trim() : '';
    if (!/^[A-Za-z0-9_-]{16,64}$/.test(submissionId)) {
      fieldErrors.submissionId = 'Refresh the page and try submitting again.';
    }

    const nameRaw = typeof body.name === 'string' ? body.name.trim() : '';
    if (nameRaw.length < 2 || nameRaw.length > 120) {
      fieldErrors.name = 'Enter your full name or business name (2–120 characters).';
    }

    const phoneRaw = typeof body.phone === 'string' ? body.phone : '';
    const phone = normalizeIndianMobile(phoneRaw);
    if (!phone) {
      fieldErrors.phone = 'Enter a valid 10-digit Indian mobile number.';
    }

    const businessTypeRaw =
      typeof body.businessType === 'string' ? body.businessType.trim() : '';
    if (!VALID_BUSINESS_TYPES.has(businessTypeRaw)) {
      fieldErrors.businessType = 'Select your business type.';
    }

    const p1L = parsePackQuantity(body.pack1L);
    const p500 = parsePackQuantity(body.pack500ml);
    const p200 = parsePackQuantity(body.pack200ml);

    if (!p1L.valid) fieldErrors.pack1L = 'Enter a valid whole number (0 or more).';
    if (!p500.valid) fieldErrors.pack500ml = 'Enter a valid whole number (0 or more).';
    if (!p200.valid) fieldErrors.pack200ml = 'Enter a valid whole number (0 or more).';

    const totalPacks = p1L.value + p500.value + p200.value;
    if (p1L.valid && p500.valid && p200.valid && totalPacks < 1) {
      fieldErrors.packs =
        'Enter at least 1 pack in total across 1 litre, 500 ml, or 200 ml.';
    }

    const dateNeededRaw =
      typeof body.dateNeeded === 'string' ? body.dateNeeded.trim() : '';
    if (!isValidCalendarDate(dateNeededRaw)) {
      fieldErrors.dateNeeded = 'Select a valid delivery date.';
    } else if (dateNeededRaw < getTodayISTDate()) {
      fieldErrors.dateNeeded = 'Date needed cannot be in the past.';
    }

    const cityRaw = typeof body.city === 'string' ? body.city.trim() : '';
    if (cityRaw.length < 2 || cityRaw.length > 80) {
      fieldErrors.city = 'Enter your delivery city (2–80 characters).';
    }

    const addressRaw = typeof body.address === 'string' ? body.address.trim() : '';
    if (addressRaw.length < 5 || addressRaw.length > 300) {
      fieldErrors.address = 'Enter your area and street address (5–300 characters).';
    }

    const pincodeRaw = typeof body.pincode === 'string' ? body.pincode : '';
    const pincode = normalizeIndianPincode(pincodeRaw);
    if (!pincode) {
      fieldErrors.pincode = 'Enter a valid 6-digit Indian pincode.';
    }

    const notesRaw = typeof body.notes === 'string' ? body.notes.trim() : '';
    if (notesRaw.length > 500) {
      fieldErrors.notes = 'Notes must be 500 characters or fewer.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      return {
        ok: false,
        status: 400,
        error: 'Please check the highlighted order details and try again.',
        fieldErrors,
      };
    }

    const outsideAgra = cityRaw.toLowerCase() !== 'agra';

    return {
      ok: true,
      submission: {
        formType: 'bulk-order',
        sheetTab: 'BulkOrders',
        submissionId,
        referenceId: generateReferenceId('ORD'),
        data: {
          name: sanitizeSpreadsheetCell(nameRaw),
          phone: phone as string,
          businessType: businessTypeRaw,
          pack1L: p1L.value,
          pack500ml: p500.value,
          pack200ml: p200.value,
          totalPacks,
          dateNeeded: dateNeededRaw,
          city: sanitizeSpreadsheetCell(cityRaw),
          deliveryCheck: outsideAgra ? 'Confirm delivery availability' : 'Agra',
          address: sanitizeSpreadsheetCell(addressRaw, true),
          pincode: pincode as string,
          notes: sanitizeSpreadsheetCell(notesRaw, true),
        },
      },
    };
  },

  feedback: (body) => {
    const fieldErrors: Record<string, string> = {};

    const submissionId =
      typeof body.submissionId === 'string' ? body.submissionId.trim() : '';
    if (!/^[A-Za-z0-9_-]{16,64}$/.test(submissionId)) {
      fieldErrors.submissionId = 'Refresh the page and try submitting again.';
    }

    const ratingRaw = body.rating;
    const ratingValid =
      typeof ratingRaw === 'number' &&
      Number.isSafeInteger(ratingRaw) &&
      ratingRaw >= 1 &&
      ratingRaw <= 5;
    const rating = ratingValid ? (ratingRaw as number) : 0;

    if (!ratingValid) {
      fieldErrors.rating = 'Tap a star from 1 to 5 to rate your bottle.';
    }

    const followUpRequired = ratingValid && rating <= 3;

    let phone = '';
    let batchCode = '';

    if (followUpRequired) {
      const phoneRaw = typeof body.phone === 'string' ? body.phone : '';
      const normalizedPhone = normalizeIndianMobile(phoneRaw);
      if (!normalizedPhone) {
        fieldErrors.phone = 'Enter a valid 10-digit Indian mobile number.';
      } else {
        phone = normalizedPhone;
      }

      const batchRaw = typeof body.batchCode === 'string' ? body.batchCode : '';
      const normalizedBatch = normalizeBatchCodeInput(batchRaw);
      if (!isValidBatchCode(normalizedBatch)) {
        fieldErrors.batchCode =
          'Enter the batch code printed near the cap (2–32 letters, numbers, or -).';
      } else {
        batchCode = normalizedBatch;
      }
    }

    const topicRaw = typeof body.topic === 'string' ? body.topic.trim() : '';
    if (!VALID_FEEDBACK_TOPICS.has(topicRaw)) {
      fieldErrors.topic = 'Select a topic or complaint type.';
    }

    const detailsRaw = typeof body.details === 'string' ? body.details.trim() : '';
    if (detailsRaw.length > 1000) {
      fieldErrors.details = 'Details must be 1000 characters or fewer.';
    } else if (followUpRequired && detailsRaw.length < 5) {
      fieldErrors.details = 'Please describe the issue in at least 5 characters.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      let error = 'Please check the highlighted details and try again.';
      if (fieldErrors.rating) {
        error = 'Tap a star from 1 to 5 before submitting your feedback.';
      } else if (fieldErrors.phone || fieldErrors.batchCode) {
        error =
          'Please enter a valid 10-digit mobile number and batch code for 1–3 star feedback.';
      }
      return {
        ok: false,
        status: 400,
        error,
        fieldErrors,
      };
    }

    return {
      ok: true,
      submission: {
        formType: 'feedback',
        sheetTab: 'Feedback',
        submissionId,
        referenceId: generateReferenceId('FB'),
        data: {
          rating,
          followUpRequired,
          phone,
          batchCode: followUpRequired ? sanitizeSpreadsheetCell(batchCode) : '',
          topic: topicRaw,
          details: sanitizeSpreadsheetCell(detailsRaw, true),
        },
      },
    };
  },

  distributor: (body) => {
    const fieldErrors: Record<string, string> = {};

    const submissionId =
      typeof body.submissionId === 'string' ? body.submissionId.trim() : '';
    if (!/^[A-Za-z0-9_-]{16,64}$/.test(submissionId)) {
      fieldErrors.submissionId = 'Refresh the page and try submitting again.';
    }

    const firmNameRaw =
      typeof body.firmName === 'string' ? body.firmName.trim() : '';
    if (firmNameRaw.length < 2 || firmNameRaw.length > 120) {
      fieldErrors.firmName =
        'Enter your firm or agency name (2–120 characters).';
    }

    const phoneRaw = typeof body.phone === 'string' ? body.phone : '';
    const phone = normalizeIndianMobile(phoneRaw);
    if (!phone) {
      fieldErrors.phone = 'Enter a valid 10-digit Indian mobile number.';
    }

    const cityRaw = typeof body.city === 'string' ? body.city.trim() : '';
    if (cityRaw.length < 2 || cityRaw.length > 80) {
      fieldErrors.city = 'Enter your city or district (2–80 characters).';
    }

    const volumeRaw =
      typeof body.monthlyVolume === 'string' ? body.monthlyVolume.trim() : '';
    if (!VALID_DISTRIBUTOR_VOLUMES.has(volumeRaw)) {
      fieldErrors.monthlyVolume = 'Select an estimated monthly volume.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      const onlyVolumeMissing =
        !fieldErrors.firmName &&
        !fieldErrors.phone &&
        !fieldErrors.city &&
        !fieldErrors.submissionId &&
        Boolean(fieldErrors.monthlyVolume);

      return {
        ok: false,
        status: 400,
        error: onlyVolumeMissing
          ? 'Select an estimated monthly volume before submitting your enquiry.'
          : 'Enter your firm name, city, and a valid 10-digit mobile number.',
        fieldErrors,
      };
    }

    return {
      ok: true,
      submission: {
        formType: 'distributor',
        sheetTab: 'Distributors',
        submissionId,
        referenceId: generateReferenceId('DST'),
        data: {
          firmName: sanitizeSpreadsheetCell(firmNameRaw),
          phone: phone as string,
          city: sanitizeSpreadsheetCell(cityRaw),
          monthlyVolume: volumeRaw,
        },
      },
    };
  },
};

export default async function handler(req: ApiRequest, res: ApiResponse) {
  try {
    res.setHeader('Cache-Control', 'no-store');

    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return res.status(405).json({ ok: false, error: 'Method not allowed.' });
    }

    const contentTypeHeader = req.headers?.['content-type'];
    const contentType = Array.isArray(contentTypeHeader)
      ? contentTypeHeader[0] || ''
      : contentTypeHeader || '';

    if (contentType && !contentType.toLowerCase().includes('application/json')) {
      return res
        .status(415)
        .json({ ok: false, error: 'Content-Type must be application/json.' });
    }

    const parsedBody = await readJsonBody(req);
    if (!parsedBody.ok) {
      return res.status(parsedBody.status).json({ ok: false, error: parsedBody.error });
    }

    const body = parsedBody.data;

    // Reject bots that fill the hidden honeypot field before touching Apps Script
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      return res.status(400).json({ ok: false, error: 'Submission could not be processed.' });
    }

    const formType = typeof body.formType === 'string' ? body.formType.trim() : '';
    const formHandler = FORM_HANDLERS[formType];
    if (!formHandler) {
      return res.status(400).json({ ok: false, error: 'Unsupported form type.' });
    }

    const prepared = formHandler(body);
    if (!prepared.ok) {
      return res.status(prepared.status).json({
        ok: false,
        error: prepared.error,
        fieldErrors: prepared.fieldErrors,
      });
    }

    const appsScriptUrl = (process.env.APPS_SCRIPT_URL || '').trim();
    const appsScriptSecret = (process.env.APPS_SCRIPT_SECRET || '').trim();

    if (!appsScriptUrl || !appsScriptSecret) {
      return res.status(500).json({
        ok: false,
        error: 'Submission service is not configured yet. Please try again later.',
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), APPS_SCRIPT_TIMEOUT_MS);

    try {
      const upstreamRes = await fetch(appsScriptUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        redirect: 'follow',
        signal: controller.signal,
        body: JSON.stringify({
          secret: appsScriptSecret,
          formType: prepared.submission.formType,
          sheetTab: prepared.submission.sheetTab,
          submissionId: prepared.submission.submissionId,
          referenceId: prepared.submission.referenceId,
          submittedAt: formatISTTimestamp(),
          data: prepared.submission.data,
        }),
      });

      const rawText = await upstreamRes.text();
      let upstreamJson: {
        ok?: boolean;
        saved?: boolean;
        duplicate?: boolean;
        referenceId?: string;
      } | null = null;

      try {
        upstreamJson = JSON.parse(rawText) as {
          ok?: boolean;
          saved?: boolean;
          duplicate?: boolean;
          referenceId?: string;
        };
      } catch {
        upstreamJson = null;
      }

      if (
        !upstreamRes.ok ||
        !upstreamJson ||
        upstreamJson.ok !== true ||
        upstreamJson.saved !== true ||
        typeof upstreamJson.referenceId !== 'string' ||
        upstreamJson.referenceId.trim().length === 0
      ) {
        console.error('[/api/submit] Apps Script rejected request:', {
          status: upstreamRes.status,
          error: (upstreamJson as { error?: unknown } | null)?.error ?? null,
          isJson: Boolean(upstreamJson),
          bodyPreview: upstreamJson ? undefined : rawText.slice(0, 120),
        });
        return res.status(502).json({
          ok: false,
          error:
            'Could not confirm saving your submission. Your details are still here — please retry.',
        });
      }

      return res.status(200).json({
        ok: true,
        referenceId: upstreamJson.referenceId.trim(),
        duplicate: Boolean(upstreamJson.duplicate),
      });
    } catch {
      return res.status(502).json({
        ok: false,
        error:
          'Timed out or failed while saving your submission. Your details are still here — please retry.',
      });
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    console.error('[/api/submit] Unexpected error:', err);
    return res.status(500).json({
      ok: false,
      error: 'Unexpected server error while saving your submission. Please retry.',
    });
  }
}
