# ZENVIA — Project Context

> Single source of truth for the ZENVIA web experience. Read this before starting any implementation step.
> Visual tokens, components, states, and screen mappings live in [DESIGN.md](../DESIGN.md).

---

## 1. Product

- **Brand / SKU:** **ZENVIA** — 1 Litre packaged drinking water bottle.
- **Primary entry point:** A QR code printed on the bottle sticker opens this website directly in the user's mobile browser.
- **Primary target environment:** Mid-range Android smartphones on mobile data connections.

---

## 2. Current Codebase Architecture (Verified from Code)

### Tech Stack

| Layer | Packages / Versions (`package.json`) | Role in Code |
| :--- | :--- | :--- |
| **UI & Language** | `react` (`^18.3.1`), `react-dom` (`^18.3.1`), `typescript` (`^5.6.3`, `strict: true`) | App shell, header/dock controls, preloader, WebGL fallback, scroll story cards |
| **Build & Bundling** | `vite` (`^6.0.3`), `@vitejs/plugin-react` (`^4.3.4`) | Static SPA build (`tsc -b && vite build` → `dist/`) with manual chunk splitting (`three`, `r3f`, `postfx`, `gsap`) in `vite.config.ts` |
| **3D Rendering** | `three` (`^0.170.0`), `@react-three/fiber` (`^8.17.10`), `@react-three/drei` (`^9.117.3`) | Procedural bottle/cap/water/splash meshes, `<Environment>` procedural studio HDRI (`Lightformer`s), `OrbitControls`, `ContactShadows`, `PerformanceMonitor` |
| **Animation & Scroll** | `gsap` (`^3.12.5`) + `gsap/ScrollTrigger` | `5.45s` hero opening timeline, `0.85s` camera preset transitions, scrubbed scroll storytelling |
| **Post-Processing** | `@react-three/postprocessing` (`^2.19.1`), `postprocessing` (`^6.39.6`) | `Bloom`, `Vignette`, `Noise`, `ACES_FILMIC` `ToneMapping` (skipped on `low` tier) |
| **Audio** | Browser Web Audio API (`src/utils/soundEffects.ts`) | Procedural `playSealClick()` and `playWaterSplash()` (muted by default) |
| **Hosting** | Vercel (`vercel.json`) | Static Vite deploy (`dist`) + `api/submit.ts` serverless function, 1-year immutable cache for `/textures/*` and `/zenvia-badge.png`, SPA rewrite `/((?!api/).*) -> /index.html` |

> **Note:** `api/submit.ts` routes form submissions to a Google Apps Script Web App (`scripts/apps-script/Code.gs`) using Vercel env vars `APPS_SCRIPT_URL` and `APPS_SCRIPT_SECRET`. `sharp` (`^0.33.5`) is in `devDependencies` and unused in `src/`. `src/config/business.ts` currently holds confirmed `address`, `recyclingNote`, `bottlesPerPack`, and `contact` (`phones`, `whatsapp`, `email`, `instagram`) alongside empty unconfirmed placeholders (`fssaiLicenceNumber`, `purificationSteps`), and `src/data/reports.json` holds `[]` until verified reports are added.

### Folder Structure

