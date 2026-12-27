# ZENVIA 3D Bottle Experience — Detailed Product, Animation & Architecture Analysis

This document provides a complete technical breakdown of what currently exists in the **ZENVIA — Pure Mountain Hydration (1 Litre)** web application: every frontend animation system, the full frontend execution and rendering flow, and the backend/hosting status.

---

## 1. Product Overview & Tech Stack

The project is a **100% client-side, procedural 3D product showcase** (no external `.glb`/`.gltf` model files or `.hdr` downloads). Every part of the bottle, water, condensation, splash, mist, floor caustics, and sound effects is generated programmatically in the browser.

| Layer | Technology / Library | Purpose |
| :--- | :--- | :--- |
| **UI Framework** | `react` (`^18.3.1`), `react-dom` (`^18.3.1`), TypeScript (`^5.6.3`) | App shell, header controls, control dock, loading overlay, scroll cards |
| **Build Tool** | `vite` (`^6.0.3`), `@vitejs/plugin-react` | Bundling, manual chunk splitting (`three`, `r3f`, `postfx`, `gsap`) |
| **3D Engine** | `three` (`^0.170.0`), `@react-three/fiber` (`^8.17.10`), `@react-three/drei` (`^9.117.3`) | Procedural geometries, PBR materials, procedural HDRI `<Environment>`, `OrbitControls`, `ContactShadows` |
| **Animation & Scroll** | `gsap` (`^3.12.5`) + `gsap/ScrollTrigger` | `5.45s` hero timeline, smooth camera preset transitions, scroll-linked storytelling |
| **Post-Processing** | `@react-three/postprocessing` (`^2.19.1`), `postprocessing` (`^6.39.6`) | `Bloom`, `Vignette`, `Noise`, and `ACES_FILMIC` `ToneMapping` |
| **Audio** | Browser Web Audio API (`src/utils/soundEffects.ts`) | Procedural seal-click and splash sound effects (muted by default) |

---

## 2. Detailed Frontend Animation Analysis

All animations are centrally tunable via `SCENE_CONFIG` in `src/config/sceneConfig.ts`, and driven through a shared mutable object (`SharedSceneMotion` in `src/components/animation/motionState.ts`) so **60fps updates never trigger React component re-renders**.

### 2.1 Master Hero Timeline (`OpeningDirector.tsx` — `5.45s` Total)

`OPENING_TOTAL_DURATION` is `5.45s` (`0.95s` cinematic intro + `4.50s` main commercial sequence). It drives `AnimState` via a paused GSAP timeline started once `BottleReadyHook` finishes compiling WebGL shaders.

| Time Window | Phase Name | What Animates | Easing / Values |
| :--- | :--- | :--- | :--- |
| `0.00s – 0.95s` | `INITIAL` | **Bottle Intro Rise & Dolly-In**: Bottle rises out of base mist (`introRiseY: -0.50 → 0`), ground mist clears (`introMistDensity: 1.0 → 0.25`), floor ripple ring expands (`0 → 1` until `1.37s`), camera dollies in (`camZoomFactor: 1.14 → 1.02 → 0.96`). | `power3.out` / `power2.out` |
| `1.55s – 5.35s` | `UNSCREWING` → `COMPLETED` | **Continuous 360° Rotation**: Whole bottle rotates `0 → 2π` around Y-axis, showcasing front label → side PET → cream back info label → front. | `power1.inOut` (`3.8s`) |
| `1.55s – 2.10s` | `UNSCREWING` | **Cap Unscrew**: Upper cap spins counter-clockwise `-3π` radians (`1.5` turns) and lifts along neck threads (`capLift: 0 → 0.152`). | `power1.inOut` |
| `1.67s – 2.16s` | `SEAL_RELEASED` | **Tamper-Evident Seal Break**: 12 instanced bridge tabs stretch (`tabsScaleY: 1 → 1.8`), snap (`1.8 → 0.2`), hide (`tabsVisible = 0` at `2.03s`), and tamper ring drops slightly (`tamperDrop: -0.008`). | `power1.in` / `power2.out` |
| `2.10s – 2.47s` | `CAP_DETACHED` | **Cap Lift with Overshoot**: Cap clears threads with overshoot (`capLift → 0.445`), extra spin (`-3.55π`), and subtle tilt (`capTiltZ: 0.016`, `capTiltX: -0.008`). | `back.out(1.7)` |
| `2.37s – 3.22s` | `CAP_DETACHED` | **Water Splash & Slosh**: `splashProgress` runs `0 → 1` (`0.85s`); `sloshIntensity` spikes `0 → 1` then settles; cap floats softly (`0.455 → 0.42`). | `none` / `sine.inOut` |
| `3.15s – 4.30s` | `CAP_RETURNING` / `CLOSING` | **Cap Return & Settle Bounce**: Cap descends to threads (`0.152`), screws clockwise back to `0`, and finishes with a micro-bounce (`0 → 0.012 → 0`). | `power2.inOut` → `bounce.out` |
| `4.55s – 5.40s` | `COMPLETED` | **Specular Light Sweep**: `lightSweepProgress` sweeps `0 → 1`, moving a dynamic `PointLight` diagonally across the bottle, front label, and cap (`LightSweepRig.tsx`). | `power1.inOut` (`0.85s`) |

