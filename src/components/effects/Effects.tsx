import {
  Bloom,
  DepthOfField,
  EffectComposer,
  Noise,
  ToneMapping,
  Vignette,
} from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';
import { QualityTier, SCENE_CONFIG } from '../../config/sceneConfig';
import type { StudioBackdrop } from '../preview/StudioPreview';

interface EffectsProps {
  qualityTier: QualityTier;
  backdrop: StudioBackdrop;
  reducedMotion?: boolean;
}

/**
 * Subtle commercial post-processing pipeline (Bloom on specular highlights,
 * light Vignette, micro film grain Noise, ACES Filmic tone mapping, and gentle
 * background DepthOfField on high-tier desktop only).
 * Automatically scales back or disables on lower quality tiers.
 */
export function Effects({
  qualityTier,
  backdrop,
  reducedMotion = false,
}: EffectsProps) {
  const preset = SCENE_CONFIG.qualityPresets[qualityTier];
  const pp = SCENE_CONFIG.postProcessing;
  const isLight = backdrop === 'light';

  // Skip composer entirely on Low tier so WebGL renders straight to screen
  if (qualityTier === 'low' || (!preset.enableBloom && !preset.enableVignette)) {
    return null;
  }

  const effects: JSX.Element[] = [];

  if (preset.enableDOF && !reducedMotion && !isLight) {
    effects.push(
      <DepthOfField
        key="dof"
        target={[0, 0.12, 0]}
        focalLength={0.035}
        bokehScale={pp.dofBokehScale}
        worldFocusRange={4.5}
      />
    );
  }

  if (preset.enableBloom) {
    effects.push(
      <Bloom
        key="bloom"
        mipmapBlur
        intensity={isLight ? pp.bloomIntensity * 0.55 : pp.bloomIntensity}
        luminanceThreshold={pp.bloomThreshold}
        luminanceSmoothing={pp.bloomSmoothing}
      />
    );
  }

  if (preset.enableVignette && !isLight) {
    effects.push(
      <Vignette
        key="vignette"
        eskil={false}
        offset={pp.vignetteOffset}
        darkness={pp.vignetteDarkness}
      />
    );
  }

  if (preset.enableNoise && !reducedMotion) {
    effects.push(
      <Noise
        key="noise"
        premultiply
        blendFunction={BlendFunction.SOFT_LIGHT}
        opacity={pp.noiseOpacity}
      />
    );
  }

  effects.push(
    <ToneMapping key="tonemapping" mode={ToneMappingMode.ACES_FILMIC} />
  );

  return (
    <EffectComposer
      enableNormalPass={false}
      multisampling={qualityTier === 'high' ? 4 : 0}
    >
      {effects}
    </EffectComposer>
  );
}
