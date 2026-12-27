import {
  sanitizeSpreadsheetCell,
  validateBulkOrderInput,
} from '../src/utils/bulkOrderValidation';

declare const process: {
  env: Record<string, string | undefined>;
};

interface ApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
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

function generateReferenceId(prefix: string): string {
  const bytes = new Uint8Array(6);
  globalThis.crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += REF_ID_ALPHABET[bytes[i] % REF_ID_ALPHABET.length];
  }
  return `${prefix}-${suffix}`;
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

async function readJsonBody(
  req: ApiRequest,
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; status: number; error: string }> {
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
    const text = typeof chunk === 'string' ? chunk : decoder.decode(chunk, { stream: true });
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
  formType: 'bulk-order';
  sheetTab: 'BulkOrders';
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
 * Registry of supported form handlers. Steps 4 & 5 will register 'feedback' and 'distributor' here.
 */
const FORM_HANDLERS: Record<string, FormHandler> = {
  'bulk-order': (body) => {
    const validation = validateBulkOrderInput(body);
    if (!validation.valid) {
      return {
        ok: false,
        status: 400,
        error: validation.error,
        fieldErrors: validation.fieldErrors,
      };
    }

    const clean = validation.data;
    return {
      ok: true,
      submission: {
        formType: 'bulk-order',
        sheetTab: 'BulkOrders',
        submissionId: clean.submissionId,
        referenceId: generateReferenceId('ORD'),
        data: {
          name: sanitizeSpreadsheetCell(clean.name),
          phone: clean.phone,
          businessType: clean.businessType,
          pack1L: clean.pack1L,
          pack500ml: clean.pack500ml,
          pack200ml: clean.pack200ml,
          totalPacks: clean.totalPacks,
          dateNeeded: clean.dateNeeded,
          city: sanitizeSpreadsheetCell(clean.city),
          deliveryCheck: clean.deliveryCheck,
          address: sanitizeSpreadsheetCell(clean.address, true),
          pincode: clean.pincode,
          notes: sanitizeSpreadsheetCell(clean.notes, true),
        },
      },
    };
  },
};

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed.' });
  }

  const contentTypeHeader = req.headers['content-type'];
  const contentType = Array.isArray(contentTypeHeader)
    ? contentTypeHeader[0] || ''
    : contentTypeHeader || '';

  if (contentType && !contentType.toLowerCase().includes('application/json')) {
    return res.status(415).json({ ok: false, error: 'Content-Type must be application/json.' });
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
      error: 'Order service is not configured yet. Please try again later.',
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
      return res.status(502).json({
        ok: false,
        error:
          'Could not confirm saving your order. Your details are still here — please retry.',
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
        'Timed out or failed while saving your order. Your details are still here — please retry.',
    });
  } finally {
    clearTimeout(timer);
  }
}
