import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Environment,
  Lightformer,
  OrbitControls,
  PerformanceMonitor,
} from '@react-three/drei';
import gsap from 'gsap';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { ZenviaBottle } from '../bottle/ZenviaBottle';
import type { BottleCapRig } from '../bottle/BottleCap';
import type { WaterSplashHandle } from '../effects/WaterSplash';
import {
  computeResponsiveCameraZ,
  OpeningDirector,
} from '../animation/OpeningDirector';
import type { AnimationPhase, OpeningController } from '../animation/types';
import {
  createInitialMotionState,
  type SharedSceneMotion,
} from '../animation/motionState';
import { QualityTier, SCENE_CONFIG } from '../../config/sceneConfig';
import { detectQualityTier } from '../../utils/quality';
import {
  MountainBackdrop,
  type MountainBackdropHandle,
} from '../environment/MountainBackdrop';
import { SceneAtmosphere } from '../environment/SceneAtmosphere';
import { StudioFloor } from '../environment/StudioFloor';
import { Effects } from '../effects/Effects';
import { LightSweepRig } from '../effects/LightSweepRig';

export type CameraPreset = 'front' | 'threeQuarter' | 'side' | 'back' | 'cap' | 'base';
export type StudioBackdrop = 'light' | 'dark';

function getPresetPosition(preset: CameraPreset, fov: number, aspect: number): {
  pos: [number, number, number];
  target: [number, number, number];
} {
  const z = computeResponsiveCameraZ(fov, aspect) * 0.96;
  switch (preset) {
    case 'front':
      return { pos: [0, 0.12, z], target: [0, 0, 0] };
    case 'threeQuarter':
      return { pos: [z * 0.56, 0.72, z * 0.82], target: [0, 0, 0] };
    case 'side':
      return { pos: [z, 0.12, 0], target: [0, 0, 0] };
    case 'back':
      return { pos: [0, 0.12, -z], target: [0, 0, 0] };
    case 'cap':
      return { pos: [0.92, 2.02, 1.42], target: [0, 1.15, 0] };
    case 'base':
      return { pos: [1.18, -0.95, 1.65], target: [0, -1.15, 0] };
  }
}

export interface StudioPreviewProps {
  preset?: CameraPreset;
  presetTrigger?: number;
  backdrop?: StudioBackdrop;
  showBackdrop?: boolean;
  isCanvasVisible?: boolean;
  isActive?: boolean;
  qualityOverride?: QualityTier | 'auto';
  onQualityResolved?: (tier: QualityTier) => void;
  externalMotionRef?: React.MutableRefObject<SharedSceneMotion>;
  scrollActive?: boolean;
  controllerRef: React.RefObject<OpeningController | null>;
  onPhaseChange: (phase: AnimationPhase) => void;
  onPlayingChange: (playing: boolean) => void;
  onProgressTick: (progress: number, timeSec: number) => void;
  onBottleReady?: () => void;
  onCanvasError?: () => void;
}

