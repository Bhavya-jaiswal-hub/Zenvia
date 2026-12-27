import { type FormEvent, type KeyboardEvent, useRef, useState } from 'react';
import type {
  FeedbackFormValues,
  FeedbackSummary,
  FeedbackTopic,
} from '../../types/forms';
import {
  FEEDBACK_TOPIC_OPTIONS,
  getRatingCaption,
  isComplaintRating,
  validateFeedbackInput,
} from '../../utils/feedbackValidation';
import {
  ConsentNotice,
  FormAlert,
  FormField,
  HoneypotField,
  useFormSubmission,
} from '../forms/FormPrimitives';

const STAR_VALUES = [1, 2, 3, 4, 5] as const;

function createInitialValues(): FeedbackFormValues {
  return {
    rating: 0,
    phone: '',
    batchCode: '',
    topic: 'general',
    details: '',
    website: '',
  };
}

export function FeedbackSection() {
  const [values, setValues] = useState<FeedbackFormValues>(createInitialValues);
  const [submittedSummary, setSubmittedSummary] = useState<FeedbackSummary | null>(null);
  const cardTopRef = useRef<HTMLElement | null>(null);
  const starButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const {
    submissionId,
    isSubmitting,
    isSuccess,
    isError,
    bannerTitle,
    bannerError,
    fieldErrors,
    clearFieldError,
    setValidationFailure,
    submit,
    resetSubmission,
  } = useFormSubmission();

  const showIssueFields = isComplaintRating(values.rating);

  const updateField = <K extends keyof FeedbackFormValues>(
    field: K,
    nextValue: FeedbackFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    clearFieldError(field);
  };

  const handleRatingSelect = (nextRating: number) => {
    setValues((prev) => ({ ...prev, rating: nextRating }));
    clearFieldError('rating');
    if (!isComplaintRating(nextRating)) {
      clearFieldError('phone');
      clearFieldError('batchCode');
      clearFieldError('details');
    }
  };

  const handleStarKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentStar: number,
  ) => {
    let targetStar: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      targetStar = Math.min(5, currentStar + 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      targetStar = Math.max(1, currentStar - 1);
    } else if (event.key === 'Home') {
      targetStar = 1;
    } else if (event.key === 'End') {
      targetStar = 5;
    }

    if (targetStar !== null) {
      event.preventDefault();
      handleRatingSelect(targetStar);
      starButtonRefs.current[targetStar - 1]?.focus();
    }
  };

  const scrollAlertIntoView = () => {
    window.requestAnimationFrame(() => {
      cardTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const validation = validateFeedbackInput({
      ...values,
      submissionId,
    });

    if (!validation.valid) {
      setValidationFailure(
        validation.bannerTitle,
        validation.error,
        validation.fieldErrors,
      );
      scrollAlertIntoView();
      return;
    }

    const result = await submit(
      {
        formType: 'feedback',
        submissionId: validation.data.submissionId,
        rating: validation.data.rating,
        phone: validation.data.phone,
        batchCode: validation.data.batchCode,
        topic: validation.data.topic,
        details: validation.data.details,
        website: validation.data.website,
      },
      'Could not submit feedback',
    );

    if (result.ok) {
      setSubmittedSummary({
        referenceId: result.referenceId,
        rating: validation.data.rating,
        followUpRequired: validation.data.followUpRequired,
        phone: validation.data.phone,
        batchCode: validation.data.batchCode,
        topic: validation.data.topic,
        details: validation.data.details,
      });
    }

    scrollAlertIntoView();
  };

  const handleReset = () => {
    setValues(createInitialValues());
    setSubmittedSummary(null);
    resetSubmission();
  };

  return (
    <section id="feedback" aria-labelledby="feedback-heading" className="feedback-section">
      <div className="section-header-group">
        <h2 id="feedback-heading" className="section-heading">
          Feedback &amp; complaints
        </h2>
        <p className="section-sub">
          Rate your bottle experience or report a seal, packaging, or quality issue
          directly.
        </p>
      </div>

      <article ref={cardTopRef} className="card-elevated feedback-card">
        {isSuccess && submittedSummary ? (
          <div className="feedback-success-stack">
            <FormAlert
              variant="success"
              title="Feedback recorded"
              message={
                submittedSummary.followUpRequired
                  ? `Thank you. Your submission is logged under reference ${submittedSummary.referenceId}. Our team will follow up on your mobile number.`
                  : `Thank you. Your submission is logged under reference ${submittedSummary.referenceId}.`
              }
            />

            <button
              type="button"
              onClick={handleReset}
              className="btn-secondary feedback-reset-btn"
            >
              Submit another response
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="feedback-form" noValidate>
            {isError && bannerError && (
              <FormAlert
                variant="error"
                title={bannerTitle || 'Check feedback details'}
                message={bannerError}
              />
            )}

            <div className="field-group">
              <span id="feedback-rating-label" className="field-label">
                How was this bottle?
              </span>

              <div
                role="radiogroup"
                aria-labelledby="feedback-rating-label"
                aria-describedby={
                  fieldErrors.rating ? 'feedback-rating-error' : 'rating-caption'
                }
                className="star-rating-row"
              >
                {STAR_VALUES.map((star, index) => {
                  const isActive = values.rating >= star;
                  const isChecked = values.rating === star;
                  const isTabStop =
                    values.rating === 0 ? star === 1 : values.rating === star;

                  return (
                    <button
                      key={star}
                      ref={(el) => {
                        starButtonRefs.current[index] = el;
                      }}
                      type="button"
                      role="radio"
                      aria-checked={isChecked}
                      aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
                      tabIndex={isTabStop ? 0 : -1}
                      onClick={() => handleRatingSelect(star)}
                      onKeyDown={(e) => handleStarKeyDown(e, star)}
                      className={`star-btn ${isActive ? 'is-active' : ''} ${
                        fieldErrors.rating ? 'is-error' : ''
                      }`}
                    >
                      <span
                        className="material-symbols-outlined star-btn-icon"
                        aria-hidden="true"
                      >
                        star
                      </span>
                    </button>
                  );
                })}
              </div>

              <span
                id="rating-caption"
                className={`rating-caption ${fieldErrors.rating ? 'is-error' : ''}`}
              >
                {getRatingCaption(values.rating)}
              </span>

              {fieldErrors.rating && (
                <span id="feedback-rating-error" role="alert" className="field-error-text">
                  {fieldErrors.rating}
                </span>
              )}
            </div>

            {showIssueFields && (
              <div id="feedback-issue-fields" className="feedback-issue-fields">
                <FormField
                  id="feedback-phone"
                  label="Mobile number"
                  error={fieldErrors.phone}
                >
                  <input
                    id="feedback-phone"
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    value={values.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="10-digit mobile number"
                    autoComplete="tel"
                    maxLength={16}
                    aria-invalid={Boolean(fieldErrors.phone)}
                    aria-describedby={
                      fieldErrors.phone ? 'feedback-phone-error' : undefined
                    }
                    className={`input-field ${fieldErrors.phone ? 'is-error' : ''}`}
                  />
                </FormField>

                <FormField
                  id="feedback-batch"
                  label="Batch code"
                  hint="Printed near bottle cap"
                  error={fieldErrors.batchCode}
                >
                  <input
                    id="feedback-batch"
                    name="batchCode"
                    type="text"
                    value={values.batchCode}
                    onChange={(e) =>
                      updateField('batchCode', e.target.value.toUpperCase())
                    }
                    placeholder="e.g. ZV2601"
                    autoCapitalize="characters"
                    autoCorrect="off"
                    spellCheck={false}
                    maxLength={32}
                    aria-invalid={Boolean(fieldErrors.batchCode)}
                    aria-describedby={
                      fieldErrors.batchCode
                        ? 'feedback-batch-error'
                        : 'feedback-batch-hint'
                    }
                    className={`input-field input-field-mono ${
                      fieldErrors.batchCode ? 'is-error' : ''
                    }`}
                  />
                </FormField>
              </div>
            )}

            <FormField
              id="feedback-topic"
              label="Topic or complaint type"
              error={fieldErrors.topic}
            >
              <select
                id="feedback-topic"
                name="topic"
                value={values.topic}
                onChange={(e) =>
                  updateField('topic', e.target.value as FeedbackTopic)
                }
                aria-invalid={Boolean(fieldErrors.topic)}
                aria-describedby={
                  fieldErrors.topic ? 'feedback-topic-error' : undefined
                }
                className={`input-field select-field ${
                  fieldErrors.topic ? 'is-error' : ''
                }`}
              >
                {FEEDBACK_TOPIC_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id="feedback-details"
              label="Details"
              optional={!showIssueFields}
              hint={
                showIssueFields
                  ? 'Describe the issue in at least 5 characters.'
                  : undefined
              }
              error={fieldErrors.details}
            >
              <textarea
                id="feedback-details"
                name="details"
                rows={3}
                value={values.details}
                onChange={(e) => updateField('details', e.target.value)}
                placeholder={
                  showIssueFields
                    ? 'Describe what happened with this bottle or pack'
                    : 'Share any comments (optional for positive rating)'
                }
                maxLength={1000}
                aria-invalid={Boolean(fieldErrors.details)}
                aria-describedby={
                  fieldErrors.details
                    ? 'feedback-details-error'
                    : showIssueFields
                      ? 'feedback-details-hint'
                      : undefined
                }
                className={`input-field textarea-field ${
                  fieldErrors.details ? 'is-error' : ''
                }`}
              />
            </FormField>

            <HoneypotField
              id="feedback-website"
              value={values.website}
              onChange={(next) => updateField('website', next)}
            />

            <ConsentNotice text="Your details are used only to review this feedback and follow up if needed." />

            <button
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className="btn-primary feedback-submit-btn"
            >
              <span
                className="material-symbols-outlined btn-icon"
                aria-hidden="true"
              >
                {isSubmitting ? 'hourglass_top' : 'send'}
              </span>
              <span>{isSubmitting ? 'Submitting...' : 'Submit feedback'}</span>
            </button>
          </form>
        )}
      </article>
    </section>
  );
}