```text
Zenvia-3D-experience/
├── api/
│   └── submit.ts               # Shared Vercel serverless function (POST /api/submit -> Apps Script)
├── assets/
│   ├── models/                 # Empty; reserved for GLB/GLTF if ever needed
│   ├── qr/                     # QR badge & sticker preview assets (not served at runtime)
│   └── reference/              # Raw reference PNGs (excluded from Vercel via .vercelignore)
├── public/
│   ├── reports/                # Batch lab report PDFs (referenced from src/data/reports.json)
│   ├── textures/               # zenvia-label-front.{webp,png}, zenvia-label-back.{webp,png}
│   └── zenvia-badge.png        # Favicon, preloader emblem, header badge, WebGL fallback logo
├── scripts/
│   ├── apps-script/
│   │   └── Code.gs             # Google Apps Script Web App handler (paste into Sheet Apps Script)
│   └── validate-reports.mjs    # Build-time validation for src/data/reports.json & public/reports/*.pdf
├── src/
│   ├── components/
│   │   ├── distributor/
│   │   │   └── DistributorSection.tsx # #distributor B2B dealership enquiry form
│   │   ├── feedback/
│   │   │   └── FeedbackSection.tsx # #feedback 5-star rating & complaint form
│   │   ├── footer/
│   │   │   └── FooterSection.tsx # Dark-theme <footer> driven by BUSINESS_CONFIG + inline Privacy policy
│   │   ├── forms/
│   │   │   └── FormPrimitives.tsx # Reusable FormAlert, FormField, HoneypotField, ConsentNotice, useFormSubmission
│   │   ├── order/
│   │   │   └── BulkOrderSection.tsx # #order bulk order enquiry form & WhatsApp confirmation view
│   │   ├── quality/
│   │   │   └── QualityReportSection.tsx # #quality-report section (FSSAI, purification steps, batch search, latest report)
│   │   ├── animation/
│   │   │   ├── OpeningDirector.tsx   # 5.45s GSAP timeline, camera framing, idle/tilt loop, controller API
│   │   │   ├── motionState.ts        # SharedSceneMotion mutable ref object (zero per-frame React re-renders)
│   │   │   └── types.ts              # AnimationPhase & OpeningController interfaces
│   │   ├── bottle/
│   │   │   ├── ZenviaBottle.tsx      # Root bottle assembly centered via BOTTLE_DIMS.centerOffsetY
│   │   │   ├── bottleDimensions.ts   # Normalized 1L bottle dimensions & label arc bounds
│   │   │   ├── BottleBody.tsx        # LatheGeometry PET body + petaloid base, neck threads, sloshing water, meniscus, rising bubbles
│   │   │   ├── BottleCap.tsx         # Upper cap shell + 72 instanced ribs, tamper band, 12 instanced bridge tabs
│   │   │   ├── BottleLabels.tsx      # Curved front (144°) & back (140°) label arcs loading .webp textures
│   │   │   └── Condensation.tsx      # Procedural 256x256 frost/bead maps + instanced sliding droplets on PET sides
│   │   ├── effects/
│   │   │   ├── Effects.tsx           # Quality-scaled EffectComposer (Bloom, Vignette, Noise, ToneMapping)
│   │   │   ├── LightSweepRig.tsx     # Diagonal PointLight sweep across bottle at end of timeline
│   │   │   └── WaterSplash.tsx       # 4 fluid ribbon sheets, neck swirl, mist puff, instanced droplets w/ Fresnel shader
│   │   ├── environment/
│   │   │   ├── MountainBackdrop.tsx  # DOM-based 4-layer SVG mountains, radial glow & frosted ZENVIA wordmark
│   │   │   ├── SceneAtmosphere.tsx   # 3D radial halo, mist shader planes, volumetric rays, floating Points particles
│   │   │   └── StudioFloor.tsx       # Baked ContactShadows, glossy fallback floor shader, animated water caustics & ripple
│   │   ├── preview/
│   │   │   └── StudioPreview.tsx     # MountainBackdrop + R3F Canvas, StudioLighting, BottleReadyHook, OrbitControls, presets
│   │   └── scroll/
│   │       └── ScrollStory.tsx       # GSAP ScrollTrigger track & 3 story cards overlaid over fixed 3D stage
│   ├── config/
│   │   ├── business.ts             # Verified business details, contact channels, bottlesPerPack & empty FSSAI/purification placeholders
│   │   └── sceneConfig.ts          # SCENE_CONFIG: colors, qualityPresets, environment, materials, animation, postProcessing, scrollStory
│   ├── data/
│   │   └── reports.json              # Batch quality reports array (starts [] in production)
│   ├── styles/
│   │   └── index.css                 # Fixed 3D stage, loader, header, bottom dock, scroll cards, mobile breakpoints (767px/720px/640px)
│   ├── types/
│   │   ├── forms.ts                # Shared FormType, BulkOrder*, Feedback*, Distributor*, SubmitFormResponse types
│   │   └── quality.ts              # QualityReport, QualityParameter, PurificationStep, BottlesPerPackConfig, BusinessContactConfig, BusinessConfig types
│   ├── utils/
│   │   ├── bulkOrderValidation.ts  # Shared client/server validation & helpers for bulk orders
│   │   ├── distributorValidation.ts # Shared client/server validation & helpers for distributor enquiries
│   │   ├── feedbackValidation.ts   # Shared client/server validation & helpers for feedback/complaints
│   │   ├── formSubmit.ts           # createSubmissionId() & POST /api/submit client helper
│   │   ├── quality.ts              # detectQualityTier(): ?quality=, reduced-motion, mobile/UA, cores, deviceMemory
│   │   ├── qualityReports.ts       # normalizeBatchCode, findReportByBatch, getLatestReport, contact URI & report formatters
│   │   ├── soundEffects.ts         # Web Audio synthesizer for seal click & water splash
│   │   └── validationCommon.ts     # Shared mobile, batch code, submissionId & spreadsheet sanitization helpers
│   ├── App.tsx                     # WebGL check, preloader, header, StudioPreview, QualityReportSection, BulkOrderSection, FeedbackSection, DistributorSection, FooterSection
│   └── main.tsx                    # React root mount
├── index.html                      # Preloads front/back WebP labels, sets viewport & theme-color
├── package.json
├── tsconfig.api.json               # TypeScript config for api/submit.ts + shared validation
├── tsconfig.json
├── vercel.json
└── vite.config.ts
```

