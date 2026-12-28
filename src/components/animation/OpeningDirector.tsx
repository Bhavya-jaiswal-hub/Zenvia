import { useEffect, useImperativeHandle, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { BottleCapRig } from '../bottle/BottleCap';
import type { WaterSplashHandle } from '../effects/WaterSplash';
import type { OpeningController } from './types';
import type { SharedSceneMotion } from './motionState';
import { SCENE_CONFIG } from '../../config/sceneConfig';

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
  paused?: boolean;
  motionRef?: React.MutableRefObject<SharedSceneMotion>;
  reducedMotion?: boolean;
}

const INTRO_OFFSET = SCENE_CONFIG.animation.introDuration; // 0.95s
export const OPENING_TOTAL_DURATION = SCENE_CONFIG.animation.totalDuration; // 5.45s

/**
 * Computes responsive camera distance so the entire bottle + detached floating cap
 * (~3.30 units tall) stays comfortably framed with top/bottom breathing room on any
 * laptop, desktop, or mobile viewport.
 */
export function computeResponsiveCameraZ(fovDeg: number, aspect: number): number {
  const halfFovRad = (fovDeg * Math.PI) / 360;
  const tanHalf = Math.tan(halfFovRad);
  const zForHeight = 3.32 / 2 / tanHalf;
  const zForWidth = 2.2 / 2 / (tanHalf * Math.max(aspect, 0.55));
  return Math.max(zForHeight, zForWidth);
}

interface AnimState {
  introRiseY: number;
  introMistDensity: number;
  floorRippleProgress: number;
  lightSweepProgress: number;
  sloshIntensity: number;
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
  camFovOffset: number;
}

const INITIAL_STATE: AnimState = {
  introRiseY: -0.50,
  introMistDensity: 1.0,
  floorRippleProgress: 0,
  lightSweepProgress: 0,
  sloshIntensity: 0,
  capLift: 0,
  capSpin: 0,
  capTiltX: 0,
  capTiltZ: 0,
  tamperDrop: 0,
  tabsScaleY: 1,
  tabsVisible: 1,
  splashProgress: 0,
  bottleRotY: 0,
  camZoomFactor: 1.12,
  camXOffset: 0,
  camY: 0.24,
  targetY: 0.08,
  camFovOffset: 2.5,
};

const REDUCED_SETTLED_STATE: AnimState = {
  ...INITIAL_STATE,
  introRiseY: 0,
  introMistDensity: 0.25,
  camZoomFactor: 0.96,
  camY: 0.12,
  targetY: 0.0,
  camFovOffset: 0,
};

