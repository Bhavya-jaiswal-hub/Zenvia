# ZENVIA — Design System & Screen Specification

> Derived directly from the Google Stitch project **"ZENVIA QR Water Experience"** (`projects/5427463970751455190`), including **`ZENVIA — Design System`** (`assets/canvas_node_node_8181669772269708854`) and its 4 mobile screens (`390px` design frame; implemented mobile-first at `360px`+).

---

## 1. Screen Map by Section

| Section / Area | Primary Stitch Screen (`ID`) | State Screens (`ID`) | Notes |
| :--- | :--- | :--- | :--- |
| **Design Tokens & Base Components** | `ZENVIA — Design System` (`node_8181669772269708854`) | — | Canonical palette, typography, spacing, radii, motion, and component variants |
| **Top Sticky Header** | `ZENVIA — 1L Bottle QR Website` (`node_2841962152286852785`) | Same sticky header pattern across Empty/Error/Success | Brand badge + `ZENVIA` + `1 Litre` |
| **1. Hero (with 3 Buttons)** | `ZENVIA — 1L Bottle QR Website` (`node_2841962152286852785`) *(overridden)* | — | **Hero visual override:** Deep blue radial studio stage (`#123454` → `#0a1d35` → `#071222` → `#040a14`) with `MountainBackdrop`, frosted `ZENVIA` wordmark, dark studio lighting/glow/bloom/floor, and white `<h1>`; resting bottle fills ~85% of the `h-72` slot and zooms out only while the cap lifts. Below it: **Order** (`#order`), **Feedback** (`#feedback`), **Quality report** (`#quality-report`). Page below the hero stays light (`#F8F9FE`). |
| **2. Quality Report** | `ZENVIA — 1L Bottle QR Website` (`node_2841962152286852785`) | `ZENVIA — Empty States` (`node_4437525087487533986`)<br>`ZENVIA — Error States` (`node_5324513880440489989`)<br>`ZENVIA — Success States` (`node_8893744283499046995`) | Batch search input (`qr_code_scanner`), `Search batch` button, info/error/success alerts, and 2-column batch details `<dl>` |
| **3. Bulk Order** | `ZENVIA — 1L Bottle QR Website` (`node_2841962152286852785`) | `ZENVIA — Empty States` (`node_4437525087487533986`)<br>`ZENVIA — Error States` (`node_5324513880440489989`)<br>`ZENVIA — Success States` (`node_8893744283499046995`) | Enquiry card (`12 × 1L` cases, min 5), event type select, date picker, delivery city |
| **4. Feedback & Complaints** | `ZENVIA — 1L Bottle QR Website` (`node_2841962152286852785`) | `ZENVIA — Empty States` (`node_4437525087487533986`)<br>`ZENVIA — Error States` (`node_5324513880440489989`)<br>`ZENVIA — Success States` (`node_8893744283499046995`) | 1–5 star rating buttons; conditional Mobile number + Batch code fields revealed on 1–3 stars; topic select & details textarea |
| **5. Distributor Enquiry** | `ZENVIA — 1L Bottle QR Website` (`node_2841962152286852785`) | `ZENVIA — Empty States` (`node_4437525087487533986`)<br>`ZENVIA — Error States` (`node_5324513880440489989`)<br>`ZENVIA — Success States` (`node_8893744283499046995`) | Firm/agency name, mobile number, city/district, estimated monthly volume select |
| **6. Footer** | `ZENVIA — 1L Bottle QR Website` (`node_2841962152286852785`) | — | Business details, call/email/WhatsApp/Instagram links, FSSAI line, recycling line, privacy policy link (driven solely by `src/config/business.ts`; empty fields hidden) |

---

## 2. Colors

Visual direction: sunlit, high-contrast **Mineral Minimalism** with **Tactile Clarity** for bright outdoor daylight readability on mobile.

### Semantic Status Tokens

| Token | Hex | On-Color / Container |
| :--- | :--- | :--- |
| `success` | `#146C2E` | `on-success`: `#FFFFFF` |
| `success-container` | `#D3F2D8` | `on-success-container`: `#0B461B` |
| `warning` | `#885208` | `on-warning`: `#FFFFFF` |
| `warning-container` | `#FFEEE0` | `on-warning-container`: `#492900` |

### Light Theme Palette (Primary Mobile Experience)

