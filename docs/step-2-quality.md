# Step 2: Quality Report, Batch Search & Build Validation

> Follows [docs/PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) (Section 6 Step File Format), [DESIGN.md](../DESIGN.md), and Stitch screens `ZENVIA — 1L Bottle QR Website` (`node_2841962152286852785`), `ZENVIA — Empty States` (`node_4437525087487533986`), `ZENVIA — Error States` (`node_5324513880440489989`), and `ZENVIA — Success States` (`node_8893744283499046995`).

---

## 1. Goal

Replace the Step 1 `#quality-report` placeholder with the full dark-theme Quality Report section (`id="quality-report"`), combining:
- Verified business compliance metadata from `src/config/business.ts` (FSSAI licence number and owner-supplied purification process steps, each hidden when empty).
- A **Latest report** card and **Batch code search** backed by `src/data/reports.json` and PDF files under `public/reports/`.
- Case- and whitespace-insensitive batch matching, a friendly empty state when `src/data/reports.json` starts empty (`[]`, no sample values in production), and a clear not-found error state with a contact button.
- A **build-time validation check** that fails `npm run build` (`vite build`) if any report entry in `src/data/reports.json` has a missing/empty field or references a missing PDF file.
- A simple owner guide at `docs/add-report.md`.

---

## 2. Current State

- **Placeholder Section (`src/App.tsx#L168-L180`):**
  - Renders `<section id="quality-report" aria-labelledby="quality-heading" className="placeholder-section">` with `<h2>Quality report</h2>` and a single `.card-elevated` stub paragraph.
  - Hero secondary button `Quality report` (`src/App.tsx#L156-L162`) already links to `#quality-report`.
- **Styling (`src/styles/index.css`):**
  - Defines `DESIGN.md` dark-theme CSS variables (`--color-surface: #041524`, `--color-primary: #22D3EE`, `--color-surface-container: #0B253C`, `--color-surface-container-low: #081E32`, `--color-surface-container-lowest: #020D18`, `--color-outline: #4B83B0`, `--color-outline-variant: #1E4C73`, `--color-error: #FFB3B0`, `--color-error-container: #5C1016`, `--color-success: #4ADE80`, `--color-success-container: #0D3B26`, `--shadow-card-glow`), typography tokens (`Alegreya`, `Lato`, `Spline Sans Mono`, `Material Symbols Outlined`), and `.card-elevated`.
  - Does not yet include styles for form inputs (`input-field-icon`, error state), info/error/success alerts, `<dl>` batch summary grid, parameter rows, purification step list, or latest report card.
- **Data, Config & Build (`src/`, `public/`, `vite.config.ts`, `package.json`):**
  - `src/config/business.ts` does not exist yet.
  - `src/data/reports.json` and `public/reports/` do not exist yet.
  - `package.json` runs `"build": "tsc -b && vite build"`; `vite.config.ts` has no report/PDF validation hook.

---

## 3. User Flow

1. User taps **Quality report** in the `#top` hero or scrolls to `#quality-report`.
2. **Compliance & Process Header (Conditional from `src/config/business.ts`):**
   - Section header displays `<h2>Quality report</h2>` and subtitle (*"Search the batch code printed near the bottle cap to view lab test and compliance records."*).
   - **FSSAI licence number:** Shown in `Spline Sans Mono` (`mono-sm`) only if `BUSINESS_CONFIG.fssaiLicenceNumber` is non-empty; completely hidden when empty.
   - **Purification process steps:** Shown as a numbered dark-theme list inside a sub-card (`bg-dark-surface-container-low`, `border-dark-outline-variant`) only if `BUSINESS_CONFIG.purificationSteps` contains at least one non-empty step; completely hidden when empty.