> **Accessibility (`prefers-reduced-motion`)**: If enabled on the OS/browser, the timeline jumps directly to `REDUCED_SETTLED_STATE` (`progress = 1`), disabling camera sweeps, idle bobbing, and extra particle motion.

---

### 2.2 Secondary Procedural Bottle & Fluid Animations

1. **Water Splash (`src/components/effects/WaterSplash.tsx`)**:
   - **4 Fluid Ribbon Sheets**: Curved Catmull-Rom ribbon meshes (`createFluidRibbonSheet`) with scalloped edges that scale outward and dissolve.
   - **Neck Water Swirl**: Irregular deformed torus collar (`createNeckSwirlGeometry`) expanding and rotating around the neck opening.
   - **Pressurized Mist Puff**: Additive radial shader plane puffing upward from the neck during the first `55%` of the splash.
   - **Instanced Droplets**: Up to `84` allocated instances (active count scaled by quality tier: `72` High / `56` Medium / `36` Low) simulated deterministically with radial drag, gravity, velocity-aligned stretch, and a custom `onBeforeCompile` Fresnel edge-highlight shader.

2. **Internal Water Slosh & Rising Bubbles (`src/components/bottle/BottleBody.tsx`)**:
   - **Vertex Slosh Shader**: Uses `onBeforeCompile` on the water volume `MeshPhysicalMaterial`, masking only the upper surface (`smoothstep(2.05, 2.285, transformed.y)`) to tilt and wave dynamically based on bottle angular velocity + timeline `sloshIntensity`.
   - **Synced Meniscus**: Primary and upper catchlight meniscus torus rings tilt in sync with the shader slosh.
   - **Rising Bubbles**: Instanced refractive spheres (`22` High / `14` Medium / `8` Low) spiralling upward inside the water column and tapering cleanly through the dome shoulder.

3. **Chilled Condensation (`src/components/bottle/Condensation.tsx`)**:
   - **Procedural Frost & Bead Maps**: Offscreen `256×256` canvas generates a tileable normal map + alpha frost map applied to a thin sleeve (`r = 0.502`, underneath the `0.5035` label arcs) so condensation appears on bare PET without obscuring label text.
   - **Sliding Water Beads**: Instanced teardrop droplets (`20` High / `14` Medium / `8` Low) slowly slide down the exposed PET side channels (`±90°`).

---

### 2.3 Post-Intro Idle, Camera Presets & Interaction

- **Idle State (`OpeningDirector.tsx` `useFrame`)**: Once the timeline completes (and is not paused), the bottle gently bobs vertically (`±0.024` units) and rotates slowly (`0.075 rad/s`).
- **Cursor Parallax Tilt**: Pointer coordinates (`pointerX`, `pointerY`) smoothly tilt the bottle slightly (`cursorTiltStrength: 0.045`) toward the cursor.
- **Smooth Camera Presets (`StudioPreview.tsx`)**: Clicking `Front`, `3/4`, `Side`, or `Back` releases timeline camera ownership, calls `alignForPreset()` (unwinding accumulated idle Y-rotation back to the nearest `2π` multiple), and GSAP-tweens `OrbitControls` position and target over `0.85s` (`power3.inOut`). Dragging immediately cancels any active preset tween.
- **Pause Behavior**: Clicking **Pause** (during playback) or **⏸ Motion** (after completion) sets `motionRef.current.isPaused = true`, freezing the timeline, idle bob/rotation, cursor tilt, internal bubbles, and sliding condensation droplets.