function phaseFromTime(t: number): SingleBottlePhase {
  if (t <= INTRO_OFFSET + 0.04) return 'INITIAL';
  const mt = t - INTRO_OFFSET;
  if (mt < 1.15) return 'UNSCREWING';
  if (mt < 1.55) return 'SEAL_RELEASED';
  if (mt < 2.2) return 'CAP_DETACHED';
  if (mt < 2.75) return 'CAP_RETURNING';
  if (mt < 3.35) return 'CLOSING';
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
  paused = false,
  motionRef,
  reducedMotion = false,
}: OpeningDirectorProps) {
  const { camera, size } = useThree();
  const stateRef = useRef<AnimState>(
    reducedMotion ? { ...REDUCED_SETTLED_STATE } : { ...INITIAL_STATE }
  );
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const cameraOwnedByAnimRef = useRef<boolean>(true);
  const lastPhaseRef = useRef<SingleBottlePhase>(
    reducedMotion ? 'COMPLETED' : 'INITIAL'
  );
  const hasAutoPlayedRef = useRef<boolean>(false);
  const pausedByVisibilityRef = useRef<boolean>(false);
  const sizeRef = useRef(size);
  sizeRef.current = size;

  // Idle & pointer tilt accumulators
  const idleTimeRef = useRef(0);
  const idleRotYRef = useRef(0);
  const smoothTiltXRef = useRef(0);
  const smoothTiltZRef = useRef(0);

  const applyObjects = (idleBobY = 0, tiltX = 0, tiltZ = 0) => {
    const s = stateRef.current;
    const m = motionRef?.current;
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
      bottleRef.current.position.y = s.introRiseY + idleBobY;
      bottleRef.current.rotation.set(
        tiltX,
        s.bottleRotY + idleRotYRef.current + (m?.scrollRotY ?? 0),
        tiltZ
      );
    }
    if (splashRef.current) {
      splashRef.current.setProgress(s.splashProgress);
    }
    if (m) {
      m.bottleRotY = s.bottleRotY + idleRotYRef.current;
      m.introRiseY = s.introRiseY;
      m.introMistDensity = s.introMistDensity;
      m.floorRippleProgress = s.floorRippleProgress;
      m.lightSweepProgress = s.lightSweepProgress;
      m.sloshIntensity = s.sloshIntensity;
      m.capLift = s.capLift;
      m.capSpin = s.capSpin;
    }
  };

  const applyCamera = () => {
    const m = motionRef?.current;
    const scrollActive = m?.scrollActive ?? false;
    if (!cameraOwnedByAnimRef.current && !scrollActive) return;

    const s = stateRef.current;
    const aspect = sizeRef.current.width / Math.max(1, sizeRef.current.height);
    const persp = camera as THREE.PerspectiveCamera;
    const baseFov = persp.fov || 32;

    const baseZ = computeResponsiveCameraZ(baseFov, aspect);
    const camZ =
      baseZ *
      (scrollActive ? 0.96 * (m?.scrollCamZFactor ?? 1) : s.camZoomFactor);
    const camX = scrollActive ? m?.scrollCamX ?? 0 : s.camXOffset;
    const camY = scrollActive ? 0.18 + (m?.scrollCamY ?? 0) : s.camY;
    const targetX = scrollActive ? m?.scrollTargetX ?? 0 : 0;
    const targetY = scrollActive ? 0.08 + (m?.scrollTargetY ?? 0) : s.targetY;

    camera.position.set(camX, camY, camZ);
    if (controlsRef.current) {
      controlsRef.current.target.set(targetX, targetY, 0);
      controlsRef.current.update();
    } else {
      camera.lookAt(targetX, targetY, 0);
    }
  };

  const syncProgressOnly = () => {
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

  const syncTick = () => {
    applyObjects(0, smoothTiltXRef.current, smoothTiltZRef.current);
    applyCamera();
    syncProgressOnly();
  };

  useEffect(() => {
    const s = stateRef.current;
    Object.assign(s, reducedMotion ? REDUCED_SETTLED_STATE : INITIAL_STATE);

    const tl = gsap.timeline({
      paused: true,
      onUpdate: syncProgressOnly,
      onComplete: () => {
        if (motionRef) {
          motionRef.current.isTimelinePlaying = false;
          motionRef.current.isTimelineCompleted = true;
        }
        // Hand camera control back smoothly to OrbitControls after timeline ends
        cameraOwnedByAnimRef.current = false;
        onPlayingChange(false);
        if (lastPhaseRef.current !== 'COMPLETED') {
          lastPhaseRef.current = 'COMPLETED';
          onPhaseChange('COMPLETED');
        }
      },
    });

    const T = INTRO_OFFSET;

    // 0.0s – 0.95s: CINEMATIC INTRO — bottle rises out of mist + floor ripple + camera dolly in
    tl.to(
      s,
      {
        introRiseY: 0,
        duration: 0.95,
        ease: 'power3.out',
      },
      0
    );
    tl.to(
      s,
      {
        introMistDensity: 0.25,
        duration: 1.15,
        ease: 'power2.out',
      },
      0.05
    );
    tl.to(
      s,
      {
        floorRippleProgress: 1,
        duration: 1.25,
        ease: 'power2.out',
      },
      0.12
    );
    tl.to(
      s,
      {
        camZoomFactor: 1.00,
        camY: 0.18,
        camFovOffset: 0.5,
        duration: 0.95,
        ease: 'power2.out',
      },
      0
    );

    // T + 0.0s – T + 0.6s: Smooth hero framing settle (~85% resting height)
    tl.to(
      s,
      {
        camZoomFactor: 0.96,
        camY: 0.12,
        targetY: 0.0,
        camFovOffset: 0,
        duration: 0.6,
        ease: 'power2.inOut',
      },
      T
    );

    // T + 0.6s – T + 4.4s: CONTINUOUS 360° Y-AXIS BOTTLE ROTATION
    tl.to(
      s,
      {
        bottleRotY: Math.PI * 2,
        duration: 3.8,
        ease: 'power1.inOut',
      },
      T + 0.6
    );

    // T + 0.6s – T + 1.15s: Cap unscrews counter-clockwise along helical threads
    tl.to(
      s,
      {
        capSpin: -Math.PI * 3.0,
        capLift: 0.152,
        duration: 0.55,
        ease: 'power1.inOut',
      },
      T + 0.6
    );

    // Tamper-evident seal tension & clean break
    tl.to(
      s,
      {
        tabsScaleY: 1.8,
        duration: 0.22,
        ease: 'power1.in',
      },
      T + 0.72
    );
    tl.to(
      s,
      {
        tabsScaleY: 0.2,
        duration: 0.14,
        ease: 'power2.out',
      },
      T + 0.94
    );
    tl.set(s, { tabsVisible: 0 }, T + 1.08);
    tl.to(
      s,
      {
        tamperDrop: -0.008,
        duration: 0.25,
        ease: 'power2.out',
      },
      T + 0.96
    );

    // Cap clears threads & rises with crisp overshoot + spin
    tl.to(
      s,
      {
        capLift: 0.445,
        capSpin: -Math.PI * 3.55,
        capTiltZ: 0.016,
        capTiltX: -0.008,
        duration: 0.37,
        ease: 'back.out(1.7)',
      },
      T + 1.15
    );

    // Zoom out only while cap lifts & splashes so cap + droplets never clip
    tl.to(
      s,
      {
        camXOffset: 0.36,
        camY: 0.40,
        camZoomFactor: 1.32,
        targetY: 0.26,
        duration: 0.9,
        ease: 'power2.inOut',
      },
      T + 0.6
    );

    // Water splash + liquid slosh boost + floating cap
    tl.to(
      s,
      {
        splashProgress: 1,
        duration: 0.85,
        ease: 'none',
      },
      T + 1.42
    );
    tl.to(
      s,
      {
        sloshIntensity: 1,
        duration: 0.25,
        ease: 'power2.out',
      },
      T + 1.42
    ).to(
      s,
      {
        sloshIntensity: 0,
        duration: 0.9,
        ease: 'power2.out',
      },
      T + 1.75
    );

    tl.to(
      s,
      {
        capLift: 0.455,
        capSpin: -Math.PI * 3.65,
        capTiltZ: 0.006,
        capTiltX: -0.003,
        duration: 0.36,
        ease: 'sine.inOut',
      },
      T + 1.52
    ).to(
      s,
      {
        capLift: 0.42,
        capSpin: -Math.PI * 3.72,
        capTiltZ: 0,
        capTiltX: 0,
        duration: 0.32,
        ease: 'sine.inOut',
      },
      T + 1.88
    );

    // Cap returns downward & screws back onto neck with crisp micro-bounce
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
      T + 2.2
    );

    tl.to(
      s,
      {
        capSpin: 0,
        duration: 0.52,
        ease: 'power1.inOut',
      },
      T + 2.75
    );
    tl.to(
      s,
      {
        capLift: 0,
        duration: 0.44,
        ease: 'power2.inOut',
      },
      T + 2.75
    )
      .to(
        s,
        {
          capLift: 0.012,
          duration: 0.07,
          ease: 'power1.out',
        },
        T + 3.19
      )
      .to(
        s,
        {
          capLift: 0,
          duration: 0.09,
          ease: 'bounce.out',
        },
        T + 3.26
      );

    // Camera glides back smoothly to 85% resting hero composition
    tl.to(
      s,
      {
        camXOffset: 0.08,
        camY: 0.18,
        camZoomFactor: 1.02,
        targetY: 0.06,
        duration: 1.1,
        ease: 'power2.inOut',
      },
      T + 2.2
    );

    // Final hero settle + specular light sweep across bottle & label
    tl.to(
      s,
      {
        camXOffset: 0,
        camY: 0.12,
        camZoomFactor: 0.96,
        targetY: 0.0,
        duration: 1.2,
        ease: 'power2.out',
      },
      T + 3.3
    );

    tl.to(
      s,
      {
        lightSweepProgress: 1,
        duration: SCENE_CONFIG.animation.lightSweepDuration,
        ease: 'power1.inOut',
      },
      T + 3.6
    );

    tl.duration(OPENING_TOTAL_DURATION);
    tlRef.current = tl;
    if (reducedMotion) {
      tl.progress(1);
    }
    syncTick();

    return () => {
      tl.kill();
      tlRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Start the intro only once bottle textures & shaders are ready
  useEffect(() => {
    if (!ready || !autoPlay || hasAutoPlayedRef.current || !tlRef.current) return;
    if (reducedMotion) {
      hasAutoPlayedRef.current = true;
      if (motionRef) {
        motionRef.current.isTimelineCompleted = true;
      }
      onPhaseChange('COMPLETED');
      onPlayingChange(false);
      return;
    }

    hasAutoPlayedRef.current = true;
    cameraOwnedByAnimRef.current = true;
    if (motionRef) {
      motionRef.current.isPaused = paused;
      motionRef.current.isTimelinePlaying = !paused;
      motionRef.current.isTimelineCompleted = false;
    }
    if (paused) {
      pausedByVisibilityRef.current = true;
      onPlayingChange(false);
    } else {
      onPlayingChange(true);
      tlRef.current.play(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, autoPlay]);

  // Pause/resume GSAP timeline and idle loop cleanly when hero goes offscreen or tab hides
  useEffect(() => {
    const tl = tlRef.current;
    if (motionRef) {
      motionRef.current.isPaused = paused;
    }
    if (!tl) return;

    if (paused) {
      if (tl.isActive()) {
        pausedByVisibilityRef.current = true;
        tl.pause();
        if (motionRef) motionRef.current.isTimelinePlaying = false;
        onPlayingChange(false);
      }
    } else if (pausedByVisibilityRef.current) {
      pausedByVisibilityRef.current = false;
      if (tl.progress() < 0.999) {
        if (motionRef) motionRef.current.isTimelinePlaying = true;
        onPlayingChange(true);
        tl.play();
      }
    }
  }, [paused, motionRef, onPlayingChange]);

  // Frame loop: responsive camera + post-intro idle bob/rotation + cursor parallax tilt
  useFrame((_, delta) => {
    if (paused) return;
    const dt = Math.min(delta, 0.05);
    const m = motionRef?.current;
    const tl = tlRef.current;
    const isPaused = m?.isPaused ?? false;
    const isActive = tl?.isActive() ?? false;
    const scrollActive = m?.scrollActive ?? false;

    if (cameraOwnedByAnimRef.current || scrollActive) {
      applyCamera();
    }

    // Idle motion runs gently after timeline completes (and stops when paused)
    let idleBobY = 0;
    if (!reducedMotion && !isPaused && !isActive && (m?.isTimelineCompleted || (tl && tl.progress() >= 0.99))) {
      idleTimeRef.current += dt;
      idleBobY =
        Math.sin(idleTimeRef.current * SCENE_CONFIG.animation.idleBobSpeed) *
        SCENE_CONFIG.animation.idleBobAmplitude;
      if (!scrollActive) {
        idleRotYRef.current += dt * SCENE_CONFIG.animation.idleRotateSpeed;
      }
    }

    // Subtle cursor-based tilt parallax
    const targetTiltX =
      reducedMotion || isPaused || scrollActive
        ? 0
        : -(m?.pointerY ?? 0) * SCENE_CONFIG.animation.cursorTiltStrength;
    const targetTiltZ =
      reducedMotion || isPaused || scrollActive
        ? 0
        : -(m?.pointerX ?? 0) * SCENE_CONFIG.animation.cursorTiltStrength * 0.7;
    const tiltLerp = Math.min(1, dt * 6);
    smoothTiltXRef.current += (targetTiltX - smoothTiltXRef.current) * tiltLerp;
    smoothTiltZRef.current += (targetTiltZ - smoothTiltZRef.current) * tiltLerp;

    applyObjects(idleBobY, smoothTiltXRef.current, smoothTiltZRef.current);
  });

  useImperativeHandle(
    controllerRef,
    () => ({
      play: () => {
        const tl = tlRef.current;
        if (!tl) return;
        if (motionRef) {
          motionRef.current.isPaused = false;
          motionRef.current.isTimelinePlaying = true;
        }
        cameraOwnedByAnimRef.current = true;
        if (tl.progress() >= 0.999) {
          idleRotYRef.current = 0;
          idleTimeRef.current = 0;
          if (motionRef) motionRef.current.isTimelineCompleted = false;
          tl.progress(0);
        }
        onPlayingChange(true);
        tl.play();
      },
      pause: () => {
        const tl = tlRef.current;
        if (!tl) return;
        if (motionRef) {
          motionRef.current.isPaused = true;
          motionRef.current.isTimelinePlaying = false;
        }
        tl.pause();
        onPlayingChange(false);
      },
      replay: () => {
        const tl = tlRef.current;
        if (!tl) return;
        idleRotYRef.current = 0;
        idleTimeRef.current = 0;
        cameraOwnedByAnimRef.current = true;
        if (motionRef) {
          motionRef.current.isPaused = false;
          motionRef.current.isTimelinePlaying = true;
          motionRef.current.isTimelineCompleted = false;
        }
        Object.assign(stateRef.current, INITIAL_STATE);
        tl.pause(0);
        syncTick();
        onPlayingChange(true);
        tl.play(0);
      },
      skip: () => {
        const tl = tlRef.current;
        if (!tl) return;
        idleRotYRef.current = 0;
        idleTimeRef.current = 0;
        cameraOwnedByAnimRef.current = false;
        if (motionRef) {
          motionRef.current.isPaused = false;
          motionRef.current.isTimelinePlaying = false;
          motionRef.current.isTimelineCompleted = true;
        }
        tl.pause();
        tl.progress(1);
        syncTick();
        onPlayingChange(false);
        if (lastPhaseRef.current !== 'COMPLETED') {
          lastPhaseRef.current = 'COMPLETED';
          onPhaseChange('COMPLETED');
        }
      },
      reset: () => {
        const tl = tlRef.current;
        if (!tl) return;
        idleRotYRef.current = 0;
        idleTimeRef.current = 0;
        cameraOwnedByAnimRef.current = true;
        if (motionRef) {
          motionRef.current.isPaused = false;
          motionRef.current.isTimelinePlaying = false;
          motionRef.current.isTimelineCompleted = false;
        }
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
        idleRotYRef.current = 0;
        cameraOwnedByAnimRef.current = true;
        if (motionRef) {
          motionRef.current.isPaused = true;
          motionRef.current.isTimelinePlaying = false;
          motionRef.current.isTimelineCompleted = progress >= 0.99;
        }
        tl.pause();
        onPlayingChange(false);
        tl.progress(Math.max(0, Math.min(1, progress)));
        syncTick();
      },
      releaseCamera: () => {
        cameraOwnedByAnimRef.current = false;
        if (motionRef) {
          motionRef.current.isTimelinePlaying = false;
        }
        if (tlRef.current?.isActive()) {
          tlRef.current.pause();
          onPlayingChange(false);
        }
      },
      alignForPreset: () => {
        // Smoothly unwind any accumulated idle rotation so Front/3/4/Side/Back face exact label angles
        const twoPi = Math.PI * 2;
        const remainder = ((idleRotYRef.current % twoPi) + twoPi) % twoPi;
        const target =
          remainder > Math.PI
            ? idleRotYRef.current + (twoPi - remainder)
            : idleRotYRef.current - remainder;
        gsap.to(idleRotYRef, {
          current: target,
          duration: SCENE_CONFIG.animation.presetEaseDuration,
          ease: 'power3.inOut',
        });
      },
      setIdlePaused: (paused: boolean) => {
        if (motionRef) {
          motionRef.current.isPaused = paused;
        }
      },
    }),
    [motionRef, onPhaseChange, onPlayingChange]
  );

  return null;
}
