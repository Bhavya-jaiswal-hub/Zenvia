import { forwardRef } from 'react';
import * as THREE from 'three';
import { BOTTLE_DIMS } from './bottleDimensions';
import { BottleBody } from './BottleBody';
import { BottleCap, BottleCapRig } from './BottleCap';
import { BottleLabels } from './BottleLabels';
import { WaterSplash, WaterSplashHandle } from '../effects/WaterSplash';

export interface ZenviaBottleProps {
  /** Optional vertical lift for the independent cap (in scene units) */
  capLift?: number;
  /** Optional Y-axis spin for the independent cap (in radians) */
  capSpin?: number;
  /** Optional ref directly to the independent cap rig for GSAP animations */
  capRef?: React.Ref<BottleCapRig>;
  /** Optional ref to the water splash effect for GSAP animations */
  splashRef?: React.Ref<WaterSplashHandle>;
}

/**
 * Modular ZENVIA 1L Bottle assembly.
 * Keeps body/water, sky-blue ribbed screw cap (+ tamper seal), and separate front/back labels
 * independently controllable for animations.
 */
export const ZenviaBottle = forwardRef<THREE.Group, ZenviaBottleProps>(
  function ZenviaBottle({ capLift = 0, capSpin = 0, capRef, splashRef }, ref) {
    return (
      <group ref={ref} name="zenvia-bottle-root">
        <group position={[0, BOTTLE_DIMS.centerOffsetY, 0]}>
          <BottleBody />
          <BottleLabels />
          <BottleCap ref={capRef} lift={capLift} spin={capSpin} />
          <WaterSplash ref={splashRef} />
        </group>
      </group>
    );
  }
);
