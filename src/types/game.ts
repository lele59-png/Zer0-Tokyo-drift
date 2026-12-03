export type CarId = 'ae86' | 's15' | 'fd3s' | 'r34' | 'supra' | '180sx';

export type TrackMapId =
  | 'circuit'
  | 'mountain'
  | 'city'
  | 'f1'
  | 'practice'
  | 'highway'
  | 'crossroads';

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
  {
    id: 'practice',
    name: 'Proving Ground · Jalan Besar',
    shortLabel: 'Jalan Besar',
    jpName: '広域トレーニング場',
    description: 'Jalan 4-lorong ultra-lebar (36m) khas untuk latihan racing, kelajuan tinggi & drift luas',
    isPointToPoint: false,
  },
  {
    id: 'highway',
    name: 'Wangan · Jalan Sesak Trafik',
    shortLabel: 'Jalan Trafik',
    jpName: '湾岸ハイウェイ · 交通',
    description: 'Lebuh raya 4-lorong yang dipenuhi banyak kereta bergerak — celah & drift di tengah trafik!',
    isPointToPoint: false,
  },
  {
    id: 'crossroads',
    name: 'Perpisahan · 1-Hala → 2-Hala',
    shortLabel: '1→2 Hala',
    jpName: '一方向から二股分岐',
    description: 'Jalan 1-hala bersama kawan yang berpecah kepada 2 jalan berasingan (Sinematik F&F · Sokong MP3)',
    isPointToPoint: true,
  },
];

export type CameraMode = 'chase' | 'drift' | 'hood' | 'cockpit' | 'dashboard';

export type TransmissionType = 'manual' | 'automatic';

export type ManualGear = 'R' | 'N' | '1' | '2' | '3' | '4' | '5' | '6';

export type AutoGearMode = 'P' | 'R' | 'N' | 'D';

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
  shortLabel: string;
  jpName: string;
  chassis: string;
  transmission: TransmissionType;
  hasClutch: boolean;
  idleRpm: number;
  redlineRpm: number;
  gearRatios: [number, number, number, number, number, number];
  reverseRatio: number;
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
    shortLabel: 'AE86',
    jpName: 'スプリンタートレノ',
    chassis: '6-Speed Manual · 1.6L 4A-GE',
    transmission: 'manual',
    hasClutch: true,
    idleRpm: 950,
    redlineRpm: 8200,
    gearRatios: [3.58, 2.24, 1.56, 1.18, 0.94, 0.78],
    reverseRatio: 3.4,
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
    shortLabel: 'Silvia S15',
    jpName: 'シルビア S15',
    chassis: 'Automatik Sport · 2.0L SR20DET',
    transmission: 'automatic',
    hasClutch: false,
    idleRpm: 820,
    redlineRpm: 7500,
    gearRatios: [3.32, 2.05, 1.44, 1.09, 0.87, 0.72],
    reverseRatio: 3.1,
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
    shortLabel: 'RX-7 FD3S',
    jpName: 'マツダ RX-7',
    chassis: '6-Speed Manual · 13B-REW Rotary',
    transmission: 'manual',
    hasClutch: true,
    idleRpm: 1050,
    redlineRpm: 8600,
    gearRatios: [3.48, 2.16, 1.5, 1.13, 0.89, 0.74],
    reverseRatio: 3.3,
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
    shortLabel: 'GT-R R34',
    jpName: 'スカイライン GT-R',
    chassis: 'Automatik DCT · 2.6L RB26DETT',
    transmission: 'automatic',
    hasClutch: false,
    idleRpm: 850,
    redlineRpm: 8000,
    gearRatios: [3.4, 2.1, 1.47, 1.11, 0.88, 0.71],
    reverseRatio: 3.2,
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
  {
    id: 'supra',
    name: 'Supra RZ JZA80',
    shortLabel: 'Supra RZ',
    jpName: 'トヨタ スープラ RZ',
    chassis: '6-Speed Manual Clutch · 3.0L 2JZ-GTE',
    transmission: 'manual',
    hasClutch: true,
    idleRpm: 900,
    redlineRpm: 7800,
    gearRatios: [3.52, 2.18, 1.52, 1.14, 0.9, 0.72],
    reverseRatio: 3.35,
    primaryColor: 0xf8fafc,
    secondaryColor: 0x111827,
    rimColor: 0xe2e8f0,
    caliperColor: 0xef4444,
    accentHex: '#22d3ee',
    maxSpeed: 68,
    accel: 35,
    driftGrip: 2.72,
    steerResponse: 2.8,
    powerLabel: '420 PS',
    weightLabel: '1,480 kg',
  },
  {
    id: '180sx',
    name: '180SX Type-X RPS13',
    shortLabel: '180SX',
    jpName: 'ニッサン 180SX',
    chassis: '6-Speed Manual Clutch · 2.0L SR20DET',
    transmission: 'manual',
    hasClutch: true,
    idleRpm: 920,
    redlineRpm: 7600,
    gearRatios: [3.46, 2.14, 1.49, 1.12, 0.89, 0.74],
    reverseRatio: 3.25,
    primaryColor: 0xe11d48,
    secondaryColor: 0x111827,
    rimColor: 0xfacc15,
    caliperColor: 0x38bdf8,
    accentHex: '#fb7185',
    maxSpeed: 61,
    accel: 31,
    driftGrip: 2.55,
    steerResponse: 3.02,
    powerLabel: '305 PS',
    weightLabel: '1,190 kg',
  },
];

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type FpsLimit = 30 | 60 | 120 | 0; // 0 = unlimited / native vsync

