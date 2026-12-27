import { type ReactNode, useCallback, useState } from 'react';
import type { FormFieldErrors, FormType, SubmitFormResponse } from '../../types/forms';
import { createSubmissionId, submitForm } from '../../utils/formSubmit';

export type AlertVariant = 'info' | 'error' | 'success';

interface FormAlertProps {
  variant: AlertVariant;
  title: string;
  message: string;
  className?: string;
}

const ALERT_ICONS: Record<AlertVariant, string> = {
  info: 'info',
  error: 'error',
  success: 'check_circle',
};

/**
 * Reusable dark-theme status banner matching DESIGN.md alert-info / alert-error / alert-success.
 */
export function FormAlert({ variant, title, message, className = '' }: FormAlertProps) {
  const role = variant === 'error' ? 'alert' : 'status';
  return (
    <div role={role} className={`alert-box alert-${variant} ${className}`.trim()}>
      <span
        className={`material-symbols-outlined alert-icon is-${variant}`}
        aria-hidden="true"
      >
        {ALERT_ICONS[variant]}
      </span>
      <div className="alert-content">
        <span className="alert-title">{title}</span>
        <span className="alert-body">{message}</span>
      </div>
    </div>
  );
}

interface FormFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  children: ReactNode;
}

/**
 * Reusable accessible form field wrapper with label, optional hint, and inline role="alert" error.
 */
export function FormField({
  id,
  label,
  hint,
  error,
  optional = false,
  children,
}: FormFieldProps) {
  return (
    <div className="field-group">
      <label htmlFor={id} className="field-label">
        {label}
        {optional && <span className="field-optional"> (optional)</span>}
      </label>
      {children}
      {hint && !error && (
        <span id={`${id}-hint`} className="field-hint">
          {hint}
        </span>
      )}
      {error && (
        <span id={`${id}-error`} role="alert" className="field-error-text">
          {error}
        </span>
      )}
    </div>
  );
}

interface HoneypotFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
}

/**
 * Visually hidden anti-spam honeypot field excluded from keyboard navigation and screen readers.
 */
export function HoneypotField({ id, value, onChange }: HoneypotFieldProps) {
  return (
    <div className="honeypot-field" aria-hidden="true">
      <label htmlFor={id}>Website</label>
      <input
        id={id}
        name="website"
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
      />
    </div>
  );
}

interface ConsentNoticeProps {
  text: string;
}

export function ConsentNotice({ text }: ConsentNoticeProps) {
  return <p className="form-consent-line">{text}</p>;
}

export type SubmissionStatus = 'idle' | 'submitting' | 'success' | 'error';

/**
 * Reusable form submission state machine preserving typed inputs and submissionId across retries.
 */
export function useFormSubmission() {
  const [submissionId, setSubmissionId] = useState<string>(() => createSubmissionId());
  const [status, setStatus] = useState<SubmissionStatus>('idle');
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerError, setBannerError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FormFieldErrors>({});
  const [referenceId, setReferenceId] = useState('');

  const clearFieldError = useCallback((field: string) => {
    setFieldErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const setValidationFailure = useCallback(
    (title: string, message: string, errors: FormFieldErrors) => {
      setStatus('error');
      setBannerTitle(title);
      setBannerError(message);
      setFieldErrors(errors);
    },
    [],
  );

  const submit = useCallback(
    async <TPayload extends { formType: FormType }>(
      payload: TPayload,
      errorTitle = 'Could not submit request',
    ): Promise<SubmitFormResponse> => {
      setStatus('submitting');
      setBannerTitle('');
      setBannerError('');
      setFieldErrors({});

      const result = await submitForm(payload);
      if (result.ok) {
        setStatus('success');
        setReferenceId(result.referenceId);
        return result;
      }

      setStatus('error');
      setBannerTitle(errorTitle);
      setBannerError(result.error);
      if (result.fieldErrors) {
        setFieldErrors(result.fieldErrors);
      }
      return result;
    },
    [],
  );

  const resetSubmission = useCallback(() => {
    setSubmissionId(createSubmissionId());
    setStatus('idle');
    setBannerTitle('');
    setBannerError('');
    setFieldErrors({});
    setReferenceId('');
  }, []);

  return {
    submissionId,
    status,
    isSubmitting: status === 'submitting',
    isSuccess: status === 'success',
    isError: status === 'error',
    bannerTitle,
    bannerError,
    fieldErrors,
    referenceId,
    clearFieldError,
    setValidationFailure,
    submit,
    resetSubmission,
  };
}
