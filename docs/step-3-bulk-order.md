# Step 3: Bulk Order Form, Reusable Form System & `/api/submit` Backend

> Follows [docs/PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) (Section 6 Step File Format), [DESIGN.md](../DESIGN.md), and Stitch screens `ZENVIA — 1L Bottle QR Website` (`node_2841962152286852785`), `ZENVIA — Error States` (`node_5324513880440489989`), and `ZENVIA — Success States` (`node_8893744283499046995`), with the project requirements overriding Stitch's sample fields, `"Min. 5"`, and `"12 bottles"` copy.

---

## 1. Goal

Replace the Step 1 `#order` placeholder with the dark-theme **Bulk order** section (`id="order"`, keeping the planned section order `#top` → `#quality-report` → `#order` → `#feedback` → `#distributor` → `<footer>`), backed by:
- A **reusable client form system** (`src/components/forms/`, `src/types/forms.ts`, `src/utils/formSubmit.ts`) that Step 4 (`#feedback`) and Step 5 (`#distributor`) will reuse.
- Support for **1 litre**, **500 ml**, and **200 ml** pack quantities (at least 1 pack total, no upper business cap, rejecting only invalid numbers), with confirmed `bottlesPerPack` counts stored in `src/config/business.ts` (`pack1L: "12"`, `pack500ml: "24"`, `pack200ml: "36"`, hidden if empty) and displayed beside each pack size while quantity inputs continue to count **packs**, not bottles.
- **No prices and no online payment** anywhere in the UI, payload, WhatsApp message, or Google Sheet.
- A single **Vercel Serverless Function** (`POST /api/submit`) handling server validation, honeypot filtering, spreadsheet formula-injection protection, server-generated reference IDs, duplicate-submission prevention (`submissionId` generated once per order and reused on retries), and forwarding to a **Google Apps Script** Web App (`scripts/apps-script/Code.gs`, configured via `APPS_SCRIPT_URL` and `APPS_SCRIPT_SECRET`) that writes to the `BulkOrders` tab (`Status = New`) and emails the owner.
- Confirmation **only after the Google Sheet confirms the save**, keeping typed data on error for easy retry, plus a success view with the reference ID and a prefilled **"Confirm on WhatsApp"** button (using `919389196981` from `src/config/business.ts`, hidden whenever empty).
- A beginner-friendly setup guide at [docs/setup-sheet.md](./setup-sheet.md).

---

## 2. Current State

- **Section Order & Placeholder (`src/App.tsx#L171-L180`):**
  - Hero primary button `Order` (`src/App.tsx#L140-L145`) links to `#order`.
  - `<main className="page-main">` currently renders `<QualityReportSection />` (`#quality-report`), followed by `<section id="order" aria-labelledby="order-heading" className="placeholder-section">` (`<h2>Bulk order</h2>` stub), followed by `<section id="feedback">` stub.
- **Styling (`src/styles/index.css`):**
  - Defines all `DESIGN.md` dark-theme CSS tokens (`#041524`, `#22D3EE`, `#0B253C`, `#081E32`, `#020D18`, `#4B83B0`, `#1E4C73`, `#FFB3B0` / `#5C1016`, `#4ADE80` / `#0D3B26`, `.card-glow`) and already provides `.card-elevated`, `.field-group`, `.field-label`, `.field-hint`, `.input-field`, `.input-field.is-error`, `.btn-primary`, `.btn-secondary`, and `.alert-box` (`alert-info`, `alert-error`, `alert-success`).
  - Needs dark-theme styles for `<select>`, `<textarea>`, pack-quantity rows (`1 litre`, `500 ml`, `200 ml`), consent line, honeypot concealment, and the success action group.
- **Config & Helpers (`src/config/business.ts`, `src/types/quality.ts`, `src/utils/qualityReports.ts`):**
  - `BUSINESS_CONFIG` currently contains `fssaiLicenceNumber`, `purificationSteps`, and `contact` (`phone`, `whatsapp`, `email`), all empty strings/arrays.
  - `getWhatsAppContactHref(whatsappDigits)` in `src/utils/qualityReports.ts` already extracts digits and validates `>= 10` digits.
