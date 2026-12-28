import { forwardRef, useImperativeHandle, useRef } from 'react';
import { SCENE_CONFIG } from '../../config/sceneConfig';
import type { StudioBackdrop } from '../preview/StudioPreview';

export interface MountainBackdropHandle {
  updateParallax: (
    pointerX: number,
    pointerY: number,
    bottleRotY: number,
    scrollProgress: number
  ) => void;
}

interface MountainBackdropProps {
  backdrop: StudioBackdrop;
  reducedMotion?: boolean;
}

/**
 * Layered atmospheric mountain silhouettes + radial glow + subtle frosted "ZENVIA"
 * wordmark sitting behind the transparent 3D WebGL canvas.
 * Updated directly via DOM transforms for zero-rerender 60fps parallax.
 */
export const MountainBackdrop = forwardRef<MountainBackdropHandle, MountainBackdropProps>(
  function MountainBackdrop({ backdrop, reducedMotion = false }, ref) {
    const layerRefs = useRef<(HTMLDivElement | null)[]>([null, null, null, null]);
    const wordmarkRef = useRef<HTMLDivElement>(null);
    const glowRef = useRef<HTMLDivElement>(null);
    const lastParallaxRef = useRef({ px: NaN, py: NaN, rot: NaN, sc: NaN });

    useImperativeHandle(
      ref,
      () => ({
        updateParallax: (pointerX, pointerY, bottleRotY, scrollProgress) => {
          if (reducedMotion) return;

          const rotNorm = Math.sin(bottleRotY * 0.5);
          const last = lastParallaxRef.current;
          if (
            Math.abs(pointerX - last.px) < 0.0008 &&
            Math.abs(pointerY - last.py) < 0.0008 &&
            Math.abs(rotNorm - last.rot) < 0.0008 &&
            Math.abs(scrollProgress - last.sc) < 0.0008
          ) {
            return;
          }
          last.px = pointerX;
          last.py = pointerY;
          last.rot = rotNorm;
          last.sc = scrollProgress;

          const {
            mountainParallaxMouse,
            mountainParallaxRot,
            mountainParallaxScroll,
          } = SCENE_CONFIG.environment;

          for (let i = 0; i < 4; i++) {
            const el = layerRefs.current[i];
            if (!el) continue;
            const mx = -pointerX * mountainParallaxMouse[i] + rotNorm * mountainParallaxRot[i];
            const my =
              -pointerY * (mountainParallaxMouse[i] * 0.35) +
              scrollProgress * mountainParallaxScroll[i];
            el.style.transform = `translate3d(${mx.toFixed(2)}px, ${my.toFixed(2)}px, 0)`;
          }

          if (wordmarkRef.current) {
            const wx = -pointerX * 10 + rotNorm * 6;
            const wy = -pointerY * 5 + scrollProgress * 26;
            const wOpacity = Math.max(0.06, 1 - scrollProgress * 1.4);
            wordmarkRef.current.style.transform = `translate3d(calc(-50% + ${wx.toFixed(
              1
            )}px), calc(-50% + ${wy.toFixed(1)}px), 0)`;
            wordmarkRef.current.style.opacity = wOpacity.toFixed(3);
          }

          if (glowRef.current) {
            const gx = -pointerX * 18;
            const gy = -pointerY * 12;
            glowRef.current.style.transform = `translate3d(calc(-50% + ${gx.toFixed(
              1
            )}px), calc(-50% + ${gy.toFixed(1)}px), 0)`;
          }
        },
      }),
      [reducedMotion]
    );

    const isLight = backdrop === 'light';
    const colors = isLight
      ? ['#d4e4f2', '#bfd5e8', '#a8c3dc', '#8fb0cf']
      : SCENE_CONFIG.colors.mountainLayers;

    return (
      <div
        className={`mountain-backdrop ${isLight ? 'is-light' : ''}`}
        aria-hidden="true"
      >
        {/* Radial teal/aqua spotlight halo behind bottle */}
        <div ref={glowRef} className="backdrop-radial-glow" />

        {/* Subtle frosted / outline ZENVIA typography partially hidden behind bottle */}
        <div ref={wordmarkRef} className="backdrop-wordmark">
          ZENVIA
        </div>

        {/* Layer 0: Distant alpine peaks (lightest atmospheric haze) */}
        <div
          ref={(el) => {
            layerRefs.current[0] = el;
          }}
          className="mountain-layer mountain-layer-0"
        >
          <svg viewBox="0 0 1440 420" preserveAspectRatio="none">
            <path
              d="M0,420 L0,255 L110,188 L225,232 L365,126 L510,210 L650,142 L775,198 L915,108 L1065,195 L1215,134 L1340,192 L1440,152 L1440,420 Z"
              fill={colors[0]}
              fillOpacity={isLight ? 0.55 : 0.72}
            />
          </svg>
        </div>

        {/* Layer 1: Mid-distant glacier ridge */}
        <div
          ref={(el) => {
            layerRefs.current[1] = el;
          }}
          className="mountain-layer mountain-layer-1"
        >
          <svg viewBox="0 0 1440 420" preserveAspectRatio="none">
            <path
              d="M0,420 L0,290 L145,220 L280,268 L420,178 L585,256 L720,196 L870,262 L1020,164 L1175,244 L1315,198 L1440,248 L1440,420 Z"
              fill={colors[1]}
              fillOpacity={isLight ? 0.65 : 0.85}
            />
          </svg>
        </div>

        {/* Layer 2: Mid-foreground mountain slopes */}
        <div
          ref={(el) => {
            layerRefs.current[2] = el;
          }}
          className="mountain-layer mountain-layer-2"
        >
          <svg viewBox="0 0 1440 420" preserveAspectRatio="none">
            <path
              d="M0,420 L0,322 L170,258 L330,308 L490,235 L660,312 L810,254 L960,318 L1120,238 L1285,302 L1440,264 L1440,420 Z"
              fill={colors[2]}
              fillOpacity={isLight ? 0.75 : 0.92}
            />
          </svg>
        </div>

        {/* Layer 3: Deep foreground valley framing */}
        <div
          ref={(el) => {
            layerRefs.current[3] = el;
          }}
          className="mountain-layer mountain-layer-3"
        >
          <svg viewBox="0 0 1440 420" preserveAspectRatio="none">
            <path
              d="M0,420 L0,348 L210,305 L395,355 L580,328 L740,368 L920,334 L1125,362 L1295,310 L1440,338 L1440,420 Z"
              fill={colors[3]}
            />
          </svg>
        </div>

        {/* Atmospheric mist gradient vignette at horizon */}
        <div className="mountain-horizon-fade" />
      </div>
    );
  }
);