3. **Batch Search Card (`card-elevated` with `.card-glow`):**
   - Renders Stitch `input-field-icon` (`qr_code_scanner` icon, `Spline Sans Mono` `mono-md`, `min-h-12`, label `"Batch code"`, hint `"Printed near the bottle cap or neck"`) and full-width `button-primary` (`search` icon + `"Search batch"`).
   - **State 1 — Empty Data (`src/data/reports.json` is `[]`, initial production state):**
     - Latest report card is hidden.
     - Displays a friendly `alert-info` state (*"No batch reports published yet — Quality reports will appear here as soon as batch test records are uploaded."*), with no sample/placeholder numbers.
     - If the user submits a batch code while `reports.json` is empty, displays a clear message (*"Batch reports are not published yet"*) along with the **Contact** button so the user can request a report directly.
   - **State 2 — Reports Available, No Search Yet (Empty Query):**
     - Displays Stitch `alert-info` (*"No batch selected yet — Enter the batch code printed on your bottle neck to view its quality report."*).
     - Below or within the section, displays the **Latest report** card summarizing the most recent entry in `src/data/reports.json` (selected by newest `testDate`, tie-broken by array order), showing batch codes, manufacturing date, test date, test type (`In-house` or `External lab`), lab name, parameter breakdown, and a `min-h-12` `"View PDF report"` link.
   - **State 3 — Search Match Found (Success):**
     - Search normalizes both user input and every code in `report.batches` by trimming, stripping/collapsing all whitespace, and comparing case-insensitively (`code.replace(/\s+/g, '').toUpperCase()`), so `" zv 2601 "` matches `"ZV2601"` and `"ZV 26 01"`.
     - Displays Stitch `alert-success` (`bg-success-container`, `border-success`, `check_circle` icon: *"Batch record located"*).
     - Displays the matched report card:
       - 2-column `<dl>` (`bg-dark-surface-container-low`, `border-dark-outline-variant`): `Batch Code` (all batch codes in the report or matched code + batch list), `Best Before` (`report.bestBefore`), `Manufacturing Date`, `Test Date`, `Test Type` (`In-house` / `External lab`), `Lab Name`, and `Licence` (`FSSAI: ...`, hidden if `fssaiLicenceNumber` is empty). Do not render `Net Quantity`.
       - **Lab parameters** list/table (`name`, `value`, `unit`, `permittedLimit`) formatted in mobile-friendly rows (`360px` safe, no horizontal clipping).
       - **PDF report button** (`min-h-12`, opens `pdfPath` under `/reports/...` in a new tab with `rel="noopener noreferrer"`).
   - **State 4 — Batch Not Found (Error):**
     - Input receives `border-2 border-dark-error`, `aria-invalid="true"`, and `text-dark-error` icon.
     - Displays Stitch `alert-error` (`bg-dark-error-container`, `border-dark-error`, `error` icon: *"Batch code not found — Check the characters printed near the cap and try again."*).
     - Displays a `min-h-12` **Contact** button below/inside the error feedback so the customer can reach the team directly (opening WhatsApp `https://wa.me/<digits>` when `BUSINESS_CONFIG.contact.whatsapp` is configured, or scrolling to `#feedback` if no WhatsApp number is configured).

---

## 4. Owner Flow

1. **Configure business details (`src/config/business.ts`):**
   - When ready, the owner fills in `fssaiLicenceNumber`, `purificationSteps` (e.g. `{ title, description }`), and contact details (`phone`, `whatsapp`, `email`). Empty values stay hidden automatically.
2. **Add a batch quality report (`docs/add-report.md`):**
   - Save the lab PDF in `public/reports/` using a clean lowercase filename (e.g. `2026-12-zv01.pdf`).
   - Add one JSON object to `src/data/reports.json` following the documented schema in `docs/add-report.md`.
   - Run `npm run build` (or push to deploy). The build-time validator automatically verifies every field and checks that every `pdfPath` exists in `public/reports/`. If anything is missing, the build fails immediately with the exact entry index and field/file error.

---

## 5. Files to Change

| File | Planned Change |
| :--- | :--- |
| `src/config/business.ts` | New single config file for verified business details (`fssaiLicenceNumber`, `purificationSteps`, and contact placeholders — all empty by default per `PROJECT_CONTEXT.md` Rules 2 & 4). |
| `src/data/reports.json` | New quality reports data file initialized as an empty array `[]` (no sample values in production). |
| `public/reports/.gitkeep` | Create `public/reports/` directory so owner PDFs live at `public/reports/<filename>.pdf` and serve at `/reports/<filename>.pdf`. |
| `src/types/quality.ts` | TypeScript interfaces for `QualityReport`, `QualityParameter`, `TestType`, and `PurificationStep`. |
| `src/utils/qualityReports.ts` | Pure helpers: `normalizeBatchCode()`, `findReportByBatch()`, `getLatestReport()`, and formatting helpers for dates/test type. |
| `src/components/quality/QualityReportSection.tsx` | Dark-theme `#quality-report` section implementing FSSAI display (hidden if empty), purification steps (hidden if empty), latest report card, batch search form, friendly empty state, not-found error state + contact button, and matched report + parameters + PDF link. |
| `src/App.tsx` | Replace the `#quality-report` placeholder section with `<QualityReportSection />`. |
| `src/styles/index.css` | Add Stitch dark-theme classes for `input-field-icon`, error input borders, `alert-info` / `alert-error` / `alert-success`, `<dl>` batch summary grid, lab parameters list, purification steps card, latest report card, and contact/PDF action buttons (360px responsive, `min-h-12` tap targets). |
| `scripts/validate-reports.mjs` | Node validation script that validates `src/data/reports.json` schema, required non-empty fields, and existence of every referenced PDF under `public/reports/`. |
| `vite.config.ts` & `package.json` | Hook report validation into `npm run build` (`prebuild` / build script) and Vite `buildStart` plugin so both `npm run build` and `vite build` fail if an entry has a missing field or missing PDF. |
| `docs/add-report.md` | Simple, step-by-step owner guide for adding PDFs to `public/reports/`, editing `src/data/reports.json`, and running `npm run build`. |
| `docs/PROJECT_CONTEXT.md` | Update Section 2 folder tree (adding `src/config/business.ts`, `src/data/reports.json`, `public/reports/`, `scripts/validate-reports.mjs`) and append Step 2 to the Progress Log. |