### How the 3D Scene Works

1. **Boot & Quality Detection (`App.tsx`, `StudioPreview.tsx`, `quality.ts`):**
   - `App.tsx` checks `hasWebGLSupport()`. If unavailable, renders `.fallback-root` instead of the 3D stage.
   - `detectQualityTier()` picks `'low' | 'medium' | 'high'` from `?quality=` query param, `prefers-reduced-motion`, mobile viewport (`innerWidth < 768`) or mobile UA, `navigator.hardwareConcurrency`, and `navigator.deviceMemory` (`mobile && (cores <= 4 || mem <= 3)` → `low`; `mobile || cores <= 4 || mem <= 4` → `medium`).
   - `<PerformanceMonitor>` in `StudioPreview.tsx` automatically steps `adaptiveTier` down (`high → medium → low`) on sustained FPS decline when `qualityOverride === 'auto'`.
   - `SCENE_CONFIG.qualityPresets` scales DPR (`1.5 / 1.35 / 1.1`), particle counts, splash droplets (`72 / 56 / 36`), internal bubbles (`22 / 14 / 8`), condensation droplets (`20 / 14 / 8`), caustics, light rays, and post-processing. (`enableReflector` and `enableDOF` are `false` across all presets.)
2. **Preloading & Shader Warmup (`index.html`, `App.tsx`, `StudioPreview.tsx`):**
   - `index.html` preloads `/textures/zenvia-label-front.webp` and `/textures/zenvia-label-back.webp`.
   - `ZenviaBottle` sits inside `<Suspense>`. Once textures resolve, `BottleReadyHook` pulses `splashRef` (`0.05`) and runs `gl.compile(scene, camera)` to warm shaders before revealing the scene (`isReady = true`), with a `2500ms` safety timeout in `App.tsx`.
3. **Procedural 3D Bottle & Environment (`bottle/`, `effects/`, `environment/`):**
   - Every 3D mesh is procedural (no `.glb` downloads): `BottleBody` (`LatheGeometry` PET shell with 5-lobe petaloid base, `TubeGeometry` helical threads, sloshing water shader, meniscus toruses, instanced bubbles), `BottleCap` (shell, 72 instanced ribs, tamper band, 12 bridge tabs), `BottleLabels` (two open `CylinderGeometry` arcs at `radius: 0.5035` so bare PET sides remain visible), `Condensation` (offscreen-canvas normal/alpha maps + instanced sliding droplets), and `WaterSplash` (4 fluid ribbon sheets, deformed neck swirl, mist puff, instanced droplets).
   - `StudioLighting` builds a procedural `<Environment resolution={256} frames={1}>` cubemap from `<Lightformer>` meshes plus hemisphere/directional lights.
   - `MountainBackdrop` renders 4 SVG mountain layers + radial glow + `"ZENVIA"` wordmark in DOM behind the transparent `<Canvas>`, updated directly via `style.transform` in `useFrame`.
