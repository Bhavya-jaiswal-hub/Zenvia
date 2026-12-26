import { useCallback, useEffect, useRef, useState } from 'react';
import { useProgress } from '@react-three/drei';
import { StudioPreview } from './components/preview/StudioPreview';
import type { AnimationPhase, OpeningController } from './components/animation/types';
import {
  createInitialMotionState,
  type SharedSceneMotion,
} from './components/animation/motionState';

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
  const [phase, setPhase] = useState<AnimationPhase>('INITIAL');
  const [isReady, setIsReady] = useState(false);
  const [webglOk] = useState(() => hasWebGLSupport());

  const { progress: assetProgress } = useProgress();
  const motionRef = useRef<SharedSceneMotion>(createInitialMotionState());
  const controllerRef = useRef<OpeningController | null>(null);

  // Safety fallback: never keep loader stuck if browser suspends fast
  useEffect(() => {
    const timer = window.setTimeout(() => setIsReady(true), 2500);
    return () => window.clearTimeout(timer);
  }, []);

  const handleProgressTick = useCallback((_progress: number) => {
    // Timeline ticks at 60fps via shared motionRef without React re-renders
  }, []);

  const handlePlayingChange = useCallback((_playing: boolean) => {
    // Playback state is reflected through phase updates
  }, []);

  const handlePhaseChange = useCallback((nextPhase: AnimationPhase) => {
    setPhase(nextPhase);
  }, []);

  const handleBottleReady = useCallback(() => {
    setIsReady(true);
  }, []);

  const handleCornerControl = () => {
    if (phase === 'COMPLETED') {
      controllerRef.current?.replay();
    } else {
      controllerRef.current?.skip();
    }
  };

  const loaderPct = isReady ? 100 : Math.max(18, Math.round(assetProgress));
  const isCompleted = phase === 'COMPLETED';

  return (
    <div className="app-shell">
      {/* Branded Light Preloader */}
      <div className={`zenvia-loader ${isReady ? 'is-hidden' : ''}`} aria-hidden={isReady}>
        <div className="loader-card">
          <img src="/zenvia-badge.png" alt="ZENVIA" className="loader-emblem" />
          <div className="loader-brand">ZENVIA</div>
          <div className="loader-tag">PACKAGED DRINKING WATER • 1 LITRE</div>
          <div
            className="loader-bar"
            role="progressbar"
            aria-valuenow={loaderPct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="loader-bar-fill" style={{ width: `${loaderPct}%` }} />
          </div>
        </div>
      </div>

      {/* Top Sticky Header */}
      <header className="site-header">
        <a href="#top" className="header-brand">
          <img src="/zenvia-badge.png" alt="ZENVIA" className="header-badge" />
          <span className="header-wordmark-group">
            <span className="header-title">ZENVIA</span>
            <span className="header-sub">1 Litre</span>
          </span>
        </a>
      </header>

      {/* 1. Hero Section (360x640 above the fold) */}
      <section id="top" aria-labelledby="hero-heading" className="hero-section">
        <h1 id="hero-heading" className="hero-heading">
          ZENVIA Packaged Drinking Water
        </h1>

        <div className="hero-bottle-slot">
          {webglOk ? (
            <>
              <StudioPreview
                backdrop="dark"
                showBackdrop={true}
                externalMotionRef={motionRef}
                controllerRef={controllerRef}
                onPhaseChange={handlePhaseChange}
                onPlayingChange={handlePlayingChange}
                onProgressTick={handleProgressTick}
                onBottleReady={handleBottleReady}
              />
              <button
                type="button"
                className="bottle-corner-btn"
                onClick={handleCornerControl}
                aria-label={isCompleted ? 'Replay bottle animation' : 'Skip intro animation'}
              >
                <span className="material-symbols-outlined bottle-corner-icon" aria-hidden="true">
                  {isCompleted ? 'replay' : 'skip_next'}
                </span>
                <span>{isCompleted ? 'Replay' : 'Skip'}</span>
              </button>
            </>
          ) : (
            <div className="hero-fallback">
              <img
                src="/zenvia-badge.png"
                alt="ZENVIA 1 Litre Packaged Drinking Water"
                className="hero-fallback-logo"
              />
              <p className="hero-fallback-title">1 Litre Packaged Drinking Water</p>
              <p className="hero-fallback-note">
                Interactive 3D view requires WebGL. Use the quick actions below.
              </p>
            </div>
          )}
        </div>

        {/* 3 Hero Action Buttons: Order, Feedback, Quality report */}
        <div className="hero-actions" role="navigation" aria-label="Quick actions">
          <a href="#order" className="btn-primary">
            <span className="material-symbols-outlined btn-icon" aria-hidden="true">
              shopping_bag
            </span>
            <span>Order</span>
          </a>

          <div className="hero-actions-row">
            <a href="#feedback" className="btn-secondary">
              <span className="material-symbols-outlined btn-icon" aria-hidden="true">
                star
              </span>
              <span>Feedback</span>
            </a>

            <a href="#quality-report" className="btn-secondary">
              <span className="material-symbols-outlined btn-icon" aria-hidden="true">
                science
              </span>
              <span>Quality report</span>
            </a>
          </div>
        </div>
      </section>

      {/* Placeholder target sections for Steps 2-4 */}
      <main className="page-main">
        <section
          id="quality-report"
          aria-labelledby="quality-heading"
          className="placeholder-section"
        >
          <h2 id="quality-heading" className="section-heading">
            Quality report
          </h2>
          <div className="card-elevated">
            <p className="section-sub">
              Batch quality report lookup will appear here.
            </p>
          </div>
        </section>

        <section id="order" aria-labelledby="order-heading" className="placeholder-section">
          <h2 id="order-heading" className="section-heading">
            Bulk order
          </h2>
          <div className="card-elevated">
            <p className="section-sub">
              1 Litre case order enquiry form will appear here.
            </p>
          </div>
        </section>

        <section
          id="feedback"
          aria-labelledby="feedback-heading"
          className="placeholder-section"
        >
          <h2 id="feedback-heading" className="section-heading">
            Feedback &amp; complaints
          </h2>
          <div className="card-elevated">
            <p className="section-sub">
              Bottle rating and issue reporting form will appear here.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
