import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BOTTLE_DIMS } from './bottleDimensions';
import { QualityTier, SCENE_CONFIG } from '../../config/sceneConfig';
import type { SharedSceneMotion } from '../animation/motionState';

interface BottleBodyProps {
  qualityTier?: QualityTier;
  motionRef?: React.MutableRefObject<SharedSceneMotion>;
  reducedMotion?: boolean;
}

interface BubbleSeed {
  radius: number;
  angle: number;
  yStart: number;
  yEnd: number;
  speed: number;
  phase: number;
  scale: number;
  wobble: number;
}

function seeded(n: number): number {
  const x = Math.sin(n * 137.7 + 29.3) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Generates smooth LatheGeometry points for the outer PET bottle body & neck.
 * Includes the indented PET base, two lower structural grooves, cylindrical label zone,
 * shoulder groove, rounded dome shoulder, neck, and support flange.
 */
function createBottleProfile(): THREE.Vector2[] {
  const raw: [number, number][] = [
    // Indented PET base / punt
    [0.0, 0.048],
    [0.10, 0.042],
    [0.19, 0.018],
    [0.24, 0.0],
    [0.31, 0.014],
    [0.39, 0.048],
    [0.455, 0.092],
    [0.484, 0.145],
    [0.497, 0.205],

    // Lower heel & two structural grooves
    [0.499, 0.228],
    [0.487, 0.245],
    [0.499, 0.264],
    [0.499, 0.302],
    [0.481, 0.321],
    [0.499, 0.342],
    [0.501, 0.365],

    // Main cylindrical label zone (smooth & straight)
    [0.501, 0.75],
    [0.501, 1.15],
    [0.501, 1.55],
    [0.501, 1.868],

    // Shoulder structural groove
    [0.499, 1.905],
    [0.478, 1.943],
    [0.498, 1.982],
    [0.500, 2.020],

    // Rounded dome shoulder
    [0.495, 2.094],
    [0.478, 2.168],
    [0.450, 2.238],
    [0.412, 2.304],
    [0.364, 2.365],
    [0.308, 2.418],
    [0.246, 2.464],
    [0.196, 2.496],
    [0.183, 2.515],

    // Neck & prominent support flange
    [0.183, 2.565],
    [0.224, 2.578],
    [0.224, 2.592],
    [0.184, 2.602],
    [0.182, 2.748],
    [0.170, 2.756],
    [0.156, 2.750],
    [0.156, 2.680],
  ];

  const curve = new THREE.SplineCurve(raw.map(([x, y]) => new THREE.Vector2(x, y)));
  return curve.getPoints(96);
}

/**
 * Generates the internal water volume profile with a concave top meniscus.
 */
function createWaterProfile(): THREE.Vector2[] {
  const inset = BOTTLE_DIMS.wallThickness;
  const raw: [number, number][] = [
    [0.0, 0.062],
    [0.14, 0.052],
    [0.25, 0.025],
    [0.36, 0.055],
    [0.44, 0.105],
    [0.483, 0.205],
    [0.485, 0.365],
    [0.485, 1.15],
    [0.485, 1.868],
    [0.484, 2.020],
    [0.476, 2.100],
    [0.456, 2.180],
    [0.422, 2.255],
    [0.402, 2.290], // Slight meniscus climb at wall
    [0.380, 2.283],
    [0.200, 2.282],
    [0.0, 2.282],
  ];

  const pts = raw.map(([x, y]) => new THREE.Vector2(Math.max(0, x > 0.01 ? x - inset * 0.15 : 0), y));
  const curve = new THREE.SplineCurve(pts);
  return curve.getPoints(64);
}

/**
 * Generates subtle helical neck threads visible when the cap is unscrewed.
 */
function createNeckThreadGeometry(): THREE.TubeGeometry {
  const points: THREE.Vector3[] = [];
  const turns = 2.1;
  const steps = 64;
  const r = 0.184;
  const yStart = 2.635;
  const yEnd = 2.725;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * turns * Math.PI * 2;
    const y = yStart + t * (yEnd - yStart);
    points.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
  }

  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.TubeGeometry(curve, 64, 0.007, 6, false);
}