4. **Zero-Re-Render Frame Loop (`motionState.ts`):**
   - `App.tsx` creates one `motionRef` (`SharedSceneMotion`). GSAP timelines and R3F `useFrame` hooks mutate `motionRef.current` directly, and `App.tsx` updates `.dock-scrubber-fill` and the `<input type="range">` via DOM refs (`progressFillRef`, `scrubberRef`) so 60fps playback causes zero React re-renders.

### How the Timeline Works (`OpeningDirector.tsx`)

- **Duration:** `OPENING_TOTAL_DURATION = 5.45s` (`INTRO_OFFSET = 0.95s` intro + `4.5s` main sequence).
- **Auto-play:** Starts automatically when `ready` is true. If `prefersReducedMotion` is true, it skips straight to `REDUCED_SETTLED_STATE` (`progress = 1`, `COMPLETED`).
- **Phases (`phaseFromTime`):**
  1. `INITIAL` (`0.00s – 0.99s`): Bottle rises out of mist (`introRiseY: -0.50 → 0`), mist thins (`1.0 → 0.25`), floor ripple expands (`0 → 1`), camera dollies in (`camZoomFactor: 1.14 → 1.02 → 0.96`).
  2. `UNSCREWING` (`1.55s – 2.10s`): Bottle begins continuous 360° Y-rotation (`0 → 2π` over `3.8s`); upper cap spins `-3π` and lifts (`0 → 0.152`).
  3. `SEAL_RELEASED` (`2.10s – 2.50s`): 12 bridge tabs stretch (`tabsScaleY: 1 → 1.8`), snap (`0.2`), and hide (`tabsVisible = 0`); tamper ring drops (`-0.008`). Triggers `playSealClick()` if sound is enabled.
  4. `CAP_DETACHED` (`2.50s – 3.15s`): Cap clears threads with overshoot (`0.445`, `back.out(1.7)`); `WaterSplash` runs (`2.37s – 3.22s`); internal water `sloshIntensity` spikes. Triggers `playWaterSplash()` if sound is enabled.
  5. `CAP_RETURNING` (`3.15s – 3.70s`) & `CLOSING` (`3.70s – 4.30s`): Cap descends to `0.152`, screws back to `0`, and finishes with a micro-bounce (`0 → 0.012 → 0`).
  6. `COMPLETED` (`4.30s – 5.45s`): Camera settles to front hero; `LightSweepRig` sweeps diagonally (`4.55s – 5.40s`). On completion, `cameraOwnedByAnimRef` becomes `false` (handing control to `OrbitControls`), and gentle idle bob (`±0.024`), slow Y-rotation (`0.075 rad/s`), and pointer parallax tilt begin.
- **Controls:** Bottom `.studio-dock` provides Play/Pause, Replay, timeline scrubber (`seek`), and `Front` / `3/4` / `Side` / `Back` presets (which unwind idle rotation via `alignForPreset()` and tween `OrbitControls` over `0.85s`). Dragging releases animation camera ownership.

### How the Scroll Story Works (`ScrollStory.tsx` & `index.css`)

- **Fixed 3D stage + scrolling overlay:** `.pinned-stage` is `position: fixed; inset: 0; height: 100dvh; z-index: 1;`. `ScrollStory` renders `.story-track` (`z-index: 4`) above it: a `100dvh` `.story-hero-spacer` (with a `.scroll-cue` button) followed by 3 `.story-section` blocks (`#story-source` `110dvh`, `#story-purity` `110dvh`, `#story-packaging` `145dvh`).
- **ScrollTrigger binding:** A `gsap.timeline` with `ScrollTrigger` (`trigger: track`, `start: 'top top'`, `end: 'bottom bottom'`, `scrub: 0.65`) updates `motionRef.current`:
  - When `self.progress > 0.035`, `scrollActive` becomes `true`, which disables `OrbitControls` (`enabled={!scrollActive}`) and adds `.is-scroll-locked` (`pointer-events: none`) on `.canvas-stage`.
  - `OpeningDirector` checks `scrollActive` every frame and positions the camera/bottle using `scrollCamZFactor`, `scrollCamX`, `scrollCamY`, `scrollTargetX`, `scrollTargetY`, and `scrollRotY`.
  - **Keyframes:**
    - `0.00 – 0.34` (**Source**): Wide framing (`scrollCamZFactor: 1.08`, `scrollRotY: 0.18`).
    - `0.34 – 0.66` (**Purity**): Close-up (`scrollCamZFactor: 0.68`, `scrollCamY: 0.28`, `scrollRotY: 0.32π`).
    - `0.66 – 0.82` (**Packaging Front**): Front label framing (`scrollCamZFactor: 0.82`, `scrollRotY: 0`).
    - `0.82 – 1.00` (**Packaging Back**): 180° rotation to back label (`scrollCamZFactor: 0.84`, `scrollRotY: π`).
  - **Card reveal:** `activeSection` toggles `.is-visible` on the active `.story-section` (`0.06–0.36`, `0.36–0.66`, `>= 0.66`). On mobile (`<= 767px`), cards dock near the bottom (`align-items: flex-end`) with centered framing (`scrollCamX = 0`).

