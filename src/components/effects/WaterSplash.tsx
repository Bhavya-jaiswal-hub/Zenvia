import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { BOTTLE_DIMS } from '../bottle/bottleDimensions';

import { QualityTier, SCENE_CONFIG } from '../../config/sceneConfig';

export interface WaterSplashHandle {
  /** Updates splash animation state for normalized progress p in [0, 1] */
  setProgress: (p: number) => void;
}

interface WaterSplashProps {
  qualityTier?: QualityTier;
}

interface DropletSeed {
  angle: number;
  startR: number;
  startY: number;
  speedR: number;
  speedY: number;
  gravity: number;
  drag: number;
  baseScale: number;
  stretchY: number;
  delay: number;
  lifeSpan: number;
}

interface RibbonConfig {
  geo: THREE.BufferGeometry;
  baseRotY: number;
  delay: number;
  speed: number;
  maxLift: number;
}

const MAX_DROPLET_COUNT = 84;

/** Deterministic pseudo-random generator for organic non-mechanical splash variation */
function seededRandom(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Adds a lightweight Fresnel alpha modulation to MeshPhysicalMaterial so water
 * ribbons and droplets remain crystal-clear in the center while catching bright
 * liquid reflections along curved edges and ridges.
 */
function applyLiquidFresnel(mat: THREE.MeshPhysicalMaterial, centerAlpha: number) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uCenterAlpha = { value: centerAlpha };
    shader.fragmentShader =
      `uniform float uCenterAlpha;\n` +
      shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
        vec3 viewDirW = normalize(vViewPosition);
        float fresnel = pow(1.0 - clamp(abs(dot(normalize(normal), viewDirW)), 0.0, 1.0), 1.65);
        gl_FragColor.a *= mix(uCenterAlpha, 1.0, fresnel);
        #include <dithering_fragment>
        `
      );
  };
  mat.customProgramCacheKey = () => `zenvia-liquid-fresnel-${centerAlpha}`;
}

/**
 * Builds a wide, thin, organically scalloped water ribbon sheet along a 3D spline.
 * Replaces wire-like tubes with genuine curved liquid splash sheets.
 */
function createFluidRibbonSheet(
  controlPoints: THREE.Vector3[],
  maxWidth: number,
  thickness: number,
  twistTotal: number,
  seedOffset: number
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(controlPoints);
  const lenSegs = 28;
  const crossSegs = 10; // Rounded cross-section ribbon (flat-oval width >> thickness)

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const tangent = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const binormal = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i <= lenSegs; i++) {
    const u = i / lenSegs;
    const pt = curve.getPointAt(u);
    curve.getTangentAt(u, tangent).normalize();

    binormal.crossVectors(tangent, up);
    if (binormal.lengthSq() < 0.001) {
      binormal.set(1, 0, 0);
    } else {
      binormal.normalize();
    }
    normal.crossVectors(binormal, tangent).normalize();

    // Organic ribbon width profile: narrow neck origin -> broad fluid crest -> tapered wispy tip
    const envelope = Math.sin(Math.pow(u, 0.65) * Math.PI);
    const organicWave =
      1 +
      0.22 * Math.sin(u * 11.0 + seedOffset) +
      0.12 * Math.cos(u * 19.0 + seedOffset * 1.7);
    const halfW = Math.max(0.004, maxWidth * 0.5 * envelope * organicWave);
    const halfT = Math.max(0.002, thickness * 0.5 * (0.35 + 0.65 * envelope));

    // Twist angle along the ribbon so highlights roll naturally across curved liquid faces
    const twist = twistTotal * u + Math.sin(u * 6.0 + seedOffset) * 0.25;
    const cosTw = Math.cos(twist);
    const sinTw = Math.sin(twist);

    for (let j = 0; j <= crossSegs; j++) {
      const v = j / crossSegs;
      const phi = v * Math.PI * 2;
      // Scalloped liquid edge ripple
      const edgeRipple = 1 + 0.08 * Math.sin(u * 14.0 + Math.cos(phi) * 2.0 + seedOffset);
      const localW = Math.cos(phi) * halfW * edgeRipple;
      // Slight concave dish along ribbon width for natural surface-tension curl
      const dish = Math.cos(phi * 2) * halfT * 0.45;
      const localT = Math.sin(phi) * halfT + dish;

      const rx = localW * cosTw - localT * sinTw;
      const ry = localW * sinTw + localT * cosTw;

      const vx = pt.x + binormal.x * rx + normal.x * ry;
      const vy = pt.y + binormal.y * rx + normal.y * ry;
      const vz = pt.z + binormal.z * rx + normal.z * ry;

      positions.push(vx, vy, vz);
      uvs.push(u, v);
    }
  }

  const ringStride = crossSegs + 1;
  for (let i = 0; i < lenSegs; i++) {
    for (let j = 0; j < crossSegs; j++) {
      const a = i * ringStride + j;
      const b = (i + 1) * ringStride + j;
      const c = (i + 1) * ringStride + (j + 1);
      const d = i * ringStride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an irregular, organic water collar wave around the bottle neck opening.
 */
function createNeckSwirlGeometry(): THREE.BufferGeometry {
  const geo = new THREE.TorusGeometry(0.165, 0.018, 12, 56);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const theta = Math.atan2(y, x);
    const crest =
      Math.sin(theta * 3 + 0.5) * 0.022 +
      Math.cos(theta * 5 - 1.1) * 0.011 +
      Math.sin(theta * 2) * 0.009;
    const radial = 1 + Math.sin(theta * 3 + 1.2) * 0.14 + Math.cos(theta * 4) * 0.06;
    pos.setXYZ(i, x * radial, y * radial, z * 0.72 + crest);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Stage 5 Refined Commercial Water Splash & Droplets:
 * - 4 asymmetric, wide translucent curved water splash ribbons (never wire-like)
 * - Organic irregular neck water swirl
 * - 64 varied mist & spherical water droplets with gravity & Fresnel clarity
 * Stays cleanly above the ZENVIA front label and inside the 4.5s timeline.
 */
export const WaterSplash = forwardRef<WaterSplashHandle, WaterSplashProps>(function WaterSplash(
  { qualityTier = 'high' },
  ref
) {
  const activeDroplets = SCENE_CONFIG.qualityPresets[qualityTier].splashDroplets;
  const groupRef = useRef<THREE.Group>(null);
  const dropletsRef = useRef<THREE.InstancedMesh>(null);
  const ribbonsGroupRef = useRef<THREE.Group>(null);
  const swirlRef = useRef<THREE.Mesh>(null);
  const mistPuffRef = useRef<THREE.Mesh>(null);

  const {
    dropletGeo,
    swirlGeo,
    mistPuffMat,
    ribbonMat,
    swirlMat,
    dropletMat,
    ribbons,
    seeds,
    dummy,
    upVec,
    velVec,
    quat,
  } = useMemo(() => {
    // Slightly organic spherical droplet geometry
    const dGeo = new THREE.SphereGeometry(1, 12, 10);
    const sGeo = createNeckSwirlGeometry();

    const puffMat = new THREE.ShaderMaterial({
      uniforms: {
        uOpacity: { value: 0 },
        uColor: { value: new THREE.Color('#cceeff') },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float d = length((vUv - 0.5) * 2.0);
          float ring = smoothstep(0.18, 0.52, d) * smoothstep(1.0, 0.45, d);
          float core = exp(-d * d * 4.0) * 0.45;
          gl_FragColor = vec4(uColor, (ring * 0.65 + core) * uOpacity);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    const rMat = new THREE.MeshPhysicalMaterial({
      color: '#d8f1ff',
      transparent: true,
      opacity: 0,
      ior: 1.333,
      roughness: 0.025,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      reflectivity: 0.95,
      envMapIntensity: 1.45,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    applyLiquidFresnel(rMat, 0.24);

    const wMat = new THREE.MeshPhysicalMaterial({
      color: '#dcf3ff',
      transparent: true,
      opacity: 0,
      ior: 1.333,
      roughness: 0.03,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.025,
      reflectivity: 0.9,
      envMapIntensity: 1.35,
      depthWrite: false,
    });
    applyLiquidFresnel(wMat, 0.28);

    const dropMat = new THREE.MeshPhysicalMaterial({
      color: '#e6f6ff',
      transparent: true,
      opacity: 0,
      ior: 1.333,
      roughness: 0.015,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.015,
      reflectivity: 0.96,
      envMapIntensity: 1.5,
      depthWrite: false,
    });
    applyLiquidFresnel(dropMat, 0.34);

    // 4 asymmetric, wide curved fluid splash ribbons (non-symmetrical commercial composition)
    const ribbonConfigs: RibbonConfig[] = [
      // Primary sweeping crest curling up and left-back around the neck
      {
        geo: createFluidRibbonSheet(
          [
            new THREE.Vector3(0.11, -0.04, 0.02),
            new THREE.Vector3(0.22, 0.06, 0.11),
            new THREE.Vector3(0.32, 0.21, 0.03),
            new THREE.Vector3(0.29, 0.33, -0.14),
            new THREE.Vector3(0.18, 0.29, -0.26),
          ],
          0.115,
          0.015,
          1.15,
          1.2
        ),
        baseRotY: 2.45,
        delay: 0.0,
        speed: 1.0,
        maxLift: 0.06,
      },
      // Secondary broader shoulder splash sheet flaring outward to the right
      {
        geo: createFluidRibbonSheet(
          [
            new THREE.Vector3(0.12, -0.05, -0.02),
            new THREE.Vector3(0.25, 0.03, -0.09),
            new THREE.Vector3(0.38, 0.14, -0.03),
            new THREE.Vector3(0.42, 0.20, 0.11),
            new THREE.Vector3(0.36, 0.12, 0.21),
          ],
          0.135,
          0.016,
          -0.95,
          3.7
        ),
        baseRotY: -0.35,
        delay: 0.04,
        speed: 0.94,
        maxLift: 0.04,
      },
      // High delicate curl wrapping across upper back-right
      {
        geo: createFluidRibbonSheet(
          [
            new THREE.Vector3(0.09, -0.02, 0.03),
            new THREE.Vector3(0.18, 0.12, 0.12),
            new THREE.Vector3(0.22, 0.27, 0.08),
            new THREE.Vector3(0.17, 0.37, -0.05),
            new THREE.Vector3(0.09, 0.33, -0.15),
          ],
          0.088,
          0.012,
          0.85,
          6.1
        ),
        baseRotY: 0.95,
        delay: 0.06,
        speed: 1.05,
        maxLift: 0.07,
      },
      // Low undulating liquid flare hugging upper shoulder-left (stays above label)
      {
        geo: createFluidRibbonSheet(
          [
            new THREE.Vector3(0.13, -0.06, 0.01),
            new THREE.Vector3(0.26, -0.01, 0.10),
            new THREE.Vector3(0.37, 0.07, 0.07),
            new THREE.Vector3(0.41, 0.09, -0.06),
            new THREE.Vector3(0.35, 0.03, -0.17),
          ],
          0.105,
          0.014,
          -0.7,
          9.4
        ),
        baseRotY: 3.75,
        delay: 0.08,
        speed: 0.92,
        maxLift: 0.03,
      },
    ];

    // Up to 84 droplets: blend of fine mist droplets + larger spherical water beads
    const dSeeds: DropletSeed[] = [];
    for (let i = 0; i < MAX_DROPLET_COUNT; i++) {
      const r1 = seededRandom(i * 5 + 1);
      const r2 = seededRandom(i * 5 + 2);
      const r3 = seededRandom(i * 5 + 3);
      const r4 = seededRandom(i * 5 + 4);
      const r5 = seededRandom(i * 5 + 5);

      const isLargeBead = i % 3 === 0;
      const baseScale = isLargeBead
        ? 0.012 + r1 * 0.011 // Larger spherical droplets
        : 0.0045 + r1 * 0.0055; // Fine mist droplets

      // Smaller mist droplets travel faster and wider; larger beads arc closer with gravity
      const sizeNorm = isLargeBead ? 0.65 + r1 * 0.35 : r1 * 0.35;
      const speedFactor = 1.42 - sizeNorm * 0.65;

      // Irregular azimuthal distribution biased slightly to sides/back so front label stays crisp
      let angle = r2 * Math.PI * 2;
      if (Math.sin(angle) > 0.72 && r5 > 0.35) {
        angle += (r3 > 0.5 ? 0.65 : -0.65);
      }

      dSeeds.push({
        angle,
        startR: 0.10 + r3 * 0.09,
        startY: -0.03 + r4 * 0.05,
        speedR: (0.36 + r5 * 0.42) * speedFactor,
        speedY: (0.58 + r4 * 0.46) * speedFactor,
        gravity: 1.45 + sizeNorm * 0.85,
        drag: 0.55 + (1 - sizeNorm) * 0.75,
        baseScale,
        stretchY: isLargeBead ? 1.05 + r2 * 0.12 : 1.18 + r2 * 0.25,
        delay: r3 * 0.18,
        lifeSpan: 0.68 + (1 - sizeNorm) * 0.24,
      });
    }

    return {
      dropletGeo: dGeo,
      swirlGeo: sGeo,
      mistPuffMat: puffMat,
      ribbonMat: rMat,
      swirlMat: wMat,
      dropletMat: dropMat,
      ribbons: ribbonConfigs,
      seeds: dSeeds,
      dummy: new THREE.Object3D(),
      upVec: new THREE.Vector3(0, 1, 0),
      velVec: new THREE.Vector3(),
      quat: new THREE.Quaternion(),
    };
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      setProgress: (p: number) => {
        const clamped = Math.max(0, Math.min(1, p));
        if (!groupRef.current) return;

        if (clamped <= 0.002 || clamped >= 0.998) {
          groupRef.current.visible = false;
          return;
        }
        groupRef.current.visible = true;

        const fadeIn = Math.min(1, clamped / 0.12);
        const fadeOut = Math.min(1, (1 - clamped) / 0.28);
        const globalAlpha = fadeIn * fadeOut;

        // 1. Update fluid splash ribbons (smooth fluid emergence + curl + dissolve)
        if (ribbonsGroupRef.current) {
          const ribbonAlpha =
            Math.min(1, clamped / 0.14) * Math.max(0, 1 - Math.max(0, clamped - 0.38) / 0.50);
          ribbonMat.opacity = 0.76 * ribbonAlpha;

          ribbonsGroupRef.current.children.forEach((child, idx) => {
            const cfg = ribbons[idx];
            if (!cfg) return;
            const lt = Math.max(0, Math.min(1, ((clamped - cfg.delay) * cfg.speed) / 0.85));
            const easeOut = 1 - Math.pow(1 - lt, 2.2);
            const sRadial = 0.32 + easeOut * 0.82;
            const sVert = 0.22 + Math.sin(lt * Math.PI * 0.78) * 0.95;
            child.scale.set(sRadial, Math.max(0.08, sVert), sRadial);
            child.position.y = -0.02 + easeOut * cfg.maxLift;
            child.rotation.set(0, cfg.baseRotY + lt * 0.24, -lt * 0.10);
          });
        }

        // 2. Update organic neck water swirl
        if (swirlRef.current) {
          const swirlT = Math.min(1, clamped / 0.75);
          const swirlScale = 0.82 + swirlT * 0.92;
          swirlRef.current.scale.set(swirlScale, swirlScale, 0.85 + swirlT * 0.35);
          swirlRef.current.position.y = -0.01 + swirlT * 0.045;
          swirlRef.current.rotation.z = swirlT * 0.45;
          swirlMat.opacity =
            0.58 * Math.min(1, clamped / 0.10) * Math.max(0, 1 - swirlT * 1.08);
        }

        // 2b. Update pressurized cold-mist puff at neck opening
        if (mistPuffRef.current) {
          const puffT = Math.min(1, clamped / 0.55);
          const puffScale = 0.28 + puffT * 0.68;
          mistPuffRef.current.scale.set(puffScale, puffScale, 1);
          mistPuffRef.current.position.y = 0.02 + puffT * 0.16;
          mistPuffMat.uniforms.uOpacity.value =
            0.48 * Math.min(1, puffT / 0.18) * Math.max(0, 1 - puffT);
        }

        // 3. Update varied mist & spherical droplets with drag + gravity
        dropletMat.opacity = 0.88 * globalAlpha;

        if (dropletsRef.current) {
          for (let i = 0; i < MAX_DROPLET_COUNT; i++) {
            if (i >= activeDroplets) {
              dummy.scale.setScalar(0.0001);
              dummy.updateMatrix();
              dropletsRef.current.setMatrixAt(i, dummy.matrix);
              continue;
            }
            const s = seeds[i];
            const rawT = (clamped - s.delay) / s.lifeSpan;
            if (rawT <= 0 || rawT >= 1) {
              dummy.scale.setScalar(0.0001);
              dummy.updateMatrix();
              dropletsRef.current.setMatrixAt(i, dummy.matrix);
              continue;
            }

            const dragFactor =
              (1 - Math.exp(-s.drag * rawT * 2.1)) / Math.max(0.2, s.drag * 2.1);
            const r = s.startR + s.speedR * dragFactor * 1.55;
            const y = s.startY + s.speedY * rawT - 0.5 * s.gravity * rawT * rawT;

            const cosA = Math.cos(s.angle);
            const sinA = Math.sin(s.angle);
            const x = cosA * r;
            const z = sinA * r;

            const vr = s.speedR * Math.exp(-s.drag * rawT * 2.1) * 1.55;
            const vy = s.speedY - s.gravity * rawT;
            velVec.set(cosA * vr, vy, sinA * vr).normalize();
            quat.setFromUnitVectors(upVec, velVec);

            const localFade = Math.min(1, rawT / 0.14) * Math.min(1, (1 - rawT) / 0.32);
            const scale = s.baseScale * (0.48 + 0.52 * localFade);

            dummy.position.set(x, y, z);
            dummy.quaternion.copy(quat);
            dummy.scale.set(scale, scale * s.stretchY, scale);
            dummy.updateMatrix();
            dropletsRef.current.setMatrixAt(i, dummy.matrix);
          }
          dropletsRef.current.instanceMatrix.needsUpdate = true;
        }
      },
    }),
    [activeDroplets, dropletMat, dummy, mistPuffMat, quat, ribbonMat, ribbons, seeds, swirlMat, upVec, velVec]
  );

  return (
    <group
      ref={groupRef}
      name="water-splash-group"
      position={[0, BOTTLE_DIMS.neckTopY - 0.03, 0]}
      visible={false}
    >
      {/* Wide, Fluid Asymmetric Splash Ribbons */}
      <group ref={ribbonsGroupRef} name="splash-ribbons">
        {ribbons.map((cfg, idx) => (
          <mesh key={idx} geometry={cfg.geo} material={ribbonMat} rotation={[0, cfg.baseRotY, 0]} />
        ))}
      </group>

      {/* Organic Irregular Neck Swirl */}
      <mesh
        ref={swirlRef}
        name="splash-neck-swirl"
        geometry={swirlGeo}
        material={swirlMat}
        rotation={[Math.PI / 2, 0, 0]}
      />

      {/* Pressurized Cold-Mist Puff */}
      <mesh
        ref={mistPuffRef}
        name="splash-mist-puff"
        material={mistPuffMat}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[1, 1]} />
      </mesh>

      {/* Instanced Mist & Spherical Water Droplets */}
      <instancedMesh
        ref={dropletsRef}
        name="splash-droplets"
        args={[dropletGeo, dropletMat, MAX_DROPLET_COUNT]}
      />
    </group>
  );
});