export type ClutchShapeId = 'slider' | 'pedal' | 'compact';

export type ClutchMode = 'sticky' | 'spring';

export interface GameSettings {
  steerSensitivityLeft: number;  // 0.5 .. 2.5
  steerSensitivityRight: number; // 0.5 .. 2.5
  clutchSensitivity: number;     // 0.4 .. 2.0
  clutchShape: ClutchShapeId;
  clutchMode: ClutchMode;
  graphicsQuality: GraphicsQuality;
  autoGraphics: boolean;
  fpsLimit: FpsLimit;
  tireSmokeEnabled: boolean;
  tireSmokeIntensity: number;    // 0.0 .. 1.0
}

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  steerSensitivityLeft: 1.0,
  steerSensitivityRight: 1.0,
  clutchSensitivity: 1.0,
  clutchShape: 'slider',
  clutchMode: 'sticky',
  graphicsQuality: 'medium',
  autoGraphics: true,
  fpsLimit: 120,
  tireSmokeEnabled: true,
  tireSmokeIntensity: 1.0,
};

export type ReplayCameraMode = 'auto' | 'trackside' | 'lowWheel' | 'drone' | 'heli';

export type ReplayClipSource = 'best' | 'recent' | 'album';

export interface ReplayFrame {
  time: number;
  posX: number;
  posY: number;
  posZ: number;
  yaw: number;
  steerAngle: number;
  bodyRoll: number;
  bodyPitch: number;
  wheelSpin: number;
  speedKmh: number;
  rpmRatio: number;
  gear: string;
  slipAngleDeg: number;
  isDrifting: boolean;
  activeDriftPoints: number;
  comboMultiplier: number;
  exhaustFlame: boolean;
  throttle: boolean;
  brake: boolean;
  handbrake: boolean;
  clutch?: boolean;
  steerAnalog: number;
}

export interface ReplayClip {
  carId: CarId;
  carName: string;
  atmosphere: AtmosphereMode;
  mapId: TrackMapId;
  points: number;
  peakAngle: number;
  duration: number;
  frames: ReplayFrame[];
}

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
  replayClutch?: boolean;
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

export interface PhotoAlbumEntry {
  id: string;
  albumName: 'zer0 Tokyo';
  fileName: string;
  dataUrl: string;
  createdAt: number;
  carName: string;
  mapName: string;
  filterLabel: string;
}

