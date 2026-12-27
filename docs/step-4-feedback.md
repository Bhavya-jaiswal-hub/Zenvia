# Step 4: Feedback & Complaints Form (`#feedback`)

> Follows [docs/PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) (Section 6 Step File Format), [DESIGN.md](../DESIGN.md), and Stitch screens `ZENVIA — 1L Bottle QR Website` (`node_2841962152286852785`), `ZENVIA — Error States` (`node_5324513880440489989`), and `ZENVIA — Success States` (`node_8893744283499046995`).

---

## 1. Goal

Replace the Step 1 `#feedback` placeholder in [src/App.tsx](../src/App.tsx) with the dark-theme **Feedback & complaints** section (`id="feedback"`, preserving the planned order `#top` → `#quality-report` → `#order` → `#feedback` → `#distributor` → `<footer>`), built on the reusable form architecture from Step 3:
- **1–5 star rating selector** (`role="radiogroup"`, `48×48px` tap targets) matching Stitch dark-theme styling.
- **Conditional follow-up fields** (**Mobile number** and **Batch code**) automatically revealed and required when the rating is **1–3 stars**, and hidden/optional when **4–5 stars**.
- **Topic / complaint type** select and **Details** textarea, consent line, honeypot field, and client `submissionId` idempotency across retries.
- **Backend integration** via the existing `POST /api/submit` Vercel function ([api/submit.ts](../api/submit.ts)) and Google Apps Script ([scripts/apps-script/Code.gs](../scripts/apps-script/Code.gs)), writing to a **`Feedback`** tab (`Status = New`, server Reference ID `FB-XXXXXX`) and emailing the owner (`zenviadrinkingwater@gmail.com`).
- **Strict Sheet confirmation** before showing the success screen (`"Feedback recorded"` + `FB-XXXXXX`), retaining all typed data and selected stars on error for retry.

---

## 2. Current State

- **Placeholder Section (`src/App.tsx#L178-L190`):**
  - Renders `<section id="feedback" aria-labelledby="feedback-heading" className="placeholder-section">` with `<h2>Feedback &amp; complaints</h2>` and a stub card.
  - Hero secondary button `Feedback` (`src/App.tsx#L148-L153`) and `#quality-report` fallback Contact link (`QualityReportSection.tsx#L294`) already link to `#feedback`.
- **Reusable Form System (Implemented in Step 3):**
  - `src/types/forms.ts` already defines `FormType = 'bulk-order' | 'feedback' | 'distributor'`, `FormFieldErrors`, and `SubmitFormResponse`.
  - `src/components/forms/FormPrimitives.tsx` provides `FormAlert`, `FormField`, `HoneypotField`, `ConsentNotice`, and `useFormSubmission`.
  - `src/utils/formSubmit.ts` provides `createSubmissionId()` and `submitForm()` posting to `/api/submit`.
  - `src/utils/bulkOrderValidation.ts` contains `normalizeIndianMobile()` and `sanitizeSpreadsheetCell()`, which can be shared cleanly via a small common validation module (`src/utils/validationCommon.ts`) so there is no duplication.
- **Backend & Apps Script:**
  - `api/submit.ts` is self-contained (for Vercel Node ESM `"type": "module"` compatibility) and uses a `FORM_HANDLERS` registry ready to register `'feedback'`.
  - `scripts/apps-script/Code.gs` has `ALLOWED_TABS` with `// 'feedback': 'Feedback'` ready to enable, plus `LockService`, `findExistingSubmissionReference`, `safeSheetText`, and `OWNER_EMAIL` email delivery.
- **Styling (`src/styles/index.css`):**
  - Already defines dark-theme inputs, `.select-field`, `.textarea-field`, `.honeypot-field`, `.form-consent-line`, `.btn-primary`, `.btn-secondary`, and `.alert-box` (`info` / `error` / `success`). Needs star-rating button styles (`.star-rating-row`, `.star-btn`, `.star-btn.is-active`).

---

## 3. User Flow

1. User taps **Feedback** (`#feedback`) in the `#top` hero, follows the fallback support link from `#quality-report`, or scrolls to `#feedback` below `#order`.
2. **Section Header (`#feedback`):**
   - `<h2>Feedback &amp; complaints</h2>` (`headline-lg`) and subtitle: *"Rate your bottle experience or report a seal, packaging, or quality issue directly."*
