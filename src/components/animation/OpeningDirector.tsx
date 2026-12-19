import { useEffect, useImperativeHandle, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { BottleCapRig } from '../bottle/BottleCap';
import type { WaterSplashHandle } from '../effects/WaterSplash';
import type { OpeningController } from './types';

type SingleBottlePhase =
  | 'INITIAL'
  | 'UNSCREWING'
  | 'SEAL_RELEASED'
  | 'CAP_DETACHED'
  | 'CAP_RETURNING'
  | 'CLOSING'
  | 'COMPLETED';

interface OpeningDirectorProps {
  bottleRef: React.RefObject<THREE.Group | null>;
  capRigRef: React.RefObject<BottleCapRig | null>;
  splashRef: React.RefObject<WaterSplashHandle | null>;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  controllerRef: React.Ref<OpeningController | null>;
  onPhaseChange: (phase: SingleBottlePhase) => void;
  onPlayingChange: (playing: boolean) => void;
  onProgressTick: (progress: number, timeSec: number) => void;
  ready?: boolean;
  autoPlay?: boolean;
}

export const OPENING_TOTAL_DURATION = 4.5;

/**
 * Computes responsive camera distance so the entire bottle + detached floating cap
 * (~3.30 units tall) stays comfortably framed with top/bottom breathing room on any
 * laptop, desktop, or mobile viewport.
 */
export function computeResponsiveCameraZ(fovDeg: number, aspect: number): number {
  const halfFovRad = (fovDeg * Math.PI) / 360;
  const tanHalf = Math.tan(halfFovRad);
  // Target ~5.05 units of vertical frustum height so 3.30-unit open assembly has ~35% breathing room
  const zForHeight = 5.05 / 2 / tanHalf;
  // Ensure horizontal fit on narrower screens
  const zForWidth = 2.2 / 2 / (tanHalf * Math.max(aspect, 0.55));
  return Math.max(zForHeight, zForWidth);
}

interface AnimState {
  capLift: number;
  capSpin: number;
  capTiltX: number;
  capTiltZ: number;
  tamperDrop: number;
  tabsScaleY: number;
  tabsVisible: number;
  splashProgress: number;
  bottleRotY: number;
  camZoomFactor: number;
  camXOffset: number;
  camY: number;
  targetY: number;
}

const INITIAL_STATE: AnimState = {
  capLift: 0,
  capSpin: 0,
  capTiltX: 0,
  capTiltZ: 0,
  tamperDrop: 0,
  tabsScaleY: 1,
  tabsVisible: 1,
  splashProgress: 0,
  bottleRotY: 0,
  camZoomFactor: 1.04,
  camXOffset: 0,
  camY: 0.28,
  targetY: 0.16,
};

function phaseFromTime(t: number): SingleBottlePhase {
  if (t <= 0.02) return 'INITIAL';
  if (t < 1.15) return 'UNSCREWING';
  if (t < 1.55) return 'SEAL_RELEASED';
  if (t < 2.2) return 'CAP_DETACHED';
  if (t < 2.75) return 'CAP_RETURNING';
  if (t < 3.35) return 'CLOSING';
  return 'COMPLETED';
}

export function OpeningDirector({
  bottleRef,
  capRigRef,
  splashRef,
  controlsRef,
  controllerRef,
  onPhaseChange,
  onPlayingChange,
  onProgressTick,
  ready = true,
  autoPlay = true,
}: OpeningDirectorProps) {
  const { camera, size } = useThree();
  const stateRef = useRef<AnimState>({ ...INITIAL_STATE });
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const cameraOwnedByAnimRef = useRef<boolean>(true);
  const lastPhaseRef = useRef<SingleBottlePhase>('INITIAL');
  const hasAutoPlayedRef = useRef<boolean>(false);
  const sizeRef = useRef(size);
  sizeRef.current = size;

  const applyObjects = () => {
    const s = stateRef.current;
    const rig = capRigRef.current;
    if (rig?.upperCap) {
      rig.upperCap.position.set(0, s.capLift, 0);
      rig.upperCap.rotation.set(s.capTiltX, s.capSpin, s.capTiltZ);
    }
    if (rig?.tamperBand) {
      rig.tamperBand.position.set(0, s.tamperDrop, 0);
    }
    if (rig?.bridgeTabs) {
      rig.bridgeTabs.scale.set(1, s.tabsScaleY, 1);
      rig.bridgeTabs.visible = s.tabsVisible > 0.5;
    }
    if (bottleRef.current) {
      bottleRef.current.rotation.y = s.bottleRotY;
    }
    if (splashRef.current) {
      splashRef.current.setProgress(s.splashProgress);
    }
  };

  const applyCamera = () => {
    if (!cameraOwnedByAnimRef.current) return;
    const s = stateRef.current;
    const aspect = sizeRef.current.width / Math.max(1, sizeRef.current.height);
    const fov = (camera as THREE.PerspectiveCamera).fov || 32;
    const baseZ = computeResponsiveCameraZ(fov, aspect);
    const camZ = baseZ * s.camZoomFactor;

    camera.position.set(s.camXOffset, s.camY, camZ);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, s.targetY, 0);
      controlsRef.current.update();
    } else {
      camera.lookAt(0, s.targetY, 0);
    }
  };

  const syncTick = () => {
    applyObjects();
    applyCamera();
    const tl = tlRef.current;
    if (!tl) return;
    const t = tl.time();
    onProgressTick(tl.progress(), t);
    const nextPhase = phaseFromTime(t);
    if (nextPhase !== lastPhaseRef.current) {
      lastPhaseRef.current = nextPhase;
      onPhaseChange(nextPhase);
    }
  };

  useEffect(() => {
    const s = stateRef.current;
    Object.assign(s, INITIAL_STATE);

    const tl = gsap.timeline({
      paused: true,
      onUpdate: syncTick,
      onComplete: () => {
        onPlayingChange(false);
        if (lastPhaseRef.current !== 'COMPLETED') {
          lastPhaseRef.current = 'COMPLETED';
          onPhaseChange('COMPLETED');
        }
      },
    });

    // 0.0s – 0.6s: SMOOTH BOTTLE ENTRANCE (full bottle visible inside viewport)
    tl.to(
      s,
      {
        camZoomFactor: 0.96,
        camY: 0.24,
        targetY: 0.16,
        duration: 0.6,
        ease: 'power2.inOut',
      },
      0
    );

    // 0.6s – 4.4s: CONTINUOUS 360° Y-AXIS BOTTLE ROTATION
    // Starts right after entrance and runs concurrently through opening, splash, and closing
    tl.to(
      s,
      {
        bottleRotY: Math.PI * 2,
        duration: 3.8,
        ease: 'power1.inOut',
      },
      0.6
    );

    // 0.6s – 1.5s: SKY-BLUE CAP UNSCREWS, BREAKS SEAL & RISES VISIBLY
    // Synchronized counter-clockwise rotation (1.5 turns) & thread-pitch lift
    tl.to(
      s,
      {
        capSpin: -Math.PI * 3.0,
        capLift: 0.152,
        duration: 0.55,
        ease: 'power1.inOut',
      },
      0.6
    );

    // Tamper-evident seal tension & clean break (0.72s – 1.2s)
    tl.to(
      s,
      {
        tabsScaleY: 1.8,
        duration: 0.22,
        ease: 'power1.in',
      },
      0.72
    );
    tl.to(
      s,
      {
        tabsScaleY: 0.2,
        duration: 0.14,
        ease: 'power2.out',
      },
      0.94
    );
    tl.set(s, { tabsVisible: 0 }, 1.08);
    tl.to(
      s,
      {
        tamperDrop: -0.008,
        duration: 0.25,
        ease: 'power2.out',
      },
      0.96
    );

    // Cap clears threads & rises smoothly to detached position (1.15s – 1.5s)
    tl.to(
      s,
      {
        capLift: 0.42,
        capSpin: -Math.PI * 3.3,
        capTiltZ: 0.012,
        capTiltX: -0.006,
        duration: 0.35,
        ease: 'power2.out',
      },
      1.15
    );

    // Subtle camera shift during opening (responsive distance keeps full assembly framed)
    tl.to(
      s,
      {
        camXOffset: 0.58,
        camY: 0.40,
        camZoomFactor: 0.98,
        targetY: 0.22,
        duration: 0.9,
        ease: 'power2.inOut',
      },
      0.6
    );

    // 1.44s – 2.26s: SHORT, ELEGANT WATER SPLASH + FLOATING CAP
    tl.to(
      s,
      {
        splashProgress: 1,
        duration: 0.82,
        ease: 'none',
      },
      1.44
    );
    tl.to(
      s,
      {
        capLift: 0.45,
        capSpin: -Math.PI * 3.55,
        capTiltZ: 0.006,
        capTiltX: -0.003,
        duration: 0.38,
        ease: 'sine.inOut',
      },
      1.5
    ).to(
      s,
      {
        capLift: 0.42,
        capSpin: -Math.PI * 3.65,
        capTiltZ: 0,
        capTiltX: 0,
        duration: 0.32,
        ease: 'sine.inOut',
      },
      1.88
    );

    // 2.2s – 3.3s: CAP RETURNS DOWNWARD & SCREWS BACK ONTO NECK
    // 2.2s – 2.75s: Smooth vertical return to thread engagement
    tl.to(
      s,
      {
        capLift: 0.152,
        capSpin: -Math.PI * 3.0,
        capTiltZ: 0,
        capTiltX: 0,
        duration: 0.55,
        ease: 'power2.inOut',
      },
      2.2
    );

    // 2.75s – 3.3s: Reverse clockwise screw rotation & seating (tamper tabs stay broken)
    tl.to(
      s,
      {
        capSpin: 0,
        capLift: 0,
        duration: 0.55,
        ease: 'power1.inOut',
      },
      2.75
    );

    // Camera glides back smoothly to front hero composition
    tl.to(
      s,
      {
        camXOffset: 0.14,
        camY: 0.22,
        camZoomFactor: 0.96,
        targetY: 0.10,
        duration: 1.1,
        ease: 'power2.inOut',
      },
      2.2
    );

    // 3.3s – 4.5s: FINAL BOTTLE SETTLING HERO SHOT
    tl.to(
      s,
      {
        camXOffset: 0,
        camY: 0.18,
        camZoomFactor: 0.96,
        targetY: 0.08,
        duration: 1.2,
        ease: 'power2.out',
      },
      3.3
    );

    tl.duration(OPENING_TOTAL_DURATION);
    tlRef.current = tl;
    syncTick();

    return () => {
      tl.kill();
      tlRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Start the 4.5s intro only once bottle textures & shaders are ready (prevents lag on first play)
  useEffect(() => {
    if (!ready || !autoPlay || hasAutoPlayedRef.current || !tlRef.current) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    hasAutoPlayedRef.current = true;
    cameraOwnedByAnimRef.current = true;
    onPlayingChange(true);
    tlRef.current.play(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, autoPlay]);

  // Re-apply responsive camera on viewport resize or while timeline is playing
  useFrame(() => {
    if (cameraOwnedByAnimRef.current) {
      applyCamera();
    }
  });

  useImperativeHandle(
    controllerRef,
    () => ({
      play: () => {
        const tl = tlRef.current;
        if (!tl) return;
        cameraOwnedByAnimRef.current = true;
        if (tl.progress() >= 0.999) {
          tl.progress(0);
        }
        onPlayingChange(true);
        tl.play();
      },
      pause: () => {
        const tl = tlRef.current;
        if (!tl) return;
        tl.pause();
        onPlayingChange(false);
      },
      replay: () => {
        const tl = tlRef.current;
        if (!tl) return;
        cameraOwnedByAnimRef.current = true;
        Object.assign(stateRef.current, INITIAL_STATE);
        tl.pause(0);
        syncTick();
        onPlayingChange(true);
        tl.play(0);
      },
      reset: () => {
        const tl = tlRef.current;
        if (!tl) return;
        cameraOwnedByAnimRef.current = true;
        tl.pause(0);
        Object.assign(stateRef.current, INITIAL_STATE);
        syncTick();
        onPlayingChange(false);
        lastPhaseRef.current = 'INITIAL';
        onPhaseChange('INITIAL');
      },
      seek: (progress: number) => {
        const tl = tlRef.current;
        if (!tl) return;
        cameraOwnedByAnimRef.current = true;
        tl.pause();
        onPlayingChange(false);
        tl.progress(Math.max(0, Math.min(1, progress)));
        syncTick();
      },
      releaseCamera: () => {
        cameraOwnedByAnimRef.current = false;
        if (tlRef.current?.isActive()) {
          tlRef.current.pause();
          onPlayingChange(false);
        }
      },
    }),
    [onPhaseChange, onPlayingChange]
  );

  return null;
}
