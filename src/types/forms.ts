export type FormType = 'bulk-order' | 'feedback' | 'distributor';

export type BusinessType =
  | 'theka'
  | 'hotel'
  | 'restaurant'
  | 'shop'
  | 'event'
  | 'other';

export type FeedbackTopic =
  | 'general'
  | 'seal'
  | 'bottle'
  | 'taste'
  | 'retail';

export type DistributorMonthlyVolume = '100-300' | '300-1000' | '1000+';

export type FormFieldErrors = Record<string, string>;

export interface DistributorFormValues {
  firmName: string;
  phone: string;
  city: string;
  monthlyVolume: DistributorMonthlyVolume | '';
  website: string; // Honeypot field (must remain empty)
}

export interface DistributorPayload {
  formType: 'distributor';
  submissionId: string;
  firmName: string;
  phone: string;
  city: string;
  monthlyVolume: DistributorMonthlyVolume;
  website: string;
}

export interface DistributorSummary {
  referenceId: string;
  firmName: string;
  phone: string;
  city: string;
  monthlyVolume: DistributorMonthlyVolume;
}

export interface FeedbackFormValues {
  rating: number;
  phone: string;
  batchCode: string;
  topic: FeedbackTopic;
  details: string;
  website: string; // Honeypot field (must remain empty)
}

export interface FeedbackPayload {
  formType: 'feedback';
  submissionId: string;
  rating: number;
  phone: string;
  batchCode: string;
  topic: FeedbackTopic;
  details: string;
  website: string;
}

export interface FeedbackSummary {
  referenceId: string;
  rating: number;
  followUpRequired: boolean;
  phone: string;
  batchCode: string;
  topic: FeedbackTopic;
  details: string;
}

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