| Token | Hex | Usage |
| :--- | :--- | :--- |
| `light-primary` | `#004468` | Primary buttons, active stars, icons, links |
| `light-on-primary` | `#FFFFFF` | Text/icons on primary buttons |
| `light-primary-container` | `#0A5C8A` | Primary button hover state (`on`: `#FFFFFF`) |
| `light-secondary` | `#4B6174` | Secondary accents (`on`: `#FFFFFF`) |
| `light-secondary-container` | `#CBE2FA` | Secondary container token (hero overridden to deep blue `#123454`/`#071222`) |
| `light-tertiary` | `#5F3700` | Tertiary accent (`on`: `#FFFFFF`, container: `#7F4B00`) |
| `light-error` | `#BA1A1A` | Error borders, icons, inline alert text (`on`: `#FFFFFF`) |
| `light-error-container` | `#FFDAD6` | Error alert background (`on`: `#410002`) |
| `light-background` / `light-surface` | `#F8F9FE` | Page canvas background (`on`: `#191C1F`) |
| `light-surface-container-lowest` | `#FFFFFF` | Cards, sticky header, inputs, secondary buttons |
| `light-surface-container-low` | `#F2F3F8` | Info alerts, `<dl>` batch summary box, footer, star buttons |
| `light-surface-container` | `#ECEEF2` | Surface container tier |
| `light-surface-container-high` | `#E7E8EC` | Surface container high tier |
| `light-surface-container-highest` | `#E1E2E7` | Disabled button fill |
| `light-surface-dim` / `light-surface-bright` | `#D8DADE` / `#FFFFFF` | Dim / bright surface tokens |
| `light-surface-variant` | `#DDE3EC` | Variant container (`on`: `#41474F`) |
| `light-outline` | `#717880` | Input borders, secondary button borders |
| `light-outline-variant` | `#C0C7D0` | Card borders, section dividers, info alert borders |
| `light-inverse-surface` / `on` / `primary` | `#2E3134` / `#EFF1F5` / `#91CCFF` | Inverse surface tokens |

### Dark Theme Palette (Defined in Stitch Design System)

| Token | Hex |
| :--- | :--- |
| `dark-primary` / `on` | `#91CCFF` / `#003351` (container: `#0A5C8A` / `#FFFFFF`) |
| `dark-secondary` / `on` | `#B2C9E0` / `#1C3244` (container: `#33495C` / `#E7F2FF`) |
| `dark-tertiary` / `on` | `#FFB86B` / `#492900` (container: `#7F4B00` / `#FFEEE0`) |
| `dark-error` / `on` | `#FFB4AB` / `#690005` (container: `#93000A` / `#FFDAD6`) |
| `dark-background` / `dark-surface` | `#111417` (`on`: `#E1E2E7`) |
| `dark-surface-container-lowest` / `low` / `default` / `high` / `highest` | `#0B0E11` / `#191C1F` / `#1D2023` / `#272A2E` / `#323538` |
| `dark-surface-bright` / `dim` / `variant` | `#37393D` / `#111417` / `#41474F` (`on-variant`: `#C0C7D0`) |
| `dark-outline` / `outline-variant` | `#8B919A` / `#41474F` |
| `dark-inverse-surface` / `on` / `primary` | `#E1E2E7` / `#2E3134` / `#196392` |

---

## 3. Fonts & Typography

| Role | Font Family | Weights Loaded |
| :--- | :--- | :--- |
| `display`, `headline` | `Alegreya` | `700` |
| `title`, `body`, `label` | `Lato` | `400`, `700` |
| `mono` | `Spline Sans Mono` | `500` (batch codes, licence IDs, lab values) |
| Icons | `Material Symbols Outlined` | Variable `wght 100..700`, `FILL 0..1` |

| Token | Font | Size | Weight | Line Height | Letter Spacing | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `display-lg` | Alegreya | `40px` | `700` | `46px` | `-0.5px` | Large display headline |
| `display-lg-mobile` | Alegreya | `32px` | `700` | `38px` | `-0.25px` | Mobile hero `<h1>` |
| `headline-lg` | Alegreya | `28px` | `700` | `34px` | `-0.25px` | Section `<h2>` headings |
| `headline-md` | Alegreya | `22px` | `700` | `28px` | `0px` | Footer brand wordmark |
| `title-lg` | Lato | `18px` | `700` | `24px` | `0px` | Top bar wordmark, elevated card titles |
| `title-md` | Lato | `16px` | `700` | `22px` | `0.1px` | Alert titles |
| `body-lg` | Lato | `16px` | `400` | `24px` | `0.15px` | Input, select & textarea text |
| `body-md` | Lato | `14px` | `400` | `21px` | `0.15px` | Section subtitles, hints, alert bodies, footer text |
| `label-lg` | Lato | `15px` | `700` | `20px` | `0.2px` | Primary & secondary button labels |
| `label-md` | Lato | `13px` | `700` | `18px` | `0.2px` | Form field labels, footer link buttons |
| `label-sm` | Lato | `12px` | `700` | `16px` | `0.3px` | Header sublabel, `<dt>` metadata keys |
| `mono-md` | Spline Sans Mono | `14px` | `500` | `20px` | `0.25px` | Batch code input & result (`tabular-nums`) |
| `mono-sm` | Spline Sans Mono | `12px` | `500` | `16px` | `0.25px` | Packed date, FSSAI licence, lab parameter line |