export function BottleBody({
  qualityTier = 'high',
  motionRef,
  reducedMotion = false,
}: BottleBodyProps) {
  const bubbleCount = SCENE_CONFIG.qualityPresets[qualityTier].bottleBubbles;
  const meniscusPrimaryRef = useRef<THREE.Mesh>(null);
  const meniscusUpperRef = useRef<THREE.Mesh>(null);
  const bubblesRef = useRef<THREE.InstancedMesh>(null);

  const sloshUniformsRef = useRef({
    uTime: { value: 0 },
    uSlosh: { value: 0.008 },
    uTiltX: { value: 0 },
    uTiltZ: { value: 0 },
  });
  const prevRotRef = useRef(0);
  const smoothSloshRef = useRef(0.008);
  const simTimeRef = useRef(0);
  const hasPlacedBubblesRef = useRef(false);

  const {
    bodyGeo,
    waterGeo,
    threadGeo,
    waterMat,
    bubbleGeo,
    bubbleMat,
    bubbleSeeds,
    dummy,
  } = useMemo(() => {
    const bodyProfile = createBottleProfile();
    const bGeo = new THREE.LatheGeometry(bodyProfile, 56);

    // Sculpt subtle 5-lobe petaloid PET base feet below y = 0.16 without altering upper geometry
    const pos = bGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (y < 0.16) {
        const r = Math.hypot(x, z);
        if (r > 0.08) {
          const theta = Math.atan2(z, x);
          const blend = Math.sin(((0.16 - y) / 0.16) * Math.PI);
          const lobe = Math.cos(5 * theta);
          const radialDelta = lobe * 0.016 * blend;
          const yDelta = -Math.max(0, lobe) * 0.010 * blend;
          const scale = (r + radialDelta) / r;
          pos.setXYZ(i, x * scale, Math.max(0, y + yDelta), z * scale);
        }
      }
    }
    bGeo.computeVertexNormals();

    const waterProfile = createWaterProfile();
    const wGeo = new THREE.LatheGeometry(waterProfile, 44);
    wGeo.computeVertexNormals();

    const tGeo = createNeckThreadGeometry();

    const waterCfg = SCENE_CONFIG.materials.water;
    const wMat = new THREE.MeshPhysicalMaterial({
      color: waterCfg.color,
      transparent: true,
      opacity: waterCfg.opacity,
      ior: waterCfg.ior,
      roughness: waterCfg.roughness,
      metalness: 0.0,
      reflectivity: 0.88,
      clearcoat: waterCfg.clearcoat,
      clearcoatRoughness: 0.02,
      envMapIntensity: waterCfg.envMapIntensity,
      depthWrite: false,
    });

    // Subtle slosh & wave ripple along the top water surface
    wMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = sloshUniformsRef.current.uTime;
      shader.uniforms.uSlosh = sloshUniformsRef.current.uSlosh;
      shader.uniforms.uTiltX = sloshUniformsRef.current.uTiltX;
      shader.uniforms.uTiltZ = sloshUniformsRef.current.uTiltZ;

      shader.vertexShader =
        `
        uniform float uTime;
        uniform float uSlosh;
        uniform float uTiltX;
        uniform float uTiltZ;
        ` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          float surfaceMask = smoothstep(2.05, 2.285, transformed.y);
          float wave = sin(transformed.x * 7.0 + uTime * 3.4) * cos(transformed.z * 6.5 - uTime * 2.8);
          float tilt = transformed.x * uTiltX + transformed.z * uTiltZ;
          transformed.y += surfaceMask * (tilt + wave * uSlosh);
          `
        );
    };
    wMat.customProgramCacheKey = () => 'zenvia-water-slosh-v1';

    const bubGeo = new THREE.SphereGeometry(1, 8, 8);
    const bubMat = new THREE.MeshPhysicalMaterial({
      color: '#e8f8ff',
      transparent: true,
      opacity: 0.56,
      roughness: 0.05,
      clearcoat: 1.0,
      envMapIntensity: 1.5,
      depthWrite: false,
    });

    const seeds: BubbleSeed[] = [];
    for (let i = 0; i < bubbleCount; i++) {
      seeds.push({
        radius: 0.06 + seeded(i * 6 + 1) * 0.34,
        angle: seeded(i * 6 + 2) * Math.PI * 2,
        yStart: 0.14 + seeded(i * 6 + 3) * 0.35,
        yEnd: 2.22,
        speed: 0.08 + seeded(i * 6 + 4) * 0.12,
        phase: seeded(i * 6 + 5),
        scale: 0.0045 + seeded(i * 6 + 6) * 0.0065,
        wobble: 1.2 + seeded(i * 6 + 7) * 2.0,
      });
    }

    return {
      bodyGeo: bGeo,
      waterGeo: wGeo,
      threadGeo: tGeo,
      waterMat: wMat,
      bubbleGeo: bubGeo,
      bubbleMat: bubMat,
      bubbleSeeds: seeds,
      dummy: new THREE.Object3D(),
    };
  }, [bubbleCount]);

  useFrame((_, delta) => {
    const m = motionRef?.current;
    const isPaused = Boolean(m?.isPaused || reducedMotion);
    if (isPaused && hasPlacedBubblesRef.current) return;

    const dt = Math.min(delta, 0.05);
    if (!isPaused) {
      simTimeRef.current += dt;
    }
    const t = simTimeRef.current;

    // Derive gentle liquid slosh from bottle rotation angular velocity + timeline splash
    const curRot = (m?.bottleRotY ?? 0) + (m?.scrollRotY ?? 0);
    const rotVel = Math.abs(curRot - prevRotRef.current) / Math.max(dt, 0.001);
    prevRotRef.current = curRot;

    const targetSlosh = reducedMotion
      ? 0
      : Math.min(0.022, 0.005 + rotVel * 0.004 + (m?.sloshIntensity ?? 0) * 0.015);
    smoothSloshRef.current += (targetSlosh - smoothSloshRef.current) * Math.min(1, dt * 6);

    const slosh = smoothSloshRef.current;
    const tiltX = reducedMotion ? 0 : Math.sin(t * 2.4) * slosh * 2.1;
    const tiltZ = reducedMotion ? 0 : Math.cos(t * 2.0) * slosh * 2.1;

    sloshUniformsRef.current.uTime.value = t;
    sloshUniformsRef.current.uSlosh.value = slosh;
    sloshUniformsRef.current.uTiltX.value = tiltX;
    sloshUniformsRef.current.uTiltZ.value = tiltZ;

    // Synchronize meniscus toruses with surface slosh
    if (meniscusPrimaryRef.current) {
      meniscusPrimaryRef.current.rotation.set(Math.PI / 2 + tiltZ * 0.45, 0, -tiltX * 0.45);
    }
    if (meniscusUpperRef.current) {
      meniscusUpperRef.current.rotation.set(Math.PI / 2 + tiltZ * 0.45, 0, -tiltX * 0.45);
    }

    // Update rising internal spring bubbles
    if (bubblesRef.current && bubbleCount > 0) {
      for (let i = 0; i < bubbleCount; i++) {
        const b = bubbleSeeds[i];
        const u = (b.phase + t * b.speed) % 1;
        const y = b.yStart + u * (b.yEnd - b.yStart);
        // Taper radius gently as bubbles enter the shoulder dome above y=1.95
        const shoulderScale = y > 1.95 ? Math.max(0.35, 1 - (y - 1.95) * 1.1) : 1;
        const r = b.radius * shoulderScale;
        const ang = b.angle + Math.sin(t * b.wobble + b.phase * 6.28) * 0.14;

        const fade = Math.min(1, u / 0.1) * Math.min(1, (1 - u) / 0.12);
        const s = b.scale * (0.5 + 0.5 * fade);

        dummy.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
        dummy.scale.set(s, s * 1.12, s);
        dummy.updateMatrix();
        bubblesRef.current.setMatrixAt(i, dummy.matrix);
      }
      bubblesRef.current.instanceMatrix.needsUpdate = true;
      hasPlacedBubblesRef.current = true;
    }
  });

  const petCfg = SCENE_CONFIG.materials.pet;
  const useTransmission = qualityTier !== 'low';

  return (
    <group name="bottle-body-group">
      {/* Clear Transparent PET Plastic Body & Neck */}
      <mesh name="pet-bottle-body" geometry={bodyGeo}>
        <meshPhysicalMaterial
          key={useTransmission ? 'pet-trans' : 'pet-clear'}
          color={useTransmission ? '#ffffff' : '#e6f5ff'}
          transmission={useTransmission ? petCfg.transmission : 0}
          opacity={useTransmission ? 1 : 0.28}
          transparent
          ior={petCfg.ior}
          thickness={useTransmission ? petCfg.thickness : 0}
          roughness={petCfg.roughness}
          metalness={0.0}
          reflectivity={useTransmission ? petCfg.reflectivity : 0.92}
          clearcoat={petCfg.clearcoat}
          clearcoatRoughness={petCfg.clearcoatRoughness}
          iridescence={useTransmission ? 0.05 : 0}
          iridescenceIOR={1.3}
          specularIntensity={1.0}
          specularColor="#ffffff"
          attenuationColor={petCfg.attenuationColor}
          attenuationDistance={petCfg.attenuationDistance}
          envMapIntensity={petCfg.envMapIntensity}
          depthWrite={useTransmission}
          side={THREE.FrontSide}
        />
      </mesh>

      {/* Neck Helical Screw Threads (visible when cap unscrews) */}
      <mesh name="pet-neck-threads" geometry={threadGeo}>
        <meshPhysicalMaterial
          color="#f4faff"
          transparent
          opacity={0.44}
          ior={petCfg.ior}
          roughness={0.06}
          clearcoat={0.95}
          envMapIntensity={1.2}
          depthWrite={false}
        />
      </mesh>

      {/* Internal Purified Water Volume with Slosh */}
      <mesh name="water-volume" geometry={waterGeo} material={waterMat} />

      {/* Rising Internal Spring Water Bubbles */}
      {bubbleCount > 0 && (
        <instancedMesh
          ref={bubblesRef}
          name="water-bubbles"
          args={[bubbleGeo, bubbleMat, bubbleCount]}
          frustumCulled={false}
        />
      )}

      {/* Water Meniscus Rim at Fill Line (primary + fine upper catchlight) */}
      <mesh
        ref={meniscusPrimaryRef}
        position={[0, BOTTLE_DIMS.waterTopY, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <torusGeometry args={[0.398, 0.0052, 12, 64]} />
        <meshPhysicalMaterial
          color="#ffffff"
          transparent
          opacity={0.58}
          roughness={0.03}
          clearcoat={1.0}
          envMapIntensity={1.4}
          depthWrite={false}
        />
      </mesh>
      <mesh
        ref={meniscusUpperRef}
        position={[0, BOTTLE_DIMS.waterTopY + 0.0045, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <torusGeometry args={[0.399, 0.0022, 8, 64]} />
        <meshPhysicalMaterial
          color="#e6f6ff"
          transparent
          opacity={0.42}
          roughness={0.02}
          clearcoat={1.0}
          envMapIntensity={1.5}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
