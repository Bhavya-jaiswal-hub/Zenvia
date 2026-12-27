import type { FormType, SubmitFormResponse } from '../types/forms';

const SUBMIT_TIMEOUT_MS = 15000;

/**
 * Generate a URL-safe idempotency key for one form attempt (reused across retries).
 */
export function createSubmissionId(): string {
  if (typeof crypto !== 'undefined') {
    if (typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID().replace(/-/g, '');
    }
    if (typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    }
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * POST a validated form payload to /api/submit and require explicit confirmation from the backend.
 */
export async function submitForm<TPayload extends { formType: FormType }>(
  payload: TPayload,
): Promise<SubmitFormResponse> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), SUBMIT_TIMEOUT_MS);

  try {
    const response = await fetch('/api/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return {
        ok: false,
        error:
          'Unable to reach the order service right now. Please try again in a moment.',
      };
    }

    const body = (await response.json()) as Partial<SubmitFormResponse>;
    if (response.ok && body.ok === true && typeof body.referenceId === 'string') {
      return {
        ok: true,
        referenceId: body.referenceId,
        duplicate: body.duplicate,
      };
    }

    return {
      ok: false,
      error:
        typeof (body as { error?: unknown }).error === 'string'
          ? (body as { error: string }).error
          : 'Could not save your submission. Please try again.',
      fieldErrors: (body as { fieldErrors?: Record<string, string> }).fieldErrors,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        error:
          'Request timed out before confirmation. Your details are still here — tap to retry.',
      };
    }
    return {
      ok: false,
      error:
        'Network error while saving your details. Check your connection and tap to retry.',
    };
  } finally {
    window.clearTimeout(timer);
  }
}
