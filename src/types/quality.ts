export type QualityTestType = 'in-house' | 'external lab';

export interface QualityParameter {
  name: string;
  value: string | number;
  unit: string;
  permittedLimit: string;
}

export interface QualityReport {
  batches: string[];
  manufacturingDate: string;
  bestBefore: string;
  testDate: string;
  testType: QualityTestType;
  labName: string;
  parameters: QualityParameter[];
  pdfPath: string;
}

export interface PurificationStep {
  title: string;
  description: string;
}

export interface BusinessContactConfig {
  phones: string[];
  whatsapp: string;
  email: string;
  instagram: string;
}

export interface BottlesPerPackConfig {
  pack1L: string;
  pack500ml: string;
  pack200ml: string;
}

export interface BusinessConfig {
  fssaiLicenceNumber: string;
  purificationSteps: PurificationStep[];
  bottlesPerPack: BottlesPerPackConfig;
  address: string;
  recyclingNote: string;
  contact: BusinessContactConfig;
}