---

## 6. Data Fields

### `src/config/business.ts` (Empty Placeholders by Default)

```ts
export interface PurificationStep {
  title: string;
  description: string;
}

export interface BusinessConfig {
  fssaiLicenceNumber: string; // e.g. "" until owner confirms
  purificationSteps: PurificationStep[]; // [] until owner supplies steps
  contact: {
    phone: string;    // e.g. "" (digits/E.164 when confirmed)
    whatsapp: string; // e.g. "" (wa.me digits when confirmed)
    email: string;    // e.g. ""
  };
}
```

- **Visibility rule:** Any field or list whose trimmed value/length is empty is **not rendered** in `#quality-report`.
- **Copy rule:** Owner-supplied purification steps must comply with `PROJECT_CONTEXT.md` Rule 3 (no health claims; avoid words like *mineral*, *natural*, *spring*, *mountain source*).

### `src/data/reports.json` (`QualityReport[]`, starts as `[]`)

| Field | Type | Required / Validation Rule |
| :--- | :--- | :--- |
| `batches` | `string[]` | Non-empty array; every item must be a non-empty string (at least 1 non-whitespace character) |
| `manufacturingDate` | `string` | Non-empty `YYYY-MM-DD` date string (valid calendar date) |
| `bestBefore` | `string` | Non-empty string (e.g. `"6 months from pkg."` or `"YYYY-MM-DD"`) |
| `testDate` | `string` | Non-empty `YYYY-MM-DD` date string (valid calendar date) |
| `testType` | `'in-house' \| 'external lab'` | Must equal `'in-house'` or `'external lab'` |
| `labName` | `string` | Non-empty string |
| `parameters` | `QualityParameter[]` | Non-empty array; each item requires non-empty `name`, `value` (`string \| number`), `unit` (`string`, use `"-"` if dimensionless), and `permittedLimit` (`string`) |
| `pdfPath` | `string` | Non-empty string matching `/reports/<filename>.pdf` (no `..` traversal) whose target file exists at `public/reports/<filename>.pdf` |

### Build-Time Validation Failure Conditions (`scripts/validate-reports.mjs`)

- `src/data/reports.json` does not exist, contains invalid JSON, or is not a JSON array.
- Any entry is missing any of the 8 required keys (`batches`, `manufacturingDate`, `bestBefore`, `testDate`, `testType`, `labName`, `parameters`, `pdfPath`) or contains empty/wrong-type values.
- Any `parameters[i]` object is missing `name`, `value`, `unit`, or `permittedLimit`, or has an empty value.
- `testType` is not `'in-house'` or `'external lab'`.
- `pdfPath` does not start with `/reports/`, does not end with `.pdf`, or `public/reports/<filename>.pdf` is missing on disk.
- Empty array `[]` is **valid** and passes the build check.

---

## 7. Task Checklist