- **Backend & Routing (`vercel.json`, `tsconfig.json`, `api/`):**
  - No `api/` directory or serverless functions exist yet.
  - `vercel.json` currently has `"rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]`, which must exclude `/api/*` so `/api/submit` routes to the serverless function rather than `index.html`.
  - `tsconfig.json` includes only `["src"]`.

---

## 3. User Flow

1. User taps **Order** (`#order`) in the hero or scrolls to `#order` right below `#quality-report`.
2. **Section Header (`#order`):**
   - `<h2>Bulk order</h2>` (`headline-lg`) and subtitle describing pack enquiries for `1 litre`, `500 ml`, and `200 ml` drinking water packs (no `"Min. 5"`, no pricing, and no prohibited copy per `PROJECT_CONTEXT.md` Rule 3).
3. **Bulk Order Card (`.card-elevated` with `.card-glow`):**
   - **Error Banner (`alert-error`, shown on validation or server failure):**
     - Displays `error` icon, clear title (e.g. *"Check required order details"* or *"Could not submit order"*), and actionable explanation; every invalid field also gets `border-2 border-dark-error`, `aria-invalid="true"`, and inline `role="alert"` helper text.
   - **Form Fields (in mobile-first single column, `min-h-12` = `48px` tap targets at `360px` width):**
     1. **Name or business** (`type="text"`, required).
     2. **Indian mobile number** (`type="tel"`, `inputMode="numeric"`, required, validated as a 10-digit Indian mobile number starting with `6–9`).
     3. **Business type** (`<select>`, required): `Theka`, `Hotel`, `Restaurant`, `Shop`, `Event`, `Other`.
     4. **Pack quantities** (grouped fieldset for `1 litre`, `500 ml`, and `200 ml` packs):
        - Each pack has its own labeled integer quantity input (`inputMode="numeric"`, `min={0}`, `step={1}`, default `0`).
        - When `BUSINESS_CONFIG.bottlesPerPack` has a confirmed value for a size, display it beside the pack size: `"1 litre (12 bottles/pack)"`, `"500 ml (24 bottles/pack)"`, `"200 ml (36 bottles/pack)"`. If a value is empty (`""`), hide that count automatically. Quantity inputs always count **packs**, not bottles.
        - Rule: **at least 1 pack in total** (`qty1L + qty500ml + qty200ml >= 1`); **no upper business limit** (reject only invalid numbers such as negatives, decimals, or non-numeric text).
     5. **Date needed** (`type="date"`, required, `min` set to today's date in IST `Asia/Kolkata`).
     6. **City** (`type="text"`, required, default `"Agra"`):
        - Whenever the trimmed city (case-insensitive) is non-empty and **not** `"agra"`, show an inline `alert-info` notice: **"Delivery availability will be confirmed"** — **do not block** submission.
     7. **Area and address** (`<textarea rows={2}>`, required).
     8. **Pincode** (`type="text"`, `inputMode="numeric"`, `maxLength={6}`, required, 6-digit Indian pincode `^[1-9]\d{5}$`).
     9. **Notes (optional)** (`<textarea rows={2}>`).
     10. **Hidden honeypot input** (visually hidden off-screen, `tabIndex={-1}`, `aria-hidden="true"`, `autoComplete="off"`).
   - **Consent line** directly above the submit button:
     - *"Your details are used only to contact you about this order."*
   - **Primary Submit Button (`btn-primary`, full width, `min-h-12`):**
     - Label: `"Request bulk order"`.
     - While awaiting `/api/submit`, button disables (`aria-busy="true"`) and displays `"Submitting..."` to prevent duplicate submissions.
4. **Pending / Error / Retry Behavior & Duplicate Prevention:**
   - The client generates **one `submissionId`** (UUID) when the form session starts and **reuses that exact `submissionId` across every retry** for the same order (a new `submissionId` is generated only when the user clicks `"Place another bulk order"`).
   - **Success is never shown optimistically.** The UI waits for `/api/submit` to return HTTP `200` confirming the Google Sheet save.
   - If validation fails or `/api/submit` returns an error or times out, **all typed form data and the same `submissionId` stay intact**, the `alert-error` banner explains what happened, and the user can fix or immediately retry without creating duplicate Sheet rows or emails.
5. **Success Screen (shown only after Sheet save confirmation):**
   - Form hides; card displays `alert-success` (`check_circle` icon):
     - Title: *"Bulk order enquiry received"*
     - **Reference ID** in monospace (e.g. `ORD-4K9M2P`) and confirmation copy (noting delivery availability will be confirmed if city is outside Agra, with zero pricing/payment claims).
   - **Order summary** `<dl>` showing the submitted packs (`1 litre`, `500 ml`, `200 ml` in packs), date needed, and delivery location.
   - **"Confirm on WhatsApp" button** (`btn-primary`, `chat` icon, `min-h-12`, `target="_blank" rel="noopener noreferrer"`):
     - Opens `https://wa.me/<digits>?text=<encoded_summary>` prefilled with the Reference ID and order summary (`919389196981` from `BUSINESS_CONFIG.contact.whatsapp`).
     - **Completely hidden** if `BUSINESS_CONFIG.contact.whatsapp` in `src/config/business.ts` is empty or invalid.
   - Secondary reset button (`btn-secondary`, `"Place another bulk order"`) clears state, generates a fresh `submissionId`, and shows a fresh form.

---

## 4. Owner Flow

1. **One-time Sheet, Apps Script & Vercel setup (`docs/setup-sheet.md` & `scripts/apps-script/Code.gs`):**
   - Create a Google Sheet with a `BulkOrders` tab, copy [scripts/apps-script/Code.gs](../scripts/apps-script/Code.gs) into the Apps Script editor, set Script Properties (`APPS_SCRIPT_SECRET`, optional `OWNER_EMAIL`), deploy as a Web App (**Execute as: Me**, **Who has access: Anyone**), and copy the Web App URL.
   - Add `APPS_SCRIPT_URL` and `APPS_SCRIPT_SECRET` to Vercel Environment Variables for **both Preview and Production**, then redeploy. Never commit secrets to git.
2. **Confirmed business config (`src/config/business.ts`):**
   - `contact.whatsapp` is set to `'919389196981'` (enabling the **"Confirm on WhatsApp"** button on the success screen and the WhatsApp contact button in `#quality-report`).
   - `bottlesPerPack` is set to `{ pack1L: '12', pack500ml: '24', pack200ml: '36' }` (displayed beside each pack label while empty entries stay hidden automatically).
3. **Receiving orders:**
   - Every valid new `submissionId` appends one row to the `BulkOrders` tab with `Status = New` and triggers an email notification to the owner containing the Reference ID, contact details, pack quantities, date needed, address/pincode, and whether delivery availability outside Agra needs confirmation.
   - If a customer retries with the same `submissionId` after an uncertain network response, Apps Script's lock detects the existing `SubmissionID` and returns the original `ReferenceID` without adding a duplicate row or sending a duplicate email.
   - If the customer taps **Confirm on WhatsApp**, the owner receives the prefilled WhatsApp message referencing the exact same `ORD-...` ID.

---

## 5. Files to Change

| File | Planned Change |
| :--- | :--- |
| `src/types/quality.ts` | Extend `BusinessConfig` with `BottlesPerPackConfig`. |
| `src/config/business.ts` | Set `contact.whatsapp` to `'919389196981'` and `bottlesPerPack` to `{ pack1L: '12', pack500ml: '24', pack200ml: '36' }` (hidden when empty). |
| `src/types/forms.ts` | Shared types for the reusable form system (`FormType`, `FormFieldErrors`, `SubmitFormResponse`, `BulkOrderPayload`, `BusinessType`, etc.). |
| `src/utils/bulkOrderValidation.ts` | Pure, dependency-free validation & normalization helpers shared by both client (`BulkOrderSection`) and server (`api/submit.ts`): Indian mobile, pincode, non-negative safe integer packs, IST date, non-Agra check, and `submissionId` validation. |
| `src/utils/formSubmit.ts` | Shared client submission helper (`submitForm<TPayload>(payload)`) + `createSubmissionId()` helper. |
| `src/utils/qualityReports.ts` | Extend `getWhatsAppContactHref(whatsappDigits, message?)` to support optional prefilled `?text=` summary while preserving existing callers. |
| `src/components/forms/FormPrimitives.tsx` | Reusable dark-theme form building blocks (`FormAlert`, `FormField`, `HoneypotField`, `ConsentNotice`, `useFormSubmission`) ready for `#order`, `#feedback` (Step 4), and `#distributor` (Step 5). |
| `src/components/order/BulkOrderSection.tsx` | Full `#order` section replacing the Step 1 stub: 3 pack inputs (with `bottlesPerPack` labels), required fields, non-Agra notice, consent line, persistent `submissionId`, error retention & retry, Sheet-confirmed success view with Reference ID, order summary, and conditional `"Confirm on WhatsApp"` button. |
| `src/App.tsx` | Replace the `#order` placeholder section with `<BulkOrderSection />`. |
| `src/styles/index.css` | Add dark-theme styles for `<select>`, `<textarea>`, pack-quantity rows, consent text, off-screen `.honeypot-field`, order summary `<dl>`, and success action stack (`>= 48px` tap targets at `360px`). |
| `api/submit.ts` | Single Vercel Serverless Function (`POST /api/submit`) with extensible `formType` handler registry, server validation, honeypot check, spreadsheet formula-injection sanitization, server Reference ID generation (`ORD-XXXXXX`), `submissionId` forwarding, and `APPS_SCRIPT_URL` + `APPS_SCRIPT_SECRET` integration. |
| `scripts/apps-script/Code.gs` | Google Apps Script Web App code with `LockService`, `SubmissionID` deduplication (returning original `ReferenceID` without extra row/email), `Status = New`, formula-injection protection, and owner email notification. |
| `vercel.json` | Update catch-all rewrite from `/(.*)` to `/((?!api/).*)` so `/api/submit` routes to `api/submit.ts` instead of `index.html`. |
| `tsconfig.api.json` | Type-check `api/submit.ts` cleanly alongside `tsconfig.json` without affecting `vite build`. |
| `docs/setup-sheet.md` | Beginner-friendly setup guide explaining how to paste `scripts/apps-script/Code.gs`, configure `BulkOrders` and Script Properties, and add Vercel Preview & Production env variables. |
| `docs/PROJECT_CONTEXT.md` | Update Section 2 folder tree (`api/submit.ts`, `scripts/apps-script/Code.gs`, `src/components/forms/`, `src/components/order/`) and append Step 3 to the Progress Log. |

---

## 6. Data Fields

### A. `src/config/business.ts` Confirmed Additions

```ts
export interface BottlesPerPackConfig {
  pack1L: string;    // "12"
  pack500ml: string; // "24"
  pack200ml: string; // "36"
}
```

- When a pack's trimmed value is a positive integer, render `"(<N> bottles/pack)"` beside that pack label (e.g., `"1 litre (12 bottles/pack)"`). When empty (`""`), hide that count automatically.
- `contact.whatsapp` is `'919389196981'`.

### B. Client & `POST /api/submit` Request Payload (`formType: "bulk-order"`)

| Field | Input Control | Required | Validation Rules (Client + Server) |
| :--- | :--- | :--- | :--- |
| `formType` | Constant | Yes | Must equal `'bulk-order'` (server registry supports `'feedback'` & `'distributor'` in Steps 4–5). |
| `submissionId` | Client UUID | Yes | Non-empty idempotency key (`16`–`64` URL-safe chars), created once per order and reused on retries. |
| `name` | `<input type="text">` | Yes | Trimmed string, `2`–`120` chars. |
| `phone` | `<input type="tel">` | Yes | Strip spaces/hyphens and optional `+91`/`91`/`0` prefix; remaining digits must match Indian mobile `^[6-9]\d{9}$`. Stored as 10 digits. |
| `businessType` | `<select>` | Yes | Must be one of: `'theka'`, `'hotel'`, `'restaurant'`, `'shop'`, `'event'`, `'other'`. |
| `pack1L` | `<input type="number">` | Yes* | Integer `>= 0` (empty treated as `0`); no upper business limit; reject decimals, negatives, `NaN`, or non-safe integers. |
| `pack500ml` | `<input type="number">` | Yes* | Same as `pack1L`. |
| `pack200ml` | `<input type="number">` | Yes* | Same as `pack1L`. (*Combined total `pack1L + pack500ml + pack200ml >= 1` required.) |
| `dateNeeded` | `<input type="date">` | Yes | Valid `YYYY-MM-DD` calendar date; must be `>= today` in `Asia/Kolkata` (IST). |
| `city` | `<input type="text">` | Yes | Defaults to `"Agra"`. Trimmed `2`–`80` chars. Non-Agra values are **allowed**; UI displays `"Delivery availability will be confirmed"`. |
| `address` | `<textarea rows={2}>` | Yes | Area and address; trimmed `5`–`300` chars. |
| `pincode` | `<input type="text">` | Yes | Must match 6-digit Indian pincode `^[1-9]\d{5}$`. |
| `notes` | `<textarea rows={2}>` | No | Optional; trimmed `0`–`500` chars. |
| `website` | Hidden `<input>` (honeypot) | No | Must remain empty `""`. If non-empty, server rejects before calling Apps Script. |

### C. Server Security, Deduplication, Formula Injection Protection & Reference ID

1. **Method & Content-Type Guard:** Only `POST` with JSON body (bounded size, e.g. `<= 16 KB`).
2. **Server Validation:** Re-validates every field independently; returns `400` with `{ ok: false, error, fieldErrors }` on failure.
3. **Honeypot Check:** If `website` (honeypot) is non-empty, reject immediately (`400`) without calling Apps Script or saving to the Sheet.
4. **Spreadsheet Formula Injection Protection:**
   - Normalize control chars across all string inputs.
   - If a string (or its leading-trimmed form) starts with `=`, `+`, `-`, `@`, `\t`, or `\r`, prefix with a single quote `'` so Google Sheets / Excel treats it strictly as plain text. Applied in `api/submit.ts` **and** again in `scripts/apps-script/Code.gs`.
   - Store `phone` and `pincode` as plain digit strings so `+` never appears in numeric cells.
5. **Reference ID & Idempotent Retries:**
   - `api/submit.ts` generates a candidate Reference ID using `crypto.getRandomValues` (`ORD-XXXXXX`) and forwards both `submissionId` and `referenceId` to Apps Script.
   - `Code.gs` acquires `LockService.getScriptLock()` (`waitLock(10000)`), checks if `submissionId` already exists in the `SubmissionID` column of `BulkOrders`:
     - If found: returns `{ ok: true, saved: true, duplicate: true, referenceId: existingReferenceId }` **without** appending a row or sending another email.
     - If new: appends the row with `Status = 'New'`, flushes, releases the lock, emails the owner, and returns `{ ok: true, saved: true, duplicate: false, referenceId }`.
6. **Env Vars & Sheet Confirmation:**
   - `api/submit.ts` reads `process.env.APPS_SCRIPT_URL` and `process.env.APPS_SCRIPT_SECRET` (never exposed to `src/` or client responses).
   - Only returns `200 { ok: true, referenceId }` if Apps Script returns valid JSON with `ok === true && saved === true && typeof json.referenceId === 'string'`. Any HTML response, timeout, or non-true `saved` flag returns `502 { ok: false, error: '...' }`.

### D. `BulkOrders` Google Sheet Columns (Row 1 Headers)

| Column | Header | Source / Value |
| :--- | :--- | :--- |
| A | `Timestamp` | IST timestamp string (e.g. `2026-12-26 22:45:00 IST`) |
| B | `ReferenceID` | Server-generated `ORD-XXXXXX` |
| C | `SubmissionID` | Client idempotency key (reused on retries) |
| D | `Status` | Always `"New"` on insert |
| E | `Name` | Formula-safe `name` |
| F | `Phone` | 10-digit Indian mobile |
| G | `BusinessType` | `theka` / `hotel` / `restaurant` / `shop` / `event` / `other` |
| H | `Pack1L` | Integer `>= 0` |
| I | `Pack500ml` | Integer `>= 0` |
| J | `Pack200ml` | Integer `>= 0` |
| K | `TotalPacks` | `Pack1L + Pack500ml + Pack200ml` (`>= 1`) |
| L | `DateNeeded` | `YYYY-MM-DD` |
| M | `City` | Formula-safe `city` |
| N | `DeliveryCheck` | `"Agra"` or `"Confirm delivery availability"` |
| O | `Address` | Formula-safe `address` |
| P | `Pincode` | 6-digit pincode |
| Q | `Notes` | Formula-safe `notes` (or `""`) |

*(Zero price/amount/payment columns.)*

---

## 7. Task Checklist

- [x] Accept and record all 4 proposed defaults in **Open questions** below.
- [x] Extend `src/types/quality.ts` and `src/config/business.ts` with `contact.whatsapp: '919389196981'` and `bottlesPerPack: { pack1L: '12', pack500ml: '24', pack200ml: '36' }`, displaying counts beside each pack size while keeping empty values hidden.
- [x] Create `src/types/forms.ts`, `src/utils/bulkOrderValidation.ts`, `src/utils/formSubmit.ts`, and reusable components in `src/components/forms/FormPrimitives.tsx` (`FormAlert`, `FormField`, `HoneypotField`, `ConsentNotice`, `useFormSubmission`), plus WhatsApp message support in `src/utils/qualityReports.ts`.
- [x] Implement `src/components/order/BulkOrderSection.tsx` with all required fields, 3 pack inputs (counting packs, total `>= 1`, no upper cap), city default `"Agra"` + non-Agra `"Delivery availability will be confirmed"` notice, consent line, no pricing/payment, persistent `submissionId`, error retention & retry, and Sheet-confirmed success screen with Reference ID and `"Confirm on WhatsApp"` button.
- [x] Wire `<BulkOrderSection />` into `src/App.tsx` at `#order` and add dark-theme styles for selects, textareas, pack inputs, consent line, order summary, and honeypot hiding in `src/styles/index.css`.
- [x] Implement `api/submit.ts` (method/body guard, extensible `formType` router, server validation, honeypot rejection, spreadsheet formula-injection sanitization, `ORD-XXXXXX` reference ID, `submissionId` pass-through, `APPS_SCRIPT_URL` / `APPS_SCRIPT_SECRET` forwarding, strict Sheet-confirmation check).
- [x] Create the Google Apps Script at `scripts/apps-script/Code.gs` (with `LockService`, `SubmissionID` deduplication, `Status = New`, formula-injection protection, `OWNER_EMAIL` fallback, and zero committed secrets) and update `docs/setup-sheet.md` to guide beginners through pasting `Code.gs` and setting Vercel Preview/Production env vars.
- [x] Update `vercel.json` rewrite to `/((?!api/).*)` so `/api/submit` is never swallowed by SPA fallback, and add `tsconfig.api.json` to type-check `api/submit.ts`.
- [x] Run `npm run build` (`node scripts/validate-reports.mjs && tsc -b && vite build`) and API TypeScript check, and update `docs/PROJECT_CONTEXT.md` (Section 2 & Section 7 Progress Log). *(360×640 browser check and live Apps Script / Vercel E2E test remain pending manual verification.)*

---

## 8. Manual Tests

1. **Mobile Layout & Accessibility (`360×640` and `390×844`):**
   - `#order` sits between `#quality-report` and `#feedback`; tapping hero **Order** scrolls cleanly to `#order`.
   - Zero horizontal overflow (`scrollWidth <= innerWidth`), all inputs/selects/textareas/buttons have `>= 48px` (`min-h-12`) height, and visible focus rings work cleanly.
   - Pack labels show `1 litre (12 bottles/pack)`, `500 ml (24 bottles/pack)`, and `200 ml (36 bottles/pack)`; zero occurrences of `"Min. 5"`, prices, currency symbols, or payment prompts.
2. **Pack Quantities:**
   - Entering `0` across all 3 packs shows a validation error (`at least 1 pack`).
   - Entering `1` in `500 ml` with `0` in others succeeds; entering large valid integers (e.g. `5000`) is accepted (no upper business cap); entering `-1`, `1.5`, or `abc` is rejected.
3. **City Default & Non-Agra Notice:**
   - City starts prefilled as `"Agra"` with no extra notice.
   - Changing city to `"Mathura"` shows `"Delivery availability will be confirmed"` without disabling or blocking submission; `DeliveryCheck` in `BulkOrders` logs `"Confirm delivery availability"`.
4. **Validation, Honeypot & Formula Injection:**
   - Invalid mobile (e.g. `12345`), invalid pincode (e.g. `012345`), past date, or missing business type highlights fields and keeps all typed inputs intact.
   - Sending `POST /api/submit` directly with non-empty `website` (honeypot) rejects before writing to the Sheet.
   - Submitting `=1+1`, `+CMD(...)`, `-1+1`, or `@SUM(A1)` in `name` or `notes` stores `'=1+1`, `'+CMD(...)`, `'-1+1`, `'@SUM(A1)` as plain text in Google Sheets.
5. **Sheet Confirmation, Error Retention, Retry & Deduplication:**
   - Misconfigure env or simulate offline network → submit form → verify error alert appears, success screen does **not** appear, all typed form values and `submissionId` remain intact.
   - Retry submitting the same `submissionId` twice (or simulate two requests with identical `submissionId`) → `BulkOrders` contains only **one** row (`Status = New`), owner receives only **one** email, and both responses return the same original `ORD-...` Reference ID.
6. **WhatsApp Confirmation Button:**
   - On success screen, `"Confirm on WhatsApp"` renders and opens `https://wa.me/919389196981?text=...` with a prefilled summary containing the Reference ID, packs, date, address, and zero prices. (When `contact.whatsapp` is empty, the button stays hidden.)

---

## 9. Open Questions

All 4 proposed defaults have been **accepted by the owner**:

1. **Owner Email Recipient in Apps Script — Accepted:** Read optional `OWNER_EMAIL` Script Property in `scripts/apps-script/Code.gs`, falling back to `Session.getEffectiveUser().getEmail()` if `OWNER_EMAIL` is blank.
2. **Email Failure vs Sheet Save Confirmation — Accepted:** Commit and flush the row to `BulkOrders` (`Status = New`) first, then send the owner email inside `try/catch`, returning `{ ok: true, saved: true, referenceId }` once the Sheet save succeeds.
3. **"Date needed" Timezone & Same-Day Orders — Accepted:** Allow today's date (`>= today` in `Asia/Kolkata`) and future dates.
4. **Local Testing of `/api/submit` — Accepted:** `npm run dev` (Vite) serves the frontend only; full `/api/submit` + env var testing runs via `vercel dev` or a Vercel Preview deployment.
