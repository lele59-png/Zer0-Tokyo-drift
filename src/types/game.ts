export type CarId = 'ae86' | 's15' | 'fd3s' | 'r34';

export type TrackMapId = 'circuit' | 'mountain' | 'city' | 'f1';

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
  {
    id: 'city',
    name: 'Tokyo · Jalan Bandar',
    shortLabel: 'Jalan Bandar',
    jpName: '東京シティ · 首都高',
    description: 'Litar jalan bandar bercahaya neon dengan selekoh 90° & lebuh raya lurus',
    isPointToPoint: false,
  },
  {
    id: 'f1',
    name: 'Suzuka GP · Litar F1',
    shortLabel: 'Litar F1',
    jpName: '鈴鹿F1サーキット',
    description: 'Litar lumba F1 berkelajuan tinggi dengan selekoh S, chicane & trek lurus DRS',
    isPointToPoint: false,
  },
];

export type CameraMode = 'chase' | 'drift' | 'hood';

export type AtmosphereMode = 'night' | 'sakura';

export type WeatherMode = 'clear' | 'rain' | 'fog' | 'snow';

export interface WeatherSpec {
  id: WeatherMode;
  label: string;
  shortLabel: string;
  gripMultiplier: number;
  accelMultiplier: number;
  brakeMultiplier: number;
  driftBonusMultiplier: number;
  visibilityMeters: number;
  description: string;
}

export const WEATHER_SPECS: Record<WeatherMode, WeatherSpec> = {
  clear: {
    id: 'clear',
    label: 'Cerah',
    shortLabel: 'Cerah',
    gripMultiplier: 1.0,
    accelMultiplier: 1.0,
    brakeMultiplier: 1.0,
    driftBonusMultiplier: 1.0,
    visibilityMeters: 520,
    description: 'Asfalt kering · Cengkaman tayar penuh & penglihatan jelas',
  },
  rain: {
    id: 'rain',
    label: 'Hujan Lebat',
    shortLabel: 'Hujan',
    gripMultiplier: 0.7,
    accelMultiplier: 0.88,
    brakeMultiplier: 0.74,
    driftBonusMultiplier: 1.25,
    visibilityMeters: 110,
    description: 'Jalan basah licin (70% cengkaman) · Drift lebih panjang',
  },
  fog: {
    id: 'fog',
    label: 'Kabus Gunung',
    shortLabel: 'Kabus',
    gripMultiplier: 0.9,
    accelMultiplier: 0.96,
    brakeMultiplier: 0.9,
    driftBonusMultiplier: 1.15,
    visibilityMeters: 48,
    description: 'Kabus tebal Touge (jarak nampak ~48m) · Jalan sedikit lembap',
  },
  snow: {
    id: 'snow',
    label: 'Salji Turun',
    shortLabel: 'Salji',
    gripMultiplier: 0.5,
    accelMultiplier: 0.78,
    brakeMultiplier: 0.56,
    driftBonusMultiplier: 1.4,
    visibilityMeters: 95,
    description: 'Salji nipis sangat licin (50% cengkaman) · Brek lebih awal',
  },
};

export const WEATHER_MODES: WeatherSpec[] = [
  WEATHER_SPECS.clear,
  WEATHER_SPECS.rain,
  WEATHER_SPECS.fog,
  WEATHER_SPECS.snow,
];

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
  steerSensitivityLeft: number;  // 0.5 .. 2.5
  steerSensitivityRight: number; // 0.5 .. 2.5
  graphicsQuality: GraphicsQuality;
  fpsLimit: FpsLimit;
  tireSmokeEnabled: boolean;
}

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  steerSensitivityLeft: 1.0,
  steerSensitivityRight: 1.0,
  graphicsQuality: 'medium',
  fpsLimit: 60,
  tireSmokeEnabled: true,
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

export type PhotoFilterId = 'none' | 'initiald' | 'neon' | 'cold' | 'sakura' | 'mono';

export interface PhotoFilterSpec {
  id: PhotoFilterId;
  label: string;
  cssFilter: string;
}

