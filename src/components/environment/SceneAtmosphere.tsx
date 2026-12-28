import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { QualityTier, SCENE_CONFIG } from '../../config/sceneConfig';
import type { SharedSceneMotion } from '../animation/motionState';
import type { StudioBackdrop } from '../preview/StudioPreview';

interface SceneAtmosphereProps {
  backdrop: StudioBackdrop;
  qualityTier: QualityTier;
  motionRef: React.MutableRefObject<SharedSceneMotion>;
  reducedMotion?: boolean;
}

const HALO_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const HALO_FRAGMENT = /* glsl */ `
  uniform vec3 uColorInner;
  uniform vec3 uColorOuter;
  uniform float uIntensity;
  varying vec2 vUv;
  void main() {
    vec2 centered = (vUv - 0.5) * 2.0;
    float d = length(centered * vec2(1.05, 0.85));
    float core = exp(-d * d * 3.2);
    float outer = exp(-d * d * 1.15);
    vec3 col = mix(uColorOuter, uColorInner, core);
    float alpha = clamp((core * 0.65 + outer * 0.45) * uIntensity, 0.0, 1.0);
    alpha *= smoothstep(1.15, 0.25, d);
    gl_FragColor = vec4(col, alpha);
  }
`;

const MIST_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const MIST_FRAGMENT = /* glsl */ `
  uniform sampler2D uNoiseMap;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uSeed;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    vec2 flow = vec2(uTime * 0.022 + uSeed * 0.13, sin(uTime * 0.015 + uSeed) * 0.04);
    float n1 = texture2D(uNoiseMap, vUv * vec2(1.4, 1.0) + flow).r;
    float n2 = texture2D(uNoiseMap, vUv * vec2(2.1, 1.4) - flow * 0.6).r;
    float mist = smoothstep(0.30, 0.86, n1 * 0.65 + n2 * 0.35);

    float edgeX = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
    float edgeY = smoothstep(0.0, 0.30, vUv.y) * smoothstep(1.0, 0.68, vUv.y);
    float alpha = mist * edgeX * edgeY * uOpacity;

    gl_FragColor = vec4(uColor, alpha);
  }
`;

function createSeamlessMistTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#555555';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 65; i++) {
    const cx = seeded(i * 3 + 1) * size;
    const cy = seeded(i * 3 + 2) * size;
    const r = 18 + seeded(i * 3 + 3) * 28;
    const bright = Math.floor(145 + seeded(i * 3 + 4) * 110);
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const x = cx + ox;
        const y = cy + oy;
        if (x < -r || x > size + r || y < -r || y > size + r) continue;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${bright},${bright},${bright},0.22)`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

const RAY_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RAY_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uSeed;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    float beamX = sin(vUv.x * 3.14159265);
    beamX = pow(max(0.0, beamX), 2.4);
    float fadeY = smoothstep(0.0, 0.45, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
    float shimmer = 0.82 + 0.18 * sin(uTime * 0.55 + vUv.x * 6.0 + uSeed);
    float alpha = beamX * fadeY * shimmer * uOpacity;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

const PARTICLE_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  attribute float aKind; // 0 = dust/bubble, 1 = foreground bokeh

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uScroll;

  varying float vAlpha;
  varying float vKind;

  void main() {
    vKind = aKind;
    vec3 pos = position;

    // Gentle upward float + sinusoidal horizontal drift
    float cycle = mod(pos.y + uTime * aSpeed + 2.4, 5.2) - 2.4;
    pos.y = cycle + uScroll * (aKind > 0.5 ? 0.35 : 0.15);
    pos.x += sin(uTime * 0.45 + aPhase) * (aKind > 0.5 ? 0.16 : 0.10);
    pos.z += cos(uTime * 0.38 + aPhase * 1.3) * 0.08;

    // Fade gently at vertical bounds
    float yFade = smoothstep(-2.4, -1.6, pos.y) * smoothstep(2.8, 1.8, pos.y);
    float twinkle = 0.65 + 0.35 * sin(uTime * 1.4 + aPhase * 3.0);
    vAlpha = yFade * twinkle;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = aSize * uPixelRatio * (5.8 / max(1.0, -mvPosition.z));
  }
`;

const PARTICLE_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uGlobalOpacity;
  varying float vAlpha;
  varying float vKind;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv) * 2.0;
    if (d > 1.0) discard;

    // Soft bokeh circle for foreground particles, crisp glowing droplet/mote for background
    float radial = vKind > 0.5
      ? smoothstep(1.0, 0.15, d) * 0.42
      : pow(max(0.0, 1.0 - d), 2.1);

    gl_FragColor = vec4(uColor, radial * vAlpha * uGlobalOpacity);
  }
