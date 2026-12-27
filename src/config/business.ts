import type { BusinessConfig } from '../types/quality';

/**
 * Single source of truth for verified ZENVIA business details.
 * Leave any unconfirmed value empty ("", []); empty entries stay hidden in the UI.
 * Avoid health claims or prohibited words (e.g. "mineral", "natural", "spring", "mountain").
 */
export const BUSINESS_CONFIG: BusinessConfig = {
  // 14-digit FSSAI licence number printed on the bottle label (empty = hidden)
  fssaiLicenceNumber: '',

  // Owner-supplied purification process steps (empty = hidden)
  // Example when ready:
  // purificationSteps: [
  //   { title: 'Step 1: ...', description: '...' },
  // ],
  purificationSteps: [],

  // Confirmed bottle counts per pack (empty string "" = hidden in order form)
  bottlesPerPack: {
    pack1L: '12',
    pack500ml: '24',
    pack200ml: '36',
  },

  // Verified customer contact channels (empty = hidden / fallback)
  contact: {
    phone: '',
    whatsapp: '919389196981', // Digits only with country code
    email: '',
  },
};
