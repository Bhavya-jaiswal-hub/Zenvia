# ZENVIA — Design System & Screen Specification

> Derived directly from the updated Google Stitch project **"ZENVIA QR Water Experience"** (`projects/5427463970751455190`), including **`ZENVIA — Design System`** (`assets/canvas_node_node_8181669772269708854`) and its 4 dark-theme mobile screens (`390px` design frame; implemented mobile-first at `360px`+).

---

## 1. Screen Map by Section

| Section / Area | Primary Stitch Screen (`ID`) | State Screens (`ID`) | Notes |
| :--- | :--- | :--- | :--- |
| **Design Tokens & Base Components** | `ZENVIA — Design System` (`node_8181669772269708854`) | — | Canonical dark-theme palette, typography, spacing, radii, glow elevation, motion, and component variants |
| **Top Sticky Header** | `ZENVIA — Empty States` (`node_4437525087487533986`)<br>`ZENVIA — Error States` (`node_5324513880440489989`)<br>`ZENVIA — Success States` (`node_8893744283499046995`) | — | Sticky top bar (`bg-dark-surface` `#041524`, `border-b dark-outline-variant` `#1E4C73`), `/zenvia-badge.png` + `ZENVIA` + `1 Litre` |
| **1. Hero (with 3 Buttons)** | `ZENVIA — 1L Bottle QR Website` (`node_2841962152286852785`) | — | Full-width deep-navy hero (`#041524` / `#12314D`), white `<h1>` (`ZENVIA Packaged Drinking Water`), full-bleed 3D bottle `<Canvas>` (`MountainBackdrop`, glow, bloom, caustics floor, frosted `ZENVIA` wordmark, resting bottle ~89% of hero bottle slot, zooming out while cap lifts), corner `Skip` / `Replay` button, and **Order** (`#order`), **Feedback** (`#feedback`), **Quality report** (`#quality-report`). |
| **2. Quality Report** | `ZENVIA — 1L Bottle QR Website` (`node_2841962152286852785`) | `ZENVIA — Empty States` (`node_4437525087487533986`)<br>`ZENVIA — Error States` (`node_5324513880440489989`)<br>`ZENVIA — Success States` (`node_8893744283499046995`) | Batch search input (`qr_code_scanner`), `Search batch` button, info/error/success alerts, and 2-column batch details `<dl>` |
| **3. Bulk Order** | `ZENVIA — 1L Bottle QR Website` (`node_2841962152286852785`) | `ZENVIA — Empty States` (`node_4437525087487533986`)<br>`ZENVIA — Error States` (`node_5324513880440489989`)<br>`ZENVIA — Success States` (`node_8893744283499046995`) | Enquiry card (`12 × 1L` cases, min 5), event type select, date picker, delivery city |
| **4. Feedback & Complaints** | `ZENVIA — 1L Bottle QR Website` (`node_2841962152286852785`) | `ZENVIA — Empty States` (`node_4437525087487533986`)<br>`ZENVIA — Error States` (`node_5324513880440489989`)<br>`ZENVIA — Success States` (`node_8893744283499046995`) | 1–5 star rating buttons; conditional Mobile number + Batch code fields revealed on 1–3 stars; topic select & details textarea |
| **5. Distributor Enquiry** | `ZENVIA — 1L Bottle QR Website` (`node_2841962152286852785`) | `ZENVIA — Empty States` (`node_4437525087487533986`)<br>`ZENVIA — Error States` (`node_5324513880440489989`)<br>`ZENVIA — Success States` (`node_8893744283499046995`) | Firm/agency name, mobile number, city/district, estimated monthly volume select |
| **6. Footer** | `ZENVIA — 1L Bottle QR Website` (`node_2841962152286852785`) | — | Business details, call/email/WhatsApp/Instagram links, FSSAI line, recycling line, privacy policy link (driven solely by `src/config/business.ts`; empty fields hidden) |

---

## 2. Colors

Visual direction: deep-navy **Dark Theme** (`#041524`) with high-contrast luminous cyan accents (`#22D3EE`), deep ocean card surfaces (`#0B253C`), and subtle cyan glow (`0 0 24px rgba(34, 211, 238, 0.10)`).

### Semantic Status Tokens

