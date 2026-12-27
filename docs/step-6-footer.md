# Step 6: Footer (`<footer>`) & Verified Business Config

> Follows [docs/PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) (Section 6 Step File Format), [DESIGN.md](../DESIGN.md), and Stitch screen `ZENVIA — 1L Bottle QR Website` (`projects/5427463970751455190/screens/node_2841962152286852785`).

---

## 1. Goal

Implement the dark-theme **Footer** (`<FooterSection />`, rendered inside `.app-shell` directly after `</main>` in [src/App.tsx](../src/App.tsx), completing the planned page order `#top` → `#quality-report` → `#order` → `#feedback` → `#distributor` → `<footer>`):
- Match Stitch's dark-theme footer surface (`#081E32` `dark-surface-container-low`, `1px` top border `#1E4C73` `dark-outline-variant`, `min-h-12` `48px` tap-target pills, `360px` mobile-first layout).
- Populate [src/config/business.ts](../src/config/business.ts) (extending `BusinessConfig` in [src/types/quality.ts](../src/types/quality.ts)) with the owner's verified details:
  - **Address:** `Kalindi Vihar, Agra 282006`
  - **Phones (2 numbers):** `9027155729`, `9389196891`
  - **Email:** `zenviadrinkingwater@gmail.com`
  - **WhatsApp:** `919389196981` (already configured in Step 3)
  - **Instagram:** `https://www.instagram.com/zenviadrinkingwater?utm_source=qr&jplx=aWhjMnNqbzNhZ2t1`
  - **FSSAI Licence Number:** `""` (kept as an empty placeholder in `src/config/business.ts` and **hidden in the UI** until replaced with the verified 14-digit number, per `PROJECT_CONTEXT.md` Rule 2 & `DESIGN.md` Section 7).
- Render every footer field strictly from `BUSINESS_CONFIG` (automatically hiding any empty/unconfirmed item) and include a working inline expandable **Privacy policy** disclosure (never a dead `#privacy` link).

---

## 2. Current State

- **App Shell (`src/App.tsx#L168-L185`):**
  - Renders `<header>`, `#top` hero, and `<main className="page-main">` containing `<QualityReportSection />`, `<BulkOrderSection />`, `<FeedbackSection />`, and `<DistributorSection />`.
  - No `<footer>` element exists yet.
- **Business Config (`src/config/business.ts` & `src/types/quality.ts`):**
  - `BusinessContactConfig` currently has `{ phone: string; whatsapp: string; email: string; }` (single `phone: ''`, `whatsapp: '919389196981'`, `email: ''`), and `BusinessConfig` does not yet have `address`, `instagram`, or `recyclingNote`.
  - `QualityReportSection.tsx` and `BulkOrderSection.tsx` currently read `BUSINESS_CONFIG.fssaiLicenceNumber`, `BUSINESS_CONFIG.purificationSteps`, `BUSINESS_CONFIG.bottlesPerPack`, and `BUSINESS_CONFIG.contact.whatsapp` (nothing reads `contact.phone` yet).
- **Styling (`src/styles/index.css`):**
  - Defines all `DESIGN.md` dark-theme tokens (`--color-surface-container-low: #081E32`, `--color-surface-container-lowest: #020D18`, `--color-outline-variant: #1E4C73`, `--color-primary: #22D3EE`, `--text-headline-md-*`, `--text-label-md-*`, `--text-body-md-*`, `--text-mono-sm-*`) and `.app-shell`.
  - Needs `.site-footer`, `.footer-contact-list`, `.footer-social-row`, `.footer-pill`, `.footer-legal`, and `.footer-privacy-*` styles.

---

## 3. User Flow

1. User scrolls to the bottom of the page below `#distributor` (`<footer>`).
2. **Brand & Address Block:**
   - Displays `ZENVIA` (`headline-md`, `Alegreya` 700, `#FFFFFF`).
   - Displays `ZENVIA • Kalindi Vihar, Agra 282006` (rendered only when `BUSINESS_CONFIG.address` is non-empty).
3. **Contact Pills (`min-h-12` = `48px` tap targets, `#020D18` bg, `#1E4C73` border, `#22D3EE` label/icon):**
   - **Phone pill 1:** `call` icon + `+91 9027155729` (`href="tel:+919027155729"`)
   - **Phone pill 2:** `call` icon + `+91 9389196891` (`href="tel:+919389196891"`)
   - **Email pill:** `mail` icon + `zenviadrinkingwater@gmail.com` (`href="mailto:zenviadrinkingwater@gmail.com"`)
   - **2-column row (`grid-cols-2`):**
     - **WhatsApp pill:** `chat` icon + `WhatsApp` (`href="https://wa.me/919389196981"`, `target="_blank" rel="noopener noreferrer"`)
     - **Instagram pill:** `photo_camera` icon + `Instagram` (`href="https://www.instagram.com/zenviadrinkingwater?utm_source=qr&jplx=aWhjMnNqbzNhZ2t1"`, `target="_blank" rel="noopener noreferrer"`)
   - *(Any contact channel left empty in `src/config/business.ts` is omitted automatically; if both WhatsApp and Instagram are empty, the 2-column row hides; if only one is configured, it renders cleanly without an empty half-column.)*