export interface ReplayAlbumEntry {
  id: string;
  albumName: 'zer0 Tokyo';
  fileName: string;
  thumbnailDataUrl: string;
  createdAt: number;
  clip: ReplayClip;
  mapName: string;
  clipSource: ReplayClipSource;
  weather?: WeatherMode;
  carSkinId?: CarSkinId;
  playerSkinId?: PlayerSkinId;
  equippedLivery?: LiveryId;
}

export type GameMode = 'solo' | 'race' | 'tribute';

export type TributePhase = 'idle' | 'oneway' | 'cinematic' | 'finished';

export type TributeCinematicBeat = 'slowing' | 'glance' | 'split';

export interface TributeTelemetry {
  phase: TributePhase;
  beat: TributeCinematicBeat;
  cinematicTime: number;
  cinematicDuration: number;
  distanceToForkMeters: number;
  musicActive: boolean;
  customAudioName: string | null;
  friendCarName: string;
  captionText: string;
}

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
  extraPoints?: RaceMinimapPoint[];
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

export type LiveryId =
  | 'default'
  | 'fujiwara_gold'
  | 'crimson_dragon'
  | 'tokyo_cyber'
  | 'midnight_purple'
  | 'sakura_bloom'
  | 'emerald_viper'
  | 'stealth_matte'
  | 'frost_akina';

export interface CarLiverySpec {
  id: LiveryId;
  name: string;
  jpName: string;
  description: string;
  primaryColor: number;
  secondaryColor: number;
  rimColor: number;
  caliperColor: number;
  stripeColor?: number;
  accentHex: string;
}

export const CUSTOM_LIVERIES: CarLiverySpec[] = [
  {
    id: 'fujiwara_gold',
    name: 'Midnight Gold Panda',
    jpName: '黄金パンダ',
    description: 'Kemasan putih krim keemasan dengan rim gangsa perlumbaan',
    primaryColor: 0xfef3c7,
    secondaryColor: 0x18181b,
    rimColor: 0xf59e0b,
    caliperColor: 0xef4444,
    stripeColor: 0xf59e0b,
    accentHex: '#fbbf24',
  },
  {
    id: 'crimson_dragon',
    name: 'Crimson Dragon',
    jpName: '紅蓮ドラゴン',
    description: 'Merah darah garang dengan jalur karbon & rim emas',
    primaryColor: 0xdc2626,
    secondaryColor: 0x111827,
    rimColor: 0xfacc15,
    caliperColor: 0xf8fafc,
    stripeColor: 0xfacc15,
    accentHex: '#f87171',
  },
  {
    id: 'tokyo_cyber',
    name: 'Tokyo Cyber Neon',
    jpName: '東京サイバー',
    description: 'Biru sian neon dengan trim ungu gelap & angkup elektrik',
    primaryColor: 0x06b6d4,
    secondaryColor: 0x2e1065,
    rimColor: 0xf472b6,
    caliperColor: 0x22d3ee,
    stripeColor: 0xf472b6,
    accentHex: '#22d3ee',
  },
  {
    id: 'midnight_purple',
    name: 'Midnight Purple III',
    jpName: 'ミッドナイト紫',
    description: 'Ungu legenda GT-R dengan rim emas & jalur perak',
    primaryColor: 0x6d28d9,
    secondaryColor: 0x090d16,
    rimColor: 0xfbbf24,
    caliperColor: 0xc084fc,
    stripeColor: 0xe2e8f0,
    accentHex: '#c084fc',
  },
  {
    id: 'sakura_bloom',
    name: 'Sakura Drift Spec',
    jpName: '桜スペシャル',
    description: 'Merah jambu sakura cerah dengan trim putih mutiara',
    primaryColor: 0xf472b6,
    secondaryColor: 0xf8fafc,
    rimColor: 0xfef08a,
    caliperColor: 0xbe185d,
    stripeColor: 0xfef08a,
    accentHex: '#f472b6',
  },
  {
    id: 'emerald_viper',
    name: 'Emerald Viper',
    jpName: '翠玉バイパー',
    description: 'Hijau zamrud tajam bersama rim krom perak',
    primaryColor: 0x10b981,
    secondaryColor: 0x090d16,
    rimColor: 0xe2e8f0,
    caliperColor: 0x34d399,
    stripeColor: 0xa7f3d0,
    accentHex: '#34d399',
  },
  {
    id: 'stealth_matte',
    name: 'Stealth Obsidian',
    jpName: '漆黒ステルス',
    description: 'Kelabu gelap taktikal dengan aksen merah garang',
    primaryColor: 0x1e293b,
    secondaryColor: 0x090d16,
    rimColor: 0xef4444,
    caliperColor: 0xfacc15,
    stripeColor: 0xef4444,
    accentHex: '#f87171',
  },
  {
    id: 'frost_akina',
    name: 'Akina Frost Pearl',
    jpName: '秋名フロスト',
    description: 'Putih ais berkilau dengan rim biru glasier',
    primaryColor: 0xe0f2fe,
    secondaryColor: 0x0c4a6e,
    rimColor: 0x38bdf8,
    caliperColor: 0x0284c7,
    stripeColor: 0x38bdf8,
    accentHex: '#38bdf8',
  },
];

