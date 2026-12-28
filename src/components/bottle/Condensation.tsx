import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { QualityTier, SCENE_CONFIG } from '../../config/sceneConfig';
import type { SharedSceneMotion } from '../animation/motionState';

interface CondensationProps {
  qualityTier: QualityTier;
  motionRef?: React.MutableRefObject<SharedSceneMotion>;
  reducedMotion?: boolean;
}

interface RunnerSeed {
  angle: number;
  startY: number;
  endY: number;
  speed: number;
  phase: number;
  scale: number;
}

function seeded(n: number): number {
  const x = Math.sin(n * 173.3 + 47.9) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Generates a tileable procedural condensation normal map + frosty roughness map
 * on an offscreen 256x256 canvas (zero network download).
 */
function createCondensationMaps(): {
  normalMap: THREE.CanvasTexture;
  alphaMap: THREE.CanvasTexture;
} {
  const size = 256;
  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const hCtx = heightCanvas.getContext('2d')!;

  // Base subtle frosted noise
  const img = hCtx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const px = (i / 4) % size;
    const py = Math.floor(i / 4 / size);
    const frost = Math.floor(16 + seeded(px * 1.7 + py * 31.3) * 26);
    img.data[i] = frost;
    img.data[i + 1] = frost;
    img.data[i + 2] = frost;
    img.data[i + 3] = 255;
  }
  hCtx.putImageData(img, 0, 0);

  // Stamp micro condensation beads (with tile wrapping)
  for (let i = 0; i < 240; i++) {
    const cx = seeded(i * 3 + 1) * size;
    const cy = seeded(i * 3 + 2) * size;
    const r = 1.4 + seeded(i * 3 + 3) * 3.8;

    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const x = cx + ox;
        const y = cy + oy;
        if (x < -r || x > size + r || y < -r || y > size + r) continue;
        const grad = hCtx.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, 'rgba(255,255,255,0.92)');
        grad.addColorStop(0.65, 'rgba(180,180,180,0.45)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        hCtx.fillStyle = grad;
        hCtx.beginPath();
        hCtx.ellipse(x, y, r * 0.9, r * 1.12, 0, 0, Math.PI * 2);
        hCtx.fill();
      }
    }
  }

  const hData = hCtx.getImageData(0, 0, size, size).data;

  // Convert heightfield to tangent-space normal map + frost alpha map
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(size, size);

  const alphaCanvas = document.createElement('canvas');
  alphaCanvas.width = size;
  alphaCanvas.height = size;
  const aCtx = alphaCanvas.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);

  const sampleH = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return hData[(wy * size + wx) * 4] / 255;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hL = sampleH(x - 1, y);
      const hR = sampleH(x + 1, y);
      const hU = sampleH(x, y - 1);
      const hD = sampleH(x, y + 1);

      const dx = (hL - hR) * 2.4;
      const dy = (hU - hD) * 2.4;
      const dz = 1.0;
      const len = Math.hypot(dx, dy, dz);

      const idx = (y * size + x) * 4;
      nImg.data[idx] = Math.floor(((dx / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.floor(((dy / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.floor(((dz / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;

      const hC = sampleH(x, y);
      const frostAlpha = Math.min(255, Math.floor(hC * 165 + 22));
      aImg.data[idx] = frostAlpha;
      aImg.data[idx + 1] = frostAlpha;
      aImg.data[idx + 2] = frostAlpha;
      aImg.data[idx + 3] = 255;
    }
  }

  nCtx.putImageData(nImg, 0, 0);
  aCtx.putImageData(aImg, 0, 0);

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(4, 3);

  const alphaMap = new THREE.CanvasTexture(alphaCanvas);
  alphaMap.wrapS = THREE.RepeatWrapping;
  alphaMap.wrapT = THREE.RepeatWrapping;
  alphaMap.repeat.set(4, 3);

  return { normalMap, alphaMap };
}

/**
 * Radius of the bottle along Y in the condensation zone (body + lower dome shoulder)
 */
function getRadiusAtY(y: number): number {
  if (y <= 1.88) return 0.5028;
  // Smooth dome taper between 1.88 and 2.38
  const t = Math.max(0, Math.min(1, (y - 1.88) / 0.52));
  return 0.5028 * (1 - 0.36 * t * t);
}

/**
 * Chilled bottle condensation:
 * 1. Thin frosted micro-droplet sheen around bare PET cylinder & shoulder
 * 2. Instanced 3D water droplets clinging to exposed PET sides that slowly slide downward
 */
export function Condensation({
  qualityTier,
  motionRef,
  reducedMotion = false,
}: CondensationProps) {
  const count: number = reducedMotion
    ? 0
    : SCENE_CONFIG.qualityPresets[qualityTier].condensationDroplets;
  const runnersRef = useRef<THREE.InstancedMesh>(null);
  const simTimeRef = useRef(0);
  const hasPlacedRunnersRef = useRef(false);

  const {
    sheenGeo,
    normalMap,
    alphaMap,
    runnerGeo,
    runnerMat,
    runners,
    dummy,
  } = useMemo(() => {
    const { normalMap: nMap, alphaMap: aMap } = createCondensationMaps();

    // Thin chilled condensation sleeve covering lower body + mid + shoulder (sits beneath label radius 0.5035)
    const pts = [
      new THREE.Vector2(0.502, 0.37),
      new THREE.Vector2(0.502, 1.15),
      new THREE.Vector2(0.5015, 1.87),
      new THREE.Vector2(0.494, 2.09),
      new THREE.Vector2(0.472, 2.19),
      new THREE.Vector2(0.422, 2.29),
    ];
    const sGeo = new THREE.LatheGeometry(pts, 64);
    sGeo.computeVertexNormals();

    const rGeo = new THREE.SphereGeometry(1, 10, 8);
    const rMat = new THREE.MeshPhysicalMaterial({
      color: '#e8f7ff',
      transparent: true,
      opacity: 0.72,
      ior: 1.333,
      roughness: 0.02,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      reflectivity: 0.95,
      envMapIntensity: 1.45,
      depthWrite: false,
    });

    // Place sliding droplets along the bare PET side channels (around ±90° where there's no label)
    const seeds: RunnerSeed[] = [];
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      const spread = (seeded(i * 5 + 1) - 0.5) * 0.42; // stay cleanly inside bare PET gap
      seeds.push({
        angle: side + spread,
        startY: 1.92 + seeded(i * 5 + 2) * 0.28,
        endY: 0.40 + seeded(i * 5 + 3) * 0.25,
        speed: 0.028 + seeded(i * 5 + 4) * 0.036,
        phase: seeded(i * 5 + 5),
        scale: 0.0055 + seeded(i * 5 + 6) * 0.006,
      });
    }

    return {
      sheenGeo: sGeo,
      normalMap: nMap,
      alphaMap: aMap,
      runnerGeo: rGeo,
      runnerMat: rMat,
      runners: seeds,
      dummy: new THREE.Object3D(),
    };
  }, [count]);

  useFrame((_, delta) => {
    if (!runnersRef.current || count === 0) return;
    const isPaused = Boolean(motionRef?.current.isPaused || reducedMotion);
    if (isPaused && hasPlacedRunnersRef.current) return;

    if (!isPaused) {
      simTimeRef.current += Math.min(delta, 0.05);
    }
    const t = simTimeRef.current;

    for (let i = 0; i < count; i++) {
      const s = runners[i];
      const u = (s.phase + t * s.speed) % 1;
      const y = s.startY - u * (s.startY - s.endY);
      const r = getRadiusAtY(y) + 0.0025;
      // Three.js LatheGeometry / Cylinder theta=0 is +Z, X = sin(theta)*r, Z = cos(theta)*r
      const x = Math.sin(s.angle) * r;
      const z = Math.cos(s.angle) * r;

      const fade = Math.min(1, u / 0.12) * Math.min(1, (1 - u) / 0.15);
      const sc = s.scale * (0.55 + 0.45 * fade);

      dummy.position.set(x, y, z);
      dummy.rotation.set(0, s.angle, 0);
      // Elongated teardrop profile pressed against PET surface
      dummy.scale.set(sc * 0.85, sc * 1.45, sc * 0.52);
      dummy.updateMatrix();
      runnersRef.current.setMatrixAt(i, dummy.matrix);
    }
    runnersRef.current.instanceMatrix.needsUpdate = true;
    hasPlacedRunnersRef.current = true;
  });

  return (
    <group name="bottle-condensation-group">
      {/* Subtle chilled frost & micro-droplet sheen */}
      <mesh geometry={sheenGeo}>
        <meshPhysicalMaterial
          color="#e9f6ff"
          transparent
          opacity={0.14}
          alphaMap={alphaMap}
          normalMap={normalMap}
          normalScale={new THREE.Vector2(0.45, 0.45)}
          roughness={0.28}
          clearcoat={0.85}
          clearcoatRoughness={0.18}
          envMapIntensity={1.15}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={1}
        />
      </mesh>

      {/* Slowly sliding 3D water beads on bare PET sides */}
      {count > 0 && (
        <instancedMesh
          ref={runnersRef}
          args={[runnerGeo, runnerMat, count]}
          frustumCulled={false}
        />
      )}
    </group>
  );
}
