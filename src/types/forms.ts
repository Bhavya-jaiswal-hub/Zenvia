export type FormType = 'bulk-order' | 'feedback' | 'distributor';

export type BusinessType =
  | 'theka'
  | 'hotel'
  | 'restaurant'
  | 'shop'
  | 'event'
  | 'other';

export type FormFieldErrors = Record<string, string>;

export interface BulkOrderFormValues {
  name: string;
  phone: string;
  businessType: BusinessType | '';
  pack1L: string;
  pack500ml: string;
  pack200ml: string;
  dateNeeded: string;
  city: string;
  address: string;
  pincode: string;
  notes: string;
  website: string; // Honeypot field (must remain empty)
}

export interface BulkOrderPayload {
  formType: 'bulk-order';
  submissionId: string;
  name: string;
  phone: string;
  businessType: BusinessType;
  pack1L: number;
  pack500ml: number;
  pack200ml: number;
  dateNeeded: string;
  city: string;
  address: string;
  pincode: string;
  notes: string;
  website: string;
}

export interface BulkOrderSummary {
  referenceId: string;
  name: string;
  phone: string;
  businessType: BusinessType;
  pack1L: number;
  pack500ml: number;
  pack200ml: number;
  totalPacks: number;
  dateNeeded: string;
  city: string;
  outsideAgra: boolean;
  address: string;
  pincode: string;
  notes: string;
}

export interface SubmitFormSuccess {
  ok: true;
  referenceId: string;
  duplicate?: boolean;
}

export interface SubmitFormError {
  ok: false;
  error: string;
  fieldErrors?: FormFieldErrors;
}

export type SubmitFormResponse = SubmitFormSuccess | SubmitFormError;