- [x] Resolve or confirm defaults for **Open questions** in `docs/step-2-quality.md`.
- [x] Create `src/config/business.ts` with empty placeholders for `fssaiLicenceNumber`, `purificationSteps`, and `contact` (commented instructions, zero invented data).
- [x] Create `src/types/quality.ts` and `src/utils/qualityReports.ts` (`normalizeBatchCode` ignoring case and extra spaces, `findReportByBatch`, `getLatestReport`).
- [x] Create `src/data/reports.json` initialized to `[]` and create `public/reports/.gitkeep`.
- [x] Implement `scripts/validate-reports.mjs` and wire it into `package.json` (`build`) and `vite.config.ts` (`buildStart` plugin) so any missing field or missing PDF fails the build.
- [x] Build `src/components/quality/QualityReportSection.tsx` matching `DESIGN.md` dark theme and Stitch states (`alert-info`, `alert-error` + contact button, `alert-success` + `<dl>` + parameter rows + PDF link, conditional FSSAI & purification steps, latest report card, friendly empty state).
- [x] Update `src/App.tsx` and `src/styles/index.css` to mount `<QualityReportSection />` at `#quality-report` with `>= 48px` tap targets and `360px` mobile layout.
- [x] Write `docs/add-report.md` with simple, non-technical steps for adding a PDF and updating `src/data/reports.json`.
- [x] Verify build validation with temporary test cases (missing field fails, missing PDF fails, valid entry + PDF passes, empty `[]` passes), then restore `src/data/reports.json` to `[]` and remove temporary test files before final `npm run build`.
- [x] Update `docs/PROJECT_CONTEXT.md` (Section 2 & Section 7 Progress Log).

---

## 8. Manual Tests

1. **Production Empty State (`reports.json = []`, `business.ts` empty):**
   - Load `#quality-report` at `360×640`: verify FSSAI licence line, purification steps block, and latest report card are all hidden.
   - Verify friendly `alert-info` empty state is shown with zero sample/fake numbers.
   - Submit a batch code in search: verify clear not-found/empty message and actionable contact button (`min-h-12`).
2. **Populated Temporary Test Data (local verification only, before restoring `[]`):**
   - Add 2 test reports + test PDFs in `public/reports/`, populate `fssaiLicenceNumber` and `purificationSteps` temporarily:
     - Verify FSSAI licence number and purification steps appear cleanly.
     - Verify **Latest report** card shows the entry with the newest `testDate`, all fields (`batches`, `manufacturingDate`, `testDate`, `testType`, `labName`), parameters (`name`, `value`, `unit`, `permittedLimit`), and working PDF link.
     - Search `"  zv   01 "` against batch `"ZV01"` (case & extra-space differences): verify `alert-success`, `<dl>`, parameters, and PDF link render.
     - Search `"UNKNOWN99"`: verify red input error border (`aria-invalid="true"`), `alert-error`, and **Contact** button.
3. **Build-Time Validation Failures & Recovery:**
   - Remove a required field (e.g. `labName` or `parameters[0].permittedLimit`) → run `npm run build` → verify build fails with a clear error naming the entry and missing field.
   - Reference a non-existent `/reports/missing.pdf` → run `npm run build` → verify build fails naming the missing PDF path.
   - Restore `src/data/reports.json` to `[]` and delete temporary test PDFs → run `npm run build` (`tsc -b && vite build`) → verify build passes with 0 errors.
4. **Mobile Layout & Accessibility (`360×640` & `390×844`):**
   - Confirm zero horizontal overflow (`scrollWidth <= innerWidth`), including parameter tables/rows and long PDF/batch labels.
   - Confirm all inputs, search button, PDF link, and contact button have `>= 48px` (`min-h-12`) tap targets and visible focus rings.

---

## 9. Open Questions

All open questions for Step 2 have been resolved by the owner:

1. **Stitch `<dl>` extra rows (`Best Before`, `Net Quantity`) vs `reports.json` schema:**
   - **Decision:** Add `bestBefore` (non-empty string) to the `reports.json` report schema and display `Best Before` in the report `<dl>`; do **not** show `Net Quantity`.
2. **Contact button destination while `src/config/business.ts` contact fields are empty:**
   - **Decision:** Open WhatsApp (`https://wa.me/<digits>`, `target="_blank" rel="noopener noreferrer"`) if `contact.whatsapp` is configured in `src/config/business.ts`; otherwise link to `#feedback`.
3. **Purification step placeholders in `src/config/business.ts`:**
   - **Decision:** Keep `purificationSteps: []` empty in `src/config/business.ts` (with commented placeholder template) and hidden in the UI until the owner supplies verified steps.
4. **PDF serving under Vercel SPA rewrite (`vercel.json`):**
   - **Decision:** Accepted proposed default — Vite copies `public/reports/*.pdf` to `dist/reports/*.pdf` for Vercel static serving before SPA fallback, and `/reports/*.pdf` headers/behavior are verified during preview/deploy.