`;

function seeded(i: number) {
  const x = Math.sin(i * 91.345 + 17.13) * 47453.5453;
  return x - Math.floor(x);
}

/**
 * 3D atmospheric layers inside the WebGL scene:
 * - Soft radial spotlight halo behind the bottle (refracted through PET plastic)
 * - Drifting procedural FBM mist planes + intro base mist
 * - Subtle volumetric light rays from above
 * - Floating bubbles, dust motes, and foreground bokeh droplets
 */
export function SceneAtmosphere({
  backdrop,
  qualityTier,
  motionRef,
  reducedMotion = false,
}: SceneAtmosphereProps) {
  const preset = SCENE_CONFIG.qualityPresets[qualityTier];
  const isLight = backdrop === 'light';

  const haloMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColorInner: { value: new THREE.Color('#6dd4ff') },
          uColorOuter: { value: new THREE.Color('#134f73') },
          uIntensity: { value: SCENE_CONFIG.environment.haloIntensity },
        },
        vertexShader: HALO_VERTEX,
        fragmentShader: HALO_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  );

  const mistMaterials = useMemo(() => {
    const noiseTex = createSeamlessMistTexture();
    const configs = [
      { seed: 0.4, opacity: SCENE_CONFIG.environment.mistOpacity * 0.9 },
      { seed: 2.7, opacity: SCENE_CONFIG.environment.mistOpacity * 0.75 },
      { seed: 5.1, opacity: SCENE_CONFIG.environment.mistOpacity * 1.15 },
    ];
    return configs.map(
      (cfg) =>
        new THREE.ShaderMaterial({
          uniforms: {
            uNoiseMap: { value: noiseTex },
            uTime: { value: 0 },
            uOpacity: { value: cfg.opacity },
            uSeed: { value: cfg.seed },
            uColor: { value: new THREE.Color('#7bc9f0') },
          },
          vertexShader: MIST_VERTEX,
          fragmentShader: MIST_FRAGMENT,
          transparent: true,
          depthWrite: false,
        })
    );
  }, []);

  const rayMaterials = useMemo(() => {
    return [0.0, 1.8, 3.4].map(
      (seed) =>
        new THREE.ShaderMaterial({
          uniforms: {
            uTime: { value: 0 },
            uOpacity: { value: SCENE_CONFIG.environment.rayOpacity },
            uSeed: { value: seed },
            uColor: { value: new THREE.Color('#a4e3ff') },
          },
          vertexShader: RAY_VERTEX,
          fragmentShader: RAY_FRAGMENT,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        })
    );
  }, []);

  const { particleGeo, particleMat } = useMemo(() => {
    const bgCount = reducedMotion ? 10 : preset.particleCount;
    const fgCount = reducedMotion ? 0 : preset.foregroundBokehCount;
    const total = bgCount + fgCount;

    const positions = new Float32Array(total * 3);
    const sizes = new Float32Array(total);
    const phases = new Float32Array(total);
    const speeds = new Float32Array(total);
    const kinds = new Float32Array(total);

    for (let i = 0; i < total; i++) {
      const isFg = i >= bgCount;
      const r1 = seeded(i * 7 + 1);
      const r2 = seeded(i * 7 + 2);
      const r3 = seeded(i * 7 + 3);
      const r4 = seeded(i * 7 + 4);
      const r5 = seeded(i * 7 + 5);

      if (isFg) {
        positions[i * 3] = (r1 - 0.5) * 4.2;
        positions[i * 3 + 1] = (r2 - 0.5) * 4.4;
        positions[i * 3 + 2] = 1.4 + r3 * 1.2; // Foreground in front of bottle
        sizes[i] = 15 + r4 * 14;
        speeds[i] = 0.08 + r5 * 0.12;
        kinds[i] = 1;
      } else {
        positions[i * 3] = (r1 - 0.5) * 5.8;
        positions[i * 3 + 1] = (r2 - 0.5) * 4.8;
        positions[i * 3 + 2] = -2.5 + r3 * 3.4;
        sizes[i] = 7 + r4 * 14;
        speeds[i] = 0.05 + r5 * 0.14;
        kinds[i] = 0;
      }
      phases[i] = r5 * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uScroll: { value: 0 },
        uColor: { value: new THREE.Color('#bceaff') },
        uGlobalOpacity: { value: 0.72 },
      },
      vertexShader: PARTICLE_VERTEX,
      fragmentShader: PARTICLE_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return { particleGeo: geo, particleMat: mat };
  }, [preset.foregroundBokehCount, preset.particleCount, reducedMotion]);

  const mistGroupRef = useRef<THREE.Group>(null);

  useEffect(() => {
    haloMat.uniforms.uColorInner.value.set(isLight ? '#ffffff' : '#6dd4ff');
    haloMat.uniforms.uColorOuter.value.set(isLight ? '#cde3f5' : '#134f73');

    for (let i = 0; i < mistMaterials.length; i++) {
      mistMaterials[i].uniforms.uColor.value.set(isLight ? '#ffffff' : '#7bc9f0');
    }

    const rayOp = isLight ? 0.03 : SCENE_CONFIG.environment.rayOpacity;
    for (let i = 0; i < rayMaterials.length; i++) {
      rayMaterials[i].uniforms.uOpacity.value = rayOp;
    }

    particleMat.uniforms.uColor.value.set(isLight ? '#6ba9d6' : '#bceaff');
    particleMat.uniforms.uGlobalOpacity.value = isLight ? 0.32 : 0.72;
  }, [haloMat, isLight, mistMaterials, particleMat, rayMaterials]);

  useFrame((state) => {
    const m = motionRef.current;
    if (reducedMotion || m.isPaused) return;
    const t = state.clock.elapsedTime;

    haloMat.uniforms.uIntensity.value = isLight
      ? 0.45
      : SCENE_CONFIG.environment.haloIntensity + m.scrollProgress * 0.12;

    for (let i = 0; i < mistMaterials.length; i++) {
      const mat = mistMaterials[i];
      mat.uniforms.uTime.value = t * (0.9 + i * 0.25);
      const baseOp =
        i === 2
          ? SCENE_CONFIG.environment.mistOpacity * (0.55 + m.introMistDensity * 1.15)
          : SCENE_CONFIG.environment.mistOpacity * (0.75 + m.scrollProgress * 0.25);
      mat.uniforms.uOpacity.value = isLight ? baseOp * 0.45 : baseOp;
    }

    for (let i = 0; i < rayMaterials.length; i++) {
      rayMaterials[i].uniforms.uTime.value = t;
    }

    particleMat.uniforms.uTime.value = t;
    particleMat.uniforms.uScroll.value = m.scrollProgress;
  });

  return (
    <group name="scene-atmosphere">
      {/* 3D Radial Spotlight Halo behind bottle (refracted cleanly through PET plastic) */}
      <mesh
        position={SCENE_CONFIG.environment.haloPosition}
        scale={SCENE_CONFIG.environment.haloScale}
        material={haloMat}
      >
        <planeGeometry args={[1, 1]} />
      </mesh>

      {/* Drifting Mist Layers */}
      {preset.enableMist && (
        <group ref={mistGroupRef} name="mist-layers">
          {preset.mistPlanes >= 1 && (
            <mesh position={[0, -0.35, -2.1]} scale={[8.5, 3.8, 1]} material={mistMaterials[0]}>
              <planeGeometry args={[1, 1]} />
            </mesh>
          )}
          {preset.mistPlanes >= 2 && (
            <mesh position={[0.4, -0.85, -1.0]} scale={[7.2, 2.8, 1]} material={mistMaterials[1]}>
              <planeGeometry args={[1, 1]} />
            </mesh>
          )}
          {preset.mistPlanes >= 3 && (
            <mesh position={[0, -1.12, 0.35]} scale={[5.4, 1.5, 1]} material={mistMaterials[2]}>
              <planeGeometry args={[1, 1]} />
            </mesh>
          )}
        </group>
      )}

      {/* Subtle Volumetric Light Rays from Top */}
      {preset.enableLightRays && !reducedMotion && (
        <group name="volumetric-rays">
          <mesh
            position={[-0.9, 1.4, -1.4]}
            rotation={[0, 0, -0.28]}
            scale={[2.1, 5.2, 1]}
            material={rayMaterials[0]}
          >
            <planeGeometry args={[1, 1]} />
          </mesh>
          <mesh
            position={[0.35, 1.5, -1.7]}
            rotation={[0, 0, -0.18]}
            scale={[2.6, 5.6, 1]}
            material={rayMaterials[1]}
          >
            <planeGeometry args={[1, 1]} />
          </mesh>
          <mesh
            position={[1.25, 1.3, -1.5]}
            rotation={[0, 0, -0.34]}
            scale={[1.7, 4.8, 1]}
            material={rayMaterials[2]}
          >
            <planeGeometry args={[1, 1]} />
          </mesh>
        </group>
      )}

      {/* Floating Dust Motes, Bubbles & Foreground Bokeh Droplets */}
      <points geometry={particleGeo} material={particleMat} frustumCulled={false} />
    </group>
  );
}
