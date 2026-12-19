/**
 * Shared mutable animation & interaction state updated at 60fps via GSAP / useFrame.
 * Avoids React state updates on per-frame ticks (Hard Rule 1).
 */
export interface SharedSceneMotion {
  // Timeline-driven bottle & cap fields
  capLift: number;
  capSpin: number;
  capTiltX: number;
  capTiltZ: number;
  tamperDrop: number;
  tabsScaleY: number;
  tabsVisible: number;
  splashProgress: number;
  bottleRotY: number;

  // Intro & cinematic extras
  introRiseY: number; // Bottle Y offset during intro rise from mist (-0.55 -> 0)
  introMistDensity: number; // Extra ground mist during intro (1 -> 0.25)
  floorRippleProgress: number; // Expanding water ring on floor (0 -> 1)
  lightSweepProgress: number; // Specular highlight streak across bottle (0 -> 1)
  sloshIntensity: number; // Water internal slosh amplitude

  // Camera framing offsets (timeline / scroll)
  camZoomFactor: number;
  camXOffset: number;
  camY: number;
  targetX: number;
  targetY: number;
  camFovOffset: number;

  // User interaction & scroll offsets (additive, never fights timeline)
  pointerX: number; // Normalized [-1, 1]
  pointerY: number; // Normalized [-1, 1]
  scrollProgress: number; // 0 (hero) -> 1 (end of storytelling)
  scrollRotY: number; // Additional Y rotation from scroll sections
  scrollCamX: number;
  scrollCamY: number;
  scrollCamZFactor: number;
  scrollTargetY: number;
  scrollTargetX: number;
  scrollActive: boolean;

  // Runtime flags
  isTimelinePlaying: boolean;
  isTimelineCompleted: boolean;
  isPaused: boolean;
}

export function createInitialMotionState(): SharedSceneMotion {
  return {
    capLift: 0,
    capSpin: 0,
    capTiltX: 0,
    capTiltZ: 0,
    tamperDrop: 0,
    tabsScaleY: 1,
    tabsVisible: 1,
    splashProgress: 0,
    bottleRotY: 0,

    introRiseY: 0,
    introMistDensity: 0.25,
    floorRippleProgress: 0,
    lightSweepProgress: 0,
    sloshIntensity: 0,

    camZoomFactor: 1.04,
    camXOffset: 0,
    camY: 0.28,
    targetX: 0,
    targetY: 0.16,
    camFovOffset: 0,

    pointerX: 0,
    pointerY: 0,
    scrollProgress: 0,
    scrollRotY: 0,
    scrollCamX: 0,
    scrollCamY: 0,
    scrollCamZFactor: 1,
    scrollTargetY: 0,
    scrollTargetX: 0,
    scrollActive: false,

    isTimelinePlaying: false,
    isTimelineCompleted: false,
    isPaused: false,
  };
}
