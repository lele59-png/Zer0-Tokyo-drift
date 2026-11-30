export type CarId = 'ae86' | 's15' | 'fd3s' | 'r34';

export type TrackMapId = 'circuit' | 'mountain';

export interface TrackMapSpec {
  id: TrackMapId;
  name: string;
  shortLabel: string;
  jpName: string;
  description: string;
  isPointToPoint: boolean;
}

export const TRACK_MAPS: TrackMapSpec[] = [
  {
    id: 'circuit',
    name: 'Hakone · Jalan Biasa',
    shortLabel: 'Jalan Biasa',
    jpName: '箱根サーキット',
    description: 'Litar berliku rata di kaki Gunung Fuji',
    isPointToPoint: false,
  },
  {
    id: 'mountain',
    name: 'Akina · Jalan Naik Gunung',
    shortLabel: 'Naik Gunung',
    jpName: '秋名ヒルクライム',
    description: 'Pendakian gunung curam dengan selekoh hairpin bertingkat',
    isPointToPoint: true,
  },
];

export type CameraMode = 'chase' | 'drift' | 'hood';

export type AtmosphereMode = 'night' | 'sakura';

export interface CarSpec {
  id: CarId;
  name: string;
  jpName: string;
  chassis: string;
  primaryColor: number;
  secondaryColor: number;
  rimColor: number;
  caliperColor: number;
  accentHex: string;
  maxSpeed: number;      // m/s
  accel: number;         // m/s^2
  driftGrip: number;     // lower = easier wide slide
  steerResponse: number; // rad/s
  powerLabel: string;
  weightLabel: string;
}

export const JAPANESE_CARS: CarSpec[] = [
  {
    id: 'ae86',
    name: 'Sprinter Trueno AE86',
    jpName: 'スプリンタートレノ',
    chassis: 'Panda Two-Tone · 1.6L 4A-GE',
    primaryColor: 0xf4f5f7,
    secondaryColor: 0x16181d,
    rimColor: 0x2a2d35,
    caliperColor: 0xdc2626,
    accentHex: '#ef4444',
    maxSpeed: 54,
    accel: 26,
    driftGrip: 3.1,
    steerResponse: 2.9,
    powerLabel: '185 PS',
    weightLabel: '940 kg',
  },
  {
    id: 's15',
    name: 'Silvia Spec-R S15',
    jpName: 'シルビア S15',
    chassis: 'Pearl Blue · 2.0L SR20DET',
    primaryColor: 0x1d6fd8,
    secondaryColor: 0x12151c,
    rimColor: 0xc29b61,
    caliperColor: 0xf59e0b,
    accentHex: '#38bdf8',
    maxSpeed: 60,
    accel: 30,
    driftGrip: 2.8,
    steerResponse: 2.75,
    powerLabel: '280 PS',
    weightLabel: '1,240 kg',
  },
  {
    id: 'fd3s',
    name: 'RX-7 Type RS FD3S',
    jpName: 'マツダ RX-7',
    chassis: 'Sunburst Yellow · 13B-REW Rotary',
    primaryColor: 0xfacc15,
    secondaryColor: 0x18181b,
    rimColor: 0x1f242d,
    caliperColor: 0xef4444,
    accentHex: '#facc15',
    maxSpeed: 62,
    accel: 32,
    driftGrip: 2.65,
    steerResponse: 3.05,
    powerLabel: '310 PS',
    weightLabel: '1,260 kg',
  },
  {
    id: 'r34',
    name: 'Skyline GT-R R34',
    jpName: 'スカイライン GT-R',
    chassis: 'Bayside Blue · 2.6L RB26DETT',
    primaryColor: 0x0f4ec9,
    secondaryColor: 0x111318,
    rimColor: 0xd4af37,
    caliperColor: 0xf59e0b,
    accentHex: '#60a5fa',
    maxSpeed: 66,
    accel: 34,
    driftGrip: 3.25,
    steerResponse: 2.65,
    powerLabel: '380 PS',
    weightLabel: '1,540 kg',
  },
];

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type FpsLimit = 30 | 60 | 120 | 0; // 0 = unlimited / native vsync

export interface GameSettings {
  steerSensitivityLeft: number;  // 0.4 .. 1.8
  steerSensitivityRight: number; // 0.4 .. 1.8
  graphicsQuality: GraphicsQuality;
  fpsLimit: FpsLimit;
}

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  steerSensitivityLeft: 1.0,
  steerSensitivityRight: 1.0,
  graphicsQuality: 'medium',
  fpsLimit: 60,
};

export type ReplayCameraMode = 'auto' | 'trackside' | 'lowWheel' | 'drone' | 'heli';

export type ReplayClipSource = 'best' | 'recent';

export interface ReplayPlaybackState {
  active: boolean;
  paused: boolean;
  speed: 0.5 | 1 | 1.5;
  currentTime: number;
  duration: number;
  cameraMode: ReplayCameraMode;
  clipSource: ReplayClipSource;
  clipPoints: number;
  clipPeakAngle: number;
  clipCarName: string;
  hasBestDrift: boolean;
  bestDriftPoints: number;
  hasRecentRun: boolean;
  recentDuration: number;
  replaySteer: number; // -1 (right) .. +1 (left)
  replayThrottle: boolean;
  replayBrake: boolean;
  replayHandbrake: boolean;
}

export interface HudTelemetry {
  speedKmh: number;
  rpmRatio: number; // 0..1
  gear: string;     // 'P', 'R', 'N', '1'..'6'
  slipAngleDeg: number;
  isDrifting: boolean;
  isParked: boolean;
  activeDriftPoints: number;
  comboMultiplier: number;
  totalScore: number;
  bestScore: number;
  lapCount: number;
  currentLapTime: number;
  bestLapTime: number | null;
  lastEventText: string | null;
  lastEventTone: 'amber' | 'cyan' | 'red' | null;
  progressNorm: number; // 0..1 along circuit/climb
  altitudeMeters: number;
  fps: number;
  replay: ReplayPlaybackState;
}

export type TouchButtonId = 'steering' | 'brake' | 'handbrake' | 'throttle';

export interface TouchButtonPosition {
  x: number;     // percentage of viewport width (5..95)
  y: number;     // percentage of viewport height (15..94)
  scale: number; // 0.75..1.5
}

export type TouchLayoutMap = Record<TouchButtonId, TouchButtonPosition>;

export const TOUCH_LAYOUT_PRESETS: Record<'classic' | 'ergonomic' | 'lefthanded', TouchLayoutMap> = {
  classic: {
    steering: { x: 13, y: 70, scale: 1.05 },
    handbrake: { x: 64, y: 72, scale: 0.96 },
    brake: { x: 77, y: 73, scale: 1.0 },
    throttle: { x: 90, y: 70, scale: 1.08 },
  },
  ergonomic: {
    steering: { x: 14, y: 68, scale: 1.12 },
    handbrake: { x: 67, y: 63, scale: 0.96 },
    brake: { x: 78, y: 74, scale: 1.0 },
    throttle: { x: 91, y: 69, scale: 1.12 },
  },
  lefthanded: {
    throttle: { x: 10, y: 70, scale: 1.08 },
    brake: { x: 23, y: 73, scale: 1.0 },
    handbrake: { x: 36, y: 72, scale: 0.96 },
    steering: { x: 87, y: 70, scale: 1.05 },
  },
};

export interface ControlInputs {
  throttle: boolean;
  brake: boolean;
  left: boolean;
  right: boolean;
  handbrake: boolean;
  steerAnalog?: number; // -1 (full right) .. +1 (full left)
}