export const PHOTO_FILTERS: PhotoFilterSpec[] = [
  { id: 'none', label: 'Asli', cssFilter: 'none' },
  {
    id: 'initiald',
    label: 'Touge 90an',
    cssFilter: 'contrast(1.16) saturate(1.15) sepia(0.14) brightness(0.98)',
  },
  {
    id: 'neon',
    label: 'Anime Neon',
    cssFilter: 'contrast(1.22) saturate(1.45) hue-rotate(-6deg)',
  },
  {
    id: 'cold',
    label: 'Malam Sejuk',
    cssFilter: 'contrast(1.14) saturate(0.92) hue-rotate(14deg) brightness(0.96)',
  },
  {
    id: 'sakura',
    label: 'Sakura Hangat',
    cssFilter: 'contrast(1.08) saturate(1.25) sepia(0.18) brightness(1.04)',
  },
  {
    id: 'mono',
    label: 'Manga B&W',
    cssFilter: 'grayscale(1) contrast(1.38) brightness(1.03)',
  },
];

export interface PhotoModeState {
  active: boolean;
  zoomFov: number;   // 26 .. 82 degrees
  distance: number;  // 3.2 .. 15.0 meters
  exposure: number;  // 0.45 .. 2.10
  rollDeg: number;   // -20 .. +20 degrees
  filter: PhotoFilterId;
}

export type GameMode = 'solo' | 'race';

export type BotLevel = 1 | 2 | 3 | 4 | 5;

export interface BotTierSpec {
  level: BotLevel;
  name: string;
  title: string;
  carId: CarId;
  carName: string;
  liveryColor: number;
  secondaryColor: number;
  rimColor: number;
  accentHex: string;
  difficultyLabel: string;
  description: string;
  targetSpeedRatio: number; // multiplier on car max speed
  cornerGripFactor: number; // higher = faster corner entry/exit
  apexPrecision: number;    // 0..1 racing line tightness
  rubberbandBoost: number;  // 0..0.16 catch-up aggressiveness when behind
  driftAggression: number;  // 0..1 visual slide angle & smoke
}

export const BOT_TIERS: BotTierSpec[] = [
  {
    level: 1,
    name: 'Kenji',
    title: 'Pemandu Jalanan',
    carId: 'ae86',
    carName: 'Trueno AE86 Biru',
    liveryColor: 0x0ea5e9,
    secondaryColor: 0x111827,
    rimColor: 0xe2e8f0,
    accentHex: '#38bdf8',
    difficultyLabel: 'Mudah',
    description: 'Santai · Sesuai untuk pemanasan',
    targetSpeedRatio: 0.68,
    cornerGripFactor: 0.78,
    apexPrecision: 0.45,
    rubberbandBoost: 0.0,
    driftAggression: 0.35,
  },
  {
    level: 2,
    name: 'Iketani',
    title: 'Akina SpeedStars',
    carId: 's15',
    carName: 'Silvia S15 Zamrud',
    liveryColor: 0x10b981,
    secondaryColor: 0x111827,
    rimColor: 0xf1f5f9,
    accentHex: '#34d399',
    difficultyLabel: 'Sederhana',
    description: 'Stabil di selekoh sederhana',
    targetSpeedRatio: 0.79,
    cornerGripFactor: 0.87,
    apexPrecision: 0.65,
    rubberbandBoost: 0.04,
    driftAggression: 0.55,
  },
  {
    level: 3,
    name: 'Keisuke',
    title: 'RedSuns Ace',
    carId: 'fd3s',
    carName: 'RX-7 FD3S Jingga',
    liveryColor: 0xf97316,
    secondaryColor: 0x18181b,
    rimColor: 0xfacc15,
    accentHex: '#fb923c',
    difficultyLabel: 'Sukar',
    description: 'Drift agresif di setiap apex',
    targetSpeedRatio: 0.9,
    cornerGripFactor: 0.97,
    apexPrecision: 0.82,
    rubberbandBoost: 0.08,
    driftAggression: 0.78,
  },
  {
    level: 4,
    name: 'Takeshi',
    title: 'NightKids Elite',
    carId: 'r34',
    carName: 'Skyline GT-R Ungu',
    liveryColor: 0x8b5cf6,
    secondaryColor: 0x0f172a,
    rimColor: 0xfbbf24,
    accentHex: '#a78bfa',
    difficultyLabel: 'Elit',
    description: 'Kuasa penuh GT-R · Sukar dipotong',
    targetSpeedRatio: 1.0,
    cornerGripFactor: 1.06,
    apexPrecision: 0.92,
    rubberbandBoost: 0.12,
    driftAggression: 0.9,
  },
  {
    level: 5,
    name: 'Bunta',
    title: 'Raja Touge',
    carId: 'r34',
    carName: 'Raja Touge Merah Emas',
    liveryColor: 0xdc2626,
    secondaryColor: 0x090d16,
    rimColor: 0xfbbf24,
    accentHex: '#f87171',
    difficultyLabel: 'Boss',
    description: 'Garis apex sempurna · Kelajuan maksimum',
    targetSpeedRatio: 1.09,
    cornerGripFactor: 1.15,
    apexPrecision: 0.99,
    rubberbandBoost: 0.16,
    driftAggression: 1.0,
  },
];