---

## 3. Planned Features (In Order)

1. **Hero with 3 buttons (`#top`)** — Entry actions (`#order`, `#feedback`, `#quality-report`) directly reachable from the QR landing hero.
2. **Quality section (`#quality-report`)** — Bottle & water quality details backed only by verified values configured in `src/config/business.ts` (hidden when empty).
3. **Bulk order (`#order`)** — Enquiry form for events, offices, retail, or bulk bottle orders.
4. **Feedback and complaints (`#feedback`)** — Customer feedback / issue reporting form (batch/bottle feedback).
5. **Distributor enquiry (`#distributor`)** — B2B dealership / distribution enquiry form.
6. **Footer** — Verified business info, legal/licence details (only if configured), and contact links from `src/config/business.ts`.

---

## 4. Form Submission Data Flow

```text
Browser (React form)
  └─ POST /api/submit (JSON payload)
       └─ Vercel Serverless Function (api/submit.ts)
            ├─ Validates payload & reads secrets from Vercel env vars
            └─ Forwards to Google Apps Script Web App URL (secret env var)
                 ├─ Appends row to Google Sheet (tab per form type / timestamp)
                 └─ Sends notification email to the owner
```

> **Note for implementation:** `vercel.json` currently has a catch-all rewrite `/(.*) -> /index.html`. When adding `api/submit.ts`, ensure `/api/*` routes resolve to the serverless function rather than `index.html`.

---

## 5. Rules & Guardrails

1. **Mobile-first at 360px width:** Design and test every UI layout, form, button group, header, and card at **360px** viewport width first (mid-range Android over mobile data).
2. **No invented data:** Never invent licence numbers (e.g., FSSAI/BIS), lab values (pH/TDS/minerals), addresses, phone numbers, emails, or customer reviews. Use empty values in `src/config/business.ts` and hide any UI whose backing config value is empty.
3. **No health claims or prohibited source/mineral wording:** Never add health claims or words such as **mineral**, **natural**, **spring**, or **mountain source** to any copy.
4. **Single config file for business details:** All business details (brand contact info, licence fields, verified test/quality values, social/WhatsApp links, etc.) live **only** in `src/config/business.ts`.
5. **Secrets in Vercel env vars only:** Never commit Google Apps Script URLs, webhook tokens, API keys, or owner email secrets to the repo or `src/`. Store them only in Vercel environment variables.
6. **Preserve 3D & build:** Do not break the existing 3D experience, timeline, scroll story, or `npm run build` (`tsc -b && vite build`).

### Existing Wording Audit (For Owner Review)

The following user-facing text already exists in the codebase and contains words flagged by Rule 3 (`mountain`, `natural`/`naturally`, `spring`, `mineral`, `pure`/`purity`, `freshness`, or source/filtration claims):

