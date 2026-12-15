/**
 * Measured proportions of the 1L ZENVIA bottle (normalized to body diameter = 1.00, radius = 0.501).
 * Derived directly from assets/reference/zenvia-bottle-{front,side,back}.png (1752 x 2336).
 */
export const BOTTLE_DIMS = {
  totalHeight: 2.849,
  centerOffsetY: -1.425,
  bodyRadius: 0.501,
  wallThickness: 0.014,

  // Y landmarks (from base y = 0)
  baseEndY: 0.208,
  lowerGroove1Y: 0.245,
  lowerGroove2Y: 0.321,
  bodyStartY: 0.358,
  bodyEndY: 1.868,
  shoulderGrooveY: 1.943,
  shoulderStartY: 2.019,
  neckStartY: 2.509,
  flangeY: 2.585,
  neckTopY: 2.755,

  // Cap landmarks (seated cleanly above neck support flange at 2.592)
  capBottomY: 2.596,
  capTopY: 2.849,
  capRadius: 0.201,
  capSkirtHeight: 0.205,
  capTamperBandHeight: 0.042,
  capGapY: 0.006,

  // Water fill level
  waterBottomY: 0.045,
  waterTopY: 2.285,

  // Separate front & back label bounds (exact 1:1 aspect ratio with unwrapped textures)
  frontLabel: {
    yMin: 0.375,
    yMax: 1.905,
    arcRadians: (144 * Math.PI) / 180,
    radius: 0.5035,
  },
  backLabel: {
    yMin: 0.480,
    yMax: 1.840,
    arcRadians: (140 * Math.PI) / 180,
    radius: 0.5035,
  },
} as const;
