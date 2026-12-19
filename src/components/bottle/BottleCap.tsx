import { forwardRef, useImperativeHandle, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { BOTTLE_DIMS } from './bottleDimensions';
import { SCENE_CONFIG } from '../../config/sceneConfig';

export interface BottleCapRig {
  /** Upper cap shell + 72 vertical grip ribs (unscrews & lifts) */
  upperCap: THREE.Group | null;
  /** Lower tamper-evident ring (remains seated on neck flange when seal breaks) */
  tamperBand: THREE.Group | null;
  /** 12 tamper-evident bridge tabs (tension & snap during seal release) */
  bridgeTabs: THREE.InstancedMesh | null;
}

interface BottleCapProps {
  /** Vertical lift offset for the upper cap in world units (0 = seated) */
  lift?: number;
  /** Rotation around Y axis in radians (negative = counter-clockwise unscrew) */
  spin?: number;
}

const RIB_COUNT = 72;
const BRIDGE_TAB_COUNT = 12;

/**
 * Independent sky-blue ribbed screw cap with lower tamper-evident band and bridge tabs.
 * Exposes separate refs for the upper cap, tamper-evident band, and bridge tabs
 * so GSAP can animate unscrewing, seal breakage, and cap separation independently.
 */
export const BottleCap = forwardRef<BottleCapRig, BottleCapProps>(
  function BottleCap({ lift = 0, spin = 0 }, ref) {
    const upperCapRef = useRef<THREE.Group>(null);
    const tamperBandRef = useRef<THREE.Group>(null);
    const ribsRef = useRef<THREE.InstancedMesh>(null);
    const tabsRef = useRef<THREE.InstancedMesh>(null);

    useImperativeHandle(
      ref,
      () => ({
        get upperCap() {
          return upperCapRef.current;
        },
        get tamperBand() {
          return tamperBandRef.current;
        },
        get bridgeTabs() {
          return tabsRef.current;
        },
      }),
      []
    );

    const { capShellGeo, tamperBandGeo, ribGeo, tabGeo, plasticMat, tabPivotY } = useMemo(() => {
      const rOuter = BOTTLE_DIMS.capRadius;
      const yBot = BOTTLE_DIMS.capBottomY;
      const yTop = BOTTLE_DIMS.capTopY;
      const bandTop = yBot + BOTTLE_DIMS.capTamperBandHeight;
      const skirtBot = bandTop + BOTTLE_DIMS.capGapY;

      // Main upper cap shell with recessed top disc and beveled rim
      const shellPts: [number, number][] = [
        [0.0, yTop - 0.008],
        [rOuter - 0.036, yTop - 0.008],
        [rOuter - 0.028, yTop],
        [rOuter - 0.015, yTop],
        [rOuter - 0.004, yTop - 0.006],
        [rOuter, yTop - 0.018],
        [rOuter, skirtBot + 0.006],
        [rOuter - 0.004, skirtBot],
        [rOuter - 0.016, skirtBot],
        [rOuter - 0.016, yTop - 0.022],
        [0.0, yTop - 0.022],
      ];
      const sGeo = new THREE.LatheGeometry(
        shellPts.map(([x, y]) => new THREE.Vector2(x, y)),
        72
      );
      sGeo.computeVertexNormals();

      // Lower tamper-evident breakaway band
      const bandPts: [number, number][] = [
        [rOuter - 0.015, yBot],
        [rOuter + 0.001, yBot],
        [rOuter, bandTop],
        [rOuter - 0.015, bandTop],
        [rOuter - 0.015, yBot],
      ];
      const bGeo = new THREE.LatheGeometry(
        bandPts.map(([x, y]) => new THREE.Vector2(x, y)),
        72
      );
      bGeo.computeVertexNormals();

      // Single vertical grip rib (instanced 72x around the cap)
      const ribHeight = yTop - 0.020 - (skirtBot + 0.014);
      const rGeo = new THREE.CapsuleGeometry(0.0042, ribHeight, 2, 6);

      // Single tamper-evident bridge tab (instanced 12x in the gap)
      const tGeo = new THREE.BoxGeometry(0.005, BOTTLE_DIMS.capGapY + 0.002, 0.008);

      // Glossy teal/aqua HDPE/PP plastic material with crisp groove highlights
      const capCfg = SCENE_CONFIG.materials.cap;
      const mat = new THREE.MeshPhysicalMaterial({
        color: capCfg.color,
        roughness: capCfg.roughness,
        metalness: 0.0,
        clearcoat: capCfg.clearcoat,
        clearcoatRoughness: capCfg.clearcoatRoughness,
        sheen: 0.2,
        sheenRoughness: 0.4,
        sheenColor: '#cceeff',
        specularIntensity: 0.85,
        reflectivity: 0.58,
        envMapIntensity: capCfg.envMapIntensity,
      });

      return {
        capShellGeo: sGeo,
        tamperBandGeo: bGeo,
        ribGeo: rGeo,
        tabGeo: tGeo,
        plasticMat: mat,
        tabPivotY: bandTop + BOTTLE_DIMS.capGapY / 2,
      };
    }, []);

    useLayoutEffect(() => {
      const rOuter = BOTTLE_DIMS.capRadius;
      const yBot = BOTTLE_DIMS.capBottomY;
      const yTop = BOTTLE_DIMS.capTopY;
      const bandTop = yBot + BOTTLE_DIMS.capTamperBandHeight;
      const skirtBot = bandTop + BOTTLE_DIMS.capGapY;
      const ribCenterY = (yTop - 0.020 + skirtBot + 0.014) / 2;

      const dummy = new THREE.Object3D();

      if (ribsRef.current) {
        for (let i = 0; i < RIB_COUNT; i++) {
          const angle = (i / RIB_COUNT) * Math.PI * 2;
          dummy.position.set(
            Math.cos(angle) * (rOuter + 0.0005),
            ribCenterY,
            Math.sin(angle) * (rOuter + 0.0005)
          );
          dummy.rotation.set(0, -angle, 0);
          dummy.updateMatrix();
          ribsRef.current.setMatrixAt(i, dummy.matrix);
        }
        ribsRef.current.instanceMatrix.needsUpdate = true;
      }

      if (tabsRef.current) {
        // Place tabs relative to tamperBand's local origin at tabPivotY
        for (let i = 0; i < BRIDGE_TAB_COUNT; i++) {
          const angle = (i / BRIDGE_TAB_COUNT) * Math.PI * 2;
          dummy.position.set(
            Math.cos(angle) * (rOuter - 0.003),
            0,
            Math.sin(angle) * (rOuter - 0.003)
          );
          dummy.rotation.set(0, -angle, 0);
          dummy.updateMatrix();
          tabsRef.current.setMatrixAt(i, dummy.matrix);
        }
        tabsRef.current.instanceMatrix.needsUpdate = true;
      }
    }, []);

    return (
      <group name="bottle-cap-root">
        {/* Upper Screw Cap (rotates & lifts independently) */}
        <group
          ref={upperCapRef}
          name="bottle-cap-upper"
          position={[0, lift, 0]}
          rotation={[0, spin, 0]}
        >
          <mesh
            name="cap-shell"
            geometry={capShellGeo}
            material={plasticMat}
            castShadow
            receiveShadow
          />
          <instancedMesh
            ref={ribsRef}
            name="cap-grip-ribs"
            args={[ribGeo, plasticMat, RIB_COUNT]}
            castShadow
            receiveShadow
          />
        </group>

        {/* Lower Tamper-Evident Ring & Bridge Tabs */}
        <group ref={tamperBandRef} name="bottle-cap-tamper-band">
          <mesh
            name="cap-tamper-band"
            geometry={tamperBandGeo}
            material={plasticMat}
            castShadow
            receiveShadow
          />
          <instancedMesh
            ref={tabsRef}
            name="cap-tamper-tabs"
            position={[0, tabPivotY, 0]}
            args={[tabGeo, plasticMat, BRIDGE_TAB_COUNT]}
          />
        </group>
      </group>
    );
  }
);