| File & Line | Current Text in Site | Flagged Wording / Notes |
| :--- | :--- | :--- |
| `index.html#L10-L12` | `"ZENVIA 1 Litre Drinking Water — Pure Mountain Hydration. Interactive 3D product experience."` | `Pure`, `Mountain`, `Hydration` (meta description) |
| `index.html#L13` | `ZENVIA — Pure Mountain Hydration` | `Pure`, `Mountain`, `Hydration` (page `<title>`) |
| `src/App.tsx#L22` | `Pure Mountain Hydration` | `Pure`, `Mountain`, `Hydration` (`PHASE_CAPTIONS.INITIAL`) |
| `src/App.tsx#L23` | `Unsealing Freshness` | `Freshness` (`PHASE_CAPTIONS.UNSCREWING`) |
| `src/App.tsx#L24` | `Tamper-Evident Purity` | `Purity` (`PHASE_CAPTIONS.SEAL_RELEASED`) |
| `src/App.tsx#L25` | `Crystal Refreshment` | `Refreshment` (`PHASE_CAPTIONS.CAP_DETACHED`) |
| `src/App.tsx#L27` | `Sealed for Purity` | `Purity` (`PHASE_CAPTIONS.CLOSING`) |
| `src/App.tsx#L136` | `Pure & Refreshing Packaged Drinking Water • 1 Litre` | `Pure`, `Refreshing` (WebGL fallback screen) |
| `src/App.tsx#L152` | `PURE MOUNTAIN HYDRATION` | `PURE`, `MOUNTAIN`, `HYDRATION` (preloader tagline) |
| `src/App.tsx#L166` | `Pure Drinking Water • 1 Litre` | `Pure` (top header subtitle) |
| `src/components/scroll/ScrollStory.tsx#L156` | `Explore Mountain Story` | `Mountain` (hero scroll cue button) |
| `src/config/sceneConfig.ts#L156` | `01 • THE SOURCE` | `THE SOURCE` (section 1 eyebrow) |
| `src/config/sceneConfig.ts#L157` | `Born in High Alpine Springs` | `Alpine`, `Springs` (section 1 title) |
| `src/config/sceneConfig.ts#L158` | `Naturally filtered through glacial rock strata for crisp, balanced mineral purity.` | `Naturally`, `glacial rock strata`, `mineral`, `purity` (section 1 body) |
| `src/config/sceneConfig.ts#L162` | `02 • THE PURITY` | `THE PURITY` (section 2 eyebrow) |
| `src/config/sceneConfig.ts#L163` | `Untouched Mountain Freshness` | `Mountain`, `Freshness` (section 2 title) |
| `src/config/sceneConfig.ts#L164` | `Micro-filtered and bottled at peak coldness with zero additives, preserving delicate freshness.` | `Micro-filtered`, `zero additives`, `freshness` (section 2 body — processing/purity claim) |
| `src/config/sceneConfig.ts#L170` | `Crystal-clear 1 Litre recyclable PET with a tamper-evident seal and full mineral transparency.` | `mineral` (section 3 body) |

*(Visual/internal note: `MountainBackdrop.tsx` renders SVG mountain silhouettes behind the bottle, and internal code comments in `BottleBody.tsx` / `soundEffects.ts` also reference "spring" / "alpine" internally.)*

---

## 6. Step File Format

Every implementation step plan/spec must follow this exact section structure:

1. **Goal**
2. **Current state**
3. **User flow**
4. **Owner flow**
5. **Files to change**
6. **Data fields**
7. **Task checklist**
8. **Manual tests**
9. **Open questions**

---

## 7. Progress Log

