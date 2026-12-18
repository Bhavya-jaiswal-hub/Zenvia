import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CameraPreset,
  StudioBackdrop,
  StudioPreview,
} from './components/preview/StudioPreview';
import type { AnimationPhase, OpeningController } from './components/animation/types';

const PHASE_CAPTIONS: Record<AnimationPhase, string> = {
  EMERGING: 'Pure Mountain Hydration',
  ROTATING_OPENING: '360° • Unsealing Freshness',
  WATER_SPRINKLE: '360° • Crystal Refreshment',
  CAP_CLOSING: '360° • Precision Seal',
  HERO_SETTLE: 'Dual 1 Litre Collection',
  COMPLETED: 'ZENVIA • 1 Litre Collection',
};

function hasWebGLSupport(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

export function App() {
  const [preset, setPreset] = useState<CameraPreset>('front');
  const [presetTrigger, setPresetTrigger] = useState(0);
  const [backdrop, setBackdrop] = useState<StudioBackdrop>('dark');
  const [phase, setPhase] = useState<AnimationPhase>('EMERGING');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [heroRevealed, setHeroRevealed] = useState(false);
  const [webglOk] = useState(() => hasWebGLSupport());

  const controllerRef = useRef<OpeningController | null>(null);
  const progressFillRef = useRef<HTMLDivElement>(null);
  const scrubberRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsReady(true), 2500);
    return () => window.clearTimeout(timer);
  }, []);

  const selectPreset = (next: CameraPreset) => {
    setPreset(next);
    setPresetTrigger((n) => n + 1);
  };

  const handleProgressTick = useCallback((progress: number) => {
    const pct = `${(Math.max(0, Math.min(1, progress)) * 100).toFixed(2)}%`;
    if (progressFillRef.current) {
      progressFillRef.current.style.width = pct;
    }
    if (scrubberRef.current) {
      scrubberRef.current.value = progress.toFixed(4);
    }
  }, []);

  const handleBottleReady = useCallback(() => {
    setIsReady(true);
  }, []);

  const handleIntroComplete = useCallback(() => {
    setHeroRevealed(true);
  }, []);

  const handleReplay = () => {
    setHeroRevealed(false);
    controllerRef.current?.replay();
  };

  if (!webglOk) {
    return (
      <div className="fallback-root">
        <img src="/zenvia-badge.png" alt="ZENVIA Emblem" className="fallback-logo" />
        <h1>ZENVIA</h1>
        <p>Pure &amp; Refreshing Packaged Drinking Water • 1 Litre</p>
        <p className="fallback-note">
          3D interactive view requires WebGL. Please open in a modern mobile or desktop browser.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`studio-root ${backdrop === 'light' ? 'is-light' : ''} ${
        heroRevealed ? 'hero-revealed' : ''
      }`}
    >
      {/* Instant Branded Loader */}
      <div className={`zenvia-loader ${isReady ? 'is-hidden' : ''}`} aria-hidden={isReady}>
        <div className="loader-card">
          <img src="/zenvia-badge.png" alt="ZENVIA" className="loader-emblem" />
          <div className="loader-brand">ZENVIA</div>
          <div className="loader-tag">PURE MOUNTAIN HYDRATION</div>
          <div className="loader-bar">
            <div className="loader-bar-fill" />
          </div>
        </div>
      </div>

      {/* Minimal Luxury Top Header */}
      <header className="studio-header">
        <div className="brand-lockup">
          <img src="/zenvia-badge.png" alt="ZENVIA" className="brand-badge" />
          <div className="brand-block">
            <span className="brand-title">ZENVIA</span>
            <span className="brand-sub">Pure Drinking Water • 1 Litre</span>
          </div>
        </div>

        <div className="header-right">
          <span className="story-pill">{PHASE_CAPTIONS[phase]}</span>
          <button
            type="button"
            className="theme-toggle"
            onClick={() => setBackdrop((b) => (b === 'dark' ? 'light' : 'dark'))}
            aria-label="Toggle studio lighting"
            title={backdrop === 'dark' ? 'Switch to Light Studio' : 'Switch to Dark Studio'}
          >
            {backdrop === 'dark' ? '☀ Light' : '☾ Dark'}
          </button>
          <div className="hint-pill">Drag 360° • Pinch / Scroll to zoom</div>
        </div>
      </header>

      {/* Fullscreen 3D Canvas */}
      <main className="canvas-stage">
        <StudioPreview
          preset={preset}
          presetTrigger={presetTrigger}
          backdrop={backdrop}
          controllerRef={controllerRef}
          onPhaseChange={setPhase}
          onPlayingChange={setIsPlaying}
          onProgressTick={handleProgressTick}
          onIntroComplete={handleIntroComplete}
          onBottleReady={handleBottleReady}
        />
      </main>

      {/* Compact Floating Glass Control Dock (smoothly brightens at end of 4s intro) */}
      <footer className="studio-dock">
        <div className="dock-scrubber" title="Scrub 4s animation timeline">
          <div className="dock-scrubber-track">
            <div ref={progressFillRef} className="dock-scrubber-fill" />
          </div>
          <input
            ref={scrubberRef}
            aria-label="Animation timeline progress"
            type="range"
            min={0}
            max={1}
            step={0.002}
            defaultValue={0}
            onChange={(e) =>
              controllerRef.current?.seek(parseFloat(e.target.value))
            }
          />
        </div>

        <div className="dock-row">
          <div className="dock-group">
            <button
              type="button"
              className="dock-btn primary-btn"
              onClick={() =>
                isPlaying
                  ? controllerRef.current?.pause()
                  : controllerRef.current?.play()
              }
            >
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button type="button" className="dock-btn" onClick={handleReplay}>
              ↻ Replay
            </button>
          </div>

          <div className="dock-divider" />

          <div className="dock-group">
            <button
              type="button"
              className={`dock-btn ${preset === 'front' ? 'active' : ''}`}
              onClick={() => selectPreset('front')}
            >
              Front
            </button>
            <button
              type="button"
              className={`dock-btn ${preset === 'threeQuarter' ? 'active' : ''}`}
              onClick={() => selectPreset('threeQuarter')}
            >
              3/4
            </button>
            <button
              type="button"
              className={`dock-btn ${preset === 'side' ? 'active' : ''}`}
              onClick={() => selectPreset('side')}
            >
              Side
            </button>
            <button
              type="button"
              className={`dock-btn ${preset === 'back' ? 'active' : ''}`}
              onClick={() => selectPreset('back')}
            >
              Back
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
