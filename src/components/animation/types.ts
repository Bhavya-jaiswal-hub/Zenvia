export type AnimationPhase =
  | 'EMERGING'
  | 'ROTATING_OPENING'
  | 'WATER_SPRINKLE'
  | 'CAP_CLOSING'
  | 'HERO_SETTLE'
  | 'COMPLETED';

export interface OpeningController {
  play: () => void;
  pause: () => void;
  replay: () => void;
  reset: () => void;
  seek: (progress: number) => void;
  releaseCamera: () => void;
}