- **Step 1 (`step-1-hero`, 2026-12-26):** Implemented the Stitch mobile-first sticky header (`/zenvia-badge.png`, `ZENVIA`, `1 Litre`) and `#top` light-theme hero (`#CBE2FA` → `#F8F9FE`, `<h1>` `"ZENVIA Packaged Drinking Water"`, uncarded `h-72` 3D bottle slot with corner `Skip` / `Replay` button, and 3 `min-h-12` quick-action links to `#order`, `#feedback`, and `#quality-report`). Removed `ScrollStory`, `.pinned-stage`, `.studio-dock`, header toggles, and `MountainBackdrop` display; kept sound off; disabled `OrbitControls` drag on touch devices (`pointer: coarse` with `touch-action: pan-y`) while keeping it on desktop; tuned hero camera framing in `OpeningDirector.tsx` so lifted cap and splash do not clip; added `DESIGN.md` CSS variables in `src/styles/index.css`; replaced `"Pure"` / `"Mountain"` / `"Freshness"` copy in `index.html`, `src/App.tsx`, and `src/config/sceneConfig.ts`; added placeholder `#quality-report`, `#order`, and `#feedback` sections. Verified `npm run build` (`tsc -b && vite build`) passed.
- **Step 2 (`step-2-quality`, 2026-12-26):** Implemented `#quality-report` in [QualityReportSection.tsx](../src/components/quality/QualityReportSection.tsx) (mounted in [App.tsx](../src/App.tsx)) using `DESIGN.md` dark-theme tokens in [index.css](../src/styles/index.css). Added [business.ts](../src/config/business.ts) (empty placeholders for `fssaiLicenceNumber`, `purificationSteps`, and `contact.whatsapp` — hidden when empty), [reports.json](../src/data/reports.json) (`[]`, zero sample values), [quality.ts](../src/types/quality.ts), [qualityReports.ts](../src/utils/qualityReports.ts) (case- and whitespace-insensitive batch lookup, latest report by `testDate`, `bestBefore` display without `Net Quantity`, WhatsApp contact link when configured or `#feedback` fallback), [validate-reports.mjs](../scripts/validate-reports.mjs) wired into `package.json` and `vite.config.ts` (fails build on missing fields or missing PDFs in `public/reports/`), and owner guide [add-report.md](./add-report.md). Verified `npm run build` (`node scripts/validate-reports.mjs && tsc -b && vite build`) and validator unit tests pass; 360×640 browser screenshot check is pending Chrome remote debugging connection.
- **Step 3 (`step-3-bulk-order`, 2026-12-26):** Replaced the `#order` placeholder in [App.tsx](../src/App.tsx) with [BulkOrderSection.tsx](../src/components/order/BulkOrderSection.tsx) backed by reusable form primitives ([FormPrimitives.tsx](../src/components/forms/FormPrimitives.tsx), [forms.ts](../src/types/forms.ts), [formSubmit.ts](../src/utils/formSubmit.ts), and shared client/server validation in [bulkOrderValidation.ts](../src/utils/bulkOrderValidation.ts)). Configured confirmed `bottlesPerPack` (`pack1L: "12"`, `pack500ml: "24"`, `pack200ml: "36"`) and `contact.whatsapp: "919389196981"` in [business.ts](../src/config/business.ts) (displaying bottle counts beside pack labels while inputs count packs, at least 1 pack total, no upper business limit, no pricing/payment, city default `Agra` with non-blocking non-Agra delivery notice, consent line, and `"Confirm on WhatsApp"` success button). Implemented `POST /api/submit` in [submit.ts](../api/submit.ts) (updated [vercel.json](../vercel.json) rewrite `/((?!api/).*)` and added [tsconfig.api.json](../tsconfig.api.json)) with server validation, honeypot check, spreadsheet formula-injection sanitization, server `ORD-XXXXXX` reference IDs, `submissionId` idempotency, and [Code.gs](../scripts/apps-script/Code.gs) (`LockService`, `SubmissionID` deduplication, `Status = New`, `MailApp.sendEmail`, documented in [setup-sheet.md](./setup-sheet.md)). Verified `tsc --noEmit -p tsconfig.api.json`, `npm run build`, and Node validation/handler unit tests (mocked upstream `fetch`) pass; 360×640 browser verification and live Vercel + Google Apps Script E2E submission remain pending Chrome remote debugging and owner env setup.
- **Step 4 (`step-4-feedback`, 2026-12-27):** Replaced the `#feedback` placeholder in [App.tsx](../src/App.tsx) with [FeedbackSection.tsx](../src/components/feedback/FeedbackSection.tsx) reusing [FormPrimitives.tsx](../src/components/forms/FormPrimitives.tsx) and [formSubmit.ts](../src/utils/formSubmit.ts), with shared mobile/batch/formula-sanitization helpers extracted to [validationCommon.ts](../src/utils/validationCommon.ts) and pure feedback validation in [feedbackValidation.ts](../src/utils/feedbackValidation.ts) (`forms.ts` extended with `Feedback*` types). Added dark-theme 5-star `radiogroup` (`48×48px` tap targets) and conditional `#feedback-issue-fields` (`Mobile number` + `Batch code` revealed and required on 1–3 stars, details required `>= 5` chars on 1–3 stars and optional on 4–5 stars, `FB-XXXXXX` Sheet-confirmed success screen) in [index.css](../src/styles/index.css). Registered `'feedback'` in self-contained [submit.ts](../api/submit.ts), enabled `'feedback': 'Feedback'` + `sendFeedbackEmail()` in [Code.gs](../scripts/apps-script/Code.gs), and updated [setup-sheet.md](./setup-sheet.md) and [step-4-feedback.md](./step-4-feedback.md) (accepted all 3 Section 9 defaults). Verified `npx tsc --noEmit -p tsconfig.api.json`, `npm run build`, and Node unit tests (`validationCommon`, `bulkOrderValidation`, `feedbackValidation`, compiled `api/submit.ts` with mocked `fetch`, and `Code.gs` VM simulation) pass; `360×640` live Chrome check (blocked on Chrome remote debugging) and live Apps Script New version deployment + Vercel Preview E2E verification remain pending manual steps.
- **Step 5 (`step-5-distributor`, 2026-12-27):** Implemented `#distributor` in [DistributorSection.tsx](../src/components/distributor/DistributorSection.tsx) mounted in [App.tsx](../src/App.tsx) below `<FeedbackSection />`, reusing [FormPrimitives.tsx](../src/components/forms/FormPrimitives.tsx), [formSubmit.ts](../src/utils/formSubmit.ts), and [validationCommon.ts](../src/utils/validationCommon.ts), with `Distributor*` types in [forms.ts](../src/types/forms.ts), pure validation in [distributorValidation.ts](../src/utils/distributorValidation.ts) (`firmName`, 10-digit Indian `phone`, `city`, `monthlyVolume` `100-300` / `300-1000` / `1000+` packs/month), and dark-theme `.distributor-*` styles in [index.css](../src/styles/index.css) (`DST-XXXXXX` Sheet-confirmed success screen + summary `<dl>` + `"Send another enquiry"` reset). Registered `'distributor'` in self-contained [submit.ts](../api/submit.ts) (`sheetTab: 'Distributors'`), updated [tsconfig.api.json](../tsconfig.api.json), enabled `'distributor': 'Distributors'` + `DISTRIBUTOR_HEADERS` + `sendDistributorEmail()` in [Code.gs](../scripts/apps-script/Code.gs), and updated [setup-sheet.md](./setup-sheet.md) and [step-5-distributor.md](./step-5-distributor.md) (accepted all 3 Section 9 defaults). Verified `npx tsc --noEmit -p tsconfig.api.json`, `npm run build`, and Node unit/VM tests (`distributorValidation`, compiled `api/submit.ts` with mocked `fetch`, and `Code.gs` VM simulation) pass; `360×640` live Chrome check (blocked on Chrome remote debugging `DevToolsActivePort`) and live Apps Script New version deployment + Vercel Preview E2E verification remain pending manual steps.
- **Step 6 (`step-6-footer`, 2026-12-27):** Implemented `<footer>` in [FooterSection.tsx](../src/components/footer/FooterSection.tsx) mounted in [App.tsx](../src/App.tsx) after `</main>`, extending `BusinessContactConfig` / `BusinessConfig` in [quality.ts](../src/types/quality.ts), populating owner-verified details in [business.ts](../src/config/business.ts) (`address: 'Kalindi Vihar, Agra 282006'`, `contact.phones: ['9027155729', '9389196891']`, `contact.email: 'zenviadrinkingwater@gmail.com'`, `contact.whatsapp: '919389196981'`, `contact.instagram`, `recyclingNote`, and empty `fssaiLicenceNumber: ''` hidden in UI until confirmed), adding contact URI helpers in [qualityReports.ts](../src/utils/qualityReports.ts), and adding dark-theme `.site-footer` styles (`min-h-12` `#020D18` contact pills, 2-column WhatsApp/Instagram row, inline expandable Privacy policy panel) in [index.css](../src/styles/index.css). Recorded confirmed Section 9 decisions in [step-6-footer.md](./step-6-footer.md). Verified `npx tsc --noEmit -p tsconfig.api.json`, `npm run build`, and Node SSR/unit assertions (`qualityReports` helpers and `FooterSection` empty-field/FSSAI hiding) pass; `360×640` live Chrome check remains pending (blocked on Chrome remote debugging `DevToolsActivePort`).