---

## 4. Layout, Spacing, Radii & Motion

- **Viewport & Grid:** Mobile-first single-column fluid layout (`max-w-md mx-auto`), designed at `360px`–`390px` width.
- **Tap Targets:** Minimum `48px` (`min-h-12`, `w-12 h-12`) height on all buttons, links, inputs, selects, and star rating tiles.
- **Elevation:** Flat tonal surfaces (`#F8F9FE` → `#FFFFFF` → `#F2F3F8`) separated by `1px` `outline-variant` (`#C0C7D0`) borders — no heavy drop shadows.

### Spacing Tokens

| Token | Value | Usage |
| :--- | :--- | :--- |
| `gutter-xs` | `4px` | Label-to-input gap, `<dt>`/`<dd>` gap, footer link stack gap |
| `gutter-sm` | `8px` | Button grid gap, alert icon-to-text gap, header brand gap |
| `gutter-md` | `16px` | Card internal padding, form field stack gap, section header-to-card gap |
| `gutter-lg` | `24px` | Hero bottom padding, footer vertical padding |
| `gutter-xl` | `32px` | Extra-large spacing |
| `section` | `40px` | Vertical gap between main page sections (`gap-section`) |
| `page-margin` | `16px` | Horizontal page padding (`px-page-margin`) |

### Border Radius Tokens

| Token | Value | Usage |
| :--- | :--- | :--- |
| `sm` | `6px` | Compact elements |
| `DEFAULT` | `10px` | Default radius |
| `md` | `12px` | Buttons, inputs, alerts, star rating tiles |
| `lg` | `16px` | Section cards (`card-elevated`) |
| `xl` | `24px` | 3D bottle showcase area |
| `full` | `9999px` | Brand water-drop circular badge |

### Motion Tokens

- `state-change`: `120ms` `ease-out` (button press `active:scale-95`, star selection, focus/hover transitions).
- `surface-enter`: `220ms` `cubic-bezier(0.2, 0, 0, 1)` (status banner entry).
- `surface-exit`: `150ms` `cubic-bezier(0.3, 0, 1, 1)`.
- Honors `prefers-reduced-motion`.

---

## 5. Components

1. **Sticky Header (`<header>`)**: `sticky top-0 z-30`, `bg-light-surface-container-lowest`, bottom border `light-outline-variant`, `32×32` circular `light-primary` water-drop icon (`water_drop`), `ZENVIA` (`title-lg`) + `1 Litre` (`label-sm`).
2. **Hero Stage & 3 Action Buttons (`#top`)** *(Overridden from Stitch light gradient)*:
   - Deep blue studio background (`radial-gradient(ellipse 82% 68% at 50% 44%, #123454 0%, #0a1d35 45%, #071222 82%, #040a14 100%)`), restoring the `main` branch lighting, radial glow, bloom, caustics floor, `MountainBackdrop`, and frosted `ZENVIA` wordmark inside the hero only (while the sticky header and sections below the hero remain light `#F8F9FE`).
   - Centered white `<h1>` (`#FFFFFF`, `display-lg-mobile`).
   - **3D Bottle Slot (`h-72`, full-bleed inside hero):** Existing 3D bottle `<Canvas>` with resting bottle filling ~85% of slot height (zooming out only while cap lifts/splashes, then zooming back) and one small corner `Skip` / `Replay` button.
   - **Quick Actions Grid:** 1 full-width primary CTA (`button-with-icon`: `shopping_bag` + **Order** → `#order`), plus a 2-column row (`grid-cols-2`) of secondary buttons (`button-secondary`: `star` + **Feedback** → `#feedback`, `science` + **Quality report** → `#quality-report`).
3. **Cards (`card-elevated`, `card-action`, `card-interactive`)**:
   - `bg-light-surface-container-lowest`, `border border-light-outline-variant`, `rounded-lg` (`16px`), `p-gutter-md` (`16px`), `gap-gutter-md` (`16px`).
4. **Buttons**:
   - `button-primary` / `button-with-icon`: `min-h-12 px-6 py-3 rounded-md bg-light-primary text-light-on-primary`, hover `bg-light-primary-container`.
   - `button-primary-disabled`: `bg-light-surface-container-highest text-light-on-surface-variant opacity-60 cursor-not-allowed`.
   - `button-secondary`: `min-h-12 px-2.5/5 py-3 rounded-md bg-light-surface-container-lowest text-light-primary border border-light-outline` (or `outline-variant` for reset buttons).
   - `button-icon`: `w-12 h-12 rounded-full bg-light-surface-container-lowest border border-light-outline-variant`.
