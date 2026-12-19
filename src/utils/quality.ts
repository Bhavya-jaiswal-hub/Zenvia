import { QualityTier, SCENE_CONFIG } from '../config/sceneConfig';

export interface DeviceCapabilities {
  tier: QualityTier;
  isMobile: boolean;
  prefersReducedMotion: boolean;
}

/**
 * Detects initial device quality tier from URL query (?quality=low|medium|high),
 * screen dimensions, hardware concurrency, and device memory.
 */
export function detectQualityTier(): DeviceCapabilities {
  if (typeof window === 'undefined') {
    return { tier: 'high', isMobile: false, prefersReducedMotion: false };
  }

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  const params = new URLSearchParams(window.location.search);
  const override = params.get('quality');
  const isMobile =
    window.innerWidth < 768 ||
    /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent);

  if (override === 'low' || override === 'medium' || override === 'high') {
    return { tier: override, isMobile, prefersReducedMotion };
  }

  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4;

  if (prefersReducedMotion || (isMobile && (cores <= 4 || mem <= 3))) {
    return { tier: 'low', isMobile, prefersReducedMotion };
  }

  if (isMobile || cores <= 4 || mem <= 4) {
    return { tier: 'medium', isMobile, prefersReducedMotion };
  }

  return { tier: 'high', isMobile, prefersReducedMotion };
}

export function getQualitySettings(tier: QualityTier) {
  return SCENE_CONFIG.qualityPresets[tier];
}
