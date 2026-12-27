# Step 1: Sticky Header & Hero with 3 Action Buttons

> Follows [docs/PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) (Section 6 Step File Format), [DESIGN.md](../DESIGN.md), and Stitch screen `ZENVIA — 1L Bottle QR Website` (`projects/5427463970751455190/screens/node_2841962152286852785`).

---

## 1. Goal

Implement the mobile-first sticky header, `#top` hero section, and dark-theme placeholder sections matching the updated Stitch project (`ZENVIA — 1L Bottle QR Website`, `node_2841962152286852785` and `ZENVIA — Empty/Error/Success States`) and updated `DESIGN.md` dark theme tokens (`#041524` surface, `#22D3EE` cyan primary, `#0B253C` cards with `.card-glow`). Restore the deep blue 3D studio look from `main` inside the hero (`MountainBackdrop`, radial glow, frosted `ZENVIA` wordmark, dark studio lighting/bloom/floor, and white `<h1>`) while keeping the 3D scene and its animation unchanged except enlarging the resting bottle in the hero (and zooming out only while the cap lifts). Keep `<h1>` and all 3 CTA buttons (`Order`, `Feedback`, `Quality report`) visible on `360×640`.

---

## 2. Current State

- **Layout & Shell (`src/App.tsx`, `src/styles/index.css`):**
  - Renders a full-screen fixed `.pinned-stage` (`100dvh`) behind `ScrollStory` (`100dvh` spacer + 3 full-viewport story sections) and a floating bottom `.studio-dock` (Play/Pause, Replay, timeline scrubber, `Front` / `3/4` / `Side` / `Back` presets).
  - Top `.studio-header` is fixed and transparent-floating, showing `/zenvia-badge.png`, `"ZENVIA"`, `"Pure Drinking Water • 1 Litre"`, a `PHASE_CAPTIONS` pill, Motion/Sound/Quality/Light-Dark toggles, and `hint-pill`.
  - Defaults to dark radial navy backdrop (`backdrop = 'dark'`, `#071222`).
- **3D Scene (`src/components/preview/StudioPreview.tsx`, `src/components/animation/OpeningDirector.tsx`, `src/components/environment/MountainBackdrop.tsx`):**
  - `StudioPreview` renders `MountainBackdrop` (4 dark SVG mountain layers + `"ZENVIA"` wordmark) behind a transparent `<Canvas dpr={[1, dprMax]} camera={{ position: [0, 0.28, 8.8], fov: 32 }}>`.
  - `OpeningDirector` plays the `5.45s` GSAP timeline (intro rise from mist, 360° bottle rotation, cap unscrew, 12-tab tamper seal snap, `WaterSplash`, cap return with bounce, `LightSweepRig`, then idle bob/rotation + cursor tilt + `OrbitControls`), honoring `prefers-reduced-motion` (`REDUCED_SETTLED_STATE`) and zero-re-render `SharedSceneMotion` mutations.
  - `BottleReadyHook` warms shaders (`gl.compile(scene, camera)`) before revealing the scene; `App.tsx` has a `2500ms` loader safety timeout and a `!webglOk` fallback view.
- **Typography & Styling (`index.html`, `package.json`, `src/styles/index.css`):**
  - `package.json` does not include Tailwind CSS. `index.html` does not load `Alegreya`, `Lato`, `Spline Sans Mono`, or `Material Symbols Outlined`.
  - Below-hero sections (`#quality-report`, `#order`, `#feedback`, `#distributor`, `<footer>`) and `src/config/business.ts` do not exist yet.

---

## 3. User Flow