5. **Inputs, Selects & Textarea**:
   - `input-field-text`: `min-h-12 px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline`, focus ring `2px light-primary`.
   - `input-field-icon`: Left icon (`qr_code_scanner`) at `left-3.5`, `pl-11`, `font-mono text-mono-md`.
   - `input-field-text-error`: `border-2 border-light-error`, `aria-invalid="true"`, inline `role="alert"` helper text in `text-light-error`.
   - Native `<select>` (48px min height) and `<textarea rows="3">`.
6. **Star Rating Selector (`role="radiogroup"`)**:
   - 5 square `w-12 h-12 rounded-md` buttons (`1`–`5` stars) with `gap-gutter-xs` and caption (`#rating-caption`).
   - Inactive: `bg-light-surface-container-low border-light-outline-variant text-light-on-surface-variant`, icon `FILL 0`.
   - Active (`<= selectedRating`): `bg-light-primary border-light-primary text-light-on-primary`, icon `FILL 1`.
   - Conditional reveal: selecting `1–3` stars unhides `#feedback-issue-fields` (`Mobile number` + `Batch code`).
7. **Alerts (`role="status"` / `role="alert"`)**:
   - `alert-info`: `bg-light-surface-container-low border-light-outline-variant`, icon `info` (`text-light-primary`).
   - `alert-error`: `bg-light-error-container border-light-error text-light-on-error-container`, icon `error` (`text-light-error`).
   - `alert-success`: `bg-success-container border-success text-on-success-container`, icon `check_circle` (`text-success`).
8. **Footer (`<footer>`)**:
   - `bg-light-surface-container-low border-t border-light-outline-variant px-page-margin py-gutter-lg`.
   - Brand name + marketing/packaging address, stacked `min-h-12` contact pills (Call, Email, 2-column WhatsApp + Instagram), top-bordered legal/recycling block (`FSSAI Lic. No.`, recycling note, `Privacy policy` link).

---

## 6. Interactive States (From Empty / Error / Success Screens)

| Section | Empty / Default State | Error State | Success State |
| :--- | :--- | :--- | :--- |
| **Quality Report** | Empty `Batch code` input + `alert-info` (*"No batch selected yet — Enter the batch code printed on your bottle neck to view its quality report."*) | Input gets `border-2 border-light-error`, `aria-invalid="true"`, red icon + `alert-error` (*"Batch code not found — Check the characters printed near the cap and try again."*) | `alert-success` (*"Batch record located"*) + 2-column `<dl>` showing `Batch Code`, `Net Quantity` (`1 Litre`), `Packed Date`, `Best Before`, `Licence`, `Lab Parameters` (hidden/omitted if unconfigured) |
| **Bulk Order** | Blank inputs (`Full name or business`, `Phone / WhatsApp number`, `Cases (12 × 1L)` min 5, `Event type`, `Date needed`, `Delivery city`) + primary submit button | `alert-error` (*"Check required order details"*) + invalid field(s) highlighted with `border-2 border-light-error` & inline error message | Form hides; `alert-success` (*"Bulk order enquiry received"* + reference ID) + secondary reset button (*"Place another bulk order"*) |
| **Feedback & Complaints** | Unselected 5-star row (*"Tap a star to rate"*), `Topic or complaint type`, optional `Details`, submit button; issue fields hidden | `alert-error` (*"Rating required"* or *"Contact and batch required"* for 1–3 stars) + red border on missing `Mobile number` / `Batch code` | Form hides; `alert-success` (*"Feedback recorded"* + reference ID) + secondary reset button (*"Submit another response"*) |
| **Distributor Enquiry** | Blank inputs (`Firm or agency name`, `Mobile number`, `City / District`, `Estimated monthly volume`) + submit button | `alert-error` (*"Missing business contact details — Enter your firm name, city, and a valid 10-digit mobile number."*) | Form hides; `alert-success` (*"Enquiry submitted"* + reference ID) + secondary reset button (*"Send another enquiry"*) |

---

## 7. Compliance Alignment with `docs/PROJECT_CONTEXT.md`

When implementing from this spec, `docs/PROJECT_CONTEXT.md` rules take precedence over Stitch sample copy:
- **No invented business data:** Stitch's footer/order sample includes Agra address/phone/email text (`Kalindi Vihar, Agra-6, 282006, Uttar Pradesh, India`, `+91 6395687548`, `zenviadrinkingwater@gmail.com`, `"Agra dispatch desk"`). All business fields must read strictly from `src/config/business.ts` and remain hidden if empty/unconfirmed.
- **No invented licence/lab values:** Fields like `[FSSAI number]`, `[Packed date]`, and `[Lab value]` must never show dummy values; render only verified config/batch values or hide empty rows.
- **Word choice:** Stitch hero heading currently says `"Pure drinking water"` — verify final wording with the owner against the prohibited-claims rule.
