import { Component, type ErrorInfo, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { StudioPreview } from './components/preview/StudioPreview';
import type { AnimationPhase, OpeningController } from './components/animation/types';
import {
  createInitialMotionState,
  type SharedSceneMotion,
} from './components/animation/motionState';
import { MountainBackdrop } from './components/environment/MountainBackdrop';
import { ProductsSection, type ProductPackKey } from './components/products/ProductsSection';
import { QualityReportSection } from './components/quality/QualityReportSection';
import { BulkOrderSection, type SelectedPackRequest } from './components/order/BulkOrderSection';
import { FeedbackSection } from './components/feedback/FeedbackSection';
import { DistributorSection } from './components/distributor/DistributorSection';
import { FooterSection } from './components/footer/FooterSection';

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

interface SceneErrorBoundaryProps {
  onError: () => void;
  children: ReactNode;
}

interface SceneErrorBoundaryState {
  hasError: boolean;
}

class SceneErrorBoundary extends Component<SceneErrorBoundaryProps, SceneErrorBoundaryState> {
  state: SceneErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SceneErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export function App() {
  const [phase, setPhase] = useState<AnimationPhase>('INITIAL');
  const [is3dReady, setIs3dReady] = useState(false);
  const [threeFailed, setThreeFailed] = useState(false);
  const [isHeroInView, setIsHeroInView] = useState(true);
  const [isTabHidden, setIsTabHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false,
  );
  const [webglOk] = useState(() => hasWebGLSupport());
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const [selectedPackRequest, setSelectedPackRequest] =
    useState<SelectedPackRequest | null>(null);
  const selectionNonceRef = useRef(0);
  const heroSlotRef = useRef<HTMLDivElement | null>(null);

  const motionRef = useRef<SharedSceneMotion>(createInitialMotionState());
  const controllerRef = useRef<OpeningController | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setPrefersReducedMotion(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onVisibility = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    const el = heroSlotRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsHeroInView(entry.isIntersecting);
        }
      },
      { rootMargin: '120px 0px', threshold: 0.01 },
    );
    observer.observe(el);
    return () => observer.disconnect();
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
    setIs3dReady(true);
  }, []);

  const handleThreeError = useCallback(() => {
    setThreeFailed(true);
    setIs3dReady(false);
  }, []);

  const handleCornerControl = () => {
    if (phase === 'COMPLETED') {
      controllerRef.current?.replay();
    } else {
      controllerRef.current?.skip();
    }
  };

  const handleSelectProductPack = useCallback((key: ProductPackKey) => {
    selectionNonceRef.current += 1;
    setSelectedPackRequest({ key, nonce: selectionNonceRef.current });
  }, []);

  const shouldMount3d = webglOk && !prefersReducedMotion && !threeFailed;
  const show3dActive = shouldMount3d && is3dReady;
  const isHeroActive = isHeroInView && !isTabHidden;
  const isCompleted = phase === 'COMPLETED';

  return (
    <div className="app-shell">
      {/* Top Sticky Header */}
      <header className="site-header">
        <a href="#top" className="header-brand">
          <img
            src="/zenvia-badge.png"
            alt="ZENVIA"
            width={32}
            height={32}
            loading="lazy"
            decoding="async"
            className="header-badge"
          />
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

        <div ref={heroSlotRef} className="hero-bottle-slot">
          {!shouldMount3d && (
            <MountainBackdrop backdrop="dark" reducedMotion={true} />
          )}

          {shouldMount3d && (
            <SceneErrorBoundary onError={handleThreeError}>
              <StudioPreview
                backdrop="dark"
                showBackdrop={true}
                isCanvasVisible={is3dReady}
                isActive={isHeroActive}
                externalMotionRef={motionRef}
                controllerRef={controllerRef}
                onPhaseChange={handlePhaseChange}
                onPlayingChange={handlePlayingChange}
                onProgressTick={handleProgressTick}
                onBottleReady={handleBottleReady}
                onCanvasError={handleThreeError}
              />
            </SceneErrorBoundary>
          )}

          <img
            src="/images/products/zenvia-1l-160.webp"
            srcSet="/images/products/zenvia-1l-160.webp 160w, /images/products/zenvia-1l-300.webp 300w"
            sizes="92px"
            width={160}
            height={515}
            fetchPriority="high"
            loading="eager"
            decoding="async"
            alt="ZENVIA 1 Litre packaged drinking water bottle with blue ribbed cap and mountain label"
            aria-hidden={show3dActive}
            className={`hero-poster ${show3dActive ? 'is-faded' : ''}`}
          />

          {show3dActive && (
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

      {/* Our Products, Quality Report, Bulk Order, Feedback & Distributor Sections */}
      <main className="page-main">
        <ProductsSection onSelectPack={handleSelectProductPack} />

        <QualityReportSection />

        <BulkOrderSection selectedPackRequest={selectedPackRequest} />

        <FeedbackSection />

        <DistributorSection />
      </main>

      <FooterSection />
    </div>
  );
}

export default App;
