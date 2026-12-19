import { useCallback, useEffect, useRef, useState } from 'react';
import { useProgress } from '@react-three/drei';
import {
  CameraPreset,
  StudioBackdrop,
  StudioPreview,
} from './components/preview/StudioPreview';
import type { AnimationPhase, OpeningController } from './components/animation/types';
import {
  createInitialMotionState,
  type SharedSceneMotion,
} from './components/animation/motionState';
import { ScrollStory } from './components/scroll/ScrollStory';
import type { QualityTier } from './config/sceneConfig';
import { detectQualityTier } from './utils/quality';
import {
  playSealClick,
  playWaterSplash,
  unlockAudio,
} from './utils/soundEffects';

const PHASE_CAPTIONS: Record<AnimationPhase, string> = {
  INITIAL: 'Pure Mountain Hydration',
  UNSCREWING: 'Unsealing Freshness',
  SEAL_RELEASED: 'Tamper-Evident Purity',
  CAP_DETACHED: 'Crystal Refreshment',
  CAP_RETURNING: 'Precision Closure',
  CLOSING: 'Sealed for Purity',
  COMPLETED: 'ZENVIA • 1 Litre',
};

const QUALITY_CYCLE: Array<QualityTier | 'auto'> = ['auto', 'high', 'medium', 'low'];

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
  const [phase, setPhase] = useState<AnimationPhase>('INITIAL');
  const [isPlaying, setIsPlaying] = useState(false);
  const [idlePaused, setIdlePaused] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [qualityOverride, setQualityOverride] = useState<QualityTier | 'auto'>('auto');
  const [resolvedQuality, setResolvedQuality] = useState<QualityTier>('high');
  const [scrollActive, setScrollActive] = useState(false);
  const [webglOk] = useState(() => hasWebGLSupport());
  const [prefersReducedMotion] = useState(() => detectQualityTier().prefersReducedMotion);

  const { progress: assetProgress } = useProgress();
  const motionRef = useRef<SharedSceneMotion>(createInitialMotionState());
  const controllerRef = useRef<OpeningController | null>(null);
  const progressFillRef = useRef<HTMLDivElement>(null);
  const scrubberRef = useRef<HTMLInputElement>(null);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  // Safety fallback: never keep loader stuck if browser suspends fast
  useEffect(() => {
    const timer = window.setTimeout(() => setIsReady(true), 2500);
    return () => window.clearTimeout(timer);
  }, []);

  const selectPreset = (next: CameraPreset) => {
    if (scrollActive) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setPreset(next);
    setPresetTrigger((n) => n + 1);
  };

  // Direct DOM update keeps 60fps animation free of React re-renders
  const handleProgressTick = useCallback((progress: number) => {
    const pct = `${(Math.max(0, Math.min(1, progress)) * 100).toFixed(2)}%`;
    if (progressFillRef.current) {
      progressFillRef.current.style.width = pct;
    }
    if (scrubberRef.current) {
      scrubberRef.current.value = progress.toFixed(4);
    }
  }, []);

  const handlePhaseChange = useCallback((nextPhase: AnimationPhase) => {
    setPhase(nextPhase);
    if (!soundEnabledRef.current) return;
    if (nextPhase === 'SEAL_RELEASED') {
      playSealClick();
    } else if (nextPhase === 'CAP_DETACHED') {
      playWaterSplash();
    }
  }, []);

  const handleBottleReady = useCallback(() => {
    setIsReady(true);
  }, []);

  const toggleSound = () => {
    if (!soundEnabled) {
      unlockAudio();
    }
    setSoundEnabled((prev) => !prev);
  };

  const toggleIdlePause = () => {
    setIdlePaused((prev) => {
      const next = !prev;
      controllerRef.current?.setIdlePaused?.(next);
      return next;
    });
  };

  const cycleQuality = () => {
    setQualityOverride((curr) => {
      const idx = QUALITY_CYCLE.indexOf(curr);
      return QUALITY_CYCLE[(idx + 1) % QUALITY_CYCLE.length];
    });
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

  const loaderPct = isReady ? 100 : Math.max(18, Math.round(assetProgress));

  return (
    <div className={`studio-root ${backdrop === 'light' ? 'is-light' : ''}`}>
      {/* Branded Preloader with Asset Progress */}
      <div className={`zenvia-loader ${isReady ? 'is-hidden' : ''}`} aria-hidden={isReady}>
        <div className="loader-card">
          <img src="/zenvia-badge.png" alt="ZENVIA" className="loader-emblem" />
          <div className="loader-brand">ZENVIA</div>
          <div className="loader-tag">PURE MOUNTAIN HYDRATION</div>
          <div className="loader-bar" role="progressbar" aria-valuenow={loaderPct} aria-valuemin={0} aria-valuemax={100}>
            <div className="loader-bar-fill" style={{ width: `${loaderPct}%` }} />
          </div>
        </div>
      </div>

      {/* Minimal Luxury Top Header */}
      <header className="studio-header">
        <div className="brand-lockup">
          <img src="/zenvia-badge.png" alt="ZENVIA" className="brand-badge" />
          <div className="brand-block">
            <h1 className="brand-title">ZENVIA</h1>
            <span className="brand-sub">Pure Drinking Water • 1 Litre</span>
          </div>
        </div>

        <div className="header-right">
          <span className="story-pill">{PHASE_CAPTIONS[phase]}</span>
          {phase === 'COMPLETED' && !prefersReducedMotion && (
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleIdlePause}
              aria-label={idlePaused ? 'Resume idle motion' : 'Pause idle motion'}
              aria-pressed={idlePaused}
              title={idlePaused ? 'Resume subtle idle motion' : 'Pause subtle idle motion'}
            >
              {idlePaused ? '▶ Motion' : '⏸ Motion'}
            </button>
          )}
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleSound}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Unmute sound effects'}
            aria-pressed={soundEnabled}
            title={soundEnabled ? 'Sound On (click to mute)' : 'Sound Off (click to unmute)'}
          >
            {soundEnabled ? '🔊 Sound' : '🔇 Muted'}
          </button>
          <button
            type="button"
            className="theme-toggle quality-toggle"
            onClick={cycleQuality}
            aria-label={`Graphics quality: ${qualityOverride} (${resolvedQuality})`}
            title="Cycle graphics quality tier"
          >
            {qualityOverride === 'auto'
              ? `Auto (${resolvedQuality.toUpperCase()})`
              : resolvedQuality.toUpperCase()}
          </button>
          <button
            type="button"
            className="theme-toggle"
            onClick={() => setBackdrop((b) => (b === 'dark' ? 'light' : 'dark'))}
            aria-label="Toggle studio lighting"
            title={backdrop === 'dark' ? 'Switch to Light Studio' : 'Switch to Dark Studio'}
          >
            {backdrop === 'dark' ? '☀ Light' : '☾ Dark'}
          </button>
          <div className="hint-pill">Drag 360° • Scroll story</div>
        </div>
      </header>

      {/* Pinned Fullscreen 3D Canvas Stage */}
      <div className="pinned-stage">
        <main className={`canvas-stage ${scrollActive ? 'is-scroll-locked' : ''}`}>
          <StudioPreview
            preset={preset}
            presetTrigger={presetTrigger}
            backdrop={backdrop}
            qualityOverride={qualityOverride}
            onQualityResolved={setResolvedQuality}
            externalMotionRef={motionRef}
            scrollActive={scrollActive}
            controllerRef={controllerRef}
            onPhaseChange={handlePhaseChange}
            onPlayingChange={setIsPlaying}
            onProgressTick={handleProgressTick}
            onBottleReady={handleBottleReady}
          />
        </main>
      </div>

      {/* Scroll Storytelling Sections (Source, Purity, Packaging / Label) */}
      <ScrollStory
        motionRef={motionRef}
        reducedMotion={prefersReducedMotion}
        onScrollActiveChange={setScrollActive}
      />

      {/* Compact Floating Glass Control Dock */}
      <footer className="studio-dock" aria-label="3D bottle playback and view controls">
        <div className="dock-scrubber" title="Scrub animation timeline">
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
            onChange={(e) => {
              if (scrollActive) window.scrollTo({ top: 0, behavior: 'smooth' });
              controllerRef.current?.seek(parseFloat(e.target.value));
            }}
          />
        </div>

        <div className="dock-row">
          <div className="dock-group">
            <button
              type="button"
              className="dock-btn primary-btn"
              aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
              onClick={() => {
                if (scrollActive) window.scrollTo({ top: 0, behavior: 'smooth' });
                if (isPlaying) {
                  setIdlePaused(true);
                  controllerRef.current?.pause();
                } else {
                  setIdlePaused(false);
                  controllerRef.current?.play();
                }
              }}
            >
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              className="dock-btn"
              aria-label="Replay intro animation"
              onClick={() => {
                if (scrollActive) window.scrollTo({ top: 0, behavior: 'smooth' });
                setIdlePaused(false);
                controllerRef.current?.replay();
              }}
            >
              ↻ Replay
            </button>
          </div>

          <div className="dock-divider" />

          <div className="dock-group" role="group" aria-label="Camera angle presets">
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
