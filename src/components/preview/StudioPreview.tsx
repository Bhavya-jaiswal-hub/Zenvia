import { Suspense, useEffect, useImperativeHandle, useMemo, useRef, useState, forwardRef } from 'react';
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
import { FacetedZenviaBottle } from '../bottle/FacetedZenviaBottle';
import type { BottleCapRig } from '../bottle/BottleCap';
import type { WaterSplashHandle } from '../effects/WaterSplash';
import {
  computeDualBottleCameraZ,
  DualBottleDirector,
  DUAL_BOTTLE_OFFSET_X,
  FloorGlowRig,
} from '../animation/DualBottleDirector';
import type { AnimationPhase, OpeningController } from '../animation/types';

export type CameraPreset = 'front' | 'threeQuarter' | 'side' | 'back' | 'cap' | 'base';
export type StudioBackdrop = 'light' | 'dark';

function getPresetPosition(preset: CameraPreset, fov: number, aspect: number): {
  pos: [number, number, number];
  target: [number, number, number];
} {
  const z = computeDualBottleCameraZ(fov, aspect);
  switch (preset) {
    case 'front':
      return { pos: [0, 0.16, z], target: [0, 0.08, 0] };
    case 'threeQuarter':
      return { pos: [z * 0.42, 0.65, z * 0.88], target: [0, 0.08, 0] };
    case 'side':
      return { pos: [z * 1.05, 0.16, 0], target: [0, 0.08, 0] };
    case 'back':
      return { pos: [0, 0.16, -z], target: [0, 0.08, 0] };
    case 'cap':
      return { pos: [0.85, 2.05, 2.45], target: [0, 1.15, 0] };
    case 'base':
      return { pos: [0.95, -0.95, 2.65], target: [0, -1.15, 0] };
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
  onIntroComplete?: () => void;
  onBottleReady?: () => void;
}

/**
 * Radial sky-blue bottom-center illumination & floor reflection disc.
 */
const FloorSkyGlow = forwardRef<FloorGlowRig, { isLight: boolean }>(
  function FloorSkyGlow({ isLight }, ref) {
    const discMeshRef = useRef<THREE.Mesh>(null);
    const discMatRef = useRef<THREE.MeshBasicMaterial>(null);
    const lightRef = useRef<THREE.PointLight>(null);

    useImperativeHandle(
      ref,
      () => ({
        get discMat() {
          return discMatRef.current;
        },
        get discMesh() {
          return discMeshRef.current;
        },
        get underLight() {
          return lightRef.current;
        },
      }),
      []
    );

    const glowTex = useMemo(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const grad = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
        grad.addColorStop(0.0, 'rgba(130, 218, 255, 0.95)');
        grad.addColorStop(0.28, 'rgba(66, 178, 245, 0.55)');
        grad.addColorStop(0.62, 'rgba(24, 108, 184, 0.22)');
        grad.addColorStop(1.0, 'rgba(8, 24, 48, 0.0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }, []);

    useEffect(() => {
      return () => {
        glowTex.dispose();
      };
    }, [glowTex]);

    return (
      <group name="sky-blue-floor-glow">
        <mesh
          ref={discMeshRef}
          position={[0, -1.435, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          visible={!isLight}
        >
          <planeGeometry args={[5.4, 3.6]} />
          <meshBasicMaterial
            ref={discMatRef}
            map={glowTex}
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        <pointLight
          ref={lightRef}
          position={[0, -1.18, 0.45]}
          color="#5ec8ff"
          intensity={0}
          distance={5.5}
          decay={2}
        />
      </group>
    );
  }
);

function StudioLighting({ backdrop }: { backdrop: StudioBackdrop }) {
  const isLight = backdrop === 'light';
  return (
    <>
      <ambientLight intensity={isLight ? 0.62 : 0.40} color="#f4f9ff" />
      <directionalLight
        position={[4.2, 6.0, 5.2]}
        intensity={isLight ? 1.45 : 1.5}
        color="#ffffff"
        castShadow
        shadow-mapSize={[512, 512]}
      />
      <directionalLight
        position={[-5.2, 3.0, 2.2]}
        intensity={isLight ? 0.85 : 0.95}
        color="#e8f4ff"
      />
      <directionalLight
        position={[0, 3.5, -5.0]}
        intensity={isLight ? 0.8 : 1.5}
        color="#bfe6ff"
      />

      <Environment resolution={128} frames={1} key={backdrop}>
        <color attach="background" args={[isLight ? '#dde7f1' : '#10243e']} />
        <Lightformer
          form="rect"
          intensity={isLight ? 3.0 : 4.5}
          color="#ffffff"
          position={[-5.2, 0.6, 1.4]}
          scale={[1.6, 8.0, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={isLight ? 2.5 : 4.0}
          color="#eaf6ff"
          position={[5.2, 0.6, 1.2]}
          scale={[1.5, 8.0, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={isLight ? 2.0 : 5.5}
          color="#ffffff"
          position={[-3.4, 0.4, -4.0]}
          scale={[1.1, 7.5, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={isLight ? 2.0 : 5.5}
          color="#cceaff"
          position={[3.4, 0.4, -4.0]}
          scale={[1.1, 7.5, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={isLight ? 1.7 : 2.4}
          color="#ffffff"
          position={[0, 5.4, 0.4]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[5.2, 5.2, 1]}
        />
      </Environment>
    </>
  );
}

function BottleReadyHook({
  splashLeftRef,
  splashRightRef,
  onReady,
}: {
  splashLeftRef: React.RefObject<WaterSplashHandle | null>;
  splashRightRef: React.RefObject<WaterSplashHandle | null>;
  onReady: () => void;
}) {
  const { gl, scene, camera } = useThree();
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current) return;
    firedRef.current = true;
    splashLeftRef.current?.setProgress(0.05);
    splashRightRef.current?.setProgress(0.05);
    gl.compile(scene, camera);
    splashLeftRef.current?.setProgress(0);
    splashRightRef.current?.setProgress(0);
    onReady();
  }, [camera, gl, onReady, scene, splashLeftRef, splashRightRef]);

  return null;
}

function DualSceneRig({
  preset,
  presetTrigger,
  backdrop,
  controllerRef,
  onPhaseChange,
  onPlayingChange,
  onProgressTick,
  onIntroComplete,
  onBottleReady,
}: StudioPreviewProps) {
  const bottleLeftRef = useRef<THREE.Group>(null);
  const bottleRightRef = useRef<THREE.Group>(null);
  const capLeftRef = useRef<BottleCapRig>(null);
  const capRightRef = useRef<BottleCapRig>(null);
  const splashLeftRef = useRef<WaterSplashHandle>(null);
  const splashRightRef = useRef<WaterSplashHandle>(null);
  const floorGlowRef = useRef<FloorGlowRig>(null);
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
      <FloorSkyGlow ref={floorGlowRef} isLight={backdrop === 'light'} />

      <Suspense fallback={null}>
        {/* Left Bottle: Existing Approved Round 1L ZENVIA Bottle */}
        <group position={[-DUAL_BOTTLE_OFFSET_X, 0, 0]} ref={bottleLeftRef}>
          <ZenviaBottle capRef={capLeftRef} splashRef={splashLeftRef} />
        </group>

        {/* Right Bottle: New Faceted/Ribbed 1L ZENVIA Bottle (identical height & width) */}
        <group position={[DUAL_BOTTLE_OFFSET_X, 0, 0]} ref={bottleRightRef}>
          <FacetedZenviaBottle capRef={capRightRef} splashRef={splashRightRef} />
        </group>

        <BottleReadyHook
          splashLeftRef={splashLeftRef}
          splashRightRef={splashRightRef}
          onReady={handleReady}
        />
      </Suspense>

      <DualBottleDirector
        bottleLeftRef={bottleLeftRef}
        bottleRightRef={bottleRightRef}
        capLeftRef={capLeftRef}
        capRightRef={capRightRef}
        splashLeftRef={splashLeftRef}
        splashRightRef={splashRightRef}
        floorGlowRef={floorGlowRef}
        controlsRef={controlsRef}
        controllerRef={controllerRef}
        onPhaseChange={onPhaseChange}
        onPlayingChange={onPlayingChange}
        onProgressTick={onProgressTick}
        onIntroComplete={onIntroComplete}
        ready={bottleReady}
      />

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        enablePan={false}
        minDistance={1.8}
        maxDistance={16.0}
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
  onIntroComplete,
  onBottleReady,
}: StudioPreviewProps) {
  const bgColor = backdrop === 'light' ? '#f4f7fb' : '#050b16';
  const shadowColor = backdrop === 'light' ? '#5e738a' : '#01050c';

  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [0, 0.16, 9.0], fov: 32, near: 0.1, far: 60 }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: backdrop === 'light' ? 1.02 : 1.06,
      }}
    >
      <color attach="background" args={[bgColor]} />
      <StudioLighting backdrop={backdrop} />

      <DualSceneRig
        preset={preset}
        presetTrigger={presetTrigger}
        backdrop={backdrop}
        controllerRef={controllerRef}
        onPhaseChange={onPhaseChange}
        onPlayingChange={onPlayingChange}
        onProgressTick={onProgressTick}
        onIntroComplete={onIntroComplete}
        onBottleReady={onBottleReady}
      />

      <ContactShadows
        position={[0, -1.44, 0]}
        frames={1}
        opacity={backdrop === 'light' ? 0.35 : 0.6}
        scale={7.2}
        blur={2.2}
        far={2.5}
        color={shadowColor}
      />
    </Canvas>
  );
}
