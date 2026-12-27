# Step 5: Distributor Enquiry Form (`#distributor`)

> Follows [docs/PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) (Section 6 Step File Format), [DESIGN.md](../DESIGN.md), and Stitch screens `ZENVIA — 1L Bottle QR Website` (`node_2841962152286852785`), `ZENVIA — Error States` (`node_5324513880440489989`), and `ZENVIA — Success States` (`node_8893744283499046995`).

---

## 1. Goal

Add the dark-theme **Distributor enquiry** section (`id="distributor"`, directly below `#feedback` inside `<main className="page-main">`, preserving the planned order `#top` → `#quality-report` → `#order` → `#feedback` → `#distributor` → `<footer>`), built on the reusable form architecture from Steps 3 and 4:
- **B2B dealership / territory enquiry form** for wholesalers and agencies (`Firm or agency name`, `Mobile number`, `City / District`, `Estimated monthly volume`), consent line, honeypot field, and `submissionId` idempotency across retries.
- **No prices and no online payment** anywhere in the UI, summary, or Google Sheet.
- **Backend integration** via the existing `POST /api/submit` Vercel function ([api/submit.ts](../api/submit.ts)) and Google Apps Script ([scripts/apps-script/Code.gs](../scripts/apps-script/Code.gs)), writing to a **`Distributors`** tab (`Status = New`, server Reference ID `DST-XXXXXX`) and emailing the owner (`zenviadrinkingwater@gmail.com`).
- **Strict Sheet confirmation** before showing the success screen (`"Enquiry submitted"` + `DST-XXXXXX`), keeping all typed inputs intact on error for easy retry.

---

## 2. Current State

- **App Layout (`src/App.tsx#L168-L180`):**
  - `<main className="page-main">` renders `<QualityReportSection />` (`#quality-report`), `<BulkOrderSection />` (`#order`), and `<FeedbackSection />` (`#feedback`).
  - `#distributor` does not exist yet in `src/App.tsx`.
- **Reusable Form System (Implemented in Steps 3 & 4):**
  - `src/types/forms.ts` already includes `'distributor'` in `FormType`, alongside `FormFieldErrors` and `SubmitFormResponse`.
  - `src/components/forms/FormPrimitives.tsx` provides `FormAlert`, `FormField`, `HoneypotField`, `ConsentNotice`, and `useFormSubmission`.
  - `src/utils/formSubmit.ts` provides `createSubmissionId()` and `submitForm()`.
  - `src/utils/validationCommon.ts` provides `isValidSubmissionId`, `normalizeIndianMobile`, and `sanitizeSpreadsheetCell`.
- **Backend & Apps Script:**
  - `api/submit.ts` is self-contained (required for Vercel Node ESM `"type": "module"`) and uses `FORM_HANDLERS` ready to register `'distributor'`.
  - `scripts/apps-script/Code.gs` has `ALLOWED_TABS` with `// 'distributor': 'Distributors'` ready to enable, plus `LockService`, `findExistingSubmissionReference`, `ensureSheetWithHeaders`, `safeSheetText`, and `OWNER_EMAIL` email delivery.
- **Styling (`src/styles/index.css`):**
  - Already defines dark-theme `.card-elevated`, `.input-field`, `.select-field`, `.field-error-text`, `.form-consent-line`, `.honeypot-field`, `.btn-primary`, `.btn-secondary`, `.alert-box`, and `.report-meta-grid`.

---

## 3. User Flow

1. User scrolls below `#feedback` to `#distributor` (B2B wholesale / agency enquiry section).
2. **Section Header (`#distributor`):**
   - `<h2>Distributor enquiry</h2>` (`headline-lg`) and subtitle: *"Interested in stocking or distributing ZENVIA packaged drinking water packs in your city or territory?"* (compliant with `PROJECT_CONTEXT.md` Rule 3).
3. **Distributor Card (`.card-elevated` with `.card-glow`):**
   - **Error Banner (`FormAlert` `variant="error"`):**
     - Shown on validation or submission failure (e.g. *"Missing business contact details — Enter your firm name, city, and a valid 10-digit mobile number."*), with red borders (`border-2 border-dark-error`, `aria-invalid="true"`) and inline `role="alert"` messages on invalid fields.
   - **Form Fields (single-column, `min-h-12` = `48px` tap targets at `360px` width):**
     1. **Firm or agency name** (`type="text"`, required, `2`–`120` chars, placeholder `"Enter business name"`).
     2. **Mobile number** (`type="tel"`, `inputMode="numeric"`, required, validated as a 10-digit Indian mobile number starting with `6–9`).
     3. **City / District** (`type="text"`, required, `2`–`80` chars, placeholder `"e.g. Mathura"`).
     4. **Estimated monthly volume** (`<select>`, required):
        - Placeholder `""`: `"Select estimated monthly volume"`
        - `'100-300'`: `"100 – 300 packs / month"`
        - `'300-1000'`: `"300 – 1,000 packs / month"`
        - `'1000+'`: `"1,000+ packs / month"`
     5. **Hidden Honeypot (`HoneypotField`)**
   - **Consent line (`ConsentNotice`):**
     - *"Your details are used only to contact you about dealership or distribution availability."*
   - **Primary Submit Button (`btn-primary`, full width, `min-h-12`):**
     - Label: `"Send distributor enquiry"` (`"Submitting..."`, disabled, `aria-busy="true"` while pending).