export type CarSkinId =
  | 'default'
  | 'panda_tofu'
  | 'redsuns_gold'
  | 'nightkids_black'
  | 'bayside_blue'
  | 'crimson_touge'
  | 'silver_carbon'
  | 'sakura_pearl';

export interface CarSkinSpec {
  id: CarSkinId;
  name: string;
  jpName: string;
  description: string;
  primaryColor: number;
  secondaryColor: number;
  rimColor: number;
  caliperColor: number;
  stripeColor?: number;
  accentHex: string;
}

export const CAR_SKINS: CarSkinSpec[] = [
  {
    id: 'default',
    name: 'Asal Kilang (OEM)',
    jpName: '純正カラー',
    description: 'Warna ikonik asal setiap model kereta JDM pilihan anda',
    primaryColor: 0xf4f5f7,
    secondaryColor: 0x16181d,
    rimColor: 0x2a2d35,
    caliperColor: 0xdc2626,
    accentHex: '#38bdf8',
  },
  {
    id: 'panda_tofu',
    name: 'Putih Panda Fujiwara',
    jpName: '藤原パンダ',
    description: 'Putih mutiara klasik bersama trim hitam & rim gangsa gelap',
    primaryColor: 0xf8fafc,
    secondaryColor: 0x111827,
    rimColor: 0x1f2937,
    caliperColor: 0xef4444,
    stripeColor: 0x0f172a,
    accentHex: '#e2e8f0',
  },
  {
    id: 'redsuns_gold',
    name: 'Kuning RedSuns Akagi',
    jpName: '赤城レッドサンズ',
    description: 'Kuning perlumbaan terang dengan jalur hitam & rim emas',
    primaryColor: 0xfacc15,
    secondaryColor: 0x18181b,
    rimColor: 0xca8a04,
    caliperColor: 0xdc2626,
    stripeColor: 0x18181b,
    accentHex: '#facc15',
  },
  {
    id: 'nightkids_black',
    name: 'Hitam NightKids',
    jpName: '妙義ナイトキッズ',
    description: 'Hitam berkilat gelap dengan jalur merah menyala & angkup merah',
    primaryColor: 0x18181b,
    secondaryColor: 0x090d16,
    rimColor: 0x3f3f46,
    caliperColor: 0xef4444,
    stripeColor: 0xdc2626,
    accentHex: '#ef4444',
  },
  {
    id: 'bayside_blue',
    name: 'Biru Bayside Wangan',
    jpName: 'ベイサイドブルー',
    description: 'Biru metalik Jepun dengan jalur perak & rim emas klasik',
    primaryColor: 0x0284c7,
    secondaryColor: 0x0f172a,
    rimColor: 0xfbbf24,
    caliperColor: 0xf59e0b,
    stripeColor: 0xe2e8f0,
    accentHex: '#38bdf8',
  },
  {
    id: 'crimson_touge',
    name: 'Merah Crimson Spec',
    jpName: '紅蓮スペック',
    description: 'Merah garang Touge dengan rim putih perlumbaan',
    primaryColor: 0xdc2626,
    secondaryColor: 0x111827,
    rimColor: 0xf8fafc,
    caliperColor: 0xfacc15,
    stripeColor: 0xf8fafc,
    accentHex: '#f87171',
  },
  {
    id: 'silver_carbon',
    name: 'Perak Titanium Karbon',
    jpName: 'チタンシルバー',
    description: 'Perak kelabu moden dengan trim karbon & rim sian elektrik',
    primaryColor: 0x94a3b8,
    secondaryColor: 0x0f172a,
    rimColor: 0x1e293b,
    caliperColor: 0x22d3ee,
    stripeColor: 0x38bdf8,
    accentHex: '#cbd5e1',
  },
  {
    id: 'sakura_pearl',
    name: 'Sakura Mutiara',
    jpName: '桜パール',
    description: 'Merah jambu lembut sakura bersama trim putih & rim emas',
    primaryColor: 0xf472b6,
    secondaryColor: 0xf8fafc,
    rimColor: 0xfde047,
    caliperColor: 0xdb2777,
    stripeColor: 0xffffff,
    accentHex: '#f472b6',
  },
];