export type RacePhase = 'idle' | 'countdown' | 'racing' | 'finished';

export interface RaceMinimapPoint {
  x: number;
  y: number;
}

export interface RaceMinimapState {
  mapId: TrackMapId;
  isClosed: boolean;
  points: RaceMinimapPoint[];
  startPos: RaceMinimapPoint;
  finishPos: RaceMinimapPoint;
  playerPos: RaceMinimapPoint;
  playerYaw: number;
  botPos: RaceMinimapPoint;
  botYaw: number;
}

export interface RaceTelemetry {
  mode: GameMode;
  botLevel: BotLevel;
  botName: string;
  botTitle: string;
  botCarName: string;
  botAccentHex: string;
  difficultyLabel: string;
  phase: RacePhase;
  countdownSec: number;
  countdownProgress: number;
  goBannerActive: boolean;
  playerPosition: 1 | 2;
  gapMeters: number;
  playerRaceProgress: number;
  botRaceProgress: number;
  totalLapsRequired: number;
  playerLap: number;
  botLap: number;
  winner: 'player' | 'bot' | null;
  raceElapsedTime: number;
  playerFinishTime: number | null;
  botFinishTime: number | null;
  highestBotBeaten: number;
  minimap: RaceMinimapState;
}

export interface CareerRecordEntry {
  id: string;
  sessionScore: number;
  bestSingleDrift: number;
  peakAngleDeg: number;
  peakSpeedKmh: number;
  bestLapTime: number | null;
  carId: CarId;
  carName: string;
  mapId: TrackMapId;
  mapName: string;
  weather: WeatherMode;
  timestamp: number;
}

export interface CareerTrackRecord {
  bestSessionScore: number;
  bestSingleDrift: number;
  bestLapTime: number | null;
  carId: CarId;
  carName: string;
}

export interface CareerRecordsState {
  bestOverallScore: number;
  bestSingleDrift: number;
  peakDriftAngleDeg: number;
  totalSessions: number;
  cumulativeDriftScore: number;
  trackRecords: Partial<Record<TrackMapId, CareerTrackRecord>>;
  sessions: CareerRecordEntry[];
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
  weather: WeatherMode;
  photo: PhotoModeState;
  replay: ReplayPlaybackState;
  race: RaceTelemetry;
  career: CareerRecordsState;
}

export type TouchButtonId = 'steering' | 'brake' | 'handbrake' | 'throttle';

export interface TouchButtonPosition {
  x: number;     // percentage of viewport width (5..95)
  y: number;     // percentage of viewport height (15..94)
  scale: number; // 0.75..1.75
}

export type TouchLayoutMap = Record<TouchButtonId, TouchButtonPosition>;

export const TOUCH_LAYOUT_PRESETS: Record<'classic' | 'ergonomic' | 'lefthanded', TouchLayoutMap> = {
  classic: {
    steering: { x: 15, y: 69, scale: 1.08 },
    handbrake: { x: 64, y: 72, scale: 0.96 },
    brake: { x: 77, y: 73, scale: 1.0 },
    throttle: { x: 90, y: 70, scale: 1.08 },
  },
  ergonomic: {
    steering: { x: 16, y: 67, scale: 1.15 },
    handbrake: { x: 67, y: 63, scale: 0.96 },
    brake: { x: 78, y: 74, scale: 1.0 },
    throttle: { x: 91, y: 69, scale: 1.12 },
  },
  lefthanded: {
    throttle: { x: 10, y: 70, scale: 1.08 },
    brake: { x: 23, y: 73, scale: 1.0 },
    handbrake: { x: 36, y: 72, scale: 0.96 },
    steering: { x: 85, y: 69, scale: 1.08 },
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
