import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SharedSceneMotion } from '../animation/motionState';

interface LightSweepRigProps {
  motionRef: React.MutableRefObject<SharedSceneMotion>;
  reducedMotion?: boolean;
}

/**
 * Commercial specular light sweep: once the bottle settles back to front,
 * a crisp highlight light sweeps diagonally across the PET body, label, and cap.
 */
export function LightSweepRig({
  motionRef,
  reducedMotion = false,
}: LightSweepRigProps) {
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(() => {
    const light = lightRef.current;
    if (!light) return;
    const p = motionRef.current.lightSweepProgress;
    if (reducedMotion || p <= 0.001 || p >= 0.999) {
      light.intensity = 0;
      return;
    }

    // Diagonal sweep from upper-left front to lower-right front
    const x = THREE.MathUtils.lerp(-2.5, 2.5, p);
    const y = THREE.MathUtils.lerp(1.9, -1.1, p);
    const bell = Math.sin(p * Math.PI);
    light.position.set(x, y, 2.15);
    light.intensity = bell * bell * 9.5;
  });

  return (
    <pointLight
      ref={lightRef}
      color="#e8f8ff"
      intensity={0}
      distance={7.5}
      decay={1.6}
    />
  );
}