| Token | Hex | On-Color / Container |
| :--- | :--- | :--- |
| `success` | `#4ADE80` | `on-success`: `#052E16` |
| `success-container` | `#0D3B26` | `on-success-container`: `#BBF7D0` |
| `warning` | `#FBBF24` | `on-warning`: `#451A03` |
| `warning-container` | `#452306` | `on-warning-container`: `#FEF3C7` |

### Dark Theme Palette (Primary Mobile Experience)

| Token | Hex | Usage |
| :--- | :--- | :--- |
| `dark-primary` | `#22D3EE` | Primary CTA buttons, active stars, alert/link accents |
| `dark-on-primary` | `#041524` | Text/icons on primary buttons and active stars |
| `dark-primary-container` | `#06B6D4` | Primary button hover state (`on`: `#041524`) |
| `dark-secondary` | `#9DCFDA` | Secondary accents (`on`: `#00363E`) |
| `dark-secondary-container` | `#0F2E47` | Secondary hero buttons (`on`: `#E0F4FF`) |
| `dark-tertiary` | `#FFD6A3` | Tertiary accent (`on`: `#462B00`, container: `#FFB13B`, `on-container`: `#6E4600`) |
| `dark-error` | `#FFB3B0` | Error borders, icons, inline alert text (`on`: `#670211`) |
| `dark-error-container` | `#5C1016` | Error alert background (`on`: `#FFDAD8`) |
| `dark-background` / `dark-surface` | `#041524` | Page canvas, sticky bar, hero base (`on`: `#FFFFFF`) |
| `dark-surface-dim` / `dark-surface-container-lowest` | `#020D18` | Text inputs, selects, textareas |
| `dark-surface-container-low` | `#081E32` | Info alerts, `<dl>` batch summary box, footer, star buttons, reset buttons |
| `dark-surface-container` | `#0B253C` | Section cards (`card-elevated` with `.card-glow`) |
| `dark-surface-container-high` | `#12314D` | Hero bottle backdrop highlight, secondary button hover |
| `dark-surface-container-highest` / `dark-surface-bright` | `#193E5E` | Highest surface tier / bright surface |
| `dark-on-surface` | `#FFFFFF` | Primary headings, body inputs, labels |
| `dark-surface-variant` | `#1E4C73` | Variant container |
| `dark-on-surface-variant` | `#B8CDE0` | Section subtitles, hints, metadata labels, placeholders |
| `dark-outline` | `#4B83B0` | Input borders, secondary button borders |
| `dark-outline-variant` | `#1E4C73` | Card borders, sticky bar bottom border, section dividers, info alert borders |
| `dark-inverse-surface` / `on` / `primary` | `#E1E2E7` / `#041524` / `#006877` | Inverse surface tokens |

### Light Theme Palette (Defined in Stitch Design System — Reference)

| Token | Hex |
| :--- | :--- |
| `light-primary` / `on` | `#004468` / `#FFFFFF` (container: `#0A5C8A` / `#FFFFFF`) |
| `light-secondary` / `on` | `#4B6174` / `#FFFFFF` (container: `#CBE2FA` / `#1C3244`) |
| `light-tertiary` / `on` | `#5F3700` / `#FFFFFF` (container: `#7F4B00` / `#FFFFFF`) |
| `light-error` / `on` | `#BA1A1A` / `#FFFFFF` (container: `#FFDAD6` / `#410002`) |
| `light-background` / `light-surface` | `#F8F9FE` (`on`: `#191C1F`) |
| `light-surface-container-lowest` / `low` / `default` / `high` / `highest` | `#FFFFFF` / `#F2F3F8` / `#ECEEF2` / `#E7E8EC` / `#E1E2E7` |
| `light-surface-bright` / `dim` / `variant` | `#FFFFFF` / `#D8DADE` / `#DDE3EC` (`on-variant`: `#41474F`) |
| `light-outline` / `outline-variant` | `#717880` / `#C0C7D0` |
| `light-inverse-surface` / `on` / `primary` | `#2E3134` / `#EFF1F5` / `#91CCFF` |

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
- **Elevation:** Deep-navy tonal surfaces (`#041524` → `#0B253C` → `#081E32` / `#020D18`) separated by `1px` `dark-outline-variant` (`#1E4C73`) borders and `.card-glow` (`0 0 24px rgba(34, 211, 238, 0.10)`).