---

### 2.4 Environment & Scroll Storytelling Animations

1. **Mountain & Backdrop Parallax (`src/components/environment/MountainBackdrop.tsx`)**:
   - 4 SVG mountain layers + radial glow + frosted `"ZENVIA"` wordmark sit behind a transparent `<Canvas>`.
   - Updated every frame in `StudioPreview.tsx` via direct DOM `translate3d(...)` transforms driven by smoothed pointer coordinates, bottle rotation, and `scrollProgress`.
2. **Atmosphere (`src/components/environment/SceneAtmosphere.tsx`)**:
   - **3D Radial Halo**: Additive billboard behind the bottle (`z = -2.8`) so the clear `transmission` PET material refracts a luminous teal/ice-white glow.
   - **Drifting Mist**: Animated shader planes sampling a pre-baked `128×128` seamless cloud noise texture.
   - **Volumetric Top Rays**: 3 angled additive beam planes with subtle sinusoidal shimmer.
   - **Floating Particles & Foreground Bokeh**: Single-draw-call `THREE.Points` particle shader with background motes (`55/34/18`) and larger foreground bokeh droplets (`8/4/0`).
3. **Floor & Caustics (`src/components/environment/StudioFloor.tsx`)**:
   - Static baked `<ContactShadows frames={1} />` + glossy gradient/pseudo-reflection shader + animated Voronoi/wave water caustics and intro floor ripple ring.
4. **Scroll Storytelling (`src/components/scroll/ScrollStory.tsx`)**:
   - Uses `gsap/ScrollTrigger` (`scrub: 0.65`) over a vertical `.story-track` while the 3D stage stays fixed (`position: fixed`).
   - When `scrollProgress > 0.035`, `scrollActive` becomes `true`, **disabling `OrbitControls`** so scroll smoothly drives camera zoom, offsets, and bottle rotation across 3 sections:
     1. **Source** (`0.00–0.34`): Wide alpine framing (`scrollCamZFactor: 1.08`), mountains & mist emphasized.
     2. **Purity** (`0.34–0.66`): Close-up (`scrollCamZFactor: 0.68`) focused on internal water & bubbles.
     3. **Packaging / Label** (`0.66–1.00`): Frames front mountain label (`scrollRotY: 0`), then rotates `180°` (`scrollRotY: π`) to reveal the back info label.

---

## 3. Complete Frontend Flow (Boot → Frame Loop → Controls)

```mermaid
flowchart TD
    A["index.html (preloads WebP labels & #root)"] --> B["main.tsx mounts App.tsx"]
    B --> C["App.tsx initializes shared motionRef & UI state"]
    C --> D["StudioPreview renders MountainBackdrop + transparent Canvas"]
    D --> E["Suspense loads Front/Back WebP labels in BottleLabels.tsx"]
    E --> F["BottleReadyHook warms splash & calls gl.compile()"]
    F --> G["isReady = true -> Preloader fades out"]
    G --> H["OpeningDirector auto-plays 5.45s GSAP timeline"]
    H --> I["Per-frame loop: GSAP updates stateRef & progress bar; R3F useFrame updates 3D transforms, camera, shaders & DOM mountain parallax"]
    I --> J{"Timeline Completed?"}
    J -- Yes --> K["Hands camera to OrbitControls; starts Idle bob/rotate + Cursor tilt"]
    K --> L["User scrolls down -> ScrollStory (ScrollTrigger) locks OrbitControls & drives camera/rotation"]
    K --> M["User clicks Dock/Header buttons -> Replay, Pause, Seek, Presets, Sound, Quality, Theme"]
```

### Step-by-Step Execution Flow