export type PlayerSkinId =
  | 'takumi_hoodie'
  | 'akina_white'
  | 'redsuns_yellow'
  | 'nightkids_red'
  | 'shibuya_cyber'
  | 'pro_fia_suit';

export interface PlayerSkinSpec {
  id: PlayerSkinId;
  name: string;
  jpName: string;
  shortLabel: string;
  description: string;
  style: 'hoodie' | 'tee' | 'jacket' | 'suit';
  hoodieBaseHex: number;
  hoodieShadowCss: string;
  hoodieMainCss: string;
  accentHexNum: number;
  accentCss: string;
  accentDarkCss: string;
  innerTeeHex: number;
  innerTeeCss: string;
  hairHex: number;
  hairHighlightHex: number;
  pantsBaseHex: number;
  pantsMidCss: string;
  pantsLightCss: string;
  pantsDarkCss: string;
  shoeHex: number;
  shoeTrimHex: number;
  badgeHex: string;
}

export const PLAYER_SKINS: PlayerSkinSpec[] = [
  {
    id: 'takumi_hoodie',
    name: 'Hoodie Kelabu Takumi',
    jpName: '拓海フーディー',
    shortLabel: 'Hoodie Kelabu',
    description: 'Hoodie kelabu berzip berlengan pendek, poket teal & denim biru-teal',
    style: 'hoodie',
    hoodieBaseHex: 0xdde5ed,
    hoodieShadowCss: '#c4d0dc',
    hoodieMainCss: '#dde5ed',
    accentHexNum: 0x1d3c4e,
    accentCss: '#1d3c4e',
    accentDarkCss: '#102430',
    innerTeeHex: 0xf8fafc,
    innerTeeCss: '#f8fafc',
    hairHex: 0x5c3e2e,
    hairHighlightHex: 0x6f4c39,
    pantsBaseHex: 0x26687e,
    pantsMidCss: '#2b738b',
    pantsLightCss: '#3787a1',
    pantsDarkCss: '#1c4d5e',
    shoeHex: 0x1c2532,
    shoeTrimHex: 0xe2e8f0,
    badgeHex: '#38bdf8',
  },
  {
    id: 'akina_white',
    name: 'Baju Putih Klasik Akina',
    jpName: '秋名クラシック',
    shortLabel: 'Baju Putih',
    description: 'T-shirt putih klasik penghantar tauhu dengan jeans indigo gelap',
    style: 'tee',
    hoodieBaseHex: 0xf8fafc,
    hoodieShadowCss: '#dbe4ef',
    hoodieMainCss: '#f8fafc',
    accentHexNum: 0x334155,
    accentCss: '#334155',
    accentDarkCss: '#0f172a',
    innerTeeHex: 0xf8fafc,
    innerTeeCss: '#f8fafc',
    hairHex: 0x472d1e,
    hairHighlightHex: 0x5c3c29,
    pantsBaseHex: 0x1e293b,
    pantsMidCss: '#1e293b',
    pantsLightCss: '#334155',
    pantsDarkCss: '#0f172a',
    shoeHex: 0xf1f5f9,
    shoeTrimHex: 0x0f172a,
    badgeHex: '#e2e8f0',
  },
  {
    id: 'redsuns_yellow',
    name: 'Jaket Lumba RedSuns',
    jpName: 'レッドサンズ',
    shortLabel: 'Jaket RedSuns',
    description: 'Jaket jalanan kuning keemasan bersama seluar kargo hitam',
    style: 'jacket',
    hoodieBaseHex: 0xfacc15,
    hoodieShadowCss: '#ca8a04',
    hoodieMainCss: '#facc15',
    accentHexNum: 0x18181b,
    accentCss: '#18181b',
    accentDarkCss: '#09090b',
    innerTeeHex: 0x18181b,
    innerTeeCss: '#18181b',
    hairHex: 0x9a6b32,
    hairHighlightHex: 0xb8833f,
    pantsBaseHex: 0x18181b,
    pantsMidCss: '#27272a',
    pantsLightCss: '#3f3f46',
    pantsDarkCss: '#09090b',
    shoeHex: 0xdc2626,
    shoeTrimHex: 0xf8fafc,
    badgeHex: '#facc15',
  },
  {
    id: 'nightkids_red',
    name: 'Hoodie Gelap NightKids',
    jpName: 'ナイトキッズ',
    shortLabel: 'Hoodie Hitam',
    description: 'Hoodie hitam garang dengan aksen merah & seluar arang gelap',
    style: 'hoodie',
    hoodieBaseHex: 0x1e293b,
    hoodieShadowCss: '#0f172a',
    hoodieMainCss: '#1e293b',
    accentHexNum: 0xdc2626,
    accentCss: '#dc2626',
    accentDarkCss: '#7f1d1d',
    innerTeeHex: 0xdc2626,
    innerTeeCss: '#dc2626',
    hairHex: 0x18181b,
    hairHighlightHex: 0x27272a,
    pantsBaseHex: 0x334155,
    pantsMidCss: '#334155',
    pantsLightCss: '#475569',
    pantsDarkCss: '#1e293b',
    shoeHex: 0x0f172a,
    shoeTrimHex: 0xef4444,
    badgeHex: '#ef4444',
  },
  {
    id: 'shibuya_cyber',
    name: 'Hoodie Sian Shibuya',
    jpName: '渋谷ネオン',
    shortLabel: 'Hoodie Sian',
    description: 'Hoodie biru malam dengan jalur sian neon & rambut perak',
    style: 'hoodie',
    hoodieBaseHex: 0x1e1b4b,
    hoodieShadowCss: '#110f2e',
    hoodieMainCss: '#1e1b4b',
    accentHexNum: 0x06b6d4,
    accentCss: '#06b6d4',
    accentDarkCss: '#0e7490',
    innerTeeHex: 0x22d3ee,
    innerTeeCss: '#22d3ee',
    hairHex: 0x94a3b8,
    hairHighlightHex: 0xcbd5e1,
    pantsBaseHex: 0x0f172a,
    pantsMidCss: '#1e293b',
    pantsLightCss: '#334155',
    pantsDarkCss: '#090d16',
    shoeHex: 0xf8fafc,
    shoeTrimHex: 0x06b6d4,
    badgeHex: '#22d3ee',
  },
  {
    id: 'pro_fia_suit',
    name: 'Sut Pelumba Touge Pro',
    jpName: 'プロレーサー',
    shortLabel: 'Sut Lumba',
    description: 'Sut pelumba penuh putih-merah FIA bersama sarung tangan hitam',
    style: 'suit',
    hoodieBaseHex: 0xf1f5f9,
    hoodieShadowCss: '#cbd5e1',
    hoodieMainCss: '#f1f5f9',
    accentHexNum: 0xe11d48,
    accentCss: '#e11d48',
    accentDarkCss: '#9f1239',
    innerTeeHex: 0x0f172a,
    innerTeeCss: '#0f172a',
    hairHex: 0x3b2316,
    hairHighlightHex: 0x523321,
    pantsBaseHex: 0xf1f5f9,
    pantsMidCss: '#e2e8f0',
    pantsLightCss: '#f8fafc',
    pantsDarkCss: '#94a3b8',
    shoeHex: 0xe11d48,
    shoeTrimHex: 0xf8fafc,
    badgeHex: '#fb7185',
  },
];

