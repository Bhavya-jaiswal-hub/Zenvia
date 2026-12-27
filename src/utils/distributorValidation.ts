import type {
  DistributorMonthlyVolume,
  DistributorPayload,
  FormFieldErrors,
} from '../types/forms';
import { isValidSubmissionId, normalizeIndianMobile } from './validationCommon';

export const DISTRIBUTOR_VOLUME_OPTIONS: ReadonlyArray<{
  value: DistributorMonthlyVolume;
  label: string;
}> = [
  { value: '100-300', label: '100 – 300 packs / month' },
  { value: '300-1000', label: '300 – 1,000 packs / month' },
  { value: '1000+', label: '1,000+ packs / month' },
];

const VALID_DISTRIBUTOR_VOLUMES = new Set<string>(
  DISTRIBUTOR_VOLUME_OPTIONS.map((option) => option.value),
);

export function formatDistributorVolumeLabel(
  volume: DistributorMonthlyVolume,
): string {
  const found = DISTRIBUTOR_VOLUME_OPTIONS.find(
    (option) => option.value === volume,
  );
  return found ? found.label : volume;
}

export interface ValidatedDistributorResult {
  valid: true;
  data: DistributorPayload;
}

export interface InvalidDistributorResult {
  valid: false;
  bannerTitle: string;
  error: string;
  fieldErrors: FormFieldErrors;
}

/**
 * Validate and normalize distributor enquiry inputs consistently across client and server.
 */
export function validateDistributorInput(
  input: Record<string, unknown>,
): ValidatedDistributorResult | InvalidDistributorResult {
  const fieldErrors: FormFieldErrors = {};

  const submissionId =
    typeof input.submissionId === 'string' ? input.submissionId.trim() : '';
  if (!isValidSubmissionId(submissionId)) {
    fieldErrors.submissionId = 'Refresh the page and try submitting again.';
  }

  const firmNameRaw =
    typeof input.firmName === 'string' ? input.firmName.trim() : '';
  if (firmNameRaw.length < 2 || firmNameRaw.length > 120) {
    fieldErrors.firmName =
      'Enter your firm or agency name (2–120 characters).';
  }

  const phoneRaw = typeof input.phone === 'string' ? input.phone : '';
  const phone = normalizeIndianMobile(phoneRaw);
  if (!phone) {
    fieldErrors.phone = 'Enter a valid 10-digit Indian mobile number.';
  }

  const cityRaw = typeof input.city === 'string' ? input.city.trim() : '';
  if (cityRaw.length < 2 || cityRaw.length > 80) {
    fieldErrors.city = 'Enter your city or district (2–80 characters).';
  }

  const volumeRaw =
    typeof input.monthlyVolume === 'string' ? input.monthlyVolume.trim() : '';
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
      valid: false,
      bannerTitle: onlyVolumeMissing
        ? 'Estimated volume required'
        : 'Missing business contact details',
      error: onlyVolumeMissing
        ? 'Select an estimated monthly volume before submitting your enquiry.'
        : 'Enter your firm name, city, and a valid 10-digit mobile number.',
      fieldErrors,
    };
  }

  return {
    valid: true,
    data: {
      formType: 'distributor',
      submissionId,
      firmName: firmNameRaw,
      phone: phone as string,
      city: cityRaw,
      monthlyVolume: volumeRaw as DistributorMonthlyVolume,
      website: typeof input.website === 'string' ? input.website : '',
    },
  };
}
