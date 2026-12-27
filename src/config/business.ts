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

  // Verified business location & packaging note (empty = hidden)
  address: 'Kalindi Vihar, Agra 282006',
  recyclingNote: 'PET 1 • 100% Recyclable • Crush bottle after use.',

  // Verified customer contact channels (empty = hidden / fallback)
  contact: {
    phones: ['9027155729', '9389196891'],
    whatsapp: '919389196981', // Digits only with country code
    email: 'zenviadrinkingwater@gmail.com',
    instagram:
      'https://www.instagram.com/zenviadrinkingwater?utm_source=qr&jplx=aWhjMnNqbzNhZ2t1',
  },
};