4. **Pending / Error / Retry:**
   - Uses one persistent `submissionId` per attempt (reused across retries; rotated only on `"Send another enquiry"`).
   - Waits for HTTP `200` confirmation from `/api/submit` before showing success. On error, retains all typed inputs intact for retry.
5. **Success Screen (only after Sheet save confirmation):**
   - Form hides; card displays `alert-success`:
     - Title: *"Enquiry submitted"*
     - Message: *"Reference `DST-XXXXXX`. Our distribution team will contact you to discuss territory availability."*
   - Summary `<dl className="report-meta-grid">` showing `Reference ID`, `Firm / Agency`, `Mobile`, `City / District`, and `Monthly Volume`.
   - Secondary reset button (`btn-secondary`, `"Send another enquiry"`) resets all fields and generates a new `submissionId`.

---

## 4. Owner Flow

1. **One-time Apps Script update (existing Web App URL stays unchanged):**
   - After Step 5 updates `scripts/apps-script/Code.gs`, copy the full contents of `Code.gs` into the **ZENVIA FORM HANDLER** Apps Script editor, press `Ctrl + S`, then click **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**.
   - Existing `APPS_SCRIPT_URL`, `APPS_SCRIPT_SECRET`, and `OWNER_EMAIL` (`zenviadrinkingwater@gmail.com`) in Script Properties and Vercel **Preview & Production** continue working without changes.
2. **Receiving distributor enquiries:**
   - Every new submission writes one row to the auto-created **`Distributors`** tab in `Zenvia Orders` with `Status = New`, `ReferenceID = DST-XXXXXX`, `SubmissionID`, `FirmName`, `Phone`, `City`, and `MonthlyVolume`.
   - Owner receives an email alert at `zenviadrinkingwater@gmail.com` titled `[ZENVIA Distributor Enquiry] DST-XXXXXX - <City>`.

---

## 5. Files to Change

| File | Planned Change |
| :--- | :--- |
| `src/types/forms.ts` | Add `DistributorMonthlyVolume`, `DistributorFormValues`, `DistributorPayload`, and `DistributorSummary` types. |
| `src/utils/distributorValidation.ts` | Pure validation helpers (`DISTRIBUTOR_VOLUME_OPTIONS`, `formatDistributorVolumeLabel`, `validateDistributorInput`) reusing `validationCommon.ts`. |
| `src/components/distributor/DistributorSection.tsx` | Full dark-theme `#distributor` section using `FormPrimitives.tsx`, `submissionId` retry safety, error retention, and Sheet-confirmed success screen (`DST-XXXXXX`). |
| `src/App.tsx` | Mount `<DistributorSection />` inside `<main className="page-main">` after `<FeedbackSection />`. |
| `src/styles/index.css` | Add `.distributor-section`, `.distributor-card`, `.distributor-form`, `.distributor-success-stack`, and `.distributor-reset-btn` rules matching existing Step 3/4 cards. |
| `api/submit.ts` | Keep self-contained and register `'distributor'` inside `FORM_HANDLERS` (server validation, honeypot check, `sanitizeSpreadsheetCell`, `DST-XXXXXX` reference ID generation, forwarding to Apps Script `sheetTab: 'Distributors'`). |
| `tsconfig.api.json` | Add `src/utils/distributorValidation.ts` to `include`. |
| `scripts/apps-script/Code.gs` | Enable `'distributor': 'Distributors'` in `ALLOWED_TABS`, add `DISTRIBUTOR_HEADERS` (8 columns, frozen bold headers), `SubmissionID` deduplication under `LockService`, `Status = 'New'`, and `sendDistributorEmail()`. |
| `docs/setup-sheet.md` | Mention the auto-created `Distributors` tab alongside `BulkOrders` and `Feedback`, plus verification checklist entry. |
| `docs/PROJECT_CONTEXT.md` | Update Section 2 folder tree and Section 7 Progress Log upon implementation. |

---

## 6. Data Fields

### A. Client & `POST /api/submit` Request Payload (`formType: "distributor"`)

| Field | Input Control | Required | Validation Rules (Client + Server) |
| :--- | :--- | :--- | :--- |
| `formType` | Constant | Yes | Must equal `'distributor'`. |
| `submissionId` | Client UUID | Yes | Non-empty idempotency key (`16`–`64` URL-safe chars), reused across retries. |
| `firmName` | `<input type="text">` | Yes | Trimmed string, `2`–`120` chars. |
| `phone` | `<input type="tel">` | Yes | Normalized 10-digit Indian mobile (`^[6-9]\d{9}$`). |
| `city` | `<input type="text">` | Yes | Trimmed string, `2`–`80` chars. |
| `monthlyVolume` | `<select>` | Yes | Must be one of: `'100-300'`, `'300-1000'`, `'1000+'`. |
| `website` | Hidden `<input>` (honeypot) | No | Must remain empty `""`. |