4. **Legal, Recycling & Privacy Block (separated by `1px` top border `#1E4C73`):**
   - **FSSAI line:** Hidden while `BUSINESS_CONFIG.fssaiLicenceNumber` is empty `""`. When filled later, renders `FSSAI Lic. No.: <number>` in `Spline Sans Mono` (`mono-sm`).
   - **Recycling line:** `PET 1 • 100% Recyclable • Crush bottle after use.` (rendered when `BUSINESS_CONFIG.recyclingNote` is non-empty).
   - **Privacy policy control (`min-h-12`):** Interactive toggle (`<button>` / `<details>`) labeled `"Privacy policy"` that expands an accessible dark-theme disclosure card explaining how submitted details are used (for bulk orders, feedback/complaints, and distributor enquiries — only to respond to that request, never sold or used for online payments).

---

## 4. Owner Flow

1. **Pre-configured in Step 6 (`src/config/business.ts`):**
   - `address`, `contact.phones` (`['9027155729', '9389196891']`), `contact.email` (`'zenviadrinkingwater@gmail.com'`), `contact.whatsapp` (`'919389196981'`), and `contact.instagram` (`'https://www.instagram.com/zenviadrinkingwater?utm_source=qr&jplx=aWhjMnNqbzNhZ2t1'`) are stored in one place.
2. **Adding FSSAI later:**
   - When the verified 14-digit FSSAI licence number is ready, the owner simply pastes it into `fssaiLicenceNumber` in `src/config/business.ts` and deploys — it automatically appears in both `#quality-report` and `<footer>` with zero component code changes.
3. **Final Launch after Step 6:**
   - Once Step 6 is verified on Vercel Preview (`360×640`), merge `step-6-footer` into `main` to launch the complete website on `zenvia-iota.vercel.app`.

---

## 5. Files to Change

| File | Planned Change |
| :--- | :--- |
| `src/types/quality.ts` | Extend `BusinessContactConfig` (`phones: string[]`, `whatsapp: string`, `email: string`, `instagram: string`) and `BusinessConfig` (`address: string`, `recyclingNote: string`). |
| `src/config/business.ts` | Populate verified `address`, `contact.phones`, `contact.email`, `contact.instagram`, `recyclingNote`, keeping `fssaiLicenceNumber: ''` (empty placeholder) and existing `bottlesPerPack` / `contact.whatsapp` intact. |
| `src/utils/qualityReports.ts` | Add small contact formatting/href helpers (`formatIndianPhoneDisplay`, `getTelHref`, `getMailtoHref`, `getSafeExternalUrl`) so empty/malformed values are filtered uniformly. |
| `src/components/footer/FooterSection.tsx` | Dark-theme `<footer>` driven solely by `BUSINESS_CONFIG` (hiding empty items, safe `tel:`/`mailto:`/`https://` links, `min-h-12` pills, inline expandable Privacy policy). |
| `src/App.tsx` | Render `<FooterSection />` inside `.app-shell` after `</main>`. |
| `src/styles/index.css` | Add `.site-footer`, `.footer-brand-block`, `.footer-contact-list`, `.footer-social-row`, `.footer-pill`, `.footer-legal`, and `.footer-privacy-*` styles (`360px` safe, `>= 48px` tap targets, reduced-motion compliant). |
| `docs/PROJECT_CONTEXT.md` | Update Section 2 folder tree (`src/components/footer/FooterSection.tsx`, updated `business.ts` note) and append Step 6 to Section 7 Progress Log. |

---

## 6. Data Fields

### `src/config/business.ts` (Step 6 Values)

| Field | Value in `src/config/business.ts` | Visibility Rule |
| :--- | :--- | :--- |
| `fssaiLicenceNumber` | `''` *(empty placeholder)* | Hidden in `#quality-report` & `<footer>` until filled |
| `address` | `'Kalindi Vihar, Agra 282006'` | Hidden if empty |
| `contact.phones` | `['9027155729', '9389196891']` | Renders one `tel:+91...` pill per valid non-empty number |
| `contact.email` | `'zenviadrinkingwater@gmail.com'` | Renders `mailto:` pill when non-empty |
| `contact.whatsapp` | `'919389196981'` | Renders `https://wa.me/919389196981` pill when valid (`>= 10` digits) |
| `contact.instagram` | `'https://www.instagram.com/zenviadrinkingwater?utm_source=qr&jplx=aWhjMnNqbzNhZ2t1'` | Renders `Instagram` pill when valid `https://` URL |
| `recyclingNote` | `'PET 1 • 100% Recyclable • Crush bottle after use.'` | Hidden if empty |

