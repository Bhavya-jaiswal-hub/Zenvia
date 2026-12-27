import type { FeedbackPayload, FeedbackTopic, FormFieldErrors } from '../types/forms';
import {
  isValidBatchCode,
  isValidSubmissionId,
  normalizeBatchCodeInput,
  normalizeIndianMobile,
} from './validationCommon';

export const FEEDBACK_TOPIC_OPTIONS: ReadonlyArray<{
  value: FeedbackTopic;
  label: string;
}> = [
  { value: 'general', label: 'General feedback' },
  { value: 'seal', label: 'Cap or seal issue' },
  { value: 'bottle', label: 'Bottle damage or leak' },
  { value: 'taste', label: 'Taste or clarity' },
  { value: 'retail', label: 'Pricing or store availability' },
];

const VALID_FEEDBACK_TOPICS = new Set<string>(
  FEEDBACK_TOPIC_OPTIONS.map((option) => option.value),
);

export const RATING_CAPTIONS: Record<number, string> = {
  0: 'Tap a star to rate',
  1: '1 out of 5 — Issue reported',
  2: '2 out of 5 — Issue reported',
  3: '3 out of 5 — Issue reported',
  4: '4 out of 5 — Good',
  5: '5 out of 5 — Great',
};

export function getRatingCaption(rating: number): string {
  return RATING_CAPTIONS[rating] ?? RATING_CAPTIONS[0];
}

export function isComplaintRating(rating: number): boolean {
  return Number.isSafeInteger(rating) && rating >= 1 && rating <= 3;
}

export function formatFeedbackTopicLabel(topic: FeedbackTopic): string {
  const found = FEEDBACK_TOPIC_OPTIONS.find((option) => option.value === topic);
  return found ? found.label : topic;
}

export interface ValidatedFeedbackResult {
  valid: true;
  data: FeedbackPayload & {
    followUpRequired: boolean;
  };
}

export interface InvalidFeedbackResult {
  valid: false;
  bannerTitle: string;
  error: string;
  fieldErrors: FormFieldErrors;
}

/**
 * Validate and normalize feedback / complaint inputs consistently across client and server.
 */
export function validateFeedbackInput(
  input: Record<string, unknown>,
): ValidatedFeedbackResult | InvalidFeedbackResult {
  const fieldErrors: FormFieldErrors = {};

  const submissionId =
    typeof input.submissionId === 'string' ? input.submissionId.trim() : '';
  if (!isValidSubmissionId(submissionId)) {
    fieldErrors.submissionId = 'Refresh the page and try submitting again.';
  }

  const ratingRaw = input.rating;
  const ratingValid =
    typeof ratingRaw === 'number' &&
    Number.isSafeInteger(ratingRaw) &&
    ratingRaw >= 1 &&
    ratingRaw <= 5;
  const rating = ratingValid ? (ratingRaw as number) : 0;

  if (!ratingValid) {
    fieldErrors.rating = 'Tap a star from 1 to 5 to rate your bottle.';
  }

  const followUpRequired = ratingValid && isComplaintRating(rating);

  let phone = '';
  let batchCode = '';

  if (followUpRequired) {
    const phoneRaw = typeof input.phone === 'string' ? input.phone : '';
    const normalizedPhone = normalizeIndianMobile(phoneRaw);
    if (!normalizedPhone) {
      fieldErrors.phone = 'Enter a valid 10-digit Indian mobile number.';
    } else {
      phone = normalizedPhone;
    }

    const batchRaw = typeof input.batchCode === 'string' ? input.batchCode : '';
    const normalizedBatch = normalizeBatchCodeInput(batchRaw);
    if (!isValidBatchCode(normalizedBatch)) {
      fieldErrors.batchCode =
        'Enter the batch code printed near the cap (2–32 letters, numbers, or -).';
    } else {
      batchCode = normalizedBatch;
    }
  }

  const topicRaw = typeof input.topic === 'string' ? input.topic.trim() : '';
  if (!VALID_FEEDBACK_TOPICS.has(topicRaw)) {
    fieldErrors.topic = 'Select a topic or complaint type.';
  }

  const detailsRaw = typeof input.details === 'string' ? input.details.trim() : '';
  if (detailsRaw.length > 1000) {
    fieldErrors.details = 'Details must be 1000 characters or fewer.';
  } else if (followUpRequired && detailsRaw.length < 5) {
    fieldErrors.details = 'Please describe the issue in at least 5 characters.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    let bannerTitle = 'Check feedback details';
    let error = 'Please check the highlighted details and try again.';

    if (fieldErrors.rating) {
      bannerTitle = 'Rating required';
      error = 'Tap a star from 1 to 5 before submitting your feedback.';
    } else if (fieldErrors.phone || fieldErrors.batchCode) {
      bannerTitle = 'Contact and batch required';
      error =
        'Please enter a valid 10-digit mobile number and batch code for 1–3 star feedback.';
    }

    return {
      valid: false,
      bannerTitle,
      error,
      fieldErrors,
    };
  }

  return {
    valid: true,
    data: {
      formType: 'feedback',
      submissionId,
      rating,
      followUpRequired,
      phone,
      batchCode,
      topic: topicRaw as FeedbackTopic,
      details: detailsRaw,
      website: typeof input.website === 'string' ? input.website : '',
    },
  };
}
