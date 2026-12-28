import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { BUSINESS_CONFIG } from '../../config/business';
import type {
  BulkOrderFormValues,
  BulkOrderSummary,
  BusinessType,
} from '../../types/forms';
import {
  BUSINESS_TYPE_OPTIONS,
  formatBusinessTypeLabel,
  getTodayISTDate,
  isOutsideAgra,
  validateBulkOrderInput,
} from '../../utils/bulkOrderValidation';
import { formatReportDate, getWhatsAppContactHref } from '../../utils/qualityReports';
import {
  ConsentNotice,
  FormAlert,
  FormField,
  HoneypotField,
  useFormSubmission,
} from '../forms/FormPrimitives';

export type PackFieldKey = 'pack1L' | 'pack500ml' | 'pack200ml';

export interface SelectedPackRequest {
  key: PackFieldKey;
  nonce: number;
}

interface BulkOrderSectionProps {
  selectedPackRequest?: SelectedPackRequest | null;
}

interface PackSpec {
  key: PackFieldKey;
  id: string;
  sizeLabel: string;
  bottlesPerPack: string;
}

const PACK_SPECS: ReadonlyArray<PackSpec> = [
  {
    key: 'pack1L',
    id: 'order-pack-1l',
    sizeLabel: '1 litre',
    bottlesPerPack: BUSINESS_CONFIG.bottlesPerPack.pack1L,
  },
  {
    key: 'pack500ml',
    id: 'order-pack-500ml',
    sizeLabel: '500 ml',
    bottlesPerPack: BUSINESS_CONFIG.bottlesPerPack.pack500ml,
  },
  {
    key: 'pack200ml',
    id: 'order-pack-200ml',
    sizeLabel: '200 ml',
    bottlesPerPack: BUSINESS_CONFIG.bottlesPerPack.pack200ml,
  },
];

function createInitialValues(): BulkOrderFormValues {
  return {
    name: '',
    phone: '',
    businessType: '',
    pack1L: '0',
    pack500ml: '0',
    pack200ml: '0',
    dateNeeded: '',
    city: 'Agra',
    address: '',
    pincode: '',
    notes: '',
    website: '',
  };
}

function formatPackLabel(sizeLabel: string, bottlesPerPack: string): string {
  const count = bottlesPerPack.trim();
  return /^[1-9]\d*$/.test(count) ? `${sizeLabel} (${count} bottles/pack)` : sizeLabel;
}

function formatOrderPacksText(summary: BulkOrderSummary): string {
  const parts: string[] = [];
  if (summary.pack1L > 0) {
    parts.push(`${formatPackLabel('1 litre', BUSINESS_CONFIG.bottlesPerPack.pack1L)}: ${summary.pack1L} packs`);
  }
  if (summary.pack500ml > 0) {
    parts.push(`${formatPackLabel('500 ml', BUSINESS_CONFIG.bottlesPerPack.pack500ml)}: ${summary.pack500ml} packs`);
  }
  if (summary.pack200ml > 0) {
    parts.push(`${formatPackLabel('200 ml', BUSINESS_CONFIG.bottlesPerPack.pack200ml)}: ${summary.pack200ml} packs`);
  }
  return parts.join(', ');
}

function buildWhatsAppOrderSummary(summary: BulkOrderSummary): string {
  const lines = [
    'Hello ZENVIA, I would like to confirm my bulk order enquiry:',
    `Reference ID: ${summary.referenceId}`,
    `Name / Business: ${summary.name}`,
    `Mobile: ${summary.phone}`,
    `Business Type: ${formatBusinessTypeLabel(summary.businessType)}`,
    `Packs: ${formatOrderPacksText(summary)} (Total: ${summary.totalPacks} packs)`,
    `Date Needed: ${formatReportDate(summary.dateNeeded)}`,
    `City: ${summary.city}${summary.outsideAgra ? ' (Delivery availability to be confirmed)' : ''}`,
    `Area & Address: ${summary.address}`,
    `Pincode: ${summary.pincode}`,
  ];
  if (summary.notes) {
    lines.push(`Notes: ${summary.notes}`);
  }
  return lines.join('\n');
}