*(No backend endpoint, no Google Sheet tab, and no environment variable changes in Step 6.)*

---

## 7. Task Checklist

- [x] Confirm open questions in Section 9 (accepted all 4 proposed defaults).
- [x] Create and switch to branch `step-6-footer` from `step-5-distributor`.
- [x] Extend `src/types/quality.ts` and update `src/config/business.ts` with verified address, 2 phone numbers, email, Instagram URL, recycling note, and empty `fssaiLicenceNumber` placeholder.
- [x] Add contact URL/formatting helpers in `src/utils/qualityReports.ts`.
- [x] Implement `src/components/footer/FooterSection.tsx` matching Stitch dark-theme footer, hiding empty fields (including `fssaiLicenceNumber` while empty), and providing an accessible inline Privacy policy toggle.
- [x] Mount `<FooterSection />` in `src/App.tsx` after `</main>` and add `.site-footer` styles in `src/styles/index.css`.
- [x] Test empty-field hiding locally (verified via Node SSR tests with empty `fssaiLicenceNumber: ''` and populated mock `fssaiLicenceNumber`).
- [x] Run `npx tsc --noEmit -p tsconfig.api.json` and `npm run build` (`node scripts/validate-reports.mjs && tsc -b && vite build`), and update `docs/PROJECT_CONTEXT.md` (Section 2 & Section 7 Progress Log).
- [ ] Verify `360×640` live mobile layout in Chrome (blocked in tool session: `DevToolsActivePort` missing / Chrome remote debugging disabled).

---

## 8. Manual Tests

1. **Mobile Layout & Tap Targets (`360×640` & `390×844`):**
   - Footer sits cleanly below `#distributor` with zero horizontal overflow (`scrollWidth <= innerWidth`), long email (`zenviadrinkingwater@gmail.com`) and URLs never clip, and every `tel:`, `mailto:`, WhatsApp, Instagram, and Privacy button has `>= 48px` (`min-h-12`) height.
2. **Verified Contact & Social Links:**
   - Displays `Kalindi Vihar, Agra 282006`.
   - Both phone pills (`+91 9027155729`, `+91 9389196891`) open `tel:+919027155729` and `tel:+919389196891`.
   - Email pill opens `mailto:zenviadrinkingwater@gmail.com`.
   - WhatsApp pill opens `https://wa.me/919389196981` in a new tab (`rel="noopener noreferrer"`).
   - Instagram pill opens `https://www.instagram.com/zenviadrinkingwater?utm_source=qr&jplx=aWhjMnNqbzNhZ2t1` in a new tab (`rel="noopener noreferrer"`).
3. **Empty FSSAI Placeholder Rule:**
   - With `fssaiLicenceNumber: ''` in `src/config/business.ts`, verify no `FSSAI` row or `[FSSAI number]` dummy text appears anywhere in `<footer>` or `#quality-report`.
   - Temporarily test a mock 14-digit value in dev to verify `FSSAI Lic. No.: ...` renders in `mono-sm`, then restore `''` before committing.
4. **Privacy Policy Disclosure:**
   - Clicking `Privacy policy` toggles an inline accessible disclosure explaining form data usage (no dead `#privacy` jump).
5. **Build Check:**
   - `npx tsc --noEmit -p tsconfig.api.json` and `npm run build` pass with zero errors.

---

## 9. Open Questions (Confirmed for Step 6)

1. **Second phone number (`9389196891`) vs WhatsApp (`919389196981`) digits:**
   - **Decision (Accepted):** Keep both exactly as configured (`phones: ['9027155729', '9389196891']` for calling and `whatsapp: '919389196981'` for WhatsApp).
2. **FSSAI placeholder behavior (`""` hidden vs visible text):**
   - **Decision (Accepted):** Keep `fssaiLicenceNumber: ''` as an empty placeholder in `src/config/business.ts` and **hide the FSSAI line in the UI** until replaced with the verified 14-digit number, matching `PROJECT_CONTEXT.md` Rule 2 and `DESIGN.md` Section 7.
3. **Address entity prefix (`Packed & Marketed by ...`):**
   - **Decision (Accepted):** Render `ZENVIA • Kalindi Vihar, Agra 282006` without inventing an unconfirmed legal firm prefix.
4. **Privacy policy interaction:**
   - **Decision (Accepted):** Render an inline expandable `"Privacy policy"` panel inside `<footer>` (covering Bulk Order, Feedback, and Distributor form data use) so there is no dead `#privacy` link.