export type TitleId =
  | 'touge_phantom'
  | 'apex_surgeon'
  | 'rain_dancer'
  | 'tokyo_outlaw'
  | 'smoke_emperor'
  | 'sakura_drifter'
  | 'ice_king'
  | 'drift_legend';

export interface PlayerTitleSpec {
  id: TitleId;
  name: string;
  jpName: string;
  accentHex: string;
  description: string;
}

export const PLAYER_TITLES: PlayerTitleSpec[] = [
  {
    id: 'touge_phantom',
    name: 'Hantu Touge',
    jpName: '峠の亡霊',
    accentHex: '#38bdf8',
    description: 'Menguasai laluan gunung dalam kegelapan malam',
  },
  {
    id: 'apex_surgeon',
    name: 'Pakar Apex',
    jpName: 'エイペックスの匠',
    accentHex: '#fbbf24',
    description: 'Tepat menggesel setiap zon clipping selekoh',
  },
  {
    id: 'rain_dancer',
    name: 'Penari Hujan',
    jpName: '雨の舞踏家',
    accentHex: '#60a5fa',
    description: 'Kekal mengawal drift di atas asfalt basah',
  },
  {
    id: 'tokyo_outlaw',
    name: 'Wira Shuto',
    jpName: '首都高の覇者',
    accentHex: '#c084fc',
    description: 'Menakluki jalan bandar Tokyo pada kelajuan tinggi',
  },
  {
    id: 'smoke_emperor',
    name: 'Maharaja Asap',
    jpName: '白煙皇帝',
    accentHex: '#f87171',
    description: 'Mencipta kombo drift panjang dengan asap tebal',
  },
  {
    id: 'sakura_drifter',
    name: 'Pendekar Sakura',
    jpName: '桜ドリフター',
    accentHex: '#f472b6',
    description: 'Gaya drift bergaya di bawah guguran sakura',
  },
  {
    id: 'ice_king',
    name: 'Raja Salji Akina',
    jpName: '雪山の王者',
    accentHex: '#67e8f9',
    description: 'Menjinakkan laluan bersalji tanpa hilang kawalan',
  },
  {
    id: 'drift_legend',
    name: 'Legenda Initial',
    jpName: '伝説の走り屋',
    accentHex: '#34d399',
    description: 'Status tertinggi bagi pelumba drift sejati',
  },
];