1. User scans the QR code on a 1L ZENVIA bottle and lands on the mobile-first page (`360px`–`390px` primary, centered `max-w-md` container on wider viewports).
2. Branded preloader fades out as soon as `BottleReadyHook` compiles the 3D scene (or at the `2500ms` fallback timeout).
3. Sticky header/bar (`<header>`) stays at the top (`bg-dark-surface` `#041524`, `1px` `dark-outline-variant` `#1E4C73` bottom border) with a `min-h-12` `#top` link containing `/zenvia-badge.png`, `ZENVIA` (`#FFFFFF`), and `1 Litre` (`#B8CDE0`).
4. Hero section (`#top`, continuous deep-navy `#041524` surface with `#123454` → `#0a1d35` → `#041524` radial glow behind the bottle) displays:
   - Centered white `<h1>` (`"ZENVIA Packaged Drinking Water"`, `display-lg-mobile`: `32px/38px`, `Alegreya` 700).
   - Full-bleed `h-72`+ (`296px`) 3D bottle slot with `MountainBackdrop`, radial glow, frosted `ZENVIA` wordmark, dark studio lighting/bloom/floor, and the unchanged 3D opening animation (resting bottle enlarged to ~89% of slot height, zooming out while cap lifts/splashes, then zooming back), plus one small corner button (`Skip` during intro, `Replay` after completion), sound kept off, and `OrbitControls` disabled on touch devices (`touch-action: pan-y`) while enabled on desktop.
   - 3 quick-action buttons (`min-h-12` = `48px` tap targets) in a `grid-cols-1` + `grid-cols-2` layout:
     - Full-width primary CTA (`#22D3EE` / `#041524`): `shopping_bag` icon + **Order** → `#order`
     - Secondary button (`#0F2E47` / `#E0F4FF` / `#4B83B0` border): `star` icon + **Feedback** → `#feedback`
     - Secondary button (`#0F2E47` / `#E0F4FF` / `#4B83B0` border): `science` icon + **Quality report** → `#quality-report`
5. Page below the hero (`<main>`) uses the Stitch dark theme (`#041524` surface, `#0B253C` cards with `#1E4C73` borders and `.card-glow`) with placeholder `<section>` anchors (`id="quality-report"`, `id="order"`, `id="feedback"`).
6. If WebGL is unavailable (`!hasWebGLSupport()`), the `h-72` bottle slot displays a static fallback graphic instead of `<Canvas>` while keeping the header, `<h1>`, and 3 CTA buttons fully functional.

---

## 4. Owner Flow

- No form submissions or backend calls in Step 1.
- Owner reviews label texture copy (unmodified in Step 1) separately if physical bottle artwork updates are desired later.

---

## 5. Files to Change

| File | Planned Change |
| :--- | :--- |
| `index.html` | Load `Alegreya` (`700`), `Lato` (`400;700`), `Spline Sans Mono` (`500`), and `Material Symbols Outlined`; add `crossorigin="anonymous"` on WebP label preloads to match `TextureLoader`; set `<meta name="theme-color" content="#041524" />`, `<title>`, and compliant `<meta name="description">`. |
| `src/styles/index.css` | Define updated `DESIGN.md` dark-theme CSS variables (`#041524`, `#22D3EE`, `#0B253C`, `#0F2E47`, `#4B83B0`, `#1E4C73`, `.card-glow`); apply dark theme across sticky header, hero, 3 CTA buttons, and placeholder sections; restore `MountainBackdrop` / glow / wordmark styles. |
| `src/App.tsx` | Render dark sticky header (`/zenvia-badge.png`, `ZENVIA`, `1 Litre`), deep-navy `#top` hero (`backdrop="dark"`, `showBackdrop={true}`, white `<h1>`, `Skip`/`Replay` corner button, 3 CTA buttons), inline WebGL fallback, and dark placeholder `#quality-report`, `#order`, `#feedback` sections. |
| `src/components/preview/StudioPreview.tsx` | Default to `backdrop="dark"` and `showBackdrop={true}` (`MountainBackdrop` + dark studio lighting/glow/bloom/floor) with transparent `<Canvas>`, matching enlarged resting camera distance (`5.56`), and disabling `OrbitControls` on touch devices (`pointer: coarse`). |
| `src/components/animation/OpeningDirector.tsx` | Tune `computeResponsiveCameraZ` (`zForHeight = 3.32 / 2 / tanHalf`) and timeline zoom (`0.96` resting -> ~89% bottle height; zoom out to `1.32` only while cap lifts/splashes, then zoom back to `0.96`), plus `skip()`. |
| `src/config/sceneConfig.ts` | Remove unused `scrollStory` section containing prohibited marketing words (`Alpine Springs`, `mineral`, `Freshness`). |
| `src/components/scroll/ScrollStory.tsx` | Delete unused `ScrollStory` component. |
| `docs/PROJECT_CONTEXT.md` | Standardize section IDs (`#quality-report`, `#order`, `#feedback`) and append Step 1 to the Progress Log. |

---

## 6. Data Fields

No runtime form or API data fields in Step 1. Static UI copy / targets:

- **Header:** `/zenvia-badge.png`, `ZENVIA`, `1 Litre`.
- **Hero:**
  - `<h1>`: `ZENVIA Packaged Drinking Water`
  - Corner control: `Skip` (while intro plays) / `Replay` (when `COMPLETED`)
  - CTA 1: `Order` (`shopping_bag`) → `#order`
  - CTA 2: `Feedback` (`star`) → `#feedback`
  - CTA 3: `Quality report` (`science`) → `#quality-report`

---

## 7. Task Checklist

- [x] Record owner resolutions under **Open questions** in `docs/step-1-hero.md`.
- [x] Add `DESIGN.md` typography (`Alegreya`, `Lato`, `Spline Sans Mono`, `Material Symbols Outlined`) and light-theme CSS variables in `index.html` and `src/styles/index.css` (no Tailwind).
- [x] Replace `"Pure"`, `"Mountain"`, and `"Freshness"` copy in `index.html`, `src/App.tsx`, and `src/config/sceneConfig.ts` (keep `ZENVIA`, leave label textures untouched).
- [x] Implement the Stitch sticky `<header>` (with `/zenvia-badge.png`, `ZENVIA`, `1 Litre`) inside `max-w-md` light surface (`#F8F9FE`).
- [x] Implement `#top` hero (`#CBE2FA` → `#F8F9FE`), `<h1>` `"ZENVIA Packaged Drinking Water"`, uncarded `h-72` 3D bottle slot with corner `Skip` / `Replay` button, and 3 `min-h-12` CTA buttons (`#order`, `#feedback`, `#quality-report`), all visible on `360×640`.
- [x] Hide `MountainBackdrop`, remove `ScrollStory` and `.pinned-stage`, keep sound off, adjust hero camera so lifted cap and splash never clip, and disable `OrbitControls` drag on touch devices while keeping it on desktop.
- [x] Add placeholder sections with IDs `quality-report`, `order`, and `feedback`, and standardize those IDs in `docs/PROJECT_CONTEXT.md`.
- [x] Keep `!hasWebGLSupport()` fallback contained inside the `h-72` hero slot so header and 3 CTA buttons stay visible.
- [x] Run `npm run build` (`tsc -b && vite build`) and fix any errors; update Progress Log in `docs/PROJECT_CONTEXT.md`.

---

## 8. Manual Tests

1. **Mobile above-the-fold (`360×640` and `390×844`):** Sticky header, `<h1>`, full `h-72` 3D bottle animation, and all 3 hero buttons (`Order`, `Feedback`, `Quality report`) fit above the fold with zero horizontal overflow (`scrollWidth <= innerWidth`).
2. **3D animation inside `h-72`:** Verify the full `5.45s` sequence (`INITIAL` rise → 360° rotation → `UNSCREWING` → `SEAL_RELEASED` → `CAP_DETACHED` + `WaterSplash` → `CAP_RETURNING` / `CLOSING` → `LightSweepRig` → idle bob/rotation) stays unclipped inside `288px` height and has no visible rectangular canvas border against the `#CBE2FA → #F8F9FE` gradient.
3. **Corner `Skip` / `Replay` button & sound off:** Verify `Skip` settles the intro immediately and switches to `Replay`; verify `Replay` restarts from `0s`; verify sound remains off.
4. **Touch vs desktop `OrbitControls`:** On touch devices (`pointer: coarse`), swiping vertically over the bottle scrolls the page (`touch-action: pan-y`); on desktop, dragging rotates the bottle via `OrbitControls`.
5. **Hero anchor links & tap targets:** Clicking `Order`, `Feedback`, and `Quality report` scrolls cleanly to `#order`, `#feedback`, and `#quality-report` below the sticky header; all buttons and header link have `>= 48px` (`min-h-12`) tap targets.
6. **Reduced motion & WebGL fallback:** With `prefers-reduced-motion: reduce`, intro settles immediately; with WebGL disabled, static fallback renders inside `h-72` while header and 3 CTA buttons stay visible.
7. **Build check:** `npm run build` (`tsc -b && vite build`) passes with zero errors.

---

## 9. Open Questions

All conflicts between `DESIGN.md`, `docs/PROJECT_CONTEXT.md`, the Stitch screen (`ZENVIA — 1L Bottle QR Website`), and keeping the existing 3D bottle animation inside the hero have been resolved by the owner:

1. **Hero `<h1>` & existing copy vs `docs/PROJECT_CONTEXT.md` Rule 3 (`Pure drinking water`):**
   - **Conflict:** Stitch screen `node_2841962152286852785` and `DESIGN.md` (Section 7) show `"Pure drinking water"` as the hero `<h1>`, and existing code (`index.html`, `src/App.tsx`, `ScrollStory` / `sceneConfig.ts`) uses flagged words (`Pure`, `Mountain`, `Freshness`, `Purity`).
   - **Decision:** `<h1>` is `"ZENVIA Packaged Drinking Water"`. Replace `"Pure"`, `"Mountain"`, and `"Freshness"` marketing copy in `index.html`, `src/App.tsx`, and active config (`src/config/sceneConfig.ts`), while keeping the `ZENVIA` brand name. Do **not** edit label images; report what text they contain to the owner.

2. **Light hero gradient (`DESIGN.md` & Stitch) vs existing Dark 3D studio, `MountainBackdrop`, and `DESIGN.md` Dark Theme:**
   - **Conflict:** Stitch `node_2841962152286852785` and `DESIGN.md` Sections 2 & 5 specify a light-surface hero (`#CBE2FA` to `#F8F9FE`) with an uncarded `h-72` bottle slot, whereas the existing 3D scene defaults to dark (`#071222`) with `MountainBackdrop`, and `DESIGN.md` Section 2 also documents a Dark Theme palette.
   - **Decision (Updated to Stitch Dark Theme):** Updated Stitch screens (`projects/5427463970751455190`) switched the entire app to a dark navy + cyan theme (`#041524` surface, `#22D3EE` primary, `#0F2E47` secondary, `#0B253C` cards with `.card-glow`). Apply this dark theme across CSS variables, sticky header/bar, hero, and placeholder sections while preserving the `main` deep-blue 3D scene (`MountainBackdrop`, glow, bloom, caustics floor, frosted `ZENVIA` wordmark, and white `<h1>`).

3. **Existing `ScrollStory` (`100dvh` pinned stage) vs Stitch hero + 3-button above-the-fold layout:**
   - **Conflict:** `src/App.tsx` wraps the 3D scene in a fixed `100dvh` `.pinned-stage` paired with `ScrollStory`, conflicting with Stitch's `360×640` hero (`h-72` bottle + 3 buttons) and Rule 3 wording.
   - **Decision:** Remove `ScrollStory` and the fullscreen `.pinned-stage`. Keep the 3D bottle inside the hero slot.

4. **Existing 3D controls (`.studio-dock` & header toggles) vs Stitch minimal hero & header:**
   - **Conflict:** `src/App.tsx` renders `.studio-dock` and 5 header toggles/pills, whereas Stitch renders a clean header and only the 3 CTA buttons below the bottle.
   - **Decision:** Remove `.studio-dock` and header toggles. Keep one small corner button inside the bottle slot: `Skip` during the intro, `Replay` after it. Keep sound off.

5. **Header brand icon (`DESIGN.md` & Stitch `water_drop` vs existing `/zenvia-badge.png`):**
   - **Conflict:** Stitch and `DESIGN.md` specify a `32×32` circular `#004468` `water_drop` badge, whereas `src/App.tsx` and `index.html` use `/zenvia-badge.png`.
   - **Decision:** Use `/zenvia-badge.png` in the header.

6. **3D framing & mobile touch scrolling inside `h-72` (`288px`):**
   - **Conflict:** `OpeningDirector.tsx`'s `computeResponsiveCameraZ` was sized for a full-screen `100dvh` viewport, and `OrbitControls` can intercept vertical touch scrolling on mobile.
   - **Decision (Updated):** Keep the existing bottle animation. Resting bottle fills ~85% of the `h-72` hero slot; camera zooms out only while the cap lifts and splashes so it never clips, then zooms back. Disable `OrbitControls` drag on touch devices (`touch-action: pan-y`) so swiping scrolls the page; keep it enabled on desktop.

7. **Hero button targets (`#order`, `#feedback`, `#quality-report`) before Steps 2–4 exist:**
   - **Conflict:** Stitch's 3 hero buttons link to `#order`, `#feedback`, and `#quality-report`, which belong to Steps 2–4.
   - **Decision:** Add placeholder sections with IDs `order`, `feedback`, and `quality-report`, and use these IDs everywhere, including `docs/PROJECT_CONTEXT.md`.

8. **Styling implementation (Tailwind CSS vs CSS tokens in `src/styles/index.css`):**
   - **Conflict:** `DESIGN.md` and Stitch use Tailwind classes, while `package.json` has no Tailwind dependency.
   - **Decision:** No Tailwind. Put the `DESIGN.md` tokens in `src/styles/index.css` as CSS variables.