### Spacing Tokens

| Token | Value | Usage |
| :--- | :--- | :--- |
| `gutter-xs` | `4px` | Label-to-input gap, `<dt>`/`<dd>` gap, footer link stack gap |
| `gutter-sm` | `8px` | Button grid gap, alert icon-to-text gap, header brand gap |
| `gutter-md` | `16px` | Card internal padding, form field stack gap, section header-to-card gap |
| `gutter-lg` | `24px` | Hero vertical padding, footer vertical padding |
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
| `full` | `9999px` | Circular brand badge & pill controls |

### Motion Tokens

- `state-change`: `120ms` `ease-out` (button press `active:scale-95`, star selection, focus/hover transitions).
- `surface-enter`: `220ms` `cubic-bezier(0.2, 0, 0, 1)` (status banner entry).
- `surface-exit`: `150ms` `cubic-bezier(0.3, 0, 1, 1)`.
- Honors `prefers-reduced-motion`.

---

## 5. Components

1. **Sticky Header (`<header>`)**: `sticky top-0 z-30`, `bg-dark-surface` (`#041524`), bottom border `dark-outline-variant` (`#1E4C73`), `/zenvia-badge.png` (`32×32` circular badge), `ZENVIA` (`title-lg`, `#FFFFFF`) + `1 Litre` (`label-sm`, `#B8CDE0`).
2. **Hero Stage & 3 Action Buttons (`#top`)**:
   - Continuous deep-navy surface (`#041524`) with radial deep-blue studio glow behind the bottle (`#123454` → `#0a1d35` → `#041524`).
   - Centered white `<h1>` (`display-lg-mobile`, `#FFFFFF`).
   - **Full-Width 3D Bottle Slot (`h-72`+):** Transparent `<Canvas>` with `MountainBackdrop`, radial glow, frosted `ZENVIA` wordmark, dark studio lighting/bloom/floor; resting bottle fills ~89% of slot height and zooms out only while the cap lifts, with one small corner `Skip` / `Replay` button.
   - **Quick Actions Grid (`px-page-margin`):** 1 full-width primary CTA (`bg-dark-primary` `#22D3EE`, `text-dark-on-primary` `#041524`: `shopping_bag` + **Order** → `#order`), plus a 2-column row (`grid-cols-2`) of secondary buttons (`bg-dark-secondary-container` `#0F2E47`, `text-dark-on-secondary-container` `#E0F4FF`, `border-dark-outline` `#4B83B0`: `star` + **Feedback** → `#feedback`, `science` + **Quality report** → `#quality-report`).
3. **Cards (`card-elevated`, `.card-glow`)**:
   - `bg-dark-surface-container` (`#0B253C`), `border border-dark-outline-variant` (`#1E4C73`), `rounded-lg` (`16px`), `p-gutter-md` (`16px`), `gap-gutter-md` (`16px`), `box-shadow: 0 0 24px rgba(34, 211, 238, 0.10)`.
4. **Buttons**:
   - `button-primary` / `button-with-icon`: `min-h-12 px-6 py-3 rounded-md bg-dark-primary text-dark-on-primary`, hover `bg-dark-primary-container`.
   - `button-secondary`: `min-h-12 px-2.5/5 py-3 rounded-md bg-dark-secondary-container text-dark-on-secondary-container border border-dark-outline`, hover `bg-dark-surface-container-high` (or `bg-dark-surface-container-low text-dark-primary border-dark-outline-variant` for reset buttons).
5. **Inputs, Selects & Textarea**:
   - `input-field-text`: `min-h-12 px-4 py-3 rounded-md bg-dark-surface-container-lowest border border-dark-outline text-dark-on-surface`, focus ring `2px dark-primary`.
   - `input-field-icon`: Left icon (`qr_code_scanner`) at `left-3.5`, `pl-11`, `font-mono text-mono-md`.
   - `input-field-text-error`: `border-2 border-dark-error`, `aria-invalid="true"`, inline `role="alert"` helper text in `text-dark-error`.
   - Native `<select>` (48px min height) and `<textarea rows="3">`.
