import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { ContactShadows, MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { QualityTier, SCENE_CONFIG } from '../../config/sceneConfig';
import type { SharedSceneMotion } from '../animation/motionState';
import type { StudioBackdrop } from '../preview/StudioPreview';

interface StudioFloorProps {
  backdrop: StudioBackdrop;
  qualityTier: QualityTier;
  motionRef: React.MutableRefObject<SharedSceneMotion>;
  reducedMotion?: boolean;
}

const CAUSTICS_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CAUSTICS_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uRipple;
  uniform vec3 uColor;
  varying vec2 vUv;

  // Lightweight multi-wave water caustics interference pattern
  float causticPattern(vec2 p, float t) {
    vec2 i = p * 5.2;
    float c = 0.0;
    float inten = 0.045;
    for (int n = 0; n < 3; n++) {
      float time = t * (1.0 - (2.8 / float(n + 1)));
      vec2 q = i + vec2(cos(time - i.x) + sin(time + i.y), sin(time - i.y) + cos(time + i.x));
      c += 1.0 / max(0.08, length(vec2(i.x / (sin(q.x + time) / inten), i.y / (cos(q.y + time) / inten))));
      i *= 1.32;
    }
    c /= 3.0;
    c = 1.15 - pow(c, 1.35);
    return pow(abs(c), 7.5);
  }

  void main() {
    vec2 centered = (vUv - 0.5) * 2.0;
    float r = length(centered);
    if (r > 1.0) discard;

    float caustics = causticPattern(centered, uTime * 0.45);
    float radialFade = smoothstep(1.0, 0.12, r);
    // Subtle splash/intro floor ripple ring
    float ringRadius = uRipple * 0.92;
    float ring = exp(-pow((r - ringRadius) * 14.0, 2.0)) * sin(uRipple * 3.14159265) * 0.75;

    float intensity = (caustics * radialFade + ring * radialFade) * uOpacity;
    gl_FragColor = vec4(uColor, clamp(intensity, 0.0, 0.75));
  }
`;

/**
 * Glossy alpine studio floor with:
 * - High-tier blurred MeshReflectorMaterial (disabled on mobile/low-tier for 60fps performance)
 * - Lightweight radial fallback floor on medium/low tiers
 * - Animated water caustics & intro/splash floor ripple ring
 * - ContactShadows directly under the bottle base
 */
export function StudioFloor({
  backdrop,
  qualityTier,
  motionRef,
  reducedMotion = false,
}: StudioFloorProps) {
  const isLight = backdrop === 'light';
  const preset = SCENE_CONFIG.qualityPresets[qualityTier];
  const floorY = SCENE_CONFIG.environment.floorY;

  const causticsMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: SCENE_CONFIG.environment.causticsOpacity },
          uRipple: { value: 0 },
          uColor: { value: new THREE.Color('#63cbff') },
        },
        vertexShader: CAUSTICS_VERTEX,
        fragmentShader: CAUSTICS_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  );

  const fallbackFloorMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColorCenter: { value: new THREE.Color('#0c223b') },
          uColorEdge: { value: new THREE.Color('#071222') },
          uReflectTint: { value: new THREE.Color('#47b6ec') },
          uAlpha: { value: 0.65 },
        },
        vertexShader: CAUSTICS_VERTEX,
        fragmentShader: /* glsl */ `
          uniform vec3 uColorCenter;
          uniform vec3 uColorEdge;
          uniform vec3 uReflectTint;
          uniform float uAlpha;
          varying vec2 vUv;
          void main() {
            vec2 c = (vUv - 0.5) * 2.0;
            float r = length(c);
            float fade = smoothstep(1.0, 0.12, r);
            // Soft blurred pseudo-reflection streak directly behind/under bottle
            float refl = exp(-dot(c * vec2(2.6, 1.5), c * vec2(2.6, 1.5))) * 0.32;
            vec3 col = mix(uColorEdge, uColorCenter, fade) + uReflectTint * refl;
            gl_FragColor = vec4(col, fade * uAlpha);
          }
        `,
        transparent: true,
        depthWrite: false,
      }),
    []
  );

  useEffect(() => {
    causticsMat.uniforms.uColor.value.set(isLight ? '#3ba7e0' : '#63cbff');
    causticsMat.uniforms.uOpacity.value = isLight
      ? 0.18
      : SCENE_CONFIG.environment.causticsOpacity;

    fallbackFloorMat.uniforms.uColorCenter.value.set(isLight ? '#d8e6f3' : '#102e4d');
    fallbackFloorMat.uniforms.uColorEdge.value.set(isLight ? '#edf3f9' : '#071222');
    fallbackFloorMat.uniforms.uReflectTint.value.set(isLight ? '#89bee3' : '#47b6ec');
    fallbackFloorMat.uniforms.uAlpha.value = isLight ? 0.35 : 0.66;
  }, [causticsMat, fallbackFloorMat, isLight]);

  useFrame((state) => {
    if (reducedMotion || motionRef.current.isPaused) return;
    const t = state.clock.elapsedTime * SCENE_CONFIG.environment.causticsSpeed;
    causticsMat.uniforms.uTime.value = t;
    causticsMat.uniforms.uRipple.value = motionRef.current.floorRippleProgress;
  });

  const shadowColor = isLight ? '#5e738a' : '#020812';

  return (
    <group name="studio-floor-group">
      {/* Grounded contact shadow directly under the bottle */}
      <ContactShadows
        position={[0, floorY, 0]}
        frames={1}
        opacity={isLight ? 0.36 : 0.62}
        scale={5.2}
        blur={2.1}
        far={2.5}
        color={shadowColor}
      />

      {/* Glossy real reflector on desktop High tier; fast gradient fallback on Medium/Low */}
      {preset.enableReflector && !isLight ? (
        <mesh position={[0, floorY - 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[6.5, 64]} />
          <MeshReflectorMaterial
            blur={[320, 90]}
            resolution={preset.reflectorResolution}
            mixBlur={0.92}
            mixStrength={0.48}
            roughness={0.62}
            depthScale={0.5}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#071527"
            metalness={0.18}
            mirror={0.35}
            transparent
            opacity={0.78}
          />
        </mesh>
      ) : (
        <mesh
          position={[0, floorY - 0.005, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={fallbackFloorMat}
        >
          <circleGeometry args={[4.5, 48]} />
        </mesh>
      )}

      {/* Animated floor caustics & intro ripple ring */}
      {preset.enableCaustics && (
        <mesh
          position={[0, floorY + 0.002, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={causticsMat}
        >
          <planeGeometry args={[5.4, 5.4]} />
        </mesh>
      )}
    </group>
  );
}
