import { forwardRef } from 'react';
import * as THREE from 'three';
import { BOTTLE_DIMS } from './bottleDimensions';
import { BottleBody } from './BottleBody';
import { BottleCap, BottleCapRig } from './BottleCap';
import { BottleLabels } from './BottleLabels';
import { Condensation } from './Condensation';
import { WaterSplash, WaterSplashHandle } from '../effects/WaterSplash';
import type { QualityTier } from '../../config/sceneConfig';
import type { SharedSceneMotion } from '../animation/motionState';

export interface ZenviaBottleProps {
  /** Optional vertical lift for the independent cap (in scene units) */
  capLift?: number;
  /** Optional Y-axis spin for the independent cap (in radians) */
  capSpin?: number;
  /** Optional ref directly to the independent cap rig for GSAP animations */
  capRef?: React.Ref<BottleCapRig>;
  /** Optional ref to the water splash effect for GSAP animations */
  splashRef?: React.Ref<WaterSplashHandle>;
  /** Active quality tier for bubbles, droplets, and condensation */
  qualityTier?: QualityTier;
  /** Shared mutable per-frame motion state */
  motionRef?: React.MutableRefObject<SharedSceneMotion>;
  /** Respect reduced motion preference */
  reducedMotion?: boolean;
}

/**
 * Modular ZENVIA 1L Bottle assembly.
 * Keeps body/water, sky-blue ribbed screw cap (+ tamper seal), chilled condensation,
 * and separate front/back labels independently controllable for animations.
 */
export const ZenviaBottle = forwardRef<THREE.Group, ZenviaBottleProps>(
  function ZenviaBottle(
    {
      capLift = 0,
      capSpin = 0,
      capRef,
      splashRef,
      qualityTier = 'high',
      motionRef,
      reducedMotion = false,
    },
    ref
  ) {
    return (
      <group ref={ref} name="zenvia-bottle-root">
        <group position={[0, BOTTLE_DIMS.centerOffsetY, 0]}>
          <BottleBody
            qualityTier={qualityTier}
            motionRef={motionRef}
            reducedMotion={reducedMotion}
          />
          <Condensation
            qualityTier={qualityTier}
            motionRef={motionRef}
            reducedMotion={reducedMotion}
          />
          <BottleLabels />
          <BottleCap ref={capRef} lift={capLift} spin={capSpin} />
          <WaterSplash ref={splashRef} qualityTier={qualityTier} />
        </group>
      </group>
    );
  }
);