6. **Star Rating Selector (`role="radiogroup"`)**:
   - 5 square `w-12 h-12 rounded-md` buttons (`1`–`5` stars) with `gap-gutter-xs` and caption (`#rating-caption`).
   - Inactive: `bg-dark-surface-container-low border-dark-outline-variant text-dark-on-surface-variant`, icon `FILL 0`.
   - Active (`<= selectedRating`): `bg-dark-primary border-dark-primary text-dark-on-primary`, icon `FILL 1`.
   - Conditional reveal: selecting `1–3` stars unhides `#feedback-issue-fields` (`Mobile number` + `Batch code`).
7. **Alerts (`role="status"` / `role="alert"`)**:
   - `alert-info`: `bg-dark-surface-container-low border-dark-outline-variant`, icon `info` (`text-dark-primary`).
   - `alert-error`: `bg-dark-error-container border-dark-error text-dark-on-error-container`, icon `error` (`text-dark-error`).
   - `alert-success`: `bg-success-container border-success text-on-success-container`, icon `check_circle` (`text-success`).
8. **Footer (`<footer>`)**:
   - `bg-dark-surface-container-low border-t border-dark-outline-variant px-page-margin py-gutter-lg`.
   - Brand name + marketing/packaging address, stacked `min-h-12` contact pills (`bg-dark-surface-container-lowest border-dark-outline-variant text-dark-primary`), top-bordered legal/recycling block (`FSSAI Lic. No.`, recycling note, `Privacy policy` link).

---

## 6. Interactive States (From Empty / Error / Success Screens)

| Section | Empty / Default State | Error State | Success State |
| :--- | :--- | :--- | :--- |
| **Quality Report** | Empty `Batch code` input + `alert-info` (*"No batch selected yet — Enter the batch code printed on your bottle neck to view its quality report."*) | Input gets `border-2 border-dark-error`, `aria-invalid="true"`, red icon + `alert-error` (*"Batch code not found — Check the characters printed near the cap and try again."*) | `alert-success` (*"Batch record located"*) + 2-column `<dl>` showing `Batch Code`, `Net Quantity` (`1 Litre`), `Packed Date`, `Best Before`, `Licence`, `Lab Parameters` (hidden/omitted if unconfigured) |
| **Bulk Order** | Blank inputs (`Full name or business`, `Phone / WhatsApp number`, `Cases (12 × 1L)` min 5, `Event type`, `Date needed`, `Delivery city`) + primary submit button | `alert-error` (*"Check required order details"*) + invalid field(s) highlighted with `border-2 border-dark-error` & inline error message | Form hides; `alert-success` (*"Bulk order enquiry received"* + reference ID) + secondary reset button (*"Place another bulk order"*) |
| **Feedback & Complaints** | Unselected 5-star row (*"Tap a star to rate"*), `Topic or complaint type`, optional `Details`, submit button; issue fields hidden | `alert-error` (*"Rating required"* or *"Contact and batch required"* for 1–3 stars) + red border on missing `Mobile number` / `Batch code` | Form hides; `alert-success` (*"Feedback recorded"* + reference ID) + secondary reset button (*"Submit another response"*) |
| **Distributor Enquiry** | Blank inputs (`Firm or agency name`, `Mobile number`, `City / District`, `Estimated monthly volume`) + submit button | `alert-error` (*"Missing contact details — Enter your firm name, city, and a valid 10-digit mobile number."*) | Form hides; `alert-success` (*"Enquiry submitted"* + reference ID) + secondary reset button (*"Send another enquiry"*) |

---

## 7. Compliance Alignment with `docs/PROJECT_CONTEXT.md`

When implementing from this spec, `docs/PROJECT_CONTEXT.md` rules take precedence over Stitch sample copy:
- **No invented business data:** Stitch's footer/order sample includes Agra address/phone/email text (`Kalindi Vihar, Agra-6, 282006, Uttar Pradesh, India`, `+91 6395687548`, `zenviadrinkingwater@gmail.com`, `"Agra dispatch desk"`). All business fields must read strictly from `src/config/business.ts` and remain hidden if empty/unconfirmed.
- **No invented licence/lab values:** Fields like `[FSSAI number]`, `[Packed date]`, and `[Lab value]` must never show dummy values; render only verified config/batch values or hide empty rows.
- **Word choice:** Hero heading is `"ZENVIA Packaged Drinking Water"` (compliant with Rule 3).