export type DailyChallengeMetric =
  | 'drift_score'
  | 'single_drift'
  | 'apex_hits'
  | 'drift_time_sec'
  | 'max_combo'
  | 'race_wins';

export type DailyRewardSpec =
  | { type: 'livery'; liveryId: LiveryId }
  | { type: 'title'; titleId: TitleId };

export interface DailyChallengeSpec {
  id: string;
  title: string;
  description: string;
  metric: DailyChallengeMetric;
  target: number;
  unitLabel: string;
  requiredMap?: TrackMapId;
  requiredCar?: CarId;
  requiredWeather?: WeatherMode;
  minSlipAngleDeg?: number;
  reward: DailyRewardSpec;
}

export interface DailyChallengeState {
  dayKey: string;
  challenge: DailyChallengeSpec;
  progress: number;
  completed: boolean;
  completedAt: number | null;
  msUntilReset: number;
  streakDays: number;
  totalCompleted: number;
  unlockedLiveries: LiveryId[];
  unlockedTitles: TitleId[];
  equippedLivery: LiveryId;
  equippedTitle: TitleId | null;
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
  effectiveQuality?: GraphicsQuality;
  effectiveRenderScale?: number;
  weather: WeatherMode;
  photo: PhotoModeState;
  replay: ReplayPlaybackState;
  race: RaceTelemetry;
  tribute: TributeTelemetry;
  career: CareerRecordsState;
  dailyChallenge: DailyChallengeState;
  carSkinId: CarSkinId;
  playerSkinId: PlayerSkinId;
  transmission: TransmissionType;
  manualGear: ManualGear;
  autoMode: AutoGearMode;
  effectiveGearNum: number;
  rpmActual: number;
  redlineRpm: number;
  hasClutch: boolean;
  clutchPressed: boolean;
  clutchPrimed: boolean;
  clutchPressure: number;   // 0..1
  clutchKickCharge: number; // 0..1
  clutchBiteEngage: number; // 0..1 progressive bite engagement
  clutchHopActive: boolean; // true briefly on sudden clutch drop jump
  throttlePressed: boolean;
  throttlePressure: number; // 0..1
  engineRunning: boolean;
  engineStalled: boolean;
  lowRpmWarning: boolean;
  engineHealth: number;     // 0..100
  gearboxHealth: number;    // 0..100
  clutchHealth: number;     // 0..100
  tyreHealth: number;       // 0..100
  brakeHealth: number;      // 0..100
  fuelLevel: number;        // 0..100
  brakeTemp: number;        // 0..1
  clutchTemp: number;       // 0..1
  gearGrindActive: boolean;
  isBrokenDown: boolean;
  canRepair: boolean;
}