1. **Boot & Asset Preload (`index.html` → `src/main.tsx` → `src/App.tsx`)**
   - `index.html` preloads `/textures/zenvia-label-front.webp` and `/textures/zenvia-label-back.webp`.
   - `App.tsx` checks WebGL support (`hasWebGLSupport()`), tracks texture loading via Drei's `useProgress()`, and creates a single `motionRef` (`createInitialMotionState()`).
   - A `2.5s` safety timeout guarantees the branded preloader never hangs.

2. **Scene Compilation & Warm-up (`src/components/preview/StudioPreview.tsx`)**
   - `detectQualityTier()` resolves `high` / `medium` / `low` (overridable via `?quality=low|medium|high` or the header cycle button).
   - `<Environment resolution={256} frames={1}>` renders the studio/alpine cubemap once into GPU memory using `<Lightformer>` meshes.
   - Once `ZenviaBottle` resolves out of `<Suspense>`, `BottleReadyHook` briefly ticks `splashRef` (`0.05`) and runs `gl.compile(scene, camera)` to avoid first-frame shader stutter, then triggers `onReady()` (`isReady = true`).

3. **Zero-Re-Render 60 FPS Runtime Loop**
   - **GSAP Timeline (`OpeningDirector.tsx`)**: Updates `stateRef.current` and calls `syncProgressOnly()`, which mutates `progressFillRef.current.style.width` and `scrubberRef.current.value` directly on the DOM (zero React state changes per frame).
   - **R3F `useFrame` (`OpeningDirector.tsx`, `BottleBody.tsx`, `Condensation.tsx`, `SceneAtmosphere.tsx`, `StudioFloor.tsx`, `LightSweepRig.tsx`, `StudioPreview.tsx`)**: Applies bottle/cap/splash transforms, camera position (when owned by timeline or scroll), idle motion, cursor tilt, shader uniforms (`uTime`, `uSlosh`, `uRipple`), instanced bubble/droplet matrices, and DOM mountain parallax in one synchronized frame pass.
   - **Performance Guard**: `<PerformanceMonitor>` steps down `adaptiveTier` (`high → medium → low`) if sustained FPS drops while quality is in `auto` mode.

4. **UI Controls & Audio (`src/App.tsx` & `src/utils/soundEffects.ts`)**
   - **Playback**: `Play`/`Pause` and `↻ Replay` control `OpeningDirector` via `controllerRef`; dragging the range scrubber calls `seek(progress)`.
   - **Camera Views**: `Front` / `3/4` / `Side` / `Back` scroll back to top (if scrolled) and trigger smooth `0.85s` camera preset transitions.
   - **Header Toggles**: `Motion` (pause/resume idle), `Sound` (unlocks Web Audio API; plays procedural `playSealClick()` on `SEAL_RELEASED` and `playWaterSplash()` on `CAP_DETACHED`), `Quality` (`Auto` / `HIGH` / `MEDIUM` / `LOW`), and `Light` / `Dark` studio backdrop.

---

## 4. Backend Status

**There is NO backend in this project.**

Everything runs strictly in the user's browser as a static frontend Single Page Application (SPA):
- **No backend folder or server runtime**: No Express/Node server, no serverless functions (`/api/*`), no WebSockets, and no SSR.
- **No database or authentication**: No user accounts, persistence layer, CMS, or external API calls (`fetch`/`axios`).
- **Static Deployment (`vercel.json`)**:
  - `buildCommand`: `npm run build` (`tsc -b && vite build`) outputs static files into `dist/`.
  - `headers`: Configures immutable 1-year `Cache-Control` headers for `/textures/(.*)` and `/zenvia-badge.png`.
  - `rewrites`: Routes all paths (`/(.*)`) to `/index.html` for static SPA hosting on Vercel.
- **Self-Contained Assets**: All 3D meshes (`LatheGeometry`, `CylinderGeometry`, `TubeGeometry`), condensation/mist noise textures, studio environment lighting (`<Lightformer>`), and audio effects (Web Audio API oscillators/noise buffers) are generated client-side; only the label `.webp` textures and `/zenvia-badge.png` are fetched as static files from `public/`.
