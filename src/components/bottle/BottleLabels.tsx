import { useMemo } from 'react';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import { BOTTLE_DIMS } from './bottleDimensions';
import { SCENE_CONFIG } from '../../config/sceneConfig';

/**
 * Separate front & back sticker labels wrapped onto curved cylindrical arcs.
 * Keeps bare transparent PET plastic visible on both sides (matching zenvia-bottle-side.png).
 */
export function BottleLabels() {
  const [frontTex, backTex] = useTexture([
    '/textures/zenvia-label-front.webp',
    '/textures/zenvia-label-back.webp',
  ]);

  useMemo(() => {
    frontTex.colorSpace = THREE.SRGBColorSpace;
    frontTex.anisotropy = 16;
    backTex.colorSpace = THREE.SRGBColorSpace;
    backTex.anisotropy = 16;
  }, [frontTex, backTex]);

  const { frontGeo, backGeo, frontY, backY } = useMemo(() => {
    const f = BOTTLE_DIMS.frontLabel;
    const fHeight = f.yMax - f.yMin;
    const fCenterY = (f.yMax + f.yMin) / 2;
    // CylinderGeometry thetaStart=0 is +Z; center the arc around +Z
    const fGeo = new THREE.CylinderGeometry(
      f.radius,
      f.radius,
      fHeight,
      48,
      1,
      true,
      -f.arcRadians / 2,
      f.arcRadians
    );

    const b = BOTTLE_DIMS.backLabel;
    const bHeight = b.yMax - b.yMin;
    const bCenterY = (b.yMax + b.yMin) / 2;
    // Center the back label arc around -Z (Math.PI)
    const bGeo = new THREE.CylinderGeometry(
      b.radius,
      b.radius,
      bHeight,
      48,
      1,
      true,
      Math.PI - b.arcRadians / 2,
      b.arcRadians
    );

    return {
      frontGeo: fGeo,
      backGeo: bGeo,
      frontY: fCenterY,
      backY: bCenterY,
    };
  }, []);

  const labelCfg = SCENE_CONFIG.materials.label;

  return (
    <group name="bottle-labels-group">
      {/* Front Die-Cut Label */}
      <mesh name="front-label" geometry={frontGeo} position={[0, frontY, 0]}>
        <meshPhysicalMaterial
          map={frontTex}
          transparent
          alphaTest={0.15}
          roughness={labelCfg.frontRoughness}
          metalness={0.0}
          clearcoat={labelCfg.clearcoat}
          clearcoatRoughness={0.28}
          envMapIntensity={labelCfg.envMapIntensity}
          polygonOffset
          polygonOffsetFactor={-1}
          side={THREE.FrontSide}
        />
      </mesh>

      {/* Back Rounded-Rectangle Label */}
      <mesh name="back-label" geometry={backGeo} position={[0, backY, 0]}>
        <meshPhysicalMaterial
          map={backTex}
          transparent
          alphaTest={0.15}
          roughness={labelCfg.backRoughness}
          metalness={0.0}
          clearcoat={labelCfg.clearcoat * 0.85}
          clearcoatRoughness={0.32}
          envMapIntensity={labelCfg.envMapIntensity * 0.9}
          polygonOffset
          polygonOffsetFactor={-1}
          side={THREE.FrontSide}
        />
      </mesh>
    </group>
  );
}