export function BulkOrderSection({ selectedPackRequest }: BulkOrderSectionProps) {
  const [values, setValues] = useState<BulkOrderFormValues>(createInitialValues);
  const [submittedSummary, setSubmittedSummary] = useState<BulkOrderSummary | null>(null);
  const [highlightedPack, setHighlightedPack] = useState<PackFieldKey | null>(null);
  const cardTopRef = useRef<HTMLElement | null>(null);
  const packItemRefs = useRef<Record<PackFieldKey, HTMLDivElement | null>>({
    pack1L: null,
    pack500ml: null,
    pack200ml: null,
  });
  const packInputRefs = useRef<Record<PackFieldKey, HTMLInputElement | null>>({
    pack1L: null,
    pack500ml: null,
    pack200ml: null,
  });
  const todayIST = useMemo(() => getTodayISTDate(), []);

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

  useEffect(() => {
    if (!selectedPackRequest) return;
    const { key } = selectedPackRequest;

    setSubmittedSummary(null);
    resetSubmission();
    setValues((prev) => ({
      ...prev,
      [key]: '1',
    }));
    clearFieldError(key);
    clearFieldError('packs');
    setHighlightedPack(key);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const rafId = window.requestAnimationFrame(() => {
      const targetRow = packItemRefs.current[key];
      const targetInput = packInputRefs.current[key];
      targetRow?.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'center',
      });
      targetInput?.focus({ preventScroll: true });
    });

    const timerId = window.setTimeout(() => {
      setHighlightedPack((current) => (current === key ? null : current));
    }, 2400);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };
  }, [selectedPackRequest, clearFieldError, resetSubmission]);

  const outsideAgra = isOutsideAgra(values.city);

  const updateField = <K extends keyof BulkOrderFormValues>(
    field: K,
    nextValue: BulkOrderFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    clearFieldError(field);
    if (field === 'pack1L' || field === 'pack500ml' || field === 'pack200ml') {
      clearFieldError('packs');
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

    const validation = validateBulkOrderInput(
      {
        ...values,
        submissionId,
      },
      todayIST,
    );

    if (!validation.valid) {
      setValidationFailure(
        'Check required order details',
        validation.error,
        validation.fieldErrors,
      );
      scrollAlertIntoView();
      return;
    }

    const result = await submit(
      {
        formType: 'bulk-order',
        submissionId: validation.data.submissionId,
        name: validation.data.name,
        phone: validation.data.phone,
        businessType: validation.data.businessType,
        pack1L: validation.data.pack1L,
        pack500ml: validation.data.pack500ml,
        pack200ml: validation.data.pack200ml,
        dateNeeded: validation.data.dateNeeded,
        city: validation.data.city,
        address: validation.data.address,
        pincode: validation.data.pincode,
        notes: validation.data.notes,
        website: validation.data.website,
      },
      'Could not submit bulk order',
    );

    if (result.ok) {
      setSubmittedSummary({
        referenceId: result.referenceId,
        name: validation.data.name,
        phone: validation.data.phone,
        businessType: validation.data.businessType,
        pack1L: validation.data.pack1L,
        pack500ml: validation.data.pack500ml,
        pack200ml: validation.data.pack200ml,
        totalPacks: validation.data.totalPacks,
        dateNeeded: validation.data.dateNeeded,
        city: validation.data.city,
        outsideAgra: validation.data.outsideAgra,
        address: validation.data.address,
        pincode: validation.data.pincode,
        notes: validation.data.notes,
      });
      scrollAlertIntoView();
    } else {
      scrollAlertIntoView();
    }
  };

  const handleReset = () => {
    setValues(createInitialValues());
    setSubmittedSummary(null);
    resetSubmission();
  };

  const whatsappHref = useMemo(() => {
    if (!submittedSummary) return null;
    return getWhatsAppContactHref(
      BUSINESS_CONFIG.contact.whatsapp,
      buildWhatsAppOrderSummary(submittedSummary),
    );
  }, [submittedSummary]);

  return (
    <section id="order" aria-labelledby="order-heading" className="order-section">
      <div className="section-header-group">
        <h2 id="order-heading" className="section-heading">
          Bulk order
        </h2>
        <p className="section-sub">
          Request 1 litre, 500 ml, or 200 ml drinking water packs for shops,
          hospitality, or events.
        </p>
      </div>

      <article ref={cardTopRef} className="card-elevated order-card">
        {isSuccess && submittedSummary ? (
          <div className="order-success-stack">
            <FormAlert
              variant="success"
              title="Bulk order enquiry received"
              message={
                submittedSummary.outsideAgra
                  ? `Reference ${submittedSummary.referenceId}. Delivery availability will be confirmed when our team contacts you.`
                  : `Reference ${submittedSummary.referenceId}. Our team will contact you on your mobile number to confirm delivery timing.`
              }
            />

            <dl className="report-meta-grid" aria-label="Submitted bulk order summary">
              <div className="report-meta-item">
                <dt className="report-meta-term">Reference ID</dt>
                <dd className="report-meta-value report-meta-mono">
                  {submittedSummary.referenceId}
                </dd>
              </div>

              <div className="report-meta-item">
                <dt className="report-meta-term">Date Needed</dt>
                <dd className="report-meta-value report-meta-mono-sm">
                  {formatReportDate(submittedSummary.dateNeeded)}
                </dd>
              </div>

              <div className="report-meta-item report-meta-item-full">
                <dt className="report-meta-term">Packs Requested</dt>
                <dd className="report-meta-value">
                  {formatOrderPacksText(submittedSummary)} (Total:{' '}
                  {submittedSummary.totalPacks})
                </dd>
              </div>

              <div className="report-meta-item">
                <dt className="report-meta-term">City</dt>
                <dd className="report-meta-value">{submittedSummary.city}</dd>
              </div>

              <div className="report-meta-item">
                <dt className="report-meta-term">Pincode</dt>
                <dd className="report-meta-value report-meta-mono-sm">
                  {submittedSummary.pincode}
                </dd>
              </div>

              <div className="report-meta-item report-meta-item-full">
                <dt className="report-meta-term">Area &amp; Address</dt>
                <dd className="report-meta-value">{submittedSummary.address}</dd>
              </div>

              {submittedSummary.notes && (
                <div className="report-meta-item report-meta-item-full">
                  <dt className="report-meta-term">Notes</dt>
                  <dd className="report-meta-value">{submittedSummary.notes}</dd>
                </div>
              )}
            </dl>

            <div className="order-success-actions">
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                >
                  <span
                    className="material-symbols-outlined btn-icon"
                    aria-hidden="true"
                  >
                    chat
                  </span>
                  <span>Confirm on WhatsApp</span>
                </a>
              )}

              <button
                type="button"
                onClick={handleReset}
                className="btn-secondary order-reset-btn"
              >
                Place another bulk order
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="order-form" noValidate>
            {isError && bannerError && (
              <FormAlert
                variant="error"
                title={bannerTitle || 'Check required order details'}
                message={bannerError}
              />
            )}

            <FormField
              id="order-name"
              label="Name or business"
              error={fieldErrors.name}
            >
              <input
                id="order-name"
                name="name"
                type="text"
                value={values.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="Enter your name or business"
                autoComplete="organization"
                maxLength={120}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? 'order-name-error' : undefined}
                className={`input-field ${fieldErrors.name ? 'is-error' : ''}`}
              />
            </FormField>

            <FormField
              id="order-phone"
              label="Indian mobile number"
              error={fieldErrors.phone}
            >
              <input
                id="order-phone"
                name="phone"
                type="tel"
                inputMode="numeric"
                value={values.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                placeholder="10-digit mobile number"
                autoComplete="tel"
                maxLength={16}
                aria-invalid={Boolean(fieldErrors.phone)}
                aria-describedby={fieldErrors.phone ? 'order-phone-error' : undefined}
                className={`input-field ${fieldErrors.phone ? 'is-error' : ''}`}
              />
            </FormField>

            <FormField
              id="order-business-type"
              label="Business type"
              error={fieldErrors.businessType}
            >
              <select
                id="order-business-type"
                name="businessType"
                value={values.businessType}
                onChange={(e) =>
                  updateField('businessType', e.target.value as BusinessType | '')
                }
                aria-invalid={Boolean(fieldErrors.businessType)}
                aria-describedby={
                  fieldErrors.businessType ? 'order-business-type-error' : undefined
                }
                className={`input-field select-field ${
                  fieldErrors.businessType ? 'is-error' : ''
                }`}
              >
                <option value="">Select business type</option>
                {BUSINESS_TYPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FormField>

            <fieldset className="order-packs-fieldset">
              <legend className="field-label">Pack quantities</legend>
              <p className="field-hint">
                Enter number of packs needed (at least 1 pack in total).
              </p>

              <div className="order-packs-list">
                {PACK_SPECS.map((pack) => {
                  const packError = fieldErrors[pack.key];
                  const hasPackGroupError = Boolean(packError || fieldErrors.packs);
                  const displayLabel = formatPackLabel(
                    pack.sizeLabel,
                    pack.bottlesPerPack,
                  );

                  const isHighlighted = highlightedPack === pack.key;

                  return (
                    <div
                      key={pack.key}
                      ref={(el) => {
                        packItemRefs.current[pack.key] = el;
                      }}
                      className={`order-pack-item ${isHighlighted ? 'is-highlighted' : ''}`}
                    >
                      <div className="order-pack-row">
                        <label htmlFor={pack.id} className="order-pack-label">
                          {displayLabel}
                        </label>
                        <input
                          ref={(el) => {
                            packInputRefs.current[pack.key] = el;
                          }}
                          id={pack.id}
                          name={pack.key}
                          type="number"
                          inputMode="numeric"
                          min={0}
                          step={1}
                          value={values[pack.key]}
                          onChange={(e) => updateField(pack.key, e.target.value)}
                          placeholder="0"
                          aria-label={`${displayLabel} — packs`}
                          aria-invalid={hasPackGroupError}
                          aria-describedby={
                            packError ? `${pack.id}-error` : undefined
                          }
                          className={`input-field order-pack-input ${
                            hasPackGroupError ? 'is-error' : ''
                          }`}
                        />
                      </div>
                      {packError && (
                        <span
                          id={`${pack.id}-error`}
                          role="alert"
                          className="field-error-text"
                        >
                          {packError}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {fieldErrors.packs && (
                <span role="alert" className="field-error-text">
                  {fieldErrors.packs}
                </span>
              )}
            </fieldset>

            <FormField
              id="order-date"
              label="Date needed"
              error={fieldErrors.dateNeeded}
            >
              <input
                id="order-date"
                name="dateNeeded"
                type="date"
                min={todayIST}
                value={values.dateNeeded}
                onChange={(e) => updateField('dateNeeded', e.target.value)}
                aria-invalid={Boolean(fieldErrors.dateNeeded)}
                aria-describedby={
                  fieldErrors.dateNeeded ? 'order-date-error' : undefined
                }
                className={`input-field date-field ${
                  fieldErrors.dateNeeded ? 'is-error' : ''
                }`}
              />
            </FormField>

            <FormField id="order-city" label="City" error={fieldErrors.city}>
              <input
                id="order-city"
                name="city"
                type="text"
                value={values.city}
                onChange={(e) => updateField('city', e.target.value)}
                placeholder="Agra"
                autoComplete="address-level2"
                maxLength={80}
                aria-invalid={Boolean(fieldErrors.city)}
                aria-describedby={fieldErrors.city ? 'order-city-error' : undefined}
                className={`input-field ${fieldErrors.city ? 'is-error' : ''}`}
              />
            </FormField>

            {outsideAgra && (
              <FormAlert
                variant="info"
                title="Outside Agra"
                message="Delivery availability will be confirmed."
              />
            )}

            <FormField
              id="order-address"
              label="Area and address"
              error={fieldErrors.address}
            >
              <textarea
                id="order-address"
                name="address"
                rows={2}
                value={values.address}
                onChange={(e) => updateField('address', e.target.value)}
                placeholder="Shop/venue name, street, landmark, area"
                autoComplete="street-address"
                maxLength={300}
                aria-invalid={Boolean(fieldErrors.address)}
                aria-describedby={
                  fieldErrors.address ? 'order-address-error' : undefined
                }
                className={`input-field textarea-field ${
                  fieldErrors.address ? 'is-error' : ''
                }`}
              />
            </FormField>

            <FormField
              id="order-pincode"
              label="Pincode"
              error={fieldErrors.pincode}
            >
              <input
                id="order-pincode"
                name="pincode"
                type="text"
                inputMode="numeric"
                value={values.pincode}
                onChange={(e) => updateField('pincode', e.target.value)}
                placeholder="6-digit pincode"
                autoComplete="postal-code"
                maxLength={6}
                aria-invalid={Boolean(fieldErrors.pincode)}
                aria-describedby={
                  fieldErrors.pincode ? 'order-pincode-error' : undefined
                }
                className={`input-field input-field-mono ${
                  fieldErrors.pincode ? 'is-error' : ''
                }`}
              />
            </FormField>

            <FormField
              id="order-notes"
              label="Notes"
              optional
              error={fieldErrors.notes}
            >
              <textarea
                id="order-notes"
                name="notes"
                rows={2}
                value={values.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                placeholder="Preferred delivery window or any instructions"
                maxLength={500}
                aria-invalid={Boolean(fieldErrors.notes)}
                aria-describedby={fieldErrors.notes ? 'order-notes-error' : undefined}
                className={`input-field textarea-field ${
                  fieldErrors.notes ? 'is-error' : ''
                }`}
              />
            </FormField>

            <HoneypotField
              id="order-website"
              value={values.website}
              onChange={(next) => updateField('website', next)}
            />

            <ConsentNotice text="Your details are used only to contact you about this order." />

            <button
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className="btn-primary order-submit-btn"
            >
              <span
                className="material-symbols-outlined btn-icon"
                aria-hidden="true"
              >
                {isSubmitting ? 'hourglass_top' : 'local_shipping'}
              </span>
              <span>{isSubmitting ? 'Submitting...' : 'Request bulk order'}</span>
            </button>
          </form>
        )}
      </article>
    </section>
  );
}