export type TouchButtonId = 'steering' | 'clutch' | 'brake' | 'handbrake' | 'throttle' | 'ignition' | 'gear';

export interface TouchButtonPosition {
  x: number;        // percentage of viewport width (5..95)
  y: number;        // percentage of viewport height (15..94)
  scale: number;    // 0.75..1.75
  opacity?: number; // 0.15..1.0 (button transparency)
}

export type TouchLayoutMap = Record<TouchButtonId, TouchButtonPosition>;

export const TOUCH_LAYOUT_PRESETS: Record<'classic' | 'ergonomic' | 'lefthanded', TouchLayoutMap> = {
  classic: {
    steering: { x: 15, y: 69, scale: 1.08, opacity: 1 },
    clutch: { x: 64, y: 48, scale: 0.96, opacity: 1 },
    handbrake: { x: 64, y: 76, scale: 0.96, opacity: 1 },
    brake: { x: 77, y: 74, scale: 1.0, opacity: 1 },
    throttle: { x: 90, y: 70, scale: 1.08, opacity: 1 },
    ignition: { x: 50, y: 26, scale: 1.0, opacity: 1 },
    gear: { x: 46, y: 62, scale: 0.95, opacity: 1 },
  },
  ergonomic: {
    steering: { x: 16, y: 67, scale: 1.15, opacity: 1 },
    clutch: { x: 78, y: 46, scale: 0.96, opacity: 1 },
    handbrake: { x: 66, y: 66, scale: 0.96, opacity: 1 },
    brake: { x: 78, y: 76, scale: 1.0, opacity: 1 },
    throttle: { x: 91, y: 69, scale: 1.12, opacity: 1 },
    ignition: { x: 64, y: 38, scale: 1.0, opacity: 1 },
    gear: { x: 48, y: 62, scale: 0.95, opacity: 1 },
  },
  lefthanded: {
    throttle: { x: 10, y: 70, scale: 1.08, opacity: 1 },
    brake: { x: 23, y: 74, scale: 1.0, opacity: 1 },
    handbrake: { x: 36, y: 76, scale: 0.96, opacity: 1 },
    clutch: { x: 36, y: 48, scale: 0.96, opacity: 1 },
    steering: { x: 85, y: 69, scale: 1.08, opacity: 1 },
    ignition: { x: 50, y: 26, scale: 1.0, opacity: 1 },
    gear: { x: 54, y: 62, scale: 0.95, opacity: 1 },
  },
};

export interface ControlInputs {
  throttle: boolean;
  throttleAnalog?: number; // 0 (released) .. 1 (full throttle)
  brake: boolean;
  left: boolean;
  right: boolean;
  handbrake: boolean;
  clutch?: boolean;
  clutchAnalog?: number; // 0 (fully released / engaged) .. 1 (fully pressed / disengaged)
  steerAnalog?: number;  // -1 (full right) .. +1 (full left)
}
