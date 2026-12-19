import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
} from '@react-three/drei';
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

export type CameraPreset = 'front' | 'threeQuarter' | 'side' | 'back' | 'cap' | 'base';
export type StudioBackdrop = 'light' | 'dark';

function getPresetPosition(preset: CameraPreset, fov: number, aspect: number): {
  pos: [number, number, number];
  target: [number, number, number];
} {
  const z = computeResponsiveCameraZ(fov, aspect) * 0.96;
  switch (preset) {
    case 'front':
      return { pos: [0, 0.14, z], target: [0, 0.08, 0] };
    case 'threeQuarter':
      return { pos: [z * 0.56, 0.72, z * 0.82], target: [0, 0.08, 0] };
    case 'side':
      return { pos: [z, 0.14, 0], target: [0, 0.08, 0] };
    case 'back':
      return { pos: [0, 0.14, -z], target: [0, 0.08, 0] };
    case 'cap':
      return { pos: [0.92, 2.02, 1.42], target: [0, 1.15, 0] };
    case 'base':
      return { pos: [1.18, -0.95, 1.65], target: [0, -1.15, 0] };
  }
}

interface StudioPreviewProps {
  preset: CameraPreset;
  presetTrigger: number;
  backdrop: StudioBackdrop;
  controllerRef: React.RefObject<OpeningController | null>;
  onPhaseChange: (phase: AnimationPhase) => void;
  onPlayingChange: (playing: boolean) => void;
  onProgressTick: (progress: number, timeSec: number) => void;
  onBottleReady?: () => void;
}

function StudioLighting({ backdrop }: { backdrop: StudioBackdrop }) {
  const isLight = backdrop === 'light';
  return (
    <>
      <ambientLight intensity={isLight ? 0.62 : 0.38} color="#f4f9ff" />
      <directionalLight
        position={[3.8, 5.8, 4.8]}
        intensity={isLight ? 1.45 : 1.5}
        color="#ffffff"
        castShadow
        shadow-mapSize={[512, 512]}
      />
      <directionalLight position={[-4.8, 2.8, 2.0]} intensity={isLight ? 0.85 : 0.9} color="#e8f4ff" />
      <directionalLight position={[-3.5, 3.5, -4.5]} intensity={isLight ? 0.85 : 1.6} color="#cde9ff" />
      <directionalLight position={[0, -2.5, 3.0]} intensity={0.4} color="#ffffff" />

      <Environment resolution={128} frames={1} key={backdrop}>
        <color attach="background" args={[isLight ? '#dde7f1' : '#10243e']} />
        <Lightformer
          form="rect"
          intensity={isLight ? 3.0 : 4.5}
          color="#ffffff"
          position={[-4.6, 0.6, 1.2]}
          scale={[1.4, 8.0, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={isLight ? 2.5 : 4.0}
          color="#eaf6ff"
          position={[4.6, 0.6, 1.0]}
          scale={[1.3, 8.0, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={isLight ? 2.0 : 5.5}
          color="#ffffff"
          position={[-3.1, 0.4, -3.9]}
          scale={[0.95, 7.5, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={isLight ? 2.0 : 5.5}
          color="#cceaff"
          position={[3.1, 0.4, -3.9]}
          scale={[0.95, 7.5, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={isLight ? 1.7 : 2.4}
          color="#ffffff"
          position={[0, 5.4, 0.4]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[4.5, 4.5, 1]}
        />
      </Environment>
    </>
  );
}

/**
 * Fires once ZenviaBottle + textures resolve out of Suspense and warms up
 * WebGL shaders (including WaterSplash) before the 4.5s animation begins.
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
    // Briefly make splash compiled & warm without showing it, then hide immediately
    splashRef.current?.setProgress(0.05);
    gl.compile(scene, camera);
    splashRef.current?.setProgress(0);
    onReady();
  }, [camera, gl, onReady, scene, splashRef]);

  return null;
}

function SceneRig({
  preset,
  presetTrigger,
  controllerRef,
  onPhaseChange,
  onPlayingChange,
  onProgressTick,
  onBottleReady,
}: Omit<StudioPreviewProps, 'backdrop'>) {
  const bottleRef = useRef<THREE.Group>(null);
  const capRigRef = useRef<BottleCapRig>(null);
  const splashRef = useRef<WaterSplashHandle>(null);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const [bottleReady, setBottleReady] = useState(false);
  const { camera, size } = useThree();

  useEffect(() => {
    if (presetTrigger === 0) return;
    const controls = controlsRef.current;
    if (!controls) return;
    controllerRef.current?.releaseCamera();
    const fov = (camera as THREE.PerspectiveCamera).fov || 32;
    const aspect = size.width / Math.max(1, size.height);
    const { pos, target } = getPresetPosition(preset, fov, aspect);
    controls.object.position.set(...pos);
    controls.target.set(...target);
    controls.update();
  }, [preset, presetTrigger, controllerRef, camera, size.width, size.height]);

  const handleReady = () => {
    setBottleReady(true);
    onBottleReady?.();
  };

  return (
    <>
      <Suspense fallback={null}>
        <ZenviaBottle ref={bottleRef} capRef={capRigRef} splashRef={splashRef} />
        <BottleReadyHook splashRef={splashRef} onReady={handleReady} />
      </Suspense>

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
      />

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        enablePan={false}
        minDistance={1.3}
        maxDistance={12.0}
        minPolarAngle={0.2}
        maxPolarAngle={Math.PI - 0.15}
        onStart={() => controllerRef.current?.releaseCamera()}
      />
    </>
  );
}

export function StudioPreview({
  preset,
  presetTrigger,
  backdrop,
  controllerRef,
  onPhaseChange,
  onPlayingChange,
  onProgressTick,
  onBottleReady,
}: StudioPreviewProps) {
  const bgColor = backdrop === 'light' ? '#f4f7fb' : '#071222';
  const shadowColor = backdrop === 'light' ? '#5e738a' : '#020812';

  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [0, 0.28, 8.8], fov: 32, near: 0.1, far: 60 }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: backdrop === 'light' ? 1.02 : 1.06,
      }}
    >
      <color attach="background" args={[bgColor]} />
      <StudioLighting backdrop={backdrop} />

      <SceneRig
        preset={preset}
        presetTrigger={presetTrigger}
        controllerRef={controllerRef}
        onPhaseChange={onPhaseChange}
        onPlayingChange={onPlayingChange}
        onProgressTick={onProgressTick}
        onBottleReady={onBottleReady}
      />

      <ContactShadows
        position={[0, -1.44, 0]}
        frames={1}
        opacity={backdrop === 'light' ? 0.35 : 0.55}
        scale={5.5}
        blur={2.2}
        far={2.5}
        color={shadowColor}
      />
    </Canvas>
  );
}
