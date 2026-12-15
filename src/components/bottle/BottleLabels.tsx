import { useMemo } from 'react';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import { BOTTLE_DIMS } from './bottleDimensions';

/**
 * Separate front & back sticker labels wrapped onto curved cylindrical arcs.
 * Keeps bare transparent PET plastic visible on both sides (matching zenvia-bottle-side.png).
 */
export function BottleLabels() {
  const [frontTex, backTex] = useTexture([
    '/textures/zenvia-label-front.png',
    '/textures/zenvia-label-back.png',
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

  return (
    <group name="bottle-labels-group">
      {/* Front Die-Cut Label */}
      <mesh name="front-label" geometry={frontGeo} position={[0, frontY, 0]}>
        <meshPhysicalMaterial
          map={frontTex}
          transparent
          alphaTest={0.15}
          roughness={0.36}
          metalness={0.0}
          clearcoat={0.18}
          clearcoatRoughness={0.32}
          envMapIntensity={0.55}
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
          roughness={0.40}
          metalness={0.0}
          clearcoat={0.15}
          clearcoatRoughness={0.35}
          envMapIntensity={0.5}
          polygonOffset
          polygonOffsetFactor={-1}
          side={THREE.FrontSide}
        />
      </mesh>
    </group>
  );
}
