export type AnimationPhase =
  | 'INITIAL'
  | 'UNSCREWING'
  | 'SEAL_RELEASED'
  | 'CAP_DETACHED'
  | 'CAP_RETURNING'
  | 'CLOSING'
  | 'COMPLETED';

export interface OpeningController {
  play: () => void;
  pause: () => void;
  replay: () => void;
  skip: () => void;
  reset: () => void;
  seek: (progress: number) => void;
  releaseCamera: () => void;
  alignForPreset: () => void;
  setIdlePaused?: (paused: boolean) => void;
}