function StudioLighting({
  backdrop,
}: {
  backdrop: StudioBackdrop;
}) {
  const isLight = backdrop === 'light';
  return (
    <>
      <hemisphereLight
        args={[isLight ? '#ffffff' : '#9ed9ff', isLight ? '#b4cce0' : '#09182b', isLight ? 0.55 : 0.42]}
      />
      <directionalLight
        position={[3.8, 5.8, 4.8]}
        intensity={isLight ? 1.4 : 1.55}
        color="#ffffff"
      />
      <directionalLight position={[-4.8, 2.8, 2.0]} intensity={isLight ? 0.8 : 0.95} color="#e8f4ff" />
      <directionalLight position={[-3.2, 3.6, -4.5]} intensity={isLight ? 0.9 : 1.85} color="#8fe0ff" />
      <directionalLight position={[3.4, 2.6, -4.2]} intensity={isLight ? 0.7 : 1.45} color="#dff3ff" />
      <directionalLight position={[0, -2.5, 3.0]} intensity={0.38} color="#bfe8ff" />

      {/* Crisp alpine-studio procedural HDRI cubemap (zero external download weight) */}
      <Environment resolution={256} frames={1} key={backdrop}>
        <color attach="background" args={[isLight ? '#d8e5f2' : '#0e243e']} />
        {/* Soft upper sky dome */}
        <Lightformer
          form="circle"
          intensity={isLight ? 1.8 : 2.1}
          color="#e8f6ff"
          position={[0, 7, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[14, 14, 1]}
        />
        {/* Left & right vertical studio softbox strips for PET cylindrical highlights */}
        <Lightformer
          form="rect"
          intensity={isLight ? 2.8 : 4.8}
          color="#ffffff"
          position={[-4.6, 0.5, 1.3]}
          scale={[1.25, 8.5, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={isLight ? 2.4 : 4.2}
          color="#eaf6ff"
          position={[4.6, 0.5, 1.1]}
          scale={[1.15, 8.5, 1]}
          target={[0, 0, 0]}
        />
        {/* Teal/icy-white rear rim strips for crisp bottle silhouette separation */}
        <Lightformer
          form="rect"
          intensity={isLight ? 2.2 : 6.0}
          color="#ffffff"
          position={[-3.0, 0.5, -3.9]}
          scale={[0.9, 7.8, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={isLight ? 2.0 : 5.6}
          color="#9be3ff"
          position={[3.0, 0.5, -3.9]}
          scale={[0.9, 7.8, 1]}
          target={[0, 0, 0]}
        />
        {/* Overhead ring catchlight for cap ribs */}
        <Lightformer
          form="ring"
          intensity={isLight ? 1.8 : 2.8}
          color="#ffffff"
          position={[0, 5.4, 0.4]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[4.5, 4.5, 1]}
        />
        {/* Subtle lower glacier bounce for base petaloid refraction */}
        <Lightformer
          form="circle"
          intensity={isLight ? 0.9 : 1.1}
          color="#4ab7ea"
          position={[0, -5.2, 0.5]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[8, 8, 1]}
        />
      </Environment>
    </>
  );
}

/**
 * Fires once ZenviaBottle + textures resolve out of Suspense and warms up
 * WebGL shaders (including WaterSplash) before the animation begins.
 */
function BottleReadyHook({
  splashRef,
  onReady,
}: {
  splashRef: React.RefObject<WaterSplashHandle | null>;
  onReady: () => void;
}) {
  const { gl, scene, camera } = useThree();
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current) return;
    firedRef.current = true;
    splashRef.current?.setProgress(0.05);
    gl.compile(scene, camera);
    splashRef.current?.setProgress(0);
    onReady();
  }, [camera, gl, onReady, scene, splashRef]);

  return null;
}

function SceneRig({
  preset = 'front',
  presetTrigger = 0,
  backdrop = 'dark',
  showBackdrop = true,
  isActive = true,
  qualityTier,
  reducedMotion,
  scrollActive = false,
  isTouchDevice = false,
  motionRef,
  mountainRef,
  controllerRef,
  onPhaseChange,
  onPlayingChange,
  onProgressTick,
  onBottleReady,
}: StudioPreviewProps & {
  qualityTier: QualityTier;
  reducedMotion: boolean;
  isTouchDevice: boolean;
  motionRef: React.MutableRefObject<SharedSceneMotion>;
  mountainRef: React.RefObject<MountainBackdropHandle | null>;
}) {
  const bottleRef = useRef<THREE.Group>(null);
  const capRigRef = useRef<BottleCapRig>(null);
  const splashRef = useRef<WaterSplashHandle>(null);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const [bottleReady, setBottleReady] = useState(false);
  const { camera, size } = useThree();
  const smoothPointerRef = useRef({ x: 0, y: 0 });
  const presetTweenRef = useRef<gsap.core.Tween | null>(null);

  useEffect(() => {
    if (presetTrigger === 0) return;
    const controls = controlsRef.current;
    if (!controls) return;

    controllerRef.current?.releaseCamera();
    controllerRef.current?.alignForPreset();
    presetTweenRef.current?.kill();

    const persp = camera as THREE.PerspectiveCamera;
    const fov = persp.fov || 32;
    const aspect = size.width / Math.max(1, size.height);
    const { pos, target } = getPresetPosition(preset, fov, aspect);

    if (reducedMotion) {
      controls.object.position.set(...pos);
      controls.target.set(...target);
      controls.update();
      return;
    }

    const proxy = {
      px: controls.object.position.x,
      py: controls.object.position.y,
      pz: controls.object.position.z,
      tx: controls.target.x,
      ty: controls.target.y,
      tz: controls.target.z,
    };

    presetTweenRef.current = gsap.to(proxy, {
      px: pos[0],
      py: pos[1],
      pz: pos[2],
      tx: target[0],
      ty: target[1],
      tz: target[2],
      duration: SCENE_CONFIG.animation.presetEaseDuration,
      ease: 'power3.inOut',
      onUpdate: () => {
        controls.object.position.set(proxy.px, proxy.py, proxy.pz);
        controls.target.set(proxy.tx, proxy.ty, proxy.tz);
        controls.update();
      },
    });

    return () => {
      presetTweenRef.current?.kill();
    };
  }, [preset, presetTrigger, controllerRef, camera, size.width, size.height, reducedMotion]);

  useFrame((_, delta) => {
    const m = motionRef.current;
    if (!isActive || m.isPaused) return;
    const lerpFactor = Math.min(1, delta * 5.5);
    smoothPointerRef.current.x += (m.pointerX - smoothPointerRef.current.x) * lerpFactor;
    smoothPointerRef.current.y += (m.pointerY - smoothPointerRef.current.y) * lerpFactor;

    if (showBackdrop) {
      mountainRef.current?.updateParallax(
        smoothPointerRef.current.x,
        smoothPointerRef.current.y,
        m.bottleRotY + m.scrollRotY,
        m.scrollProgress
      );
    }
  });

  const handleReady = () => {
    setBottleReady(true);
    onBottleReady?.();
  };

  return (
    <>
      <StudioLighting backdrop={backdrop} />

      <LightSweepRig motionRef={motionRef} reducedMotion={reducedMotion} />

      <SceneAtmosphere
        backdrop={backdrop}
        qualityTier={qualityTier}
        motionRef={motionRef}
        reducedMotion={reducedMotion}
      />

      <Suspense fallback={null}>
        <ZenviaBottle
          ref={bottleRef}
          capRef={capRigRef}
          splashRef={splashRef}
          qualityTier={qualityTier}
          motionRef={motionRef}
          reducedMotion={reducedMotion}
        />
        <BottleReadyHook splashRef={splashRef} onReady={handleReady} />
      </Suspense>

      <StudioFloor
        backdrop={backdrop}
        qualityTier={qualityTier}
        motionRef={motionRef}
        reducedMotion={reducedMotion}
      />

      <OpeningDirector
        bottleRef={bottleRef}
        capRigRef={capRigRef}
        splashRef={splashRef}
        controlsRef={controlsRef}
        controllerRef={controllerRef}
        onPhaseChange={onPhaseChange}
        onPlayingChange={onPlayingChange}
        onProgressTick={onProgressTick}
        ready={bottleReady}
        paused={!isActive}
        motionRef={motionRef}
        reducedMotion={reducedMotion}
      />

      <OrbitControls
        ref={controlsRef}
        enabled={!scrollActive && !isTouchDevice}
        enableDamping
        dampingFactor={0.07}
        enablePan={false}
        minDistance={1.3}
        maxDistance={12.0}
        minPolarAngle={0.2}
        maxPolarAngle={Math.PI - 0.15}
        onStart={() => {
          presetTweenRef.current?.kill();
          controllerRef.current?.releaseCamera();
        }}
      />

      <Effects
        qualityTier={qualityTier}
        backdrop={backdrop}
        reducedMotion={reducedMotion}
      />
    </>
  );
}

export function StudioPreview({
  preset = 'front',
  presetTrigger = 0,
  backdrop = 'dark',
  showBackdrop = true,
  isCanvasVisible = true,
  isActive = true,
  qualityOverride = 'auto',
  onQualityResolved,
  externalMotionRef,
  scrollActive = false,
  controllerRef,
  onPhaseChange,
  onPlayingChange,
  onProgressTick,
  onBottleReady,
  onCanvasError,
}: StudioPreviewProps) {
  const [capabilities] = useState(() => detectQualityTier());
  const [adaptiveTier, setAdaptiveTier] = useState<QualityTier>(capabilities.tier);
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(pointer: coarse)').matches
      : false
  );
  const internalMotionRef = useRef<SharedSceneMotion>(createInitialMotionState());
  const motionRef = externalMotionRef ?? internalMotionRef;
  const mountainRef = useRef<MountainBackdropHandle>(null);

  const activeTier: QualityTier =
    qualityOverride === 'auto' ? adaptiveTier : qualityOverride;

  useEffect(() => {
    onQualityResolved?.(activeTier);
  }, [activeTier, onQualityResolved]);

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => setIsTouchDevice(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!isActive || isTouchDevice) return;
    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      motionRef.current.pointerX = Math.max(-1, Math.min(1, nx));
      motionRef.current.pointerY = Math.max(-1, Math.min(1, ny));
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [isActive, isTouchDevice, motionRef]);

  const dprMax = SCENE_CONFIG.qualityPresets[activeTier].dprMax;
  const frameloopMode = !isCanvasVisible || isActive ? 'always' : 'demand';

  return (
    <div className="stage-shell">
      {showBackdrop && (
        <MountainBackdrop
          ref={mountainRef}
          backdrop={backdrop}
          reducedMotion={capabilities.prefersReducedMotion}
        />
      )}

      <Canvas
        className={`hero-canvas ${isCanvasVisible ? 'is-visible' : ''}`}
        frameloop={frameloopMode}
        dpr={[1, dprMax]}
        camera={{ position: [0, 0.12, 5.56], fov: 32, near: 0.1, far: 60 }}
        style={{ touchAction: isTouchDevice ? 'pan-y' : 'none' }}
        onCreated={({ gl }) => {
          const ctx = gl.getContext();
          if (!ctx) {
            onCanvasError?.();
            return;
          }
          gl.domElement.addEventListener(
            'webglcontextlost',
            (e) => {
              e.preventDefault();
              onCanvasError?.();
            },
            { once: true }
          );
        }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: backdrop === 'light' ? 1.02 : 1.06,
        }}
      >
        <PerformanceMonitor
          flipflops={2}
          bounds={(hz) => [Math.min(45, hz * 0.75), hz]}
          onDecline={() => {
            if (qualityOverride !== 'auto' || !isActive) return;
            setAdaptiveTier((prev) =>
              prev === 'high' ? 'medium' : prev === 'medium' ? 'low' : 'low'
            );
          }}
        />
        <SceneRig
          preset={preset}
          presetTrigger={presetTrigger}
          backdrop={backdrop}
          showBackdrop={showBackdrop}
          isActive={isActive}
          qualityTier={activeTier}
          reducedMotion={capabilities.prefersReducedMotion}
          scrollActive={scrollActive}
          isTouchDevice={isTouchDevice}
          motionRef={motionRef}
          mountainRef={mountainRef}
          controllerRef={controllerRef}
          onPhaseChange={onPhaseChange}
          onPlayingChange={onPlayingChange}
          onProgressTick={onProgressTick}
          onBottleReady={onBottleReady}
        />
      </Canvas>
    </div>
  );
}