### B. `Distributors` Google Sheet Columns (Row 1 Headers)

| Column | Header | Source / Value |
| :--- | :--- | :--- |
| A | `Timestamp` | IST timestamp string |
| B | `ReferenceID` | Server-generated `DST-XXXXXX` |
| C | `SubmissionID` | Client idempotency key (reused on retries) |
| D | `Status` | Always `"New"` on insert |
| E | `FirmName` | Formula-safe `firmName` |
| F | `Phone` | 10-digit Indian mobile |
| G | `City` | Formula-safe `city` |
| H | `MonthlyVolume` | `100-300` / `300-1000` / `1000+` |

*(Zero price/payment columns; `SubmissionID` deduplication and formula-injection sanitization work identically to `BulkOrders` and `Feedback`.)*

---

## 7. Task Checklist

- [x] Confirm open questions in Section 9 (or accept proposed defaults).
- [x] Create branch `step-5-distributor` from `step-4-feedback`.
- [x] Extend `src/types/forms.ts` and create `src/utils/distributorValidation.ts` reusing `src/utils/validationCommon.ts`.
- [x] Implement `src/components/distributor/DistributorSection.tsx`, mount it in `src/App.tsx` below `<FeedbackSection />`, and add `.distributor-*` styles in `src/styles/index.css`.
- [x] Register `'distributor'` in self-contained `api/submit.ts` (`FORM_HANDLERS`) and update `tsconfig.api.json`.
- [x] Enable `'distributor': 'Distributors'` + `DISTRIBUTOR_HEADERS` + `sendDistributorEmail()` in `scripts/apps-script/Code.gs`, and update `docs/setup-sheet.md`.
- [x] Run `npx tsc --noEmit -p tsconfig.api.json`, `npm run build`, and Node unit/VM tests (`distributorValidation`, `api/submit.ts`, `Code.gs`); *(360×640 live Chrome check blocked on Chrome remote debugging `DevToolsActivePort`; live Vercel Preview + `Distributors` Sheet tab + `zenviadrinkingwater@gmail.com` email verification remain pending manual steps)*.
- [x] Update `docs/PROJECT_CONTEXT.md` (Section 2 & Section 7 Progress Log).

---

## 8. Manual Tests

1. **Mobile Layout & Accessibility (`360×640` & `390×844`):**
   - `#distributor` renders below `#feedback` with zero horizontal overflow (`scrollWidth <= innerWidth`) and `>= 48px` (`min-h-12`) tap targets.
2. **Validation & Retry Safety:**
   - Submitting empty fields or an invalid 5-digit mobile shows `alert-error` (*"Missing business contact details"*) and red field borders while keeping all typed values and `submissionId` intact.
3. **Success Flow & Sheet/Email Verification:**
   - Submitting valid firm name, 10-digit mobile, city/district (e.g. `Mathura`), and monthly volume shows **"Enquiry submitted"** with `DST-XXXXXX` and a summary `<dl>`.
   - `Zenvia Orders` auto-creates the `Distributors` tab with frozen bold headers and appends the row with `Status = New`.
   - Owner receives `[ZENVIA Distributor Enquiry] DST-XXXXXX - Mathura` at `zenviadrinkingwater@gmail.com`.
4. **Security & Deduplication:**
   - Honeypot non-empty rejects (`400`) without writing to Sheet.
   - Formula prefixes (`=`, `+`, `-`, `@`) in `firmName` or `city` are escaped with `'`.
   - Retrying the same `submissionId` returns the original `DST-XXXXXX` without creating a duplicate row or duplicate email.
5. **Build Check:**
   - `npx tsc --noEmit -p tsconfig.api.json` and `npm run build` pass with zero errors.

---

## 9. Open Questions

All 3 proposed defaults have been **accepted by the owner**:

1. **Monthly volume unit label (`packs / month` vs `cases / month`) — Accepted:** Label the select options **`100 – 300 packs / month`**, **`300 – 1,000 packs / month`**, and **`1,000+ packs / month`** (instead of Stitch's `"cases"`) so terminology matches Step 3's Bulk Order form across all three bottle sizes (`1 litre`, `500 ml`, `200 ml`).
2. **Subtitle product wording — Accepted:** Use *"Interested in stocking or distributing ZENVIA packaged drinking water packs in your city or territory?"* (instead of mentioning only `1 Litre`) so it covers `1 litre`, `500 ml`, and `200 ml` packs while complying with `PROJECT_CONTEXT.md` Rule 3.
3. **WhatsApp button on Distributor success screen — Accepted:** Keep Stitch's clean success view (**"Enquiry submitted"** + `DST-XXXXXX` + **"Send another enquiry"**) without a WhatsApp button, since the enquiry already captures firm name, 10-digit mobile, territory, and monthly volume and triggers an immediate owner email.
