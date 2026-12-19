/**
 * Centralized tunable configuration for the ZENVIA 3D experience.
 * Adjust colors, particle counts, animation timings, material properties,
 * post-processing strengths, and scroll storytelling settings here.
 */

export type QualityTier = 'high' | 'medium' | 'low';

export const SCENE_CONFIG = {
  colors: {
    navyDeep: '#071222',
    navyMid: '#0b1e36',
    tealGlow: '#1b6e8c',
    aquaAccent: '#52bff5',
    glacierBlue: '#bfe8ff',
    iceWhite: '#f2f9ff',
    mountainLayers: ['#183754', '#112943', '#0b1c31', '#061120'],
    lightBackdropBg: '#f0f5fa',
  },

  qualityPresets: {
    high: {
      dprMax: 1.5,
      enableReflector: false, // Replaced live multi-pass reflector with lightweight glossy floor shader
      reflectorResolution: 256,
      enableCaustics: true,
      enableLightRays: true,
      enableMist: true,
      mistPlanes: 2,
      particleCount: 55,
      foregroundBokehCount: 8,
      splashDroplets: 72,
      bottleBubbles: 22,
      condensationDroplets: 20,
      enableBloom: true,
      enableVignette: true,
      enableNoise: true,
      enableDOF: false, // Disabled heavy Bokeh CoC pass; depth handled by foreground bokeh + mountain blur
      shadowMapSize: 256,
    },
    medium: {
      dprMax: 1.35,
      enableReflector: false,
      reflectorResolution: 256,
      enableCaustics: true,
      enableLightRays: true,
      enableMist: true,
      mistPlanes: 2,
      particleCount: 34,
      foregroundBokehCount: 4,
      splashDroplets: 56,
      bottleBubbles: 14,
      condensationDroplets: 14,
      enableBloom: true,
      enableVignette: true,
      enableNoise: false,
      enableDOF: false,
      shadowMapSize: 256,
    },
    low: {
      dprMax: 1.1,
      enableReflector: false,
      reflectorResolution: 128,
      enableCaustics: false,
      enableLightRays: false,
      enableMist: true,
      mistPlanes: 1,
      particleCount: 18,
      foregroundBokehCount: 0,
      splashDroplets: 36,
      bottleBubbles: 8,
      condensationDroplets: 8,
      enableBloom: false,
      enableVignette: false,
      enableNoise: false,
      enableDOF: false,
      shadowMapSize: 256,
    },
  },

  environment: {
    haloIntensity: 0.78,
    haloScale: [6.8, 7.6, 1] as [number, number, number],
    haloPosition: [0, 0.25, -2.8] as [number, number, number],
    mistSpeed: 0.045,
    mistOpacity: 0.22,
    rayOpacity: 0.14,
    causticsOpacity: 0.34,
    causticsSpeed: 0.55,
    floorY: -1.44,
    mountainParallaxMouse: [14, 24, 38, 56], // px shift per layer
    mountainParallaxRot: [8, 15, 24, 34], // px shift from bottle rotation
    mountainParallaxScroll: [10, 22, 36, 52],
  },

  materials: {
    pet: {
      transmission: 0.96,
      ior: 1.49,
      thickness: 0.075,
      roughness: 0.032,
      clearcoat: 1.0,
      clearcoatRoughness: 0.025,
      envMapIntensity: 1.35,
      reflectivity: 0.72,
      attenuationColor: '#eef8ff',
      attenuationDistance: 16.0,
    },
    cap: {
      color: '#3eb6ef',
      roughness: 0.22,
      clearcoat: 0.45,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.15,
    },
    water: {
      color: '#d8f1ff',
      opacity: 0.14,
      ior: 1.333,
      roughness: 0.012,
      clearcoat: 1.0,
      envMapIntensity: 1.3,
    },
    label: {
      frontRoughness: 0.34,
      backRoughness: 0.38,
      clearcoat: 0.22,
      envMapIntensity: 0.62,
    },
  },

  animation: {
    introDuration: 0.95, // rise from mist + camera push-in
    mainDuration: 4.5, // existing unscrew + splash + 360 + settle
    totalDuration: 5.45, // intro + main
    capMaxLift: 0.44,
    capOvershootLift: 0.485,
    capSpinTurns: -1.85,
    idleBobAmplitude: 0.024,
    idleBobSpeed: 1.15,
    idleRotateSpeed: 0.075, // rad/sec after completion
    cursorTiltStrength: 0.045, // subtle parallax tilt toward pointer
    presetEaseDuration: 0.85, // smooth camera transition for Front / 3/4 / Side / Back
    lightSweepDuration: 0.85,
  },

  postProcessing: {
    bloomIntensity: 0.32,
    bloomThreshold: 0.92,
    bloomSmoothing: 0.28,
    vignetteOffset: 0.26,
    vignetteDarkness: 0.48,
    noiseOpacity: 0.024,
    dofBokehScale: 2.2,
  },

  scrollStory: {
    sections: [
      {
        id: 'source',
        eyebrow: '01 • THE SOURCE',
        title: 'Born in High Alpine Springs',
        body: 'Naturally filtered through glacial rock strata for crisp, balanced mineral purity.',
      },
      {
        id: 'purity',
        eyebrow: '02 • THE PURITY',
        title: 'Untouched Mountain Freshness',
        body: 'Micro-filtered and bottled at peak coldness with zero additives, preserving delicate freshness.',
      },
      {
        id: 'packaging',
        eyebrow: '03 • THE CRAFT',
        title: 'Designed for Clarity & Trust',
        body: 'Crystal-clear 1 Litre recyclable PET with a tamper-evident seal and full mineral transparency.',
      },
    ],
  },
} as const;