3. **Feedback Card (`.card-elevated` with `.card-glow`):**
   - **Error Banner (`FormAlert` `variant="error"`):**
     - Shown on validation or submission failure (e.g., *"Rating required"* if no star tapped, *"Contact and batch required"* if 1–3 stars without valid mobile/batch, or server error message).
   - **Star Rating Row (`role="radiogroup"`, `"How was this bottle?"`):**
     - 5 square `48×48px` (`w-12 h-12`) star buttons (`1`–`5`), spaced cleanly for `360px` viewports.
     - Active stars (`star <= selectedRating`) use `bg-dark-primary` (`#22D3EE`), `text-dark-on-primary` (`#041524`), and `FILL 1`.
     - Inactive stars use `bg-dark-surface-container-low` (`#081E32`), `border-dark-outline-variant` (`#1E4C73`), `text-dark-on-surface-variant`, and `FILL 0`.
     - Caption (`#rating-caption`) updates dynamically (`"Tap a star to rate"`, `"1 out of 5 — Issue reported"`, ..., `"5 out of 5 — Great"`).
   - **Conditional Issue Fields (`1–3` Stars Only):**
     - Hidden when rating is `0` (unselected) or `4–5` stars.
     - Revealed automatically when `1`, `2`, or `3` stars are selected:
       1. **Mobile number** (`type="tel"`, `inputMode="numeric"`, required 10-digit Indian mobile number).
       2. **Batch code** (`type="text"`, `font-mono`, auto-uppercased/trimmed, required; hint: `"Printed near bottle cap"`).
   - **Topic or complaint type (`<select>`):**
     - Options: `General feedback` (`general`), `Cap or seal issue` (`seal`), `Bottle damage or leak` (`bottle`), `Taste or clarity` (`taste`), `Pricing or store availability` (`retail`).
   - **Details (`<textarea rows={3}>`):**
     - Label: `"Details (optional for positive rating)"` (optional for 4–5 stars; validated if 1–3 stars per Open Question #1).
   - **Hidden Honeypot (`HoneypotField`)** & **Consent Line (`ConsentNotice`):**
     - *"Your details are used only to review this feedback and follow up if needed."*
   - **Submit Button (`btn-primary`, `min-h-12`):**
     - Label: `"Submit feedback"` (`"Submitting..."` + disabled + `aria-busy="true"` while awaiting `/api/submit`).
4. **Pending / Error / Retry:**
   - Uses one persistent `submissionId` per attempt (reused across retries; rotated only on `"Submit another response"`).
   - Waits for HTTP `200` confirmation from `/api/submit` before showing success. On error, retains selected stars, phone, batch code, topic, and details for immediate retry.
5. **Success Screen (only after Sheet save confirmation):**
   - Form hides; card displays `alert-success`:
     - Title: *"Feedback recorded"*
     - Message: *"Thank you. Your submission is logged under reference `FB-XXXXXX`."* (plus note that the team will follow up on their mobile number when 1–3 stars were submitted).
   - Secondary reset button (`btn-secondary`, `"Submit another response"`) resets all fields, clears rating to `0`, and generates a new `submissionId`.

---

## 4. Owner Flow

1. **One-time Apps Script update (already-deployed Web App URL stays unchanged):**
   - After Step 4 updates `scripts/apps-script/Code.gs`, copy the updated contents into the **ZENVIA FORM HANDLER** Apps Script project, click **Save**, then **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**.
   - Existing `APPS_SCRIPT_URL`, `APPS_SCRIPT_SECRET`, and `OWNER_EMAIL` (`zenviadrinkingwater@gmail.com`) in Script Properties and Vercel **Preview & Production** continue working with no env var changes.
2. **Receiving feedback & complaints:**
   - Every submission writes a row to the **`Feedback`** tab (auto-created with frozen bold headers on first submission) with `Status = New`, `ReferenceID = FB-XXXXXX`, `Rating`, `FollowUpRequired` (`Yes` for 1–3 stars, `No` for 4–5), `Phone`, `BatchCode`, `Topic`, and `Details`.
   - Owner receives an email alert at `zenviadrinkingwater@gmail.com` with an urgent tag on 1–3 star complaints (e.g. `[ZENVIA Complaint - 2★] FB-XXXXXX`) or standard tag on 4–5 star ratings (`[ZENVIA Feedback - 5★] FB-XXXXXX`).

---

## 5. Files to Change

| File | Planned Change |
| :--- | :--- |
| `src/types/forms.ts` | Add `FeedbackTopic`, `FeedbackFormValues`, `FeedbackPayload`, and `FeedbackSummary` types. |
| `src/utils/validationCommon.ts` | Extract `normalizeIndianMobile`, `normalizeBatchCodeInput`, and `sanitizeSpreadsheetCell` from `bulkOrderValidation.ts` so both bulk-order and feedback validation reuse one implementation. |
| `src/utils/bulkOrderValidation.ts` | Re-export / import shared helpers from `validationCommon.ts` (zero behavior change). |
| `src/utils/feedbackValidation.ts` | Pure validation helpers for feedback (`FEEDBACK_TOPIC_OPTIONS`, `validateFeedbackInput`, rating range `1–5`, conditional `1–3` star mobile + batch code validation). |
| `src/components/feedback/FeedbackSection.tsx` | Full dark-theme `#feedback` section using `FormPrimitives.tsx`, 5-star `radiogroup`, conditional 1–3 star fields, retry/dedup `submissionId`, and Sheet-confirmed success screen (`FB-XXXXXX`). |
| `src/App.tsx` | Replace the `#feedback` placeholder section with `<FeedbackSection />`. |
| `src/styles/index.css` | Add `.feedback-section`, `.star-rating-row`, `.star-btn`, `.star-btn.is-active` (including `font-variation-settings: 'FILL' 1`), `.star-btn.is-error`, and `.rating-caption` styles (`48×48px` tap targets at `360px`). |
| `api/submit.ts` | Register `'feedback'` inside `FORM_HANDLERS` (server validation, honeypot check, formula-injection sanitization, `FB-XXXXXX` reference ID generation, forwarding to Apps Script `sheetTab: 'Feedback'`). |
| `scripts/apps-script/Code.gs` | Enable `'feedback': 'Feedback'` in `ALLOWED_TABS`, add `FEEDBACK_HEADERS` + `ensureSheetWithHeaders`, `SubmissionID` deduplication across `Feedback` tab, `Status = 'New'`, and `sendFeedbackEmail()`. |
| `docs/setup-sheet.md` | Add a short note explaining `Feedback` tab auto-creation and how to publish a **New version** in Apps Script when updating `Code.gs`. |
| `docs/PROJECT_CONTEXT.md` | Update Section 2 folder tree and Section 7 Progress Log upon implementation. |

---

## 6. Data Fields

### A. Client & `POST /api/submit` Request Payload (`formType: "feedback"`)

| Field | Input Control | Required | Validation Rules (Client + Server) |
| :--- | :--- | :--- | :--- |
| `formType` | Constant | Yes | Must equal `'feedback'`. |
| `submissionId` | Client UUID | Yes | Non-empty idempotency key (`16`–`64` URL-safe chars), reused across retries. |
| `rating` | 1–5 Star `radiogroup` | Yes | Integer `1`–`5`. |
| `phone` | `<input type="tel">` | Conditional | **Required when `rating <= 3`**: valid 10-digit Indian mobile (`^[6-9]\d{9}$`). Ignored/empty (`""`) when `rating >= 4`. |
| `batchCode` | `<input type="text">` | Conditional | **Required when `rating <= 3`**: trimmed, collapsed whitespace, uppercased, `2`–`32` alphanumeric/hyphen chars (`/^[A-Z0-9-]{2,32}$/`). Ignored/empty (`""`) when `rating >= 4`. |
| `topic` | `<select>` | Yes | Must be one of: `'general'`, `'seal'`, `'bottle'`, `'taste'`, `'retail'`. |
| `details` | `<textarea rows={3}>` | Conditional* | Trimmed `0`–`1000` chars (*proposed required `>= 5` chars when `rating <= 3`, optional when `rating >= 4` — see Open Questions). |
| `website` | Hidden `<input>` (honeypot) | No | Must remain empty `""`. |

### B. `Feedback` Google Sheet Columns (Row 1 Headers)

| Column | Header | Source / Value |
| :--- | :--- | :--- |
| A | `Timestamp` | IST timestamp string |
| B | `ReferenceID` | Server-generated `FB-XXXXXX` |
| C | `SubmissionID` | Client idempotency key (reused on retries) |
| D | `Status` | Always `"New"` on insert |
| E | `Rating` | Integer `1`–`5` |
| F | `FollowUpRequired` | `"Yes"` (`rating <= 3`) or `"No"` (`rating >= 4`) |
| G | `Phone` | 10-digit Indian mobile (or `""` for 4–5 stars) |
| H | `BatchCode` | Formula-safe normalized batch code (or `""` for 4–5 stars) |
| I | `Topic` | `general` / `seal` / `bottle` / `taste` / `retail` |
| J | `Details` | Formula-safe `details` (or `""`) |

*(Note: `SubmissionID` deduplication and formula-injection sanitization work identically to `BulkOrders`.)*

---

## 7. Task Checklist

- [x] Confirm open questions in Section 9 (or accept proposed defaults).
- [x] Create `src/utils/validationCommon.ts` and refactor `src/utils/bulkOrderValidation.ts` to share `normalizeIndianMobile` and `sanitizeSpreadsheetCell` cleanly.
- [x] Extend `src/types/forms.ts` and create `src/utils/feedbackValidation.ts`.
- [x] Implement `src/components/feedback/FeedbackSection.tsx` (5-star `radiogroup`, conditional 1–3 star Mobile + Batch code fields, topic select, details textarea, consent line, honeypot, `submissionId` retry safety, Sheet-confirmed `FB-XXXXXX` success view).
- [x] Mount `<FeedbackSection />` in `src/App.tsx` at `#feedback` and add dark-theme star-rating CSS in `src/styles/index.css`.
- [x] Add `'feedback'` handler to `api/submit.ts` (`FORM_HANDLERS`) and `'feedback': 'Feedback'` support + `sendFeedbackEmail()` to `scripts/apps-script/Code.gs`.
- [x] Update `docs/setup-sheet.md` (New version Apps Script deploy note for `Feedback` tab).
- [x] Run `npx tsc --noEmit -p tsconfig.api.json`, `npm run build`, and Node API/validation/Apps Script unit tests. *(360×640 browser screenshot check and live Apps Script New version deployment + Vercel Preview E2E test remain pending manual verification.)*
- [x] Update `docs/PROJECT_CONTEXT.md` (Section 2 & Section 7 Progress Log).

---

## 8. Manual Tests

1. **Mobile Layout & Tap Targets (`360×640` & `390×844`):**
   - `#feedback` appears below `#order`; tapping hero **Feedback** scrolls cleanly to `#feedback`.
   - All 5 star buttons fit in one row at `360px` width with `>= 48×48px` tap targets, clear active/inactive contrast, and zero horizontal overflow (`scrollWidth <= innerWidth`).
2. **Positive Rating Flow (`4` or `5` Stars):**
   - Selecting `4` or `5` stars keeps **Mobile number** and **Batch code** hidden.
   - Leaving `Details` empty and submitting succeeds → `Feedback` Sheet tab gets row with `Status = New`, `FollowUpRequired = No`, `FB-XXXXXX`, and owner receives `[ZENVIA Feedback - 5★]` email.
3. **Complaint / Issue Flow (`1`, `2`, or `3` Stars):**
   - Selecting `1`, `2`, or `3` stars reveals **Mobile number** and **Batch code** fields.
   - Submitting without valid 10-digit mobile or batch code shows `alert-error` (`Contact and batch required`) + red field borders while keeping stars, topic, and typed text intact.
   - Submitting with valid mobile and batch code (e.g. `zv2601`) succeeds → `Feedback` Sheet tab gets row with `Status = New`, `FollowUpRequired = Yes`, normalized batch code (`ZV2601`), `FB-XXXXXX`, and owner receives `[ZENVIA Complaint - ...★]` email.
   - Note: Switching from `2` stars back to `5` stars hides the issue fields and does not send phone/batch if cleared/hidden.
4. **Security & Deduplication:**
   - Honeypot non-empty rejects (`400`) without writing to Sheet.
   - Formula characters (`=1+1`, `+cmd`, `-1`, `@SUM`) in `details` or `batchCode` store safely as plain text (`'`).
   - Retrying with identical `submissionId` returns original `FB-XXXXXX` without adding a duplicate row or duplicate email.
5. **Build Check:**
   - `npx tsc --noEmit -p tsconfig.api.json` and `npm run build` pass with zero errors.

---

## 9. Open Questions

All 3 proposed defaults have been **accepted by the owner**:

1. **Details field requirement for `1–3` stars — Accepted:** Keep **Details** optional for `4–5` stars (`"Details (optional)"` / optional for positive rating), and **require at least 5 characters for `1–3` stars** so complaints include actionable context.
2. **WhatsApp button on Feedback success screen — Accepted:** Keep Stitch's clean success screen (**"Feedback recorded"** + `FB-XXXXXX` + **"Submit another response"**) without a WhatsApp button, since complaints already require a mobile number and trigger an immediate owner email.
3. **Complaint batch code validation — Accepted:** Accept any clean alphanumeric/hyphen batch code (`2–32` chars, e.g. `ZV2601` or `BN-12`, normalized via whitespace removal + uppercase) **without** requiring it to exist in `src/data/reports.json` yet.
