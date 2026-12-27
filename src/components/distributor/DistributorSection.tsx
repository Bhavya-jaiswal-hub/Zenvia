import { type FormEvent, useRef, useState } from 'react';
import type {
  DistributorFormValues,
  DistributorMonthlyVolume,
  DistributorSummary,
} from '../../types/forms';
import {
  DISTRIBUTOR_VOLUME_OPTIONS,
  formatDistributorVolumeLabel,
  validateDistributorInput,
} from '../../utils/distributorValidation';
import {
  ConsentNotice,
  FormAlert,
  FormField,
  HoneypotField,
  useFormSubmission,
} from '../forms/FormPrimitives';

function createInitialValues(): DistributorFormValues {
  return {
    firmName: '',
    phone: '',
    city: '',
    monthlyVolume: '',
    website: '',
  };
}

export function DistributorSection() {
  const [values, setValues] = useState<DistributorFormValues>(createInitialValues);
  const [submittedSummary, setSubmittedSummary] =
    useState<DistributorSummary | null>(null);
  const cardTopRef = useRef<HTMLElement | null>(null);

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

  const updateField = <K extends keyof DistributorFormValues>(
    field: K,
    nextValue: DistributorFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    clearFieldError(field);
  };

  const scrollAlertIntoView = () => {
    window.requestAnimationFrame(() => {
      cardTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const validation = validateDistributorInput({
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
        formType: 'distributor',
        submissionId: validation.data.submissionId,
        firmName: validation.data.firmName,
        phone: validation.data.phone,
        city: validation.data.city,
        monthlyVolume: validation.data.monthlyVolume,
        website: validation.data.website,
      },
      'Could not submit distributor enquiry',
    );

    if (result.ok) {
      setSubmittedSummary({
        referenceId: result.referenceId,
        firmName: validation.data.firmName,
        phone: validation.data.phone,
        city: validation.data.city,
        monthlyVolume: validation.data.monthlyVolume,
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
    <section
      id="distributor"
      aria-labelledby="distributor-heading"
      className="distributor-section"
    >
      <div className="section-header-group">
        <h2 id="distributor-heading" className="section-heading">
          Distributor enquiry
        </h2>
        <p className="section-sub">
          Interested in stocking or distributing ZENVIA packaged drinking water
          packs in your city or territory?
        </p>
      </div>

      <article ref={cardTopRef} className="card-elevated distributor-card">
        {isSuccess && submittedSummary ? (
          <div className="distributor-success-stack">
            <FormAlert
              variant="success"
              title="Enquiry submitted"
              message={`Reference ${submittedSummary.referenceId}. Our distribution team will contact you to discuss territory availability.`}
            />

            <dl
              className="report-meta-grid"
              aria-label="Submitted distributor enquiry summary"
            >
              <div className="report-meta-item">
                <dt className="report-meta-term">Reference ID</dt>
                <dd className="report-meta-value report-meta-mono">
                  {submittedSummary.referenceId}
                </dd>
              </div>

              <div className="report-meta-item">
                <dt className="report-meta-term">Monthly Volume</dt>
                <dd className="report-meta-value">
                  {formatDistributorVolumeLabel(submittedSummary.monthlyVolume)}
                </dd>
              </div>

              <div className="report-meta-item report-meta-item-full">
                <dt className="report-meta-term">Firm / Agency</dt>
                <dd className="report-meta-value">{submittedSummary.firmName}</dd>
              </div>

              <div className="report-meta-item">
                <dt className="report-meta-term">Mobile</dt>
                <dd className="report-meta-value report-meta-mono-sm">
                  {submittedSummary.phone}
                </dd>
              </div>

              <div className="report-meta-item">
                <dt className="report-meta-term">City / District</dt>
                <dd className="report-meta-value">{submittedSummary.city}</dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={handleReset}
              className="btn-secondary distributor-reset-btn"
            >
              Send another enquiry
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="distributor-form" noValidate>
            {isError && bannerError && (
              <FormAlert
                variant="error"
                title={bannerTitle || 'Missing business contact details'}
                message={bannerError}
              />
            )}

            <FormField
              id="distributor-firm-name"
              label="Firm or agency name"
              error={fieldErrors.firmName}
            >
              <input
                id="distributor-firm-name"
                name="firmName"
                type="text"
                value={values.firmName}
                onChange={(e) => updateField('firmName', e.target.value)}
                placeholder="Enter business name"
                autoComplete="organization"
                maxLength={120}
                aria-invalid={Boolean(fieldErrors.firmName)}
                aria-describedby={
                  fieldErrors.firmName ? 'distributor-firm-name-error' : undefined
                }
                className={`input-field ${fieldErrors.firmName ? 'is-error' : ''}`}
              />
            </FormField>

            <FormField
              id="distributor-phone"
              label="Mobile number"
              error={fieldErrors.phone}
            >
              <input
                id="distributor-phone"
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
                  fieldErrors.phone ? 'distributor-phone-error' : undefined
                }
                className={`input-field ${fieldErrors.phone ? 'is-error' : ''}`}
              />
            </FormField>

            <FormField
              id="distributor-city"
              label="City / District"
              error={fieldErrors.city}
            >
              <input
                id="distributor-city"
                name="city"
                type="text"
                value={values.city}
                onChange={(e) => updateField('city', e.target.value)}
                placeholder="e.g. Mathura"
                autoComplete="address-level2"
                maxLength={80}
                aria-invalid={Boolean(fieldErrors.city)}
                aria-describedby={
                  fieldErrors.city ? 'distributor-city-error' : undefined
                }
                className={`input-field ${fieldErrors.city ? 'is-error' : ''}`}
              />
            </FormField>

            <FormField
              id="distributor-monthly-volume"
              label="Estimated monthly volume"
              error={fieldErrors.monthlyVolume}
            >
              <select
                id="distributor-monthly-volume"
                name="monthlyVolume"
                value={values.monthlyVolume}
                onChange={(e) =>
                  updateField(
                    'monthlyVolume',
                    e.target.value as DistributorMonthlyVolume | '',
                  )
                }
                aria-invalid={Boolean(fieldErrors.monthlyVolume)}
                aria-describedby={
                  fieldErrors.monthlyVolume
                    ? 'distributor-monthly-volume-error'
                    : undefined
                }
                className={`input-field select-field ${
                  fieldErrors.monthlyVolume ? 'is-error' : ''
                }`}
              >
                <option value="">Select estimated monthly volume</option>
                {DISTRIBUTOR_VOLUME_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FormField>

            <HoneypotField
              id="distributor-website"
              value={values.website}
              onChange={(next) => updateField('website', next)}
            />

            <ConsentNotice text="Your details are used only to contact you about dealership or distribution availability." />

            <button
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className="btn-primary distributor-submit-btn"
            >
              <span
                className="material-symbols-outlined btn-icon"
                aria-hidden="true"
              >
                {isSubmitting ? 'hourglass_top' : 'handshake'}
              </span>
              <span>
                {isSubmitting ? 'Submitting...' : 'Send distributor enquiry'}
              </span>
            </button>
          </form>
        )}
      </article>
    </section>
  );
}
