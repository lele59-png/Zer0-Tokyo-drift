import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AtmosphereMode,
  AutoGearMode,
  BOT_TIERS,
  BotLevel,
  BotTierSpec,
  CameraMode,
  CAR_SKINS,
  CareerRecordEntry,
  CareerRecordsState,
  CarId,
  CarSkinId,
  CarSpec,
  ControlInputs,
  CUSTOM_LIVERIES,
  DailyChallengeMetric,
  DailyChallengeState,
  DEFAULT_GAME_SETTINGS,
  GameMode,
  GameSettings,
  GraphicsQuality,
  HudTelemetry,
  JAPANESE_CARS,
  LiveryId,
  ManualGear,
  PHOTO_FILTERS,
  PhotoFilterId,
  PhotoModeState,
  PLAYER_SKINS,
  PLAYER_TITLES,
  PlayerSkinId,
  RacePhase,
  ReplayAlbumEntry,
  ReplayCameraMode,
  ReplayClipSource,
  TitleId,
  TRACK_MAPS,
  TrackMapId,
  TributeCinematicBeat,
  TributePhase,
  WEATHER_SPECS,
  WeatherMode,
} from '../types/game';
import { buildJapaneseCar, CarModelRig } from './cars';
import { buildTougeTrack, TougeTrack, TrackSample } from './track';
import { createProceduralTextures, ProceduralTextures } from './textures';
import { TrafficManager } from './traffic';
import { DriftEffectsManager } from './particles';
import { WeatherEffectsManager } from './weather';
import { DriftAudioEngine } from './audio';
import {
  ReplayClip,
  ReplayFrame,
  ReplayRecorder,
  sampleReplayClip,
} from './replay';
import {
  DailyChallengeManagerState,
  getChallengeForDay,
  getLocalDayKey,
  getMsUntilLocalMidnight,
  getPreviousDayKey,
  getRewardLabel,
  loadDailyChallengeManagerState,
  resolveCarRenderSpec,
  saveDailyChallengeManagerState,
} from './dailyChallenge';

const BEST_SCORE_KEY = 'touge_drift_best_score_v1';
const HIGHEST_BOT_KEY = 'touge_drift_highest_bot_v1';
const CAREER_RECORDS_KEY = 'touge_drift_career_records_v1';
const CAR_SKIN_KEY = 'touge_drift_car_skin_v1';
const PLAYER_SKIN_KEY = 'touge_drift_player_skin_v1';
const MAX_CAREER_SESSIONS = 10;

function loadSavedCarSkin(): CarSkinId {
  try {
    const raw = localStorage.getItem(CAR_SKIN_KEY) as CarSkinId | null;
    if (raw && CAR_SKINS.some((s) => s.id === raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return 'default';
}

function loadSavedPlayerSkin(): PlayerSkinId {
  try {
    const raw = localStorage.getItem(PLAYER_SKIN_KEY) as PlayerSkinId | null;
    if (raw && PLAYER_SKINS.some((s) => s.id === raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return 'takumi_hoodie';
}

function createEmptyCareerRecords(): CareerRecordsState {
  return {
    bestOverallScore: 0,
    bestSingleDrift: 0,
    peakDriftAngleDeg: 0,
    totalSessions: 0,
    cumulativeDriftScore: 0,
    trackRecords: {},
    sessions: [],
  };
}

function loadCareerRecords(fallbackBestScore: number): CareerRecordsState {
  const empty = createEmptyCareerRecords();
  try {
    const raw = localStorage.getItem(CAREER_RECORDS_KEY);
    if (!raw) {
      empty.bestOverallScore = fallbackBestScore;
      return empty;
    }
    const parsed = JSON.parse(raw) as Partial<CareerRecordsState>;
    const sessions: CareerRecordEntry[] = Array.isArray(parsed.sessions)
      ? parsed.sessions
          .filter(
            (s): s is CareerRecordEntry =>
              Boolean(s) &&
              typeof s.id === 'string' &&
              typeof s.sessionScore === 'number' &&
              typeof s.carName === 'string' &&
              typeof s.mapId === 'string',
          )
          .map((s): CareerRecordEntry => {
            const mapId: TrackMapId =
              s.mapId === 'mountain' ||
              s.mapId === 'city' ||
              s.mapId === 'f1' ||
              s.mapId === 'practice' ||
              s.mapId === 'highway' ||
              s.mapId === 'crossroads'
                ? s.mapId
                : 'circuit';
            const weather: WeatherMode =
              s.weather === 'rain' || s.weather === 'fog' || s.weather === 'snow'
                ? s.weather
                : 'clear';
            const carId: CarId =
              s.carId === 's15' ||
              s.carId === 'fd3s' ||
              s.carId === 'r34' ||
              s.carId === 'supra' ||
              s.carId === '180sx'
                ? s.carId
                : 'ae86';
            return {
              id: s.id,
              sessionScore: Math.max(0, Math.round(s.sessionScore)),
              bestSingleDrift: Math.max(0, Math.round(s.bestSingleDrift || 0)),
              peakAngleDeg: Math.max(0, Math.round(s.peakAngleDeg || 0)),
              peakSpeedKmh: Math.max(0, Math.round(s.peakSpeedKmh || 0)),
              bestLapTime: typeof s.bestLapTime === 'number' ? s.bestLapTime : null,
              carId,
              carName: s.carName,
              mapId,
              mapName: typeof s.mapName === 'string' ? s.mapName : 'Hakone',
              weather,
              timestamp: typeof s.timestamp === 'number' ? s.timestamp : Date.now(),
            };
          })
          .sort(
            (a, b) =>
              b.sessionScore - a.sessionScore ||
              b.bestSingleDrift - a.bestSingleDrift ||
              b.timestamp - a.timestamp,
          )
          .slice(0, MAX_CAREER_SESSIONS)
      : [];

    const bestFromSessions = sessions.reduce(
      (max, item) => Math.max(max, item.sessionScore),
      0,
    );
    return {
      bestOverallScore: Math.max(
        fallbackBestScore,
        Math.round(Number(parsed.bestOverallScore) || 0),
        bestFromSessions,
      ),
      bestSingleDrift: Math.max(0, Math.round(Number(parsed.bestSingleDrift) || 0)),
      peakDriftAngleDeg: Math.max(0, Math.round(Number(parsed.peakDriftAngleDeg) || 0)),
      totalSessions: Math.max(sessions.length, Math.round(Number(parsed.totalSessions) || 0)),
      cumulativeDriftScore: Math.max(0, Math.round(Number(parsed.cumulativeDriftScore) || 0)),
      trackRecords:
        parsed.trackRecords && typeof parsed.trackRecords === 'object'
          ? { ...parsed.trackRecords }
          : {},
      sessions,
    };
  } catch {
    empty.bestOverallScore = fallbackBestScore;
    return empty;
  }
}

// Slip-angle thresholds for the particle-based drift smoke system
const DRIFT_SMOKE_SLIP_THRESHOLD_DEG = 8.0;
const DRIFT_SMOKE_FULL_SLIP_DEG = 42.0;
const DRIFT_SMOKE_MIN_SPEED_KMH = 14;

// Module-scope reusable math objects (Zero GC in render loop)
const _vFwd = new THREE.Vector3();
const _vRight = new THREE.Vector3();
const _vCamTarget = new THREE.Vector3();
const _vLookTarget = new THREE.Vector3();
const _vTrailPos = new THREE.Vector3();
const _vTireOffset = new THREE.Vector3();
const _vTireSmokeVel = new THREE.Vector3();
const _botFwd = new THREE.Vector3();
const _botRight = new THREE.Vector3();
const _botTrailPos = new THREE.Vector3();
const _friendFwd = new THREE.Vector3();
const _friendRight = new THREE.Vector3();
const _friendTrailPos = new THREE.Vector3();
const _tributeBranchOut = {
  x: 0,
  y: 0,
  z: 0,
  fwdX: 0,
  fwdZ: 1,
  rightX: -1,
  rightZ: 0,
  slopeGradX: 0,
  slopeGradZ: 0,
};
const _tracksideAnchor = new THREE.Vector3();
const _vSplitOrigin = new THREE.Vector3(0, 0, 20);
const _vShakeRight = new THREE.Vector3();
const _vShakeUp = new THREE.Vector3();
const _replaySample: ReplayFrame = {
  time: 0,
  posX: 0,
  posY: 0,
  posZ: 0,
  yaw: 0,
  steerAngle: 0,
  bodyRoll: 0,
  bodyPitch: 0,
  wheelSpin: 0,
  speedKmh: 0,
  rpmRatio: 0.16,
  gear: 'N',
  slipAngleDeg: 0,
  isDrifting: false,
  activeDriftPoints: 0,
  comboMultiplier: 1,
  exhaustFlame: false,
  throttle: false,
  brake: false,
  handbrake: false,
  clutch: false,
  steerAnalog: 0,
};

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl =
      probeCanvas.getContext('webgl2') ||
      probeCanvas.getContext('webgl') ||
      probeCanvas.getContext('experimental-webgl');
    if (!gl || !(gl instanceof WebGLRenderingContext || (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext))) {
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class DriftGameEngine {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly isSoftwareGl: boolean;
  private readonly isCoarseMobile: boolean;
  private resizeObserver: ResizeObserver | null = null;

  private readonly textures: ProceduralTextures;
  private track: TougeTrack;
  private mapId: TrackMapId = 'circuit';
  private traffic: TrafficManager | null = null;
  private readonly effects: DriftEffectsManager;
  private readonly weatherEffects: WeatherEffectsManager;
  private readonly audio: DriftAudioEngine;
  private readonly envMapTexture: THREE.Texture | null;

  private readonly keyLight: THREE.DirectionalLight;
  private readonly fillLight: THREE.HemisphereLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly carHeadlight: THREE.SpotLight;

  private carRig: CarModelRig;
  private carSpec = JAPANESE_CARS[0];
  private cameraMode: CameraMode = 'chase';
  private atmosphere: AtmosphereMode = 'night';
  private weather: WeatherMode = 'clear';
  private settings: GameSettings = { ...DEFAULT_GAME_SETTINGS };
  private isPlaying = false;

  // Physics state
  private pos = new THREE.Vector3();
  private vel = new THREE.Vector3();
  private yaw = 0;
  private angularVel = 0;
  private steerAngle = 0;
  private wheelSpin = 0;
  private bodyRoll = 0;
  private bodyPitch = 0;
  private carSlopePitch = 0;
  private carSlopeRoll = 0;
  private smokeEmitAccum = 0;
  private prevThrottle = false;
  private exhaustFlameTimer = 0;
  private isParked = false;
  private parkedRevRpm = 0.16;
  private parkThrottleHintTimer = 0;
  private clutchPressed = false;
  private clutchLevel = 0; // 0 (released/engaged at bottom) .. 1 (pressed/disengaged at top)
  private prevClutchLevel = 0;
  private clutchDropRate = 0;
  private clutchLaunchPrimed = false;
  private clutchBiteZonePeak = 0;
  private clutchHopTimer = 0;
  private readonly clutchHopDuration = 0.36;
  private standstillGasWarnCooldown = 0;
  private clutchRevCharge = 0;
  private clutchKickTimer = 0;
  private clutchLaunchTimer = 0;
  private clutchFreeRevRpm = 0.2;
  private engineRunning = false;
  private engineStalled = false;
  private lowRpmStallTimer = 0;
  private lowRpmWarning = false;
  private wasCruisingInGear = false;
  private clutchHeldDuration = 0;
  private postIgnitionGraceTimer = 0;
  private crankInGearTimer = 0;
  private gearShiftBoostTimer = 0;
  private shiftBogTimer = 0;
  private lastShiftGearNum = 1;
  private throttlePressed = false;
  private throttlePressure = 0;
  private clutchPressure = 0;
  private lastClutchHeldAtMs = 0;
  private fastBrakeNoClutchTimer = 0;
  private brakeOnlyStalledFast = false;
  private clutchDescentTimer = 0;
  private clutchDescendedFromHigh = false;
  private clutchGasImbalanceTimer = 0;
  private biteZoneHadGas = false;
  private drivetrainTorque = 0;

  // Forza Realistic Transmission, Wear, Thermal & Fuel State
  private manualGear: ManualGear = '1';
  private autoMode: AutoGearMode = 'P';
  private effectiveAutoGear = 1;
  private actualRpm = 950;
  private engineHealth = 100;
  private gearboxHealth = 100;
  private clutchHealth = 100;
  private tyreHealth = 100;
  private brakeHealth = 100;
  private fuelLevel = 100;
  private brakeTemp = 0;
  private clutchTemp = 0;
  private gearGrindTimer = 0;
  private revLimiterTimer = 0;
  private shiftDelayTimer = 0;
  private autoShiftCooldown = 0;

  // Replay recording & playback state
  private readonly replayRecorder = new ReplayRecorder();
  private replayActive = false;
  private replayPaused = false;
  private replaySpeed: 0.5 | 1 | 1.5 = 1;
  private replayTime = 0;
  private replayClip: ReplayClip | null = null;
  private replayClipSource: ReplayClipSource = 'best';
  private replayCameraMode: ReplayCameraMode = 'auto';
  private replayAutoCutIndex = -1;
  private replaySmokeAccum = 0;
  private replayPrevPosX = 0;
  private replayPrevPosZ = 0;
  private savedLiveState: {
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    yaw: number;
    steerAngle: number;
    wheelSpin: number;
    bodyRoll: number;
    bodyPitch: number;
    isParked: boolean;
    carSpec: CarSpec;
    atmosphere: AtmosphereMode;
    mapId: TrackMapId;
    isPlaying: boolean;
  } | null = null;
  private videoExportActive = false;
  private videoExportOnProgress: ((progress: number) => void) | null = null;
  private videoExportFinishFn: (() => void) | null = null;
  private videoExportCancelFn: (() => void) | null = null;

  // Drift & Lap scoring state
  private activeDriftPoints = 0;
  private comboMultiplier = 1;
  private driftEndTimer = 0;
  private totalScore = 0;
  private bestScore = 0;
  private lapCount = 1;
  private currentLapTime = 0;
  private bestLapTime: number | null = null;
  private reachedMidSector = false;
  private summitReachedThisRun = false;
  private prevSampleIdx = 25;
  private prevBranchIdx = 25;
  private prevOnRightBranch = false;
  private lastEventText: string | null = null;
  private lastEventTone: 'amber' | 'cyan' | 'red' | null = null;
  private eventBannerTimer = 0;

  // Career Records & Active Session Persistence
  private careerRecords: CareerRecordsState = createEmptyCareerRecords();
  private careerSnapshot: CareerRecordsState = createEmptyCareerRecords();
  private dailyManager: DailyChallengeManagerState = loadDailyChallengeManagerState();
  private dailySnapshot: DailyChallengeState = this.dailyManager.state;
  private dailyDriftSecAccum = 0;
  private carSkinId: CarSkinId = loadSavedCarSkin();
  private playerSkinId: PlayerSkinId = loadSavedPlayerSkin();
  private sessionId = '';
  private sessionRecorded = false;
  private sessionScore = 0;
  private sessionBestSingleDrift = 0;
  private sessionPeakAngleDeg = 0;
  private sessionPeakSpeedKmh = 0;

  // Camera smoothing & dynamic screen shake state
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private previewOrbitAngle = -0.55;
  private animTime = 0;
  private cameraShakeIntensity = 0;
  private cameraShakeImpact = 0;
  private cameraShakePhase = 0;

  // Handbrake-Parked & Photo Mode interactive orbit state
  private readonly orbitPointers = new Map<number, { x: number; y: number }>();
  private parkOrbitYaw = 0;
  private parkOrbitPitch = 0.28;
  private parkOrbitDist = 6.6;
  private parkOrbitTargetYaw = 0;
  private parkOrbitTargetPitch = 0.28;
  private parkOrbitTargetDist = 6.6;

  private photoModeActive = false;
  private photoOrbitYaw = 0;
  private photoOrbitPitch = 0.25;
  private photoOrbitDist = 6.8;
  private photoTargetYaw = 0;
  private photoTargetPitch = 0.25;
  private photoTargetDist = 6.8;
  private photoZoomFov = 58;
  private photoExposure = 1.1;
  private photoRollDeg = 0;
  private photoFilter: PhotoFilterId = 'none';
  private photoFrozenPhys = {
    speedKmh: 0,
    rpmRatio: 0.16,
    gear: 'N',
    slipAngleDeg: 0,
    isDrifting: false,
    progressNorm: 0,
  };

  // Race vs Bot AI state
  private gameMode: GameMode = 'solo';
  private botLevel: BotLevel = 1;
  private highestBotBeaten = 0;
  private botRig: CarModelRig | null = null;
  private botPos = new THREE.Vector3();
  private botYaw = 0;
  private botSpeed = 0;
  private botSteerAngle = 0;
  private botWheelSpin = 0;
  private botBodyRoll = 0;
  private botBodyPitch = 0;
  private botSlopePitch = 0;
  private botSlopeRoll = 0;
  private botDriftSlip = 0;
  private botSampleIdx = 25;
  private botPrevSampleIdx = 25;
  private botLap = 1;
  private botReachedMid = false;
  private botFinished = false;
  private botFinishTime: number | null = null;
  private botSmokeAccum = 0;
  private racePhase: RacePhase = 'idle';
  private raceCountdownTimer = 0;
  private raceGoTimer = 0;
  private raceLastBeep = 4;
  private raceElapsedTime = 0;
  private playerRaceLap = 1;
  private playerRaceProgress = 0;
  private botRaceProgress = 0;
  private playerRaceFinished = false;
  private playerFinishTime: number | null = null;
  private raceWinner: 'player' | 'bot' | null = null;

  // Tribute One-Way -> Two-Way (Fast & Furious style) friend & cinematic state
  private friendRig: CarModelRig | null = null;
  private friendPos = new THREE.Vector3();
  private friendYaw = 0;
  private friendSpeed = 0;
  private friendSteerAngle = 0;
  private friendWheelSpin = 0;
  private friendBodyRoll = 0;
  private friendBodyPitch = 0;
  private friendSlopePitch = 0;
  private friendSlopeRoll = 0;
  private friendSmokeAccum = 0;
  private tributePhase: TributePhase = 'idle';
  private tributeBeat: TributeCinematicBeat = 'slowing';
  private tributeCinematicTime = 0;
  private readonly tributeCinematicDuration = 14.8;
  private tributeCinStartPlayerX = 2.85;
  private tributeCinStartPlayerZ = -4;
  private tributeCinStartPlayerYaw = 0;
  private tributeCinStartFriendX = -2.85;
  private tributeCinStartFriendZ = -4;
  private tributeCinStartFriendYaw = 0;
  private playerHeadYaw = 0;
  private playerHeadPitch = 0;
  private friendHeadYaw = 0;
  private friendHeadPitch = 0;
  private readonly friendCarName = 'Brian · Supra Putih';

  // Inputs
  private readonly keysDown = new Set<string>();
  private touchInputs: ControlInputs = {
    throttle: false,
    brake: false,
    left: false,
    right: false,
    handbrake: false,
    clutch: false,
    clutchAnalog: undefined,
    steerAnalog: undefined,
  };

  // Loop, FPS limiter & telemetry
  private readonly clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private hudEmitTimer = 0;
  private lastFrameTimeMs = 0;
  private lastRafCallbackMs = 0;
  private fpsNextFrameMs = 0;
  private fpsSampleFrames = 0;
  private fpsSampleStartMs = 0;
  private frameWorkMsSum = 0;
  private stutterFrameCount = 0;
  private detectedDisplayHz: 60 | 90 | 120 | 144 = 60;
  private slowRafStreak = 0;
  private measuredFps = 120;
  private adaptiveTier = 2; // 0: Maks, 1: Tinggi, 2: Seimbang, 3: Ringan, 4: Ultra-Ringan
  private adaptiveLowFpsStreak = 0;
  private adaptiveHighFpsStreak = 0;
  private adaptiveUpgradeCooldownSec = 0;
  private shadowUpgradeCooldownSec = 0;
  private appliedRenderScalePct = 100;
  private isBudgetMobile = false;
  private readonly onTelemetry: (t: HudTelemetry) => void;
  private readonly onContextStatus: (lost: boolean) => void;

  constructor(
    container: HTMLElement,
    onTelemetry: (t: HudTelemetry) => void,
    onContextStatus: (lost: boolean) => void,
  ) {
    this.container = container;
    this.onTelemetry = onTelemetry;
    this.onContextStatus = onContextStatus;

    try {
      const saved = localStorage.getItem(BEST_SCORE_KEY);
      if (saved) this.bestScore = parseInt(saved, 10) || 0;
      const savedBot = localStorage.getItem(HIGHEST_BOT_KEY);
      if (savedBot) this.highestBotBeaten = Math.min(5, Math.max(0, parseInt(savedBot, 10) || 0));
    } catch {
      this.bestScore = 0;
      this.highestBotBeaten = 0;
    }

    this.careerRecords = loadCareerRecords(this.bestScore);
    this.bestScore = Math.max(this.bestScore, this.careerRecords.bestOverallScore);
    this.syncCareerSnapshot();
    this.dailyManager = loadDailyChallengeManagerState();
    this.syncDailySnapshot();
    this.beginFreshCareerSession();

    this.isSoftwareGl = detectSoftwareWebGL();
    this.isCoarseMobile =
      typeof window !== 'undefined' &&
      ((window.matchMedia?.('(pointer: coarse)').matches ?? false) ||
        navigator.maxTouchPoints > 0);
    const navInfo = navigator as Navigator & { deviceMemory?: number };
    const cpuCores =
      typeof navInfo.hardwareConcurrency === 'number' ? navInfo.hardwareConcurrency : 4;
    const memGb =
      typeof navInfo.deviceMemory === 'number' ? navInfo.deviceMemory : 4;
    this.isBudgetMobile = this.isCoarseMobile && (cpuCores <= 4 || memGb <= 3);
    this.adaptiveTier = this.isSoftwareGl
      ? 4
      : this.isBudgetMobile
        ? 3
        : this.isCoarseMobile
          ? 2
          : 1;
    const isCoarseMobile = this.isCoarseMobile;
    let createdRenderer: THREE.WebGLRenderer;
    try {
      createdRenderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl && !isCoarseMobile,
        alpha: false,
        stencil: false,
        powerPreference: isCoarseMobile ? 'default' : 'high-performance',
      });
    } catch {
      createdRenderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
        stencil: false,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
      });
    }
    this.renderer = createdRenderer;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && !this.isBudgetMobile;
    this.renderer.shadowMap.type = isCoarseMobile ? THREE.BasicShadowMap : THREE.PCFShadowMap;
    const rect = container.getBoundingClientRect();
    const fallbackW = window.visualViewport?.width ?? window.innerWidth;
    const fallbackH = window.visualViewport?.height ?? window.innerHeight;
    const initialW = Math.max(
      1,
      Math.ceil(rect.width) || container.clientWidth || Math.ceil(fallbackW),
    );
    const initialH = Math.max(
      1,
      Math.ceil(rect.height) || container.clientHeight || Math.ceil(fallbackH),
    );
    this.renderer.setSize(initialW, initialH, false);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.position = 'absolute';
    this.renderer.domElement.style.inset = '0';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
    this.renderer.domElement.addEventListener('pointerdown', this.handleCanvasPointerDown);
    this.renderer.domElement.addEventListener('pointermove', this.handleCanvasPointerMove);
    this.renderer.domElement.addEventListener('pointerup', this.handleCanvasPointerUp);
    this.renderer.domElement.addEventListener('pointercancel', this.handleCanvasPointerUp);
    this.renderer.domElement.addEventListener('wheel', this.handleCanvasWheel, { passive: false });

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      62,
      initialW / initialH,
      0.2,
      1400,
    );

    // Environment map via RoomEnvironment with safe fallback for older Android GPUs
    let envTex: THREE.Texture | null = null;
    if (!this.isSoftwareGl && !this.isBudgetMobile) {
      try {
        const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
        envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
        this.scene.environment = envTex;
        pmremGenerator.dispose();
      } catch {
        envTex = null;
      }
    }
    this.envMapTexture = envTex;

    // Lighting Rig (1 shadow caster <= 3)
    this.keyLight = new THREE.DirectionalLight(0xffdfb8, 1.55);
    this.keyLight.position.set(45, 70, 35);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 5;
    this.keyLight.shadow.camera.far = 170;
    const d = 28;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.fillLight = new THREE.HemisphereLight(0x7c97c4, 0x1b2420, 0.85);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
    this.rimLight.position.set(-40, 28, -50);
    this.scene.add(this.rimLight);

    // Car headlight SpotLight (no shadow to keep performance blazing)
    this.carHeadlight = new THREE.SpotLight(0xfffbeb, 8.5, 85, Math.PI / 5, 0.45, 1.3);
    this.scene.add(this.carHeadlight);
    this.scene.add(this.carHeadlight.target);

    // Procedural Textures, Track, Effects, Audio
    const rawAniso = this.renderer.capabilities.getMaxAnisotropy();
    const maxAniso = Math.min(this.isCoarseMobile ? 4 : 8, rawAniso);
    this.textures = createProceduralTextures(maxAniso);
    this.track = buildTougeTrack(this.mapId, this.textures, this.isSoftwareGl);
    this.scene.add(this.track.group);
    if (this.mapId === 'highway') {
      this.traffic = new TrafficManager(this.track, this.textures);
      this.scene.add(this.traffic.group);
    }

    this.effects = new DriftEffectsManager(this.textures);
    this.scene.add(this.effects.group);

    this.weatherEffects = new WeatherEffectsManager();
    this.scene.add(this.weatherEffects.group);

    this.audio = new DriftAudioEngine();
    this.audio.setBackgrounded(document.hidden);

    // Build initial Japanese car & Bot AI car
    const initialRenderSpec = resolveCarRenderSpec(
      this.carSpec,
      this.carSkinId,
      this.dailyManager.state.equippedLivery,
    );
    const useLightweightCar = this.isCoarseMobile || this.isSoftwareGl;
    this.carRig = buildJapaneseCar(
      initialRenderSpec,
      this.textures,
      this.isSoftwareGl,
      this.playerSkinId,
      useLightweightCar,
    );
    this.carRig.root.rotation.order = 'YXZ';
    this.scene.add(this.carRig.root);
    this.rebuildBotRig();
    this.rebuildFriendRig();

    this.applyAtmosphere('night');
    this.applyGraphicsQuality(this.settings.graphicsQuality);
    this.resetCarToStart();

    if (!this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // Ignore non-fatal shader precompile warnings on older mobile GPUs
      }
    }

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    window.visualViewport?.addEventListener('resize', this.handleResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    window.addEventListener('focus', this.handleWindowFocus);
    window.addEventListener('pagehide', this.handleWindowBlur);
    window.addEventListener('pageshow', this.handleWindowFocus);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    this.lastFrameTimeMs = performance.now();
    this.fpsSampleStartMs = this.lastFrameTimeMs;
    this.clock.start();
    this.tick();
  }

  private getActiveGraphicsTier(): number {
    if (this.isSoftwareGl) return 4;
    if (this.settings.autoGraphics) {
      return THREE.MathUtils.clamp(this.adaptiveTier, 0, 4);
    }
    if (this.settings.graphicsQuality === 'low') return 3;
    if (this.settings.graphicsQuality === 'medium') return 2;
    return 0;
  }

  private getEffectiveQuality(): GraphicsQuality {
    const tier = this.getActiveGraphicsTier();
    if (tier >= 3) return 'low';
    if (tier === 2) return 'medium';
    return 'high';
  }

  public updateSettings(next: GameSettings): void {
    const prevQuality = this.settings.graphicsQuality;
    const prevAuto = this.settings.autoGraphics;
    const prevFpsLimit = this.settings.fpsLimit;
    const smokeIntensity = THREE.MathUtils.clamp(next.tireSmokeIntensity ?? 1.0, 0, 1);
    this.settings = { ...next, tireSmokeIntensity: smokeIntensity };
    this.effects.setSmokeEnabled(next.tireSmokeEnabled && smokeIntensity > 0.01);
    this.effects.setSmokeIntensity(smokeIntensity);
    if (prevFpsLimit !== next.fpsLimit) {
      this.fpsNextFrameMs = 0;
      this.adaptiveLowFpsStreak = 0;
      this.adaptiveHighFpsStreak = 0;
    }
    if (prevQuality !== next.graphicsQuality || prevAuto !== next.autoGraphics) {
      this.adaptiveLowFpsStreak = 0;
      this.adaptiveHighFpsStreak = 0;
      this.adaptiveUpgradeCooldownSec = 0;
      if (next.autoGraphics) {
        this.adaptiveTier =
          next.graphicsQuality === 'low'
            ? 3
            : next.graphicsQuality === 'high'
              ? this.isCoarseMobile
                ? 2
                : 1
              : this.isBudgetMobile
                ? 3
                : 2;
      }
      this.applyGraphicsQuality(next.graphicsQuality);
      this.weatherEffects.setWeather(
        this.weather,
        this.atmosphere,
        this.getEffectiveQuality(),
      );
    }
  }

  private applyGraphicsQuality(_quality: GameSettings['graphicsQuality']): void {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.appliedRenderScalePct = 100;
      this.renderer.shadowMap.enabled = false;
      this.keyLight.castShadow = false;
      this.carHeadlight.visible = false;
      this.scene.environment = null;
      if (this.camera.far !== 950) {
        this.camera.far = 950;
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    const dpr = window.devicePixelRatio || 1;
    const tier = this.getActiveGraphicsTier();

    const targetCap =
      tier >= 4
        ? this.isCoarseMobile
          ? 0.62
          : 0.68
        : tier === 3
          ? this.isCoarseMobile
            ? 0.76
            : 0.84
          : tier === 2
            ? this.isCoarseMobile
              ? 0.94
              : 1.15
            : tier === 1
              ? this.isCoarseMobile
                ? 1.18
                : 1.45
              : this.isCoarseMobile
                ? 1.42
                : 2.0;

    const appliedDpr = Math.min(dpr, targetCap);
    this.renderer.setPixelRatio(appliedDpr);
    this.appliedRenderScalePct = Math.round(appliedDpr * 100);

    const enableShadows = tier <= 2;
    const prevShadowsEnabled = this.renderer.shadowMap.enabled;
    this.renderer.shadowMap.enabled = enableShadows;
    this.keyLight.castShadow = enableShadows;

    if (enableShadows) {
      const nextShadowType =
        tier === 0 && !this.isCoarseMobile
          ? THREE.PCFSoftShadowMap
          : tier <= 1 || !this.isCoarseMobile
            ? THREE.PCFShadowMap
            : THREE.BasicShadowMap;
      if (this.renderer.shadowMap.type !== nextShadowType) {
        this.renderer.shadowMap.type = nextShadowType;
      }

      const shadowRes =
        tier === 0
          ? this.isCoarseMobile
            ? 1024
            : 2048
          : tier === 1
            ? 1024
            : this.isCoarseMobile
              ? 512
              : 1024;
      const d =
        tier === 0
          ? this.isCoarseMobile
            ? 25
            : 28
          : tier === 1
            ? this.isCoarseMobile
              ? 24
              : 28
            : this.isCoarseMobile
              ? 20
              : 26;

      if (this.keyLight.shadow.camera.right !== d) {
        this.keyLight.shadow.camera.left = -d;
        this.keyLight.shadow.camera.right = d;
        this.keyLight.shadow.camera.top = d;
        this.keyLight.shadow.camera.bottom = -d;
        this.keyLight.shadow.camera.updateProjectionMatrix();
      }
      if (this.keyLight.shadow.mapSize.width !== shadowRes) {
        this.keyLight.shadow.mapSize.set(shadowRes, shadowRes);
        this.keyLight.shadow.map?.dispose();
        this.keyLight.shadow.map = null;
        this.renderer.shadowMap.needsUpdate = true;
      } else if (!prevShadowsEnabled) {
        this.renderer.shadowMap.needsUpdate = true;
      }
    }

    this.carHeadlight.visible =
      tier === 0 || tier === 1 || (tier === 2 && !this.isCoarseMobile);

    // Keep scene.environment stable on coarse mobile GPUs to avoid mid-race GLSL recompile freezes
    if (!this.isCoarseMobile) {
      this.scene.environment = tier >= 3 ? null : this.envMapTexture;
    } else if (this.envMapTexture && !this.isBudgetMobile && this.scene.environment !== this.envMapTexture) {
      this.scene.environment = this.envMapTexture;
    }

    const targetFar =
      tier >= 4 ? 750 : tier === 3 ? 960 : tier === 2 ? 1200 : 1400;
    if (this.camera.far !== targetFar) {
      this.camera.far = targetFar;
      this.camera.updateProjectionMatrix();
    }
  }

  public setPlaying(playing: boolean): void {
    this.isPlaying = playing;
    if (playing) {
      this.audio.setBackgrounded(document.hidden);
      this.audio.setEngineActive(!document.hidden && !this.photoModeActive && !this.replayActive);
      this.audio.unlock();
      if (!this.engineRunning) {
        this.triggerEvent(
          this.carSpec.transmission === 'manual'
            ? 'TEKAN KLAC (≥45%) + KUNCI (E) HIDUPKAN ENJIN'
            : 'GEAR P/N + TEKAN KUNCI (E) HIDUPKAN ENJIN',
          'amber',
        );
      }
      if (this.gameMode === 'race' && this.racePhase === 'idle') {
        this.racePhase = 'countdown';
        this.raceCountdownTimer = 3.0;
        this.raceGoTimer = 0;
        this.raceLastBeep = 4;
      } else if (this.gameMode === 'tribute') {
        if (this.tributePhase === 'idle') {
          this.tributePhase = 'oneway';
        }
        this.audio.setTributeMusicEmphasis(
          this.tributePhase === 'cinematic' ? 'cinematic' : 'cruise',
        );
        this.audio.startTributeMusic(this.tributePhase === 'oneway' && this.pos.z < -220);
      }
    } else {
      this.clearAllInputs();
      this.audio.setEngineActive(false);
      if (this.gameMode === 'tribute') {
        this.audio.stopTributeMusic();
      }
    }
  }

  public setGameMode(mode: GameMode): void {
    if (this.photoModeActive) this.exitPhotoMode();
    if (this.replayActive) this.stopReplay();
    if (mode === this.gameMode) {
      if (mode !== 'tribute' || this.mapId === 'crossroads') return;
    }
    this.gameMode = mode;
    if (mode === 'tribute') {
      if (this.mapId !== 'crossroads') {
        this.swapTrackMap('crossroads');
      }
      if (this.botRig) this.botRig.root.visible = false;
      if (!this.friendRig) this.rebuildFriendRig();
      this.racePhase = 'idle';
      this.raceGoTimer = 0;
      this.lapCount = 1;
      this.bestLapTime = null;
      this.resetCarToStart();
      if (this.isPlaying) {
        this.tributePhase = 'oneway';
        this.audio.setTributeMusicEmphasis('cruise');
        this.audio.startTributeMusic(true);
      }
      this.triggerEvent('MOD PERPISAHAN 1→2 HALA', 'amber');
    } else if (mode === 'race') {
      this.tributePhase = 'idle';
      this.audio.stopTributeMusic();
      this.audio.setTributeMusicEmphasis('idle');
      if (this.friendRig) this.friendRig.root.visible = false;
      if (!this.botRig) this.rebuildBotRig();
      this.resetCarToStart();
      if (this.isPlaying) {
        this.racePhase = 'countdown';
        this.raceCountdownTimer = 3.0;
        this.raceGoTimer = 0;
        this.raceLastBeep = 4;
      }
      const tier = this.getActiveBotTier();
      this.triggerEvent(`LUMBA VS BOT LV.${tier.level} · ${tier.name.toUpperCase()}`, 'cyan');
    } else {
      this.tributePhase = 'idle';
      this.audio.stopTributeMusic();
      this.audio.setTributeMusicEmphasis('idle');
      if (this.friendRig) this.friendRig.root.visible = false;
      if (this.botRig) this.botRig.root.visible = false;
      this.racePhase = 'idle';
      this.raceGoTimer = 0;
      if (!this.isPlaying) {
        this.resetCarToStart();
      }
      this.triggerEvent('MOD DRIFT SOLO', 'cyan');
    }
    this.hudEmitTimer = 1;
  }

  public setBotLevel(level: BotLevel): void {
    this.botLevel = level;
    this.rebuildBotRig();
    const tier = this.getActiveBotTier();
    if (this.gameMode === 'race') {
      this.resetCarToStart();
      if (this.isPlaying) {
        this.racePhase = 'countdown';
        this.raceCountdownTimer = 3.0;
        this.raceGoTimer = 0;
        this.raceLastBeep = 4;
      }
    }
    this.triggerEvent(
      `BOT LV.${tier.level} (${tier.difficultyLabel.toUpperCase()}) · ${tier.name.toUpperCase()}`,
      'amber',
    );
  }

  public startRace(): void {
    if (this.photoModeActive) this.exitPhotoMode();
    if (this.replayActive) this.stopReplay();
    this.gameMode = 'race';
    this.tributePhase = 'idle';
    this.audio.stopTributeMusic();
    this.audio.setTributeMusicEmphasis('idle');
    if (this.friendRig) this.friendRig.root.visible = false;
    if (!this.botRig) this.rebuildBotRig();
    this.resetCarToStart();
    if (this.isBrokenDown()) {
      this.repairAndRefuelCar();
    }
    this.engineRunning = true;
    this.engineStalled = false;
    if (this.carSpec.transmission === 'automatic') {
      this.autoMode = 'D';
      this.effectiveAutoGear = 1;
    } else {
      this.manualGear = '1';
    }
    this.isPlaying = true;
    this.audio.unlock();
    this.racePhase = 'countdown';
    this.raceCountdownTimer = 3.0;
    this.raceGoTimer = 0;
    this.raceLastBeep = 4;
    this.hudEmitTimer = 1;
  }

  public restartTributeScene(): void {
    if (this.photoModeActive) this.exitPhotoMode();
    if (this.replayActive) this.stopReplay();
    this.gameMode = 'tribute';
    if (this.mapId !== 'crossroads') {
      this.swapTrackMap('crossroads');
    }
    if (this.botRig) this.botRig.root.visible = false;
    if (!this.friendRig) this.rebuildFriendRig();
    this.isPlaying = true;
    this.resetCarToStart();
    if (this.isBrokenDown()) {
      this.repairAndRefuelCar();
    }
    this.engineRunning = true;
    this.engineStalled = false;
    if (this.carSpec.transmission === 'automatic') {
      this.autoMode = 'D';
      this.effectiveAutoGear = 1;
    } else {
      this.manualGear = '1';
    }
    this.tributePhase = 'oneway';
    this.audio.setTributeMusicEmphasis('cruise');
    this.audio.startTributeMusic(true);
    this.triggerEvent('JALAN 1-HALA · BERSAMA KAWAN', 'amber');
    this.hudEmitTimer = 1;
  }

  public triggerTributeCinematicNow(): void {
    if (this.photoModeActive) this.exitPhotoMode();
    if (this.replayActive) this.stopReplay();
    if (this.gameMode !== 'tribute' || this.mapId !== 'crossroads') {
      this.setGameMode('tribute');
    }
    this.isPlaying = true;
    this.engineRunning = true;
    this.engineStalled = false;
    if (this.carSpec.transmission === 'automatic') {
      this.autoMode = 'D';
    } else {
      this.manualGear = '3';
    }
    this.audio.unlock();
    if (!this.audio.isTributeMusicPlaying()) {
      this.audio.startTributeMusic(false);
    }
    if (this.pos.z < -20 || this.pos.z > 24) {
      this.pos.set(2.85, 0, -14);
      this.yaw = 0;
      this.vel.set(0, 0, 22);
    }
    if (this.friendPos.z < -20 || this.friendPos.z > 24) {
      this.friendPos.set(-2.85, 0, -14);
      this.friendYaw = 0;
      this.friendSpeed = 22;
    }
    this.steerAngle = 0;
    this.friendSteerAngle = 0;
    this.enterTributeCinematic();
    this.hudEmitTimer = 1;
  }

  public skipTributeCinematic(): void {
    if (this.gameMode !== 'tribute' || this.tributePhase !== 'cinematic') return;
    this.finishTributeCinematic();
    this.hudEmitTimer = 1;
  }

  public toggleTributeMusic(): boolean {
    this.audio.unlock();
    if (this.audio.isTributeMusicPlaying()) {
      this.audio.stopTributeMusic();
      this.hudEmitTimer = 1;
      return false;
    }
    this.audio.startTributeMusic(false);
    this.hudEmitTimer = 1;
    return true;
  }

  public setCustomTributeAudioFile(file: File | null): string | null {
    const name = this.audio.setCustomTributeAudioFile(file);
    if (name && this.gameMode === 'tribute' && this.isPlaying) {
      this.audio.startTributeMusic(true);
    }
    this.hudEmitTimer = 1;
    return name;
  }

  private getActiveBotTier(): BotTierSpec {
    return BOT_TIERS.find((b) => b.level === this.botLevel) ?? BOT_TIERS[0];
  }

  private rebuildBotRig(): void {
    const tier = this.getActiveBotTier();
    const baseSpec = JAPANESE_CARS.find((c) => c.id === tier.carId) ?? JAPANESE_CARS[0];
    const rivalSpec: CarSpec = {
      ...baseSpec,
      name: tier.carName,
      primaryColor: tier.liveryColor,
      secondaryColor: tier.secondaryColor,
      rimColor: tier.rimColor,
      accentHex: tier.accentHex,
    };
    if (this.botRig) {
      this.scene.remove(this.botRig.root);
      this.botRig.dispose();
    }
    const botSkins: PlayerSkinId[] = [
      'akina_white',
      'shibuya_cyber',
      'redsuns_yellow',
      'nightkids_red',
      'pro_fia_suit',
    ];
    const botSkinId = botSkins[(tier.level - 1) % botSkins.length];
    this.botRig = buildJapaneseCar(
      rivalSpec,
      this.textures,
      this.isSoftwareGl,
      botSkinId,
      this.isCoarseMobile || this.isSoftwareGl,
    );
    this.botRig.root.rotation.order = 'YXZ';
    this.botRig.headlightMaterial.emissiveIntensity = this.atmosphere === 'night' ? 2.6 : 1.4;
    this.botRig.exhaustFlame.visible = false;
    this.botRig.root.visible = this.gameMode === 'race' && !this.replayActive;
    this.scene.add(this.botRig.root);
    this.resetBotToGrid();
  }

  private rebuildFriendRig(): void {
    const baseSpec = JAPANESE_CARS.find((c) => c.id === 's15') ?? JAPANESE_CARS[0];
    const friendSpec: CarSpec = {
      ...baseSpec,
      name: this.friendCarName,
      primaryColor: 0xf8fafc,
      secondaryColor: 0x1e293b,
      rimColor: 0xd4af37,
      caliperColor: 0x38bdf8,
      accentHex: '#f8fafc',
    };
    if (this.friendRig) {
      this.scene.remove(this.friendRig.root);
      this.friendRig.dispose();
    }
    this.friendRig = buildJapaneseCar(
      friendSpec,
      this.textures,
      this.isSoftwareGl,
      'akina_white',
      this.isCoarseMobile || this.isSoftwareGl,
    );
    this.friendRig.root.rotation.order = 'YXZ';
    this.friendRig.headlightMaterial.emissiveIntensity = this.atmosphere === 'night' ? 2.6 : 1.4;
    this.friendRig.exhaustFlame.visible = false;
    this.friendRig.root.visible = this.gameMode === 'tribute' && !this.replayActive;
    this.scene.add(this.friendRig.root);
    this.resetFriendToStart();
  }

  public selectCar(carId: CarId): void {
    const found = JAPANESE_CARS.find((c) => c.id === carId);
    if (!found || found.id === this.carSpec.id) return;
    if (this.sessionScore > 0) {
      this.totalScore = 0;
      this.beginFreshCareerSession();
    }
    this.applyCarSpec(found);
  }

  public selectMap(nextMapId: TrackMapId): void {
    if (nextMapId === this.mapId) return;
    if (this.photoModeActive) this.exitPhotoMode();
    if (this.replayActive) this.stopReplay();
    this.swapTrackMap(nextMapId);
    if (nextMapId === 'crossroads' && this.gameMode !== 'tribute') {
      this.gameMode = 'tribute';
      if (this.botRig) this.botRig.root.visible = false;
      if (!this.friendRig) this.rebuildFriendRig();
    } else if (nextMapId !== 'crossroads' && this.gameMode === 'tribute') {
      this.gameMode = 'solo';
      this.tributePhase = 'idle';
      this.audio.stopTributeMusic();
      this.audio.setTributeMusicEmphasis('idle');
      if (this.friendRig) this.friendRig.root.visible = false;
    }
    this.lapCount = 1;
    this.bestLapTime = null;
    this.resetCarToStart();
    if (this.gameMode === 'tribute' && this.isPlaying) {
      this.tributePhase = 'oneway';
      this.audio.setTributeMusicEmphasis('cruise');
      this.audio.startTributeMusic(true);
    } else if (this.gameMode === 'race' && this.isPlaying) {
      this.racePhase = 'countdown';
      this.raceCountdownTimer = 3.0;
      this.raceGoTimer = 0;
      this.raceLastBeep = 4;
    }
    const spec = TRACK_MAPS.find((m) => m.id === nextMapId);
    this.triggerEvent(
      spec ? `MAP: ${spec.name.toUpperCase()}` : 'MAP DITUKAR',
      'cyan',
    );
    this.hudEmitTimer = 1;
  }

  private swapTrackMap(nextMapId: TrackMapId): void {
    this.mapId = nextMapId;
    this.scene.remove(this.track.group);
    this.track.dispose();
    if (this.traffic) {
      this.scene.remove(this.traffic.group);
      this.traffic.dispose();
      this.traffic = null;
    }
    this.track = buildTougeTrack(nextMapId, this.textures, this.isSoftwareGl);
    this.scene.add(this.track.group);
    if (nextMapId === 'highway') {
      this.traffic = new TrafficManager(this.track, this.textures);
      this.scene.add(this.traffic.group);
    }
    this.effects.clearSkids();
    this.effects.clearSmoke();
    this.prevSampleIdx = this.track.startIndex;
    this.prevBranchIdx = this.track.startIndex;
    this.prevOnRightBranch = false;
    this.applyAtmosphere(this.atmosphere);
  }

  private updateCarGroundOrientation(
    surfaceY: number,
    slopeGradX: number,
    slopeGradZ: number,
    dt: number,
    instant = false,
  ): void {
    this.pos.y = surfaceY;
    _vFwd.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    _vRight.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const slopeFwd = _vFwd.x * slopeGradX + _vFwd.z * slopeGradZ;
    const slopeLeft = _vRight.x * slopeGradX + _vRight.z * slopeGradZ;
    const targetSlopePitch = -Math.atan(slopeFwd);
    const targetSlopeRoll = Math.atan(slopeLeft);
    if (instant) {
      this.carSlopePitch = targetSlopePitch;
      this.carSlopeRoll = targetSlopeRoll;
    } else {
      this.carSlopePitch = THREE.MathUtils.damp(this.carSlopePitch, targetSlopePitch, 18, dt);
      this.carSlopeRoll = THREE.MathUtils.damp(this.carSlopeRoll, targetSlopeRoll, 18, dt);
    }
    this.carRig.root.position.copy(this.pos);
    this.carRig.root.rotation.order = 'YXZ';
    this.carRig.root.rotation.set(this.carSlopePitch, this.yaw, this.carSlopeRoll);
  }

  private applyCarSpec(spec: CarSpec): void {
    this.carSpec = spec;
    this.scene.remove(this.carRig.root);
    this.carRig.dispose();

    const renderSpec = resolveCarRenderSpec(
      this.carSpec,
      this.carSkinId,
      this.dailyManager.state.equippedLivery,
    );
    this.carRig = buildJapaneseCar(
      renderSpec,
      this.textures,
      this.isSoftwareGl,
      this.playerSkinId,
      this.isCoarseMobile || this.isSoftwareGl,
    );
    this.carRig.root.rotation.order = 'YXZ';
    this.carRig.headlightMaterial.emissiveIntensity = this.atmosphere === 'night' ? 2.6 : 1.4;
    this.carRig.exhaustFlame.visible = false;
    this.exhaustFlameTimer = 0;
    this.clutchPressed = false;
    this.clutchLevel = 0;
    this.prevClutchLevel = 0;
    this.clutchDropRate = 0;
    this.clutchLaunchPrimed = false;
    this.clutchBiteZonePeak = 0;
    this.clutchHopTimer = 0;
    this.standstillGasWarnCooldown = 0;
    this.lastClutchHeldAtMs = 0;
    this.clutchRevCharge = 0;
    this.clutchKickTimer = 0;
    this.clutchLaunchTimer = 0;
    this.clutchFreeRevRpm = 0.2;
    this.manualGear = this.carSpec.transmission === 'manual' ? '1' : 'N';
    this.autoMode = this.carSpec.transmission === 'automatic' ? 'P' : 'N';
    this.effectiveAutoGear = 1;
    this.actualRpm = 0;
    this.engineHealth = 100;
    this.gearboxHealth = 100;
    this.clutchHealth = 100;
    this.tyreHealth = 100;
    this.brakeHealth = 100;
    this.fuelLevel = 100;
    this.brakeTemp = 0;
    this.clutchTemp = 0;
    this.gearGrindTimer = 0;
    this.revLimiterTimer = 0;
    this.shiftDelayTimer = 0;
    this.autoShiftCooldown = 0;
    this.engineRunning = false;
    this.engineStalled = false;
    this.lowRpmStallTimer = 0;
    this.lowRpmWarning = false;
    this.wasCruisingInGear = false;
    this.clutchHeldDuration = 0;
    this.postIgnitionGraceTimer = 0;
    this.crankInGearTimer = 0;
    this.gearShiftBoostTimer = 0;
    this.shiftBogTimer = 0;
    this.lastShiftGearNum = 1;
    this.fastBrakeNoClutchTimer = 0;
    this.brakeOnlyStalledFast = false;
    this.clutchDescentTimer = 0;
    this.clutchDescendedFromHigh = false;
    this.clutchGasImbalanceTimer = 0;
    this.biteZoneHadGas = false;
    this.drivetrainTorque = 0;
    this.carRig.chassisGroup.position.y = 0;
    this.carRig.root.position.copy(this.pos);
    this.carRig.root.rotation.set(this.carSlopePitch, this.yaw, this.carSlopeRoll);
    this.scene.add(this.carRig.root);
    this.syncDriverState();
    this.hudEmitTimer = 1;
  }

  public selectCarSkin(skinId: CarSkinId): void {
    const found = CAR_SKINS.find((s) => s.id === skinId);
    if (!found) return;
    const liveryWasActive = this.dailyManager.state.equippedLivery !== 'default';
    if (this.carSkinId === skinId && !liveryWasActive) return;

    this.carSkinId = skinId;
    try {
      localStorage.setItem(CAR_SKIN_KEY, skinId);
    } catch {
      // ignore storage errors
    }

    if (liveryWasActive) {
      this.dailyManager.state.equippedLivery = 'default';
      saveDailyChallengeManagerState(this.dailyManager);
      this.syncDailySnapshot();
    }

    this.applyCarSpec(this.carSpec);
    this.triggerEvent(
      skinId === 'default'
        ? 'SKIN KERETA: ASAL KILANG'
        : `SKIN KERETA: ${found.name.toUpperCase()}`,
      'cyan',
    );
    this.hudEmitTimer = 1;
  }

  public selectPlayerSkin(skinId: PlayerSkinId): void {
    const found = PLAYER_SKINS.find((s) => s.id === skinId);
    if (!found || this.playerSkinId === skinId) return;

    this.playerSkinId = skinId;
    try {
      localStorage.setItem(PLAYER_SKIN_KEY, skinId);
    } catch {
      // ignore storage errors
    }

    this.carRig.driver.setPlayerSkin(skinId);
    this.triggerEvent(`SKIN PEMAIN: ${found.name.toUpperCase()}`, 'cyan');
    this.hudEmitTimer = 1;
  }

  private syncDriverState(): void {
    const showOutside =
      !this.replayActive &&
      (!this.isPlaying || (this.isParked && this.tributePhase !== 'cinematic'));
    this.carRig.driver.setMode(showOutside ? 'outside' : 'inside');
    const isInteriorCam =
      this.isPlaying &&
      !this.isParked &&
      !this.replayActive &&
      !this.photoModeActive &&
      (this.cameraMode === 'cockpit' || this.cameraMode === 'dashboard');
    this.carRig.driver.seatedHead.visible = !isInteriorCam;
    this.carRig.driver.updateIdle(
      this.animTime,
      this.steerAngle,
      this.playerHeadYaw,
      this.playerHeadPitch,
    );

    if (this.botRig) {
      const botVisible = this.gameMode === 'race' && !this.replayActive;
      this.botRig.root.visible = botVisible;
      if (botVisible) {
        const showBotOutside = !this.isPlaying || this.racePhase === 'idle';
        this.botRig.driver.setMode(showBotOutside ? 'outside' : 'inside');
        this.botRig.driver.updateIdle(this.animTime + 0.7, this.botSteerAngle);
      }
    }

    if (this.friendRig) {
      const friendVisible = this.gameMode === 'tribute' && !this.replayActive;
      this.friendRig.root.visible = friendVisible;
      if (friendVisible) {
        const showFriendOutside = !this.isPlaying || this.tributePhase === 'idle';
        this.friendRig.driver.setMode(showFriendOutside ? 'outside' : 'inside');
        this.friendRig.driver.updateIdle(
          this.animTime + 1.1,
          this.friendSteerAngle,
          this.friendHeadYaw,
          this.friendHeadPitch,
        );
      }
    }
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
  }

  public setAtmosphere(mode: AtmosphereMode): void {
    this.applyAtmosphereAndWeather(mode, this.weather);
  }

  public setWeather(mode: WeatherMode): void {
    if (mode === this.weather) return;
    this.applyAtmosphereAndWeather(this.atmosphere, mode);
    const spec = WEATHER_SPECS[mode];
    this.triggerEvent(
      `CUACA: ${spec.label.toUpperCase()} · CENGKAMAN ${Math.round(spec.gripMultiplier * 100)}%`,
      mode === 'fog' ? 'amber' : 'cyan',
    );
  }

  public setMuted(muted: boolean): void {
    this.audio.setMuted(muted);
  }

  public unlockAudio(): void {
    this.audio.unlock();
  }

  public forceResize(): void {
    this.handleResize();
  }

  public setTouchInputs(inputs: Partial<ControlInputs>): void {
    this.touchInputs = { ...this.touchInputs, ...inputs };
    if (
      this.carSpec.hasClutch &&
      (inputs.clutch || (inputs.clutchAnalog !== undefined && inputs.clutchAnalog > 0.05))
    ) {
      this.lastClutchHeldAtMs = performance.now();
    }
    if (
      inputs.throttle ||
      (inputs.throttleAnalog !== undefined && inputs.throttleAnalog > 0.03) ||
      inputs.brake ||
      inputs.handbrake ||
      inputs.clutch ||
      (inputs.clutchAnalog !== undefined && inputs.clutchAnalog > 0.05) ||
      (inputs.steerAnalog !== undefined && Math.abs(inputs.steerAnalog) > 0.02)
    ) {
      this.audio.unlock();
    }
  }

  private getRequestedThrottleLevel(): number {
    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) {
      return 1;
    }
    if (this.touchInputs.throttleAnalog !== undefined) {
      return THREE.MathUtils.clamp(this.touchInputs.throttleAnalog, 0, 1);
    }
    return this.touchInputs.throttle ? 1 : 0;
  }

  private getRequestedClutchLevel(): number {
    if (!this.carSpec.hasClutch) return 0;
    if (this.keysDown.has('KeyQ') || this.keysDown.has('KeyK')) {
      return 1;
    }
    if (this.touchInputs.clutchAnalog !== undefined) {
      return THREE.MathUtils.clamp(this.touchInputs.clutchAnalog, 0, 1);
    }
    return this.touchInputs.clutch ? 1 : 0;
  }

  private isClutchHeldNow(): boolean {
    return this.getRequestedClutchLevel() > 0.06;
  }

  private isClutchPrimedForIgnition(): boolean {
    if (!this.carSpec.hasClutch) return false;
    if (this.isClutchHeldNow()) return true;
    return this.lastClutchHeldAtMs > 0 && performance.now() - this.lastClutchHeldAtMs <= 2500;
  }

  private isBrokenDown(): boolean {
    return (
      this.engineHealth <= 0 ||
      this.fuelLevel <= 0 ||
      this.gearboxHealth <= 0 ||
      (this.carSpec.transmission === 'manual' && this.clutchHealth <= 0)
    );
  }

  private canRepairNow(): boolean {
    return (
      this.engineHealth < 98 ||
      this.gearboxHealth < 98 ||
      (this.carSpec.transmission === 'manual' && this.clutchHealth < 98) ||
      this.tyreHealth < 98 ||
      this.brakeHealth < 98 ||
      this.fuelLevel < 95
    );
  }

  public repairAndRefuelCar(): void {
    if (this.replayActive || this.photoModeActive) return;
    this.engineHealth = 100;
    this.gearboxHealth = 100;
    this.clutchHealth = 100;
    this.tyreHealth = 100;
    this.brakeHealth = 100;
    this.fuelLevel = 100;
    this.brakeTemp = 0;
    this.clutchTemp = 0;
    this.gearGrindTimer = 0;
    this.engineStalled = false;
    this.carRig.brakeDiscMaterial.emissiveIntensity = 0;
    this.audio.unlock();
    this.audio.playGearShift(false);
    this.triggerEvent('KERETA DIBAIKI & TANGKI MINYAK PENUH (100%)!', 'cyan');
    this.hudEmitTimer = 1;
  }

  public shiftManualGear(gear: ManualGear): void {
    if (this.replayActive || this.photoModeActive) return;
    if (this.carSpec.transmission !== 'manual') return;
    if (gear === this.manualGear) return;

    this.audio.unlock();

    if (!this.engineRunning) {
      this.manualGear = gear;
      this.shiftDelayTimer = 0.04;
      this.gearGrindTimer = 0;
      this.audio.playGearShift(true);
      this.triggerEvent(`ENJIN MATI · GEAR BEBAS: ${gear}`, 'cyan');
      this.hudEmitTimer = 1;
      return;
    }

    const clutchIn = this.getRequestedClutchLevel() >= 0.35;

    if (!clutchIn) {
      this.audio.playIgnitionFail();
      this.triggerEvent('TAHAN KLAC (≥35%) DAHULU BARU BOLEH TUKAR GEAR!', 'amber');
      this.hudEmitTimer = 1;
      return;
    }

    _vFwd.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const vForward = this.vel.x * _vFwd.x + this.vel.z * _vFwd.z;

    // Free gear shifting ("bebas tukar gear"): while holding clutch, any gear R/N/1-6 can be selected freely.
    // Upshift skip (small -> big gear) damages gearbox when engine/car is moving; downshift skip keeps gearbox safe.
    if (gear !== 'N' && gear !== 'R') {
      const prevNum =
        this.manualGear >= '1' && this.manualGear <= '6'
          ? parseInt(this.manualGear, 10)
          : null;
      const gNum = parseInt(gear, 10);
      const gearRatio = this.carSpec.gearRatios[gNum - 1];
      const topRatio = this.carSpec.gearRatios[5];
      const gearTopSpeed = this.carSpec.maxSpeed * (topRatio / gearRatio);
      const safeDownshiftLimitKmh = Math.round(gearTopSpeed * 3.6);
      const predictedRpmNorm = Math.max(0, vForward) / Math.max(4, gearTopSpeed);

      if (prevNum !== null && gNum < prevNum && predictedRpmNorm > 1.05) {
        this.triggerEvent(
          `GEAR ${gear} · PERLAHANKAN KERETA (<${safeDownshiftLimitKmh} KM/J) · GEARBOX SELAMAT`,
          'amber',
        );
      } else if (
        prevNum !== null &&
        gNum > prevNum &&
        ((prevNum <= 2 && gNum >= 5) || gNum - prevNum >= 3)
      ) {
        const damage = prevNum <= 2 && gNum >= 5 ? 22 : 16;
        this.gearboxHealth = Math.max(0, this.gearboxHealth - damage);
        this.gearGrindTimer = 0.62;
        this.cameraShakeImpact = Math.max(this.cameraShakeImpact, 0.38);
        this.audio.playGearGrind();
        this.triggerEvent(
          `LANGKAU GEAR ${this.manualGear}→${gear}! GEARBOX ROSAK (${Math.round(this.gearboxHealth)}%)`,
          'red',
        );
        this.manualGear = gear;
        this.shiftDelayTimer = 0.25;
        this.hudEmitTimer = 1;
        return;
      }
    }

    this.manualGear = gear;
    this.shiftDelayTimer = 0.08;
    this.audio.playGearShift(clutchIn);
    this.hudEmitTimer = 1;
  }

  public shiftManualStep(delta: 1 | -1): void {
    if (this.replayActive || this.photoModeActive) return;
    if (this.carSpec.transmission === 'automatic') {
      const autoOrder: AutoGearMode[] = ['P', 'R', 'N', 'D'];
      const curIdx = autoOrder.indexOf(this.autoMode);
      const nextIdx = THREE.MathUtils.clamp(curIdx + delta, 0, autoOrder.length - 1);
      this.setAutoMode(autoOrder[nextIdx]);
      return;
    }
    const order: ManualGear[] = ['R', 'N', '1', '2', '3', '4', '5', '6'];
    const curIdx = order.indexOf(this.manualGear);
    const nextIdx = THREE.MathUtils.clamp(curIdx + delta, 0, order.length - 1);
    this.shiftManualGear(order[nextIdx]);
  }

  public setAutoMode(mode: AutoGearMode): void {
    if (this.replayActive || this.photoModeActive) return;
    if (this.carSpec.transmission !== 'automatic') return;
    if (mode === this.autoMode) return;

    this.audio.unlock();
    _vFwd.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const vForward = this.vel.x * _vFwd.x + this.vel.z * _vFwd.z;
    const speedKmh = this.vel.length() * 3.6;

    if (mode === 'P' && speedKmh > 6) {
      this.audio.playGearGrind();
      this.triggerEvent('PERLAHANKAN KERETA (<6 KM/J) UNTUK MASUK P', 'amber');
      this.hudEmitTimer = 1;
      return;
    }
    if (mode === 'R' && vForward > 2.5) {
      this.audio.playGearGrind();
      this.triggerEvent('BERHENTI DAHULU UNTUK TUKAR KE R', 'red');
      this.hudEmitTimer = 1;
      return;
    }
    if (mode === 'D' && vForward < -2.5) {
      this.audio.playGearGrind();
      this.triggerEvent('BERHENTI DAHULU UNTUK TUKAR KE D', 'red');
      this.hudEmitTimer = 1;
      return;
    }

    this.autoMode = mode;
    if (mode === 'D') {
      this.effectiveAutoGear = Math.max(1, this.effectiveAutoGear);
    }
    this.shiftDelayTimer = 0.08;
    this.audio.playGearShift(false);
    this.triggerEvent(
      mode === 'P'
        ? 'TRANSMISI: P (PARKING)'
        : mode === 'R'
          ? 'TRANSMISI: R (REVERSE)'
          : mode === 'N'
            ? 'TRANSMISI: N (NEUTRAL)'
            : 'TRANSMISI: D (DRIVE)',
      'cyan',
    );
    this.hudEmitTimer = 1;
  }

  public turnIgnition(): boolean {
    if (this.replayActive || this.photoModeActive) {
      return false;
    }
    this.audio.unlock();

    if (this.engineRunning) {
      const speedKmh = this.vel.length() * 3.6;
      if (speedKmh < 4) {
        this.engineRunning = false;
        this.engineStalled = false;
        this.lowRpmWarning = false;
        this.lowRpmStallTimer = 0;
        this.clutchFreeRevRpm = 0;
        this.parkedRevRpm = 0;
        this.actualRpm = 0;
        this.exhaustFlameTimer = 0;
        this.audio.playEngineStall();
        this.triggerEvent('ENJIN DIMATIKAN · TEKAN KUNCI UNTUK HIDUPKAN', 'amber');
        this.hudEmitTimer = 1;
        return false;
      }
      this.triggerEvent('PERLAHANKAN KERETA (<4 KM/J) UNTUK MATIKAN ENJIN', 'amber');
      this.hudEmitTimer = 1;
      return true;
    }

    if (this.engineHealth <= 0 || this.fuelLevel <= 0) {
      this.audio.playIgnitionFail();
      this.triggerEvent(
        this.fuelLevel <= 0
          ? 'MINYAK HABIS! TEKAN BAIKI & ISI MINYAK'
          : 'ENJIN ROSAK TERUK! TEKAN BAIKI KERETA',
        'red',
      );
      this.hudEmitTimer = 1;
      return false;
    }

    const isCountingDown =
      this.isPlaying && this.gameMode === 'race' && this.racePhase === 'countdown';
    const clutchHeldNow =
      this.getRequestedClutchLevel() >= 0.25 || this.clutchLevel >= 0.25;
    const isCrankingInGear =
      this.carSpec.transmission === 'manual' &&
      this.isPlaying &&
      !this.isParked &&
      !isCountingDown &&
      this.manualGear !== 'N' &&
      !clutchHeldNow;

    this.engineRunning = true;
    this.engineStalled = false;
    this.lastClutchHeldAtMs = 0;
    this.lowRpmStallTimer = 0;
    this.lowRpmWarning = isCrankingInGear;
    this.wasCruisingInGear = isCrankingInGear;
    this.clutchLaunchPrimed = isCrankingInGear;
    this.clutchBiteZonePeak = 0;
    this.postIgnitionGraceTimer = isCrankingInGear ? 0 : 1.25;
    this.crankInGearTimer = isCrankingInGear ? 0.65 : 0;
    this.clutchLaunchTimer = isCrankingInGear ? 0.35 : 0;
    this.fastBrakeNoClutchTimer = 0;
    this.brakeOnlyStalledFast = false;
    this.clutchDescentTimer = 0;
    this.clutchDescendedFromHigh = false;
    this.clutchGasImbalanceTimer = 0;
    this.biteZoneHadGas = false;
    this.clutchFreeRevRpm = 0.44;
    this.actualRpm = this.carSpec.idleRpm * 1.45;
    this.exhaustFlameTimer = 0.14;

    if (isCrankingInGear) {
      _vFwd.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      _vRight.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      const curFwd = this.vel.x * _vFwd.x + this.vel.z * _vFwd.z;
      const curLat = this.vel.x * _vRight.x + this.vel.z * _vRight.z;
      let targetFwd = curFwd;
      if (this.manualGear === 'R') {
        targetFwd = Math.min(curFwd, -4.2);
        this.bodyPitch = 0.05;
      } else {
        const gNum = Math.min(6, Math.max(1, parseInt(this.manualGear, 10) || 1));
        const crankPulse = 5.2 - (gNum - 1) * 0.35;
        targetFwd = Math.max(curFwd, crankPulse);
        this.bodyPitch = -0.055;
      }
      this.vel.x = _vFwd.x * targetFwd + _vRight.x * curLat;
      this.vel.z = _vFwd.z * targetFwd + _vRight.z * curLat;
      this.cameraShakeImpact = Math.max(this.cameraShakeImpact, 0.24);
    }

    this.audio.setEngineActive(!document.hidden && !this.photoModeActive && !this.replayActive);
    this.audio.playStarterStart();
    this.triggerEvent(
      isCrankingInGear
        ? `START DALAM GEAR ${this.manualGear}! SEGERA TEKAN GAS (RES) ATAU MATI!`
        : this.carSpec.transmission === 'manual'
          ? `ENJIN HIDUP! TAHAN KLAC + GEAR (${this.manualGear === 'N' ? '1' : this.manualGear}), GAS & LEPAS KLAC PELAN²`
          : 'ENJIN HIDUP! TUKAR GEAR KE D UNTUK MEMANDU',
      isCrankingInGear ? 'amber' : 'cyan',
    );
    this.hudEmitTimer = 1;
    return true;
  }

  private stallEngine(reasonText: string): void {
    if (!this.engineRunning) return;
    this.engineRunning = false;
    this.engineStalled = true;
    this.lowRpmStallTimer = 0;
    this.lowRpmWarning = false;
    this.wasCruisingInGear = false;
    this.clutchLaunchPrimed = false;
    this.crankInGearTimer = 0;
    this.clutchBiteZonePeak = 0;
    this.clutchHopTimer = 0;
    this.clutchRevCharge = 0;
    this.clutchKickTimer = 0;
    this.clutchLaunchTimer = 0;
    this.gearShiftBoostTimer = 0;
    this.shiftBogTimer = 0;
    this.fastBrakeNoClutchTimer = 0;
    this.clutchGasImbalanceTimer = 0;
    this.biteZoneHadGas = false;
    this.drivetrainTorque = 0;
    this.clutchFreeRevRpm = 0;
    this.parkedRevRpm = 0;
    this.actualRpm = 0;
    this.exhaustFlameTimer = 0;
    this.cameraShakeImpact = Math.max(this.cameraShakeImpact, 0.24);
    this.audio.playEngineStall();
    this.triggerEvent(reasonText, 'red');
    this.hudEmitTimer = 1;
  }

  public enterPhotoMode(): void {
    if (this.photoModeActive) return;
    this.photoModeActive = true;
    this.cameraShakeIntensity = 0;
    this.cameraShakeImpact = 0;
    this.clearAllInputs();
    this.orbitPointers.clear();

    const dx = this.camera.position.x - this.pos.x;
    const dz = this.camera.position.z - this.pos.z;
    const dy = this.camera.position.y - (this.pos.y + 0.95);
    const horiz = Math.hypot(dx, dz) || 0.01;
    const dist = THREE.MathUtils.clamp(Math.hypot(dx, dy, dz), 3.2, 15.0);

    this.photoOrbitYaw = this.photoTargetYaw = Math.atan2(dx, dz);
    this.photoOrbitPitch = this.photoTargetPitch = THREE.MathUtils.clamp(
      Math.atan2(dy, horiz),
      -0.05,
      1.15,
    );
    this.photoOrbitDist = this.photoTargetDist = dist;
    this.photoZoomFov = Math.round(THREE.MathUtils.clamp(this.camera.fov, 26, 82));
    this.photoExposure = 1.1;
    this.photoRollDeg = 0;
    this.photoFilter = 'none';

    this.audio.setEngineActive(false);
    this.audio.update(0.16, false, 0, this.weather);
    this.hudEmitTimer = 1;
  }

  public exitPhotoMode(): void {
    if (!this.photoModeActive) return;
    this.photoModeActive = false;
    this.orbitPointers.clear();
    this.renderer.toneMappingExposure = 1.1;
    this.camera.up.set(0, 1, 0);
    this.clock.getDelta();
    this.audio.setEngineActive(
      !document.hidden && (this.isPlaying || (this.replayActive && !this.replayPaused)),
    );
    this.hudEmitTimer = 1;
  }

  public updatePhotoSettings(
    patch: Partial<Omit<PhotoModeState, 'active'>>,
  ): void {
    if (typeof patch.zoomFov === 'number') {
      this.photoZoomFov = THREE.MathUtils.clamp(patch.zoomFov, 26, 82);
    }
    if (typeof patch.distance === 'number') {
      const clamped = THREE.MathUtils.clamp(patch.distance, 3.2, 15.0);
      this.photoTargetDist = clamped;
    }
    if (typeof patch.exposure === 'number') {
      this.photoExposure = THREE.MathUtils.clamp(patch.exposure, 0.45, 2.1);
      if (this.photoModeActive) {
        this.renderer.toneMappingExposure = this.photoExposure;
      }
    }
    if (typeof patch.rollDeg === 'number') {
      this.photoRollDeg = THREE.MathUtils.clamp(patch.rollDeg, -20, 20);
    }
    if (patch.filter) {
      this.photoFilter = patch.filter;
    }
    this.hudEmitTimer = 1;
  }

  public resetPhotoCamera(): void {
    this.photoZoomFov = 58;
    this.photoTargetDist = 6.8;
    this.photoTargetPitch = 0.25;
    this.photoTargetYaw = this.yaw - 0.55;
    this.photoExposure = 1.1;
    this.photoRollDeg = 0;
    this.photoFilter = 'none';
    if (this.photoModeActive) {
      this.renderer.toneMappingExposure = 1.1;
    }
    this.hudEmitTimer = 1;
  }

  public capturePhotoDataUrl(): string | null {
    const srcCanvas = this.renderer.domElement;
    this.renderer.render(this.scene, this.camera);

    const outCanvas = document.createElement('canvas');
    outCanvas.width = srcCanvas.width;
    outCanvas.height = srcCanvas.height;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return null;

    const filterSpec =
      PHOTO_FILTERS.find((f) => f.id === this.photoFilter) ?? PHOTO_FILTERS[0];
    if (filterSpec.cssFilter !== 'none' && 'filter' in ctx) {
      ctx.filter = filterSpec.cssFilter;
    }
    ctx.drawImage(srcCanvas, 0, 0, outCanvas.width, outCanvas.height);

    this.triggerEvent('FOTO DISIMPAN!', 'cyan');
    return outCanvas.toDataURL('image/png');
  }

  public toggleParkBrake(): void {
    if (this.replayActive || this.photoModeActive) return;
    const speedKmh = this.vel.length() * 3.6;
    if (this.isParked) {
      this.isParked = false;
      this.orbitPointers.clear();
      this.triggerEvent('HANDBRAKE PARK DILEPASKAN', 'cyan');
    } else if (speedKmh <= 6.5) {
      this.isParked = true;
      this.vel.set(0, 0, 0);
      this.angularVel = 0;
      const dx = this.camera.position.x - this.pos.x;
      const dz = this.camera.position.z - this.pos.z;
      const dy = this.camera.position.y - (this.pos.y + 0.95);
      const horiz = Math.hypot(dx, dz) || 0.01;
      const dist = THREE.MathUtils.clamp(Math.hypot(dx, dy, dz), 3.6, 13.5);
      this.parkOrbitYaw = this.parkOrbitTargetYaw = Math.atan2(dx, dz);
      this.parkOrbitPitch = this.parkOrbitTargetPitch = THREE.MathUtils.clamp(
        Math.atan2(dy, horiz),
        0.04,
        1.05,
      );
      this.parkOrbitDist = this.parkOrbitTargetDist = dist;
      this.triggerEvent('PARK AKTIF · SERET SKRIN GERAK KAMERA', 'amber');
    } else {
      this.triggerEvent('BERHENTI DAHULU UNTUK PARK', 'red');
    }
  }

  public startReplay(source: ReplayClipSource = 'best'): boolean {
    let clip: ReplayClip | null = null;
    if (source === 'best') {
      clip = this.replayRecorder.getBestClip();
      if (!clip) {
        clip = this.replayRecorder.getRecentClip(
          this.carSpec.id,
          this.carSpec.name,
          this.atmosphere,
          this.mapId,
        );
        if (clip) source = 'recent';
      }
    } else {
      clip = this.replayRecorder.getRecentClip(
        this.carSpec.id,
        this.carSpec.name,
        this.atmosphere,
        this.mapId,
      );
    }

    if (!clip || clip.frames.length < 10) {
      this.triggerEvent('TIADA RAKAMAN DRIFT LAGI', 'amber');
      return false;
    }

    if (!this.replayActive) {
      this.savedLiveState = {
        pos: this.pos.clone(),
        vel: this.vel.clone(),
        yaw: this.yaw,
        steerAngle: this.steerAngle,
        wheelSpin: this.wheelSpin,
        bodyRoll: this.bodyRoll,
        bodyPitch: this.bodyPitch,
        isParked: this.isParked,
        carSpec: this.carSpec,
        atmosphere: this.atmosphere,
        mapId: this.mapId,
        isPlaying: this.isPlaying,
      };
    }

    this.clearAllInputs();
    this.replayClip = clip;
    this.replayClipSource = source;
    this.replayActive = true;
    this.replayPaused = false;
    this.replayTime = 0;
    this.replayAutoCutIndex = -1;
    this.replaySmokeAccum = 0;
    this.effects.clearSkids();
    this.effects.clearSmoke();

    if (clip.mapId !== this.mapId) {
      this.swapTrackMap(clip.mapId);
    }
    if (clip.carId !== this.carSpec.id) {
      const targetSpec = JAPANESE_CARS.find((c) => c.id === clip.carId);
      if (targetSpec) this.applyCarSpec(targetSpec);
    }
    if (clip.atmosphere !== this.atmosphere) {
      this.applyAtmosphere(clip.atmosphere);
    }

    const first = clip.frames[0];
    this.replayPrevPosX = first.posX;
    this.replayPrevPosZ = first.posZ;
    this.updateTracksideAnchor(0);
    this.audio.setBackgrounded(document.hidden);
    this.audio.setEngineActive(!document.hidden && !this.photoModeActive);
    this.audio.unlock();
    return true;
  }

  public stopReplay(): void {
    if (this.videoExportActive && this.videoExportCancelFn) {
      this.videoExportCancelFn();
    }
    if (!this.replayActive) return;
    this.replayActive = false;
    this.replayPaused = false;
    this.replayClip = null;
    this.effects.clearSkids();
    this.effects.clearSmoke();

    if (this.savedLiveState) {
      const s = this.savedLiveState;
      this.savedLiveState = null;

      if (s.mapId !== this.mapId) {
        this.swapTrackMap(s.mapId);
      }
      if (s.carSpec.id !== this.carSpec.id) {
        this.applyCarSpec(s.carSpec);
      }
      if (s.atmosphere !== this.atmosphere) {
        this.applyAtmosphere(s.atmosphere);
      }
      this.pos.copy(s.pos);
      this.vel.copy(s.vel);
      this.yaw = s.yaw;
      this.steerAngle = s.steerAngle;
      this.wheelSpin = s.wheelSpin;
      this.bodyRoll = s.bodyRoll;
      this.bodyPitch = s.bodyPitch;
      this.isParked = s.isParked;
      this.isPlaying = s.isPlaying;

      const closest = this.track.getClosestSample(this.pos);
      this.updateCarGroundOrientation(
        closest.surfaceY,
        closest.slopeGradX,
        closest.slopeGradZ,
        0.016,
        true,
      );
      this.carRig.exhaustFlame.visible = false;
      this.carRig.chassisGroup.rotation.set(this.bodyPitch, 0, this.bodyRoll);

      _vFwd.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      this.camPos.copy(this.pos).addScaledVector(_vFwd, -7.0).setY(this.pos.y + 2.65);
      this.camLook.copy(this.pos).addScaledVector(_vFwd, 4.5).setY(this.pos.y + 0.95);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      this.camera.fov = this.getResponsiveFov(62);
      this.camera.updateProjectionMatrix();
    }
    this.audio.setEngineActive(
      !document.hidden && this.isPlaying && !this.photoModeActive,
    );
  }

  public setReplayPaused(paused: boolean): void {
    if (this.replayActive && !this.videoExportActive) {
      this.replayPaused = paused;
      this.audio.setEngineActive(!paused && !document.hidden && !this.photoModeActive);
      if (paused) this.audio.update(0.16, false, 0, this.weather);
    }
  }

  public setReplaySpeed(speed: 0.5 | 1 | 1.5): void {
    if (!this.videoExportActive) {
      this.replaySpeed = speed;
    }
  }

  public seekReplay(timeSec: number): void {
    if (!this.replayActive || !this.replayClip || this.videoExportActive) return;
    this.replayTime = THREE.MathUtils.clamp(timeSec, 0, this.replayClip.duration);
    this.replayAutoCutIndex = -1;
    this.replaySmokeAccum = 0;
    this.effects.clearSkids();
    this.effects.clearSmoke();
    this.updateTracksideAnchor(this.replayTime);
  }

  public setReplayCameraMode(mode: ReplayCameraMode): void {
    this.replayCameraMode = mode;
    if (mode === 'trackside' && this.replayActive) {
      this.updateTracksideAnchor(this.replayTime);
    }
  }

  private captureReplayThumbnailDataUrl(): string {
    const srcCanvas = this.renderer.domElement;
    this.renderer.render(this.scene, this.camera);
    const maxW = 640;
    const scale = srcCanvas.width > maxW ? maxW / srcCanvas.width : 1;
    const outCanvas = document.createElement('canvas');
    outCanvas.width = Math.max(1, Math.round(srcCanvas.width * scale));
    outCanvas.height = Math.max(1, Math.round(srcCanvas.height * scale));
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return '';
    ctx.drawImage(srcCanvas, 0, 0, outCanvas.width, outCanvas.height);
    return outCanvas.toDataURL('image/jpeg', 0.86);
  }

  public captureReplaySnapshot(): {
    clip: ReplayClip;
    thumbnailDataUrl: string;
    mapName: string;
    clipSource: ReplayClipSource;
    weather: WeatherMode;
    carSkinId: CarSkinId;
    playerSkinId: PlayerSkinId;
    equippedLivery: LiveryId;
  } | null {
    let source: ReplayClipSource = this.replayActive ? this.replayClipSource : 'best';
    let clip: ReplayClip | null = this.replayActive ? this.replayClip : null;

    if (!clip) {
      clip = this.replayRecorder.getBestClip();
      if (!clip) {
        clip = this.replayRecorder.getRecentClip(
          this.carSpec.id,
          this.carSpec.name,
          this.atmosphere,
          this.mapId,
        );
        source = 'recent';
      }
    }

    if (!clip || clip.frames.length < 10) {
      this.triggerEvent('TIADA RAKAMAN REPLAY UNTUK DISIMPAN', 'amber');
      return null;
    }

    const clonedClip: ReplayClip = {
      ...clip,
      frames: clip.frames.map((f) => ({ ...f })),
    };
    const mapName =
      TRACK_MAPS.find((m) => m.id === clonedClip.mapId)?.shortLabel ?? 'Touge';
    const thumbnailDataUrl = this.captureReplayThumbnailDataUrl();

    this.triggerEvent('REPLAY DISIMPAN KE ALBUM!', 'cyan');
    return {
      clip: clonedClip,
      thumbnailDataUrl,
      mapName,
      clipSource: source,
      weather: this.weather,
      carSkinId: this.carSkinId,
      playerSkinId: this.playerSkinId,
      equippedLivery: this.dailyManager.state.equippedLivery,
    };
  }

  public playSavedReplay(entry: ReplayAlbumEntry): boolean {
    const clip = entry.clip;
    if (!clip || !Array.isArray(clip.frames) || clip.frames.length < 10) {
      this.triggerEvent('KLIP REPLAY ROSAK ATAU KOSONG', 'red');
      return false;
    }

    if (!this.replayActive) {
      this.savedLiveState = {
        pos: this.pos.clone(),
        vel: this.vel.clone(),
        yaw: this.yaw,
        steerAngle: this.steerAngle,
        wheelSpin: this.wheelSpin,
        bodyRoll: this.bodyRoll,
        bodyPitch: this.bodyPitch,
        isParked: this.isParked,
        carSpec: this.carSpec,
        atmosphere: this.atmosphere,
        mapId: this.mapId,
        isPlaying: this.isPlaying,
      };
    }

    this.clearAllInputs();
    this.replayClip = {
      ...clip,
      frames: clip.frames.map((f) => ({ ...f })),
    };
    this.replayClipSource = 'album';
    this.replayActive = true;
    this.replayPaused = false;
    this.replayTime = 0;
    this.replayAutoCutIndex = -1;
    this.replaySmokeAccum = 0;
    this.effects.clearSkids();
    this.effects.clearSmoke();

    if (clip.mapId !== this.mapId) {
      this.swapTrackMap(clip.mapId);
    }
    if (clip.carId !== this.carSpec.id) {
      const targetSpec = JAPANESE_CARS.find((c) => c.id === clip.carId);
      if (targetSpec) this.applyCarSpec(targetSpec);
    }
    if (clip.atmosphere !== this.atmosphere) {
      this.applyAtmosphere(clip.atmosphere);
    }

    const first = clip.frames[0];
    this.replayPrevPosX = first.posX;
    this.replayPrevPosZ = first.posZ;
    this.updateTracksideAnchor(0);
    this.audio.setBackgrounded(document.hidden);
    this.audio.setEngineActive(!document.hidden && !this.photoModeActive);
    this.audio.unlock();
    this.hudEmitTimer = 1;
    return true;
  }

  public cancelReplayVideoExport(): void {
    if (this.videoExportCancelFn) {
      this.videoExportCancelFn();
    }
  }

  public startReplayVideoExport(
    clipOverride: ReplayClip | null,
    onProgress: (progress: number) => void,
  ): Promise<{ blob: Blob; mimeType: string; ext: string } | null> {
    if (this.videoExportActive) {
      return Promise.resolve(null);
    }

    const canvas = this.renderer.domElement as HTMLCanvasElement & {
      captureStream?: (fps?: number) => MediaStream;
    };
    if (
      typeof MediaRecorder === 'undefined' ||
      typeof canvas.captureStream !== 'function'
    ) {
      return Promise.resolve(null);
    }

    const wasInReplay = this.replayActive;
    const prevSpeed = this.replaySpeed;
    const prevClip = this.replayClip;

    let targetClip: ReplayClip | null = clipOverride;
    if (!targetClip) {
      targetClip = this.replayActive
        ? this.replayClip
        : this.replayRecorder.getBestClip() ??
          this.replayRecorder.getRecentClip(
            this.carSpec.id,
            this.carSpec.name,
            this.atmosphere,
            this.mapId,
          );
    }

    if (!targetClip || targetClip.frames.length < 10) {
      return Promise.resolve(null);
    }

    if (!wasInReplay) {
      const started = this.playSavedReplay({
        id: 'export_temp',
        albumName: 'zer0 Tokyo',
        fileName: 'export.webm',
        thumbnailDataUrl: '',
        createdAt: Date.now(),
        clip: targetClip,
        mapName: 'Touge',
        clipSource: 'album',
      });
      if (!started) return Promise.resolve(null);
    } else if (clipOverride && clipOverride !== prevClip) {
      this.replayClip = {
        ...clipOverride,
        frames: clipOverride.frames.map((f) => ({ ...f })),
      };
    }

    this.replayTime = 0;
    this.replaySpeed = 1;
    this.replayPaused = false;
    this.replayAutoCutIndex = -1;
    this.replaySmokeAccum = 0;
    this.effects.clearSkids();
    this.effects.clearSmoke();
    this.updateTracksideAnchor(0);

    const mimeCandidates = [
      { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
      { mime: 'video/mp4', ext: 'mp4' },
      { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
      { mime: 'video/webm;codecs=vp9', ext: 'webm' },
      { mime: 'video/webm;codecs=vp8', ext: 'webm' },
      { mime: 'video/webm', ext: 'webm' },
    ];
    let chosenMime = '';
    let chosenExt = 'webm';
    for (const candidate of mimeCandidates) {
      if (
        typeof MediaRecorder.isTypeSupported === 'function' &&
        MediaRecorder.isTypeSupported(candidate.mime)
      ) {
        chosenMime = candidate.mime;
        chosenExt = candidate.ext;
        break;
      }
    }

    let videoStream: MediaStream;
    try {
      videoStream = canvas.captureStream(30);
    } catch {
      if (!wasInReplay) this.stopReplay();
      return Promise.resolve(null);
    }

    const audioTrack = this.audio.getAudioStreamTrack();
    const combinedTracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
    if (audioTrack) {
      combinedTracks.push(audioTrack);
    }
    let recordStream = new MediaStream(combinedTracks);

    let recorder: MediaRecorder;
    try {
      recorder = chosenMime
        ? new MediaRecorder(recordStream, {
            mimeType: chosenMime,
            videoBitsPerSecond: 4_500_000,
          })
        : new MediaRecorder(recordStream);
    } catch {
      // Retry video-only stream without audio/codec constraints
      recordStream = videoStream;
      try {
        recorder = new MediaRecorder(recordStream);
        chosenMime = recorder.mimeType || 'video/webm';
        chosenExt = chosenMime.includes('mp4') ? 'mp4' : 'webm';
      } catch {
        for (const t of videoStream.getTracks()) t.stop();
        if (!wasInReplay) this.stopReplay();
        return Promise.resolve(null);
      }
    }

    const effectiveMime = recorder.mimeType || chosenMime || 'video/webm';
    const effectiveExt = effectiveMime.includes('mp4') ? 'mp4' : chosenExt;

    return new Promise((resolve) => {
      const chunks: BlobPart[] = [];
      let settled = false;
      let cancelled = false;

      const cleanup = () => {
        this.videoExportActive = false;
        this.videoExportOnProgress = null;
        this.videoExportFinishFn = null;
        this.videoExportCancelFn = null;
        for (const t of videoStream.getTracks()) {
          t.stop();
        }
        if (!wasInReplay) {
          this.stopReplay();
        } else {
          this.replaySpeed = prevSpeed;
          this.replayPaused = false;
          this.replayTime = 0;
        }
      };

      this.videoExportActive = true;
      this.videoExportOnProgress = onProgress;

      this.videoExportFinishFn = () => {
        if (settled) return;
        onProgress(1);
        try {
          if (recorder.state !== 'inactive') {
            recorder.stop();
          }
        } catch {
          settled = true;
          cleanup();
          resolve(null);
        }
      };

      this.videoExportCancelFn = () => {
        if (settled) return;
        cancelled = true;
        settled = true;
        try {
          if (recorder.state !== 'inactive') {
            recorder.stop();
          }
        } catch {
          // ignore
        }
        cleanup();
        resolve(null);
      };

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };

      recorder.onerror = () => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(null);
      };

      recorder.onstop = () => {
        if (settled) return;
        settled = true;
        cleanup();
        if (cancelled || chunks.length === 0) {
          resolve(null);
          return;
        }
        const blob = new Blob(chunks, { type: effectiveMime });
        resolve({ blob, mimeType: effectiveMime, ext: effectiveExt });
      };

      try {
        recorder.start(250);
        onProgress(0);
      } catch {
        if (!settled) {
          settled = true;
          cleanup();
          resolve(null);
        }
      }
    });
  }

  public resetCarToTrack(): void {
    if (this.replayActive) this.stopReplay();
    const closest = this.track.getClosestSample(this.pos);
    const s = closest.sample;
    this.pos.set(s.point.x, closest.surfaceY, s.point.z);
    this.vel.set(0, 0, 0);
    this.yaw = Math.atan2(s.flatTangent.x, s.flatTangent.z);
    this.angularVel = 0;
    this.steerAngle = 0;
    this.bodyRoll = 0;
    this.bodyPitch = 0;
    this.isParked = false;
    this.cameraShakeIntensity = 0;
    this.cameraShakeImpact = 0;
    this.exhaustFlameTimer = 0;
    this.activeDriftPoints = 0;
    this.comboMultiplier = 1;
    this.carRig.exhaustFlame.visible = false;
    this.carRig.chassisGroup.rotation.set(0, 0, 0);
    this.effects.endAllTireStreams();
    this.prevSampleIdx = closest.index;
    this.prevBranchIdx = closest.branchIndex;
    this.prevOnRightBranch = closest.onRightBranch;
    this.updateCarGroundOrientation(
      closest.surfaceY,
      closest.slopeGradX,
      closest.slopeGradZ,
      0.016,
      true,
    );
    this.triggerEvent('KERETA RESET', 'cyan');
  }

  private resetBotToGrid(): void {
    const startIdx = this.track.startIndex;
    const start = this.track.samples[startIdx];
    const gridOffset =
      this.mapId === 'practice' || this.mapId === 'highway' ? 3.2 : 2.35;
    this.botPos.set(
      start.point.x + start.right.x * gridOffset,
      start.point.y,
      start.point.z + start.right.z * gridOffset,
    );
    this.botYaw = Math.atan2(start.flatTangent.x, start.flatTangent.z);
    this.botSpeed = 0;
    this.botSteerAngle = 0;
    this.botWheelSpin = 0;
    this.botBodyRoll = 0;
    this.botBodyPitch = 0;
    this.botDriftSlip = 0;
    this.botSampleIdx = startIdx;
    this.botPrevSampleIdx = startIdx;
    this.botLap = 1;
    this.botReachedMid = false;
    this.botFinished = false;
    this.botFinishTime = null;
    this.botRaceProgress = 0;
    this.botSmokeAccum = 0;

    if (this.botRig) {
      this.botRig.exhaustFlame.visible = false;
      this.botRig.chassisGroup.rotation.set(0, 0, 0);
      this.updateBotGroundOrientation(
        start.point.y,
        start.slopeGradX,
        start.slopeGradZ,
        0.016,
        true,
      );
      this.botRig.root.visible = this.gameMode === 'race' && !this.replayActive;
    }
  }

  private updateBotGroundOrientation(
    surfaceY: number,
    slopeGradX: number,
    slopeGradZ: number,
    dt: number,
    instant = false,
  ): void {
    if (!this.botRig) return;
    this.botPos.y = surfaceY;
    _botFwd.set(Math.sin(this.botYaw), 0, Math.cos(this.botYaw));
    _botRight.set(Math.cos(this.botYaw), 0, -Math.sin(this.botYaw));
    const slopeFwd = _botFwd.x * slopeGradX + _botFwd.z * slopeGradZ;
    const slopeLeft = _botRight.x * slopeGradX + _botRight.z * slopeGradZ;
    const targetSlopePitch = -Math.atan(slopeFwd);
    const targetSlopeRoll = Math.atan(slopeLeft);
    if (instant) {
      this.botSlopePitch = targetSlopePitch;
      this.botSlopeRoll = targetSlopeRoll;
    } else {
      this.botSlopePitch = THREE.MathUtils.damp(this.botSlopePitch, targetSlopePitch, 18, dt);
      this.botSlopeRoll = THREE.MathUtils.damp(this.botSlopeRoll, targetSlopeRoll, 18, dt);
    }
    this.botRig.root.position.copy(this.botPos);
    this.botRig.root.rotation.order = 'YXZ';
    this.botRig.root.rotation.set(this.botSlopePitch, this.botYaw, this.botSlopeRoll);
  }

  private resetFriendToStart(): void {
    const startIdx = this.track.startIndex;
    const start = this.track.samples[startIdx];
    const rightLaneOffset = 2.85;
    this.friendPos.set(
      start.point.x + start.right.x * rightLaneOffset,
      start.point.y,
      start.point.z + start.right.z * rightLaneOffset,
    );
    this.friendYaw = Math.atan2(start.flatTangent.x, start.flatTangent.z);
    this.friendSpeed = 0;
    this.friendSteerAngle = 0;
    this.friendWheelSpin = 0;
    this.friendBodyRoll = 0;
    this.friendBodyPitch = 0;
    this.friendSmokeAccum = 0;
    this.playerHeadYaw = 0;
    this.playerHeadPitch = 0;
    this.friendHeadYaw = 0;
    this.friendHeadPitch = 0;

    if (this.friendRig) {
      this.friendRig.exhaustFlame.visible = false;
      this.friendRig.chassisGroup.rotation.set(0, 0, 0);
      this.updateFriendGroundOrientation(
        start.point.y,
        start.slopeGradX,
        start.slopeGradZ,
        0.016,
        true,
      );
      this.friendRig.root.visible = this.gameMode === 'tribute' && !this.replayActive;
    }
  }

  private updateFriendGroundOrientation(
    surfaceY: number,
    slopeGradX: number,
    slopeGradZ: number,
    dt: number,
    instant = false,
  ): void {
    if (!this.friendRig) return;
    this.friendPos.y = surfaceY;
    _friendFwd.set(Math.sin(this.friendYaw), 0, Math.cos(this.friendYaw));
    _friendRight.set(Math.cos(this.friendYaw), 0, -Math.sin(this.friendYaw));
    const slopeFwd = _friendFwd.x * slopeGradX + _friendFwd.z * slopeGradZ;
    const slopeLeft = _friendRight.x * slopeGradX + _friendRight.z * slopeGradZ;
    const targetSlopePitch = -Math.atan(slopeFwd);
    const targetSlopeRoll = Math.atan(slopeLeft);
    if (instant) {
      this.friendSlopePitch = targetSlopePitch;
      this.friendSlopeRoll = targetSlopeRoll;
    } else {
      this.friendSlopePitch = THREE.MathUtils.damp(this.friendSlopePitch, targetSlopePitch, 18, dt);
      this.friendSlopeRoll = THREE.MathUtils.damp(this.friendSlopeRoll, targetSlopeRoll, 18, dt);
    }
    this.friendRig.root.position.copy(this.friendPos);
    this.friendRig.root.rotation.order = 'YXZ';
    this.friendRig.root.rotation.set(this.friendSlopePitch, this.friendYaw, this.friendSlopeRoll);
  }

  public resetCarToStart(): void {
    if (this.replayActive) this.stopReplay();
    const startIdx = this.track.startIndex;
    const start = this.track.samples[startIdx];
    const gridOffset =
      this.mapId === 'practice' || this.mapId === 'highway' ? 3.2 : 2.35;
    const laneOffset =
      this.gameMode === 'race'
        ? -gridOffset
        : this.gameMode === 'tribute'
          ? -2.85
          : 0;
    this.pos.set(
      start.point.x + start.right.x * laneOffset,
      start.point.y,
      start.point.z + start.right.z * laneOffset,
    );
    this.vel.set(0, 0, 0);
    this.yaw = Math.atan2(start.flatTangent.x, start.flatTangent.z);
    this.angularVel = 0;
    this.steerAngle = 0;
    this.bodyRoll = 0;
    this.bodyPitch = 0;
    this.isParked = false;
    this.clutchPressed = false;
    this.clutchLevel = 0;
    this.prevClutchLevel = 0;
    this.clutchDropRate = 0;
    this.clutchLaunchPrimed = false;
    this.clutchBiteZonePeak = 0;
    this.clutchHopTimer = 0;
    this.standstillGasWarnCooldown = 0;
    this.clutchRevCharge = 0;
    this.clutchKickTimer = 0;
    this.clutchLaunchTimer = 0;
    this.clutchFreeRevRpm = 0.2;
    this.manualGear = this.carSpec.transmission === 'manual' ? '1' : 'N';
    this.autoMode = this.carSpec.transmission === 'automatic' ? 'P' : 'N';
    this.effectiveAutoGear = 1;
    this.brakeTemp = 0;
    this.clutchTemp = 0;
    this.gearGrindTimer = 0;
    this.revLimiterTimer = 0;
    this.shiftDelayTimer = 0;
    this.autoShiftCooldown = 0;
    this.lowRpmStallTimer = 0;
    this.lowRpmWarning = false;
    this.wasCruisingInGear = false;
    this.clutchHeldDuration = 0;
    this.postIgnitionGraceTimer = 0;
    this.crankInGearTimer = 0;
    this.gearShiftBoostTimer = 0;
    this.shiftBogTimer = 0;
    this.lastShiftGearNum = 1;
    this.fastBrakeNoClutchTimer = 0;
    this.brakeOnlyStalledFast = false;
    this.clutchDescentTimer = 0;
    this.clutchDescendedFromHigh = false;
    this.clutchGasImbalanceTimer = 0;
    this.biteZoneHadGas = false;
    this.drivetrainTorque = 0;
    this.carRig.chassisGroup.position.y = 0;
    if (!this.isPlaying) {
      this.engineRunning = false;
      this.engineStalled = false;
      this.actualRpm = 0;
    } else if (this.gameMode === 'race' || this.gameMode === 'tribute') {
      this.engineRunning = true;
      this.engineStalled = false;
      if (this.carSpec.transmission === 'automatic') {
        this.autoMode = 'D';
      }
    }
    this.cameraShakeIntensity = 0;
    this.cameraShakeImpact = 0;
    this.exhaustFlameTimer = 0;
    this.activeDriftPoints = 0;
    this.comboMultiplier = 1;
    if (this.sessionScore > 0 || this.totalScore > 0) {
      this.totalScore = 0;
      this.beginFreshCareerSession();
    }
    this.currentLapTime = 0;
    this.reachedMidSector = false;
    this.summitReachedThisRun = false;
    this.prevSampleIdx = startIdx;
    this.prevBranchIdx = startIdx;
    this.prevOnRightBranch = false;

    this.racePhase = 'idle';
    this.raceCountdownTimer = 0;
    this.raceGoTimer = 0;
    this.raceLastBeep = 4;
    this.raceElapsedTime = 0;
    this.playerRaceLap = 1;
    this.playerRaceProgress = 0;
    this.playerRaceFinished = false;
    this.playerFinishTime = null;
    this.raceWinner = null;

    this.tributePhase = this.gameMode === 'tribute' ? (this.isPlaying ? 'oneway' : 'idle') : 'idle';
    this.tributeBeat = 'slowing';
    this.tributeCinematicTime = 0;

    this.smokeEmitAccum = 0;
    this.effects.clearSkids();
    this.effects.clearSmoke();

    this.carRig.exhaustFlame.visible = false;
    this.carRig.chassisGroup.rotation.set(0, 0, 0);
    this.updateCarGroundOrientation(
      start.point.y,
      start.slopeGradX,
      start.slopeGradZ,
      0.016,
      true,
    );
    this.resetBotToGrid();
    this.resetFriendToStart();

    this.previewOrbitAngle = this.yaw - 0.55;
    this.syncDriverState();

    _vFwd.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    _vRight.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    this.camPos.set(
      this.pos.x + Math.sin(this.previewOrbitAngle) * 6.4,
      this.pos.y + 2.1,
      this.pos.z + Math.cos(this.previewOrbitAngle) * 6.4,
    );
    this.camLook.set(
      this.pos.x - _vRight.x * 0.45,
      this.pos.y + 0.92,
      this.pos.z - _vRight.z * 0.45,
    );
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  private applyAtmosphere(mode: AtmosphereMode): void {
    this.applyAtmosphereAndWeather(mode, this.weather);
  }

  private applyAtmosphereAndWeather(mode: AtmosphereMode, weather: WeatherMode): void {
    this.atmosphere = mode;
    this.weather = weather;
    this.track.setSkyMode(mode);

    const isNight = mode === 'night';
    let bgHex = isNight ? 0x0a1729 : 0x301d34;
    let fogDensity = isNight ? 0.002 : 0.0018;
    let groundHex = isNight ? 0x11242b : 0x1d3126;
    let roadHex = 0xffffff;
    let keyIntensity = isNight ? 1.55 : 2.1;
    let fillIntensity = isNight ? 0.95 : 1.0;
    let headlightSpot = isNight ? 9.5 : 3.6;
    let headlightMatIntensity = isNight ? 2.6 : 1.4;
    let fujiSnowEmissive = isNight ? 0.36 : 0.18;

    if (weather === 'rain') {
      bgHex = isNight ? 0x0b1828 : 0x262033;
      fogDensity = 0.0092;
      groundHex = isNight ? 0x0d1c24 : 0x182622;
      roadHex = 0x6c7a8e; // wet dark asphalt sheen
      keyIntensity *= 0.78;
      headlightSpot = isNight ? 12.5 : 5.8;
      headlightMatIntensity = isNight ? 3.2 : 2.0;
    } else if (weather === 'fog') {
      bgHex = isNight ? 0x162436 : 0x45394f;
      fogDensity = 0.022;
      groundHex = isNight ? 0x12222b : 0x23302b;
      roadHex = 0xc8d4e3;
      keyIntensity *= 0.72;
      fillIntensity *= 0.95;
      headlightSpot = isNight ? 13.5 : 6.4;
      headlightMatIntensity = isNight ? 3.4 : 2.2;
    } else if (weather === 'snow') {
      bgHex = isNight ? 0x1b2c40 : 0x4c4861;
      fogDensity = 0.0108;
      groundHex = isNight ? 0x5c768a : 0x9fb2c2; // frost & light snow cover
      roadHex = 0xdbeafe; // icy frosty sheen
      keyIntensity *= 0.92;
      fillIntensity *= 1.15;
      fujiSnowEmissive = 0.45;
      headlightSpot = isNight ? 11.5 : 4.8;
      headlightMatIntensity = isNight ? 3.0 : 1.8;
    }

    const bg = new THREE.Color(bgHex);
    this.scene.background = bg;
    this.scene.fog = new THREE.FogExp2(bgHex, fogDensity);

    if (isNight) {
      this.keyLight.color.setHex(0xdbeafe);
      this.fillLight.color.setHex(0x38bdf8);
      this.fillLight.groundColor.setHex(0x0f1f30);
      this.rimLight.color.setHex(0xf59e0b);
      this.rimLight.intensity = 0.85;
      this.track.lampMaterial.emissiveIntensity = weather === 'clear' ? 3.0 : 3.6;
    } else {
      this.keyLight.color.setHex(0xffb480);
      this.fillLight.color.setHex(0xf9a8d4);
      this.fillLight.groundColor.setHex(0x1d2b25);
      this.rimLight.color.setHex(0xfde047);
      this.rimLight.intensity = 0.8;
      this.track.lampMaterial.emissiveIntensity = weather === 'clear' ? 1.4 : 2.4;
    }

    this.keyLight.intensity = keyIntensity;
    this.fillLight.intensity = fillIntensity;
    const finalGroundHex =
      this.mapId === 'city' && weather !== 'snow'
        ? isNight
          ? 0x0f172a
          : 0x1e2433
        : (this.mapId === 'f1' || this.mapId === 'practice' || this.mapId === 'highway') &&
            weather !== 'snow'
          ? isNight
            ? 0x0f241b
            : 0x1a3829
          : groundHex;
    this.track.groundMaterial.color.setHex(finalGroundHex);
    this.track.roadMaterial.color.setHex(roadHex);
    if (weather === 'rain') {
      this.track.roadMaterial.roughness = 0.24;
      this.track.roadMaterial.metalness = 0.28;
      this.track.roadMaterial.envMapIntensity = 1.65;
    } else if (weather === 'snow') {
      this.track.roadMaterial.roughness = 0.38;
      this.track.roadMaterial.metalness = 0.14;
      this.track.roadMaterial.envMapIntensity = 1.1;
    } else if (weather === 'fog') {
      this.track.roadMaterial.roughness = 0.58;
      this.track.roadMaterial.metalness = 0.12;
      this.track.roadMaterial.envMapIntensity = 0.85;
    } else {
      this.track.roadMaterial.roughness = 0.86;
      this.track.roadMaterial.metalness = 0.08;
      this.track.roadMaterial.envMapIntensity = 0.6;
    }
    this.track.fujiSnowMaterial.emissiveIntensity = fujiSnowEmissive;
    this.carHeadlight.intensity = headlightSpot;
    this.carRig.headlightMaterial.emissiveIntensity = headlightMatIntensity;
    if (this.botRig) this.botRig.headlightMaterial.emissiveIntensity = headlightMatIntensity;
    if (this.friendRig) this.friendRig.headlightMaterial.emissiveIntensity = headlightMatIntensity;
    this.traffic?.setAtmosphere(mode);

    this.effects.setAtmosphere(mode);
    this.effects.setWeather(weather);
    this.weatherEffects.setWeather(weather, mode, this.getEffectiveQuality());
  }

  private getCarMassFactor(): number {
    const rawKg = parseFloat(this.carSpec.weightLabel.replace(/[^0-9.]/g, ''));
    const kg = Number.isFinite(rawKg) && rawKg > 500 ? rawKg : 1250;
    return THREE.MathUtils.clamp(kg / 1250, 0.78, 1.35);
  }

  private triggerEvent(text: string, tone: 'amber' | 'cyan' | 'red'): void {
    this.lastEventText = text;
    this.lastEventTone = tone;
    this.eventBannerTimer = 2.2;
  }

  private readInputs(): ControlInputs {
    const throttleAnalog = this.getRequestedThrottleLevel();
    return {
      throttle: throttleAnalog > 0.03,
      throttleAnalog,
      brake:
        this.keysDown.has('KeyS') ||
        this.keysDown.has('ArrowDown') ||
        this.touchInputs.brake,
      left:
        this.keysDown.has('KeyA') ||
        this.keysDown.has('ArrowLeft') ||
        this.touchInputs.left,
      right:
        this.keysDown.has('KeyD') ||
        this.keysDown.has('ArrowRight') ||
        this.touchInputs.right,
      handbrake:
        this.keysDown.has('Space') ||
        this.keysDown.has('ShiftLeft') ||
        this.keysDown.has('ShiftRight') ||
        this.touchInputs.handbrake,
      clutch: this.isClutchHeldNow(),
      clutchAnalog: this.getRequestedClutchLevel(),
      steerAnalog: this.touchInputs.steerAnalog,
    };
  }

  private stepPhysics(dt: number): {
    speedKmh: number;
    rpmRatio: number;
    gear: string;
    slipAngleDeg: number;
    isDrifting: boolean;
    progressNorm: number;
  } {
    const inputs = this.isPlaying
      ? this.readInputs()
      : {
          throttle: false,
          throttleAnalog: 0,
          brake: false,
          left: false,
          right: false,
          handbrake: false,
          clutch: false,
          clutchAnalog: 0,
          steerAnalog: 0,
        };

    if (this.raceGoTimer > 0) {
      this.raceGoTimer = Math.max(0, this.raceGoTimer - dt);
    }

    const isCountingDown =
      this.isPlaying && this.gameMode === 'race' && this.racePhase === 'countdown';
    if (isCountingDown) {
      this.raceCountdownTimer = Math.max(0, this.raceCountdownTimer - dt);
      const countInt = Math.ceil(this.raceCountdownTimer);
      if (countInt >= 1 && countInt < this.raceLastBeep) {
        this.raceLastBeep = countInt;
        this.audio.playRaceTone(false);
      }
      if (this.raceCountdownTimer <= 0) {
        this.racePhase = 'racing';
        this.raceGoTimer = 0.9;
        this.audio.playRaceTone(true);
        const tier = this.getActiveBotTier();
        this.triggerEvent(`MULA!! VS ${tier.name.toUpperCase()}`, 'cyan');
      }
    }

    if (this.isPlaying) {
      this.currentLapTime += dt;
      if (this.gameMode === 'race' && this.racePhase === 'racing') {
        this.raceElapsedTime += dt;
      }
    }

    // Forward & local left (+X) unit vectors
    _vFwd.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    _vRight.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); // local +X (left)

    let vForward = this.vel.x * _vFwd.x + this.vel.z * _vFwd.z;
    let vLateral = this.vel.x * _vRight.x + this.vel.z * _vRight.z;

    let speed = Math.hypot(vForward, vLateral);
    let speedKmh = speed * 3.6;

    // Realistic speed-progressive steering with independent Left / Right sensitivity + Analog Wheel
    const digitalSteer = (inputs.left ? 1 : 0) - (inputs.right ? 1 : 0);
    const analogSteer = inputs.steerAnalog ?? 0;
    const rawSteerDir =
      Math.abs(digitalSteer) > 0.01
        ? digitalSteer
        : THREE.MathUtils.clamp(analogSteer, -1, 1);
    const activeSensitivity =
      rawSteerDir > 0.02
        ? this.settings.steerSensitivityLeft
        : rawSteerDir < -0.02
          ? this.settings.steerSensitivityRight
          : 1.0;

    // Responsive speed-progressive steering with independent Left / Right sensitivity + Analog Wheel
    const baseMaxLock = 0.62;
    const highSpeedReduction = THREE.MathUtils.clamp(speed / 68, 0, 0.16);
    const maxSteerAngle = baseMaxLock * (1 - highSpeedReduction);

    const targetSteerAngle = THREE.MathUtils.clamp(
      rawSteerDir * maxSteerAngle * activeSensitivity,
      -0.76,
      0.76,
    );
    const isAnalogInput = Math.abs(digitalSteer) <= 0.01 && Math.abs(analogSteer) > 0.01;
    const steerResponseLambda =
      rawSteerDir === 0
        ? 18
        : (isAnalogInput ? 16.5 : 13.5) * Math.max(0.75, activeSensitivity);

    this.steerAngle = THREE.MathUtils.damp(
      this.steerAngle,
      targetSteerAngle,
      steerResponseLambda,
      dt,
    );

    // Weather grip & surface traction modifiers
    const wSpec = WEATHER_SPECS[this.weather];
    const isManual = this.carSpec.transmission === 'manual';
    const brokenDown = this.isBrokenDown();

    // Manual Variable Clutch, Progressive Bite Zone, Sudden Drop Jump/Stall & Gear Shift logic
    const clutchSens = THREE.MathUtils.clamp(this.settings.clutchSensitivity ?? 1.0, 0.4, 2.0);
    this.clutchKickTimer = Math.max(0, this.clutchKickTimer - dt);
    this.clutchLaunchTimer = Math.max(0, this.clutchLaunchTimer - dt);
    this.postIgnitionGraceTimer = Math.max(0, this.postIgnitionGraceTimer - dt);
    this.gearShiftBoostTimer = Math.max(0, this.gearShiftBoostTimer - dt);
    this.shiftBogTimer = Math.max(0, this.shiftBogTimer - dt);
    this.clutchHopTimer = Math.max(0, this.clutchHopTimer - dt);
    this.standstillGasWarnCooldown = Math.max(0, this.standstillGasWarnCooldown - dt);
    this.gearGrindTimer = Math.max(0, this.gearGrindTimer - dt);
    this.revLimiterTimer = Math.max(0, this.revLimiterTimer - dt);
    this.shiftDelayTimer = Math.max(0, this.shiftDelayTimer - dt);
    this.autoShiftCooldown = Math.max(0, this.autoShiftCooldown - dt);

    const isKeyClutch =
      Boolean(this.carSpec.hasClutch) &&
      (this.keysDown.has('KeyQ') || this.keysDown.has('KeyK')) &&
      this.isPlaying &&
      !this.isParked;

    const requestedClutch =
      this.carSpec.hasClutch && !this.isParked
        ? this.isPlaying
          ? (inputs.clutchAnalog ?? (inputs.clutch ? 1 : 0))
          : this.getRequestedClutchLevel()
        : 0;

    const prevLevel = this.clutchLevel;
    const clutchDampLambda =
      requestedClutch <= 0.005
        ? 44 * Math.max(0.9, clutchSens)
        : isKeyClutch
          ? 12.5 * clutchSens
          : this.touchInputs.clutchAnalog !== undefined
            ? 24 * Math.max(0.85, clutchSens)
            : 12.5 * clutchSens;

    this.clutchLevel = THREE.MathUtils.damp(
      this.clutchLevel,
      requestedClutch,
      clutchDampLambda,
      dt,
    );
    if (requestedClutch <= 0.005 && this.clutchLevel < 0.03) {
      this.clutchLevel = 0;
    }

    if (this.clutchLevel >= 0.24) {
      this.clutchDescendedFromHigh = true;
      this.clutchDescentTimer = 0;
    } else if (this.clutchDescendedFromHigh && this.clutchLevel > 0.08) {
      this.clutchDescentTimer += dt;
    }

    const instDropRate = dt > 0.0001 ? Math.max(0, (prevLevel - this.clutchLevel) / dt) : 0;
    this.clutchDropRate = Math.max(
      instDropRate,
      THREE.MathUtils.damp(this.clutchDropRate, instDropRate, 10, dt),
    );

    const clutchFullyDisengaged = Boolean(
      this.carSpec.hasClutch && this.clutchLevel >= 0.72 && !this.isParked,
    );
    const clutchHeld = Boolean(
      this.carSpec.hasClutch && this.clutchLevel > 0.06 && !this.isParked,
    );
    const biteCoupling = !this.carSpec.hasClutch
      ? 1.0
      : this.clutchLevel >= 0.72
        ? 0.0
        : this.clutchLevel <= 0.08
          ? 1.0
          : THREE.MathUtils.clamp((0.72 - this.clutchLevel) / 0.64, 0, 1);

    const throttleAmt = THREE.MathUtils.clamp(
      inputs.throttleAnalog ?? (inputs.throttle ? 1 : 0),
      0,
      1,
    );
    this.clutchPressed = this.isClutchHeldNow();
    if (this.isClutchHeldNow()) {
      this.lastClutchHeldAtMs = performance.now();
    }
    this.throttlePressed = throttleAmt > 0.03;
    this.throttlePressure = THREE.MathUtils.damp(
      this.throttlePressure,
      throttleAmt,
      throttleAmt > 0.02 ? 24 : 18,
      dt,
    );
    if (throttleAmt <= 0.005 && this.throttlePressure < 0.015) {
      this.throttlePressure = 0;
    }
    this.clutchPressure = this.clutchLevel;

    // Reset standstill takeoff priming whenever the car stops with clutch down at 0%
    if (speedKmh < 1.8 && !inputs.throttle && this.clutchLevel <= 0.06 && this.clutchBiteZonePeak <= 0.08) {
      this.wasCruisingInGear = false;
      this.clutchLaunchPrimed = false;
    }

    // Automatic transmission 6-speed adaptive shifting in D mode
    if (!isManual && this.autoMode === 'D' && this.engineRunning && !this.isParked && !isCountingDown && this.isPlaying) {
      if (this.autoShiftCooldown <= 0) {
        const g = THREE.MathUtils.clamp(this.effectiveAutoGear, 1, 6);
        const topRatio = this.carSpec.gearRatios[5];
        const curTopSpeed = this.carSpec.maxSpeed * (topRatio / this.carSpec.gearRatios[g - 1]);
        const rpmNorm = Math.max(0, vForward) / Math.max(4, curTopSpeed);
        const upshiftThresh = inputs.throttle ? 0.9 : 0.72;
        if (g < 6 && rpmNorm > upshiftThresh && vForward > 3) {
          this.effectiveAutoGear = g + 1;
          this.autoShiftCooldown = 0.28;
          this.shiftDelayTimer = 0.08;
          this.audio.playGearShift(false);
        } else if (g > 1) {
          const prevTopSpeed = this.carSpec.maxSpeed * (topRatio / this.carSpec.gearRatios[g - 2]);
          const prevRpmNorm = Math.max(0, vForward) / Math.max(4, prevTopSpeed);
          const downshiftThresh = inputs.throttle ? 0.76 : 0.6;
          if (vForward < 1.2) {
            this.effectiveAutoGear = 1;
            this.autoShiftCooldown = 0.22;
          } else if (prevRpmNorm < downshiftThresh) {
            this.effectiveAutoGear = g - 1;
            this.autoShiftCooldown = 0.26;
            this.shiftDelayTimer = 0.07;
            this.audio.playGearShift(false);
          }
        }
      }
    } else if (!isManual && this.autoMode !== 'D') {
      this.effectiveAutoGear = 1;
    }

    // Damaged Manual Gearbox (<35%) can pop out of gear under hard load
    if (
      isManual &&
      this.engineRunning &&
      this.isPlaying &&
      this.gearboxHealth < 35 &&
      this.manualGear !== 'N' &&
      this.manualGear !== 'R' &&
      inputs.throttle &&
      !clutchHeld &&
      Math.random() < dt * ((35 - this.gearboxHealth) / 35) * 0.45
    ) {
      this.manualGear = 'N';
      this.gearGrindTimer = 0.48;
      this.audio.playGearGrind();
      this.triggerEvent('GEAR TERLEPAS KE N · GEARBOX ROSAK!', 'red');
    }

    const isNeutralGear = isManual
      ? this.manualGear === 'N'
      : this.autoMode === 'P' || this.autoMode === 'N';
    const isReverseGear = isManual ? this.manualGear === 'R' : this.autoMode === 'R';
    const activeGearNum = isManual
      ? this.manualGear >= '1' && this.manualGear <= '6'
        ? parseInt(this.manualGear, 10)
        : 1
      : this.effectiveAutoGear;
    const isAutoParkLocked = !isManual && this.autoMode === 'P';

    if (isManual && this.engineRunning && !clutchHeld && this.isPlaying) {
      this.lastShiftGearNum = activeGearNum;
    }

    // Track partial/full clutch lift and evaluate release behavior (Manual cars only, active in gear)
    if (this.carSpec.hasClutch && this.clutchLevel >= 0.14 && !this.isParked) {
      this.clutchLaunchPrimed = true;
      this.clutchBiteZonePeak = Math.max(this.clutchBiteZonePeak, this.clutchLevel);
      this.clutchHeldDuration += dt;
      if (this.engineRunning) {
        this.clutchRevCharge = THREE.MathUtils.clamp(
          this.clutchRevCharge +
            (inputs.throttle
              ? dt * (0.9 + 1.45 * throttleAmt) * Math.max(0.75, clutchSens)
              : -dt * 1.2),
          0,
          1,
        );
      } else {
        this.clutchRevCharge = 0;
      }
      this.lowRpmStallTimer = 0;
      this.lowRpmWarning = false;
    } else if (
      this.carSpec.hasClutch &&
      this.clutchLevel <= 0.08 &&
      this.clutchBiteZonePeak >= 0.14 &&
      !this.isParked
    ) {
      // Clutch was raised and just released down to 0%
      const wasControlledSlowSlide =
        this.clutchDescendedFromHigh && this.clutchDescentTimer >= 0.14 && prevLevel <= 0.14;
      if (this.engineRunning && this.isPlaying && !isNeutralGear && !isCountingDown) {
        const suddenThreshold = 2.05 / Math.sqrt(clutchSens);
        const isSuddenDrop = !wasControlledSlowSlide && this.clutchDropRate >= suddenThreshold;
        const slowRestGrace =
          !isSuddenDrop &&
          this.postIgnitionGraceTimer > 0 &&
          speedKmh < 3.5 &&
          !inputs.brake &&
          !inputs.throttle;

        if (!inputs.throttle && isSuddenDrop) {
          // Sudden clutch drop without gas (whether braking or not, at any speed) -> immediate stall!
          this.brakeOnlyStalledFast = false;
          this.stallEngine('ENJIN MATI · KLAC LEPAS MENGEJUT TANPA GAS!');
        } else if (!slowRestGrace) {
          if (speedKmh > 20 && Math.abs(rawSteerDir) > 0.14 && inputs.throttle && this.clutchRevCharge >= 0.22) {
            // High-speed drift Clutch Kick
            this.clutchKickTimer = 0.44;
            this.angularVel += Math.sign(rawSteerDir) * (1.7 + this.clutchRevCharge * 1.35);
            this.exhaustFlameTimer = 0.2;
            this.triggerEvent('CLUTCH KICK!!', 'cyan');
          } else if (!inputs.throttle) {
            if (speedKmh < 24 || inputs.brake) {
              this.stallEngine('ENJIN MATI · TEKAN GAS BILA LEPAS KLAC!');
            }
          } else if (speedKmh < 30) {
            if (isSuddenDrop && this.clutchBiteZonePeak >= 0.2) {
              if (
                this.clutchRevCharge < 0.12 ||
                (!isReverseGear && activeGearNum >= 4 && speedKmh < 8 && this.clutchRevCharge < 0.28)
              ) {
                // Sudden clutch drop with insufficient gas/rev balance -> stalls!
                this.brakeOnlyStalledFast = false;
                this.stallEngine('ENJIN MATI · KLAC & GAS TIDAK SEIMBANG!');
              } else {
                // Sudden clutch release WITH revved GAS -> gentle hop forward (or reverse in R), not too far!
                const jumpDir = isReverseGear ? -1 : 1;
                const jumpImpulse =
                  jumpDir * (1.75 + this.clutchBiteZonePeak * 1.25) * THREE.MathUtils.clamp(clutchSens, 0.85, 1.15);
                vForward += jumpImpulse;
                this.clutchHealth = Math.max(0, this.clutchHealth - 1.2);
                this.clutchHopTimer = this.clutchHopDuration;
                this.bodyPitch = isReverseGear ? 0.055 : -0.055;
                this.cameraShakeImpact = Math.max(this.cameraShakeImpact, 0.28);
                this.exhaustFlameTimer = 0.14;
                this.clutchLaunchTimer = 0.12;
                this.wasCruisingInGear = true;
                this.clutchLaunchPrimed = true;
                this.audio.playIgnitionFail();
                this.triggerEvent('KLAC LEPAS MENGEJUT · KERETA MELOMPAT!', 'amber');
              }
            } else {
              // Released clutch slowly WITH GAS in ANY gear (R or 1-6) -> smooth takeoff!
              this.wasCruisingInGear = true;
              this.clutchLaunchPrimed = true;
              this.clutchLaunchTimer = 0.25;
              if (speedKmh < 20) {
                this.triggerEvent('KLAC LANCAR · MULA BERGERAK!', 'cyan');
              }
            }
          } else if (this.clutchHeldDuration >= 0.08) {
            this.gearShiftBoostTimer = 0.55;
            this.shiftBogTimer = 0;
            this.lastShiftGearNum = activeGearNum;
            this.triggerEvent(`GEAR ${this.manualGear} · KLAC LANCAR`, 'cyan');
          }
        }
      }
      this.clutchBiteZonePeak = 0;
      this.clutchRevCharge = 0;
      this.clutchHeldDuration = 0;
      this.clutchDescendedFromHigh = false;
      this.clutchDescentTimer = 0;
    } else if (this.clutchLevel <= 0.08) {
      this.clutchRevCharge = Math.max(0, this.clutchRevCharge - dt * 2.5);
      this.clutchHeldDuration = 0;
      this.clutchDescendedFromHigh = false;
      this.clutchDescentTimer = 0;
    }

    // Also allow gradual driving while holding partial clutch in the Bite Zone with GAS
    if (
      this.carSpec.hasClutch &&
      this.engineRunning &&
      this.isPlaying &&
      !isNeutralGear &&
      inputs.throttle &&
      this.clutchLevel >= 0.08 &&
      this.clutchLevel < 0.72 &&
      speedKmh >= 4.5
    ) {
      this.wasCruisingInGear = true;
    }

    this.prevClutchLevel = this.clutchLevel;

    // Track clutch-gas balance in bite zone
    if (
      this.carSpec.hasClutch &&
      !isNeutralGear &&
      this.clutchLevel >= 0.12 &&
      this.clutchLevel <= 0.68 &&
      inputs.throttle
    ) {
      this.biteZoneHadGas = true;
    } else if (!this.carSpec.hasClutch || isNeutralGear || speedKmh >= 24) {
      this.biteZoneHadGas = false;
    }

    // Braking, Low-RPM & Clutch-Gas Imbalance Engine Stall rules (Manual in gear):
    // - Fast (>= 26 km/h): may press brake first, then clutch, then brake again safely.
    //   If ONLY brake is pressed continuously without clutch -> engine stalls & car decelerates gradually.
    // - Slow (< 26 km/h): MUST press clutch first before brake.
    //   If ONLY brake is pressed without clutch -> engine stalls immediately & car stops straight away.
    // - Clutch vs Acceleration imbalance at low speed (engaging clutch without gas, dropping gas in bite zone,
    //   or flooring gas at standstill with clutch at 0%) -> engine stalls!
    const FAST_BRAKE_THRESHOLD_KMH = 26;
    const clutchProtectingBrake =
      clutchHeld || inputs.clutch || (inputs.clutchAnalog ?? 0) >= 0.16;

    if (clutchProtectingBrake) {
      this.fastBrakeNoClutchTimer = 0;
      this.brakeOnlyStalledFast = false;
    } else if (!inputs.brake) {
      this.fastBrakeNoClutchTimer = Math.max(0, this.fastBrakeNoClutchTimer - dt * 2.5);
      if (speedKmh < 4) {
        this.brakeOnlyStalledFast = false;
      }
    }

    const needsStandstillClutch =
      Boolean(this.carSpec.hasClutch) &&
      !isNeutralGear &&
      speedKmh < 5.0 &&
      !this.wasCruisingInGear &&
      !this.clutchLaunchPrimed &&
      this.clutchLevel < 0.12;

    if (
      this.carSpec.hasClutch &&
      !isNeutralGear &&
      this.engineRunning &&
      this.isPlaying &&
      !this.isParked &&
      !isCountingDown
    ) {
      if (speedKmh >= FAST_BRAKE_THRESHOLD_KMH && !clutchProtectingBrake) {
        this.wasCruisingInGear = true;
      }

      if (this.crankInGearTimer > 0) {
        if (throttleAmt >= 0.05 || clutchHeld || isNeutralGear) {
          this.crankInGearTimer = 0;
          this.lowRpmWarning = false;
        } else if (inputs.brake && !clutchProtectingBrake) {
          this.crankInGearTimer = 0;
          vForward *= 0.2;
          this.stallEngine('ENJIN MATI LAGI · TEKAN BREK TANPA KLAC!');
        } else {
          this.crankInGearTimer = Math.max(0, this.crankInGearTimer - dt);
          this.lowRpmWarning = true;
          if (this.crankInGearTimer <= 0) {
            vForward *= 0.22;
            this.stallEngine('ENJIN MATI LAGI · TIDAK TEKAN GAS SELEPAS START DALAM GEAR!');
          }
        }
      } else if (inputs.brake && !clutchProtectingBrake && Math.abs(vForward) > 0.35) {
        if (speedKmh < FAST_BRAKE_THRESHOLD_KMH) {
          // Slow speed + brake ONLY (did not press clutch first) -> immediate stall + immediate stop!
          this.brakeOnlyStalledFast = false;
          this.stallEngine('ENJIN MATI · TEKAN KLAC DAHULU SEBELUM BREK!');
        } else {
          // Fast speed + brake first -> brief window to press clutch; if only brake held -> stall & slow decel
          this.fastBrakeNoClutchTimer += dt;
          this.lowRpmWarning = this.fastBrakeNoClutchTimer > 0.2;
          if (this.fastBrakeNoClutchTimer >= 0.6) {
            this.brakeOnlyStalledFast = true;
            this.stallEngine('ENJIN MATI · HANYA TEKAN BREK TANPA KLAC!');
          }
        }
      } else if (needsStandstillClutch && inputs.throttle) {
        // Flooring gas at standstill with clutch untouched at 0% -> clutch & gas unbalanced -> stall!
        this.clutchGasImbalanceTimer += dt;
        this.lowRpmWarning = true;
        if (this.clutchGasImbalanceTimer >= 0.34) {
          this.brakeOnlyStalledFast = false;
          this.stallEngine('ENJIN MATI · KLAC & GAS TIDAK SEIMBANG!');
        }
      } else if (
        !needsStandstillClutch &&
        speedKmh < 22 &&
        this.clutchLevel < 0.56 &&
        !inputs.throttle &&
        (this.biteZoneHadGas ||
          this.clutchLevel < 0.42 ||
          this.postIgnitionGraceTimer <= 0) &&
        !(this.postIgnitionGraceTimer > 0 && this.clutchLevel >= 0.38 && !inputs.brake)
      ) {
        // Clutch engaging at low speed without balanced acceleration -> stalls!
        const rate = this.biteZoneHadGas ? 2.4 : 1.35 + (1 - this.clutchLevel) * 1.1;
        this.clutchGasImbalanceTimer += dt * rate;
        this.lowRpmWarning = this.clutchGasImbalanceTimer > 0.08;
        if (this.clutchGasImbalanceTimer >= 0.36) {
          this.brakeOnlyStalledFast = false;
          this.stallEngine('ENJIN MATI · KLAC & GAS TIDAK SEIMBANG!');
        }
      } else if (this.clutchLevel <= 0.08 && this.postIgnitionGraceTimer <= 0) {
        this.clutchGasImbalanceTimer = Math.max(0, this.clutchGasImbalanceTimer - dt * 2.5);
        const luggingInGear = this.wasCruisingInGear && speedKmh < 10 && !inputs.throttle;
        const handbrakeDragInGear =
          this.wasCruisingInGear && inputs.handbrake && speedKmh < 11 && !inputs.throttle;

        if (luggingInGear || handbrakeDragInGear) {
          this.lowRpmStallTimer += dt;
          this.lowRpmWarning = this.lowRpmStallTimer > 0.08;
          if (this.lowRpmStallTimer >= 0.42) {
            this.brakeOnlyStalledFast = false;
            this.stallEngine('ENJIN MATI · KLAC & GAS TIDAK SEIMBANG!');
          }
        } else {
          this.lowRpmStallTimer = Math.max(0, this.lowRpmStallTimer - dt * 2.5);
          if (!inputs.brake) {
            this.lowRpmWarning = false;
          }
        }
      } else {
        this.clutchGasImbalanceTimer = Math.max(0, this.clutchGasImbalanceTimer - dt * 3);
        this.lowRpmStallTimer = 0;
        this.lowRpmWarning = false;
      }
    } else {
      this.crankInGearTimer = 0;
      this.clutchGasImbalanceTimer = 0;
      this.lowRpmStallTimer = 0;
      this.lowRpmWarning = false;
    }

    // Component health & thermal modifiers
    const engineHealthFactor = 0.42 + 0.58 * (this.engineHealth / 100);
    const clutchHealthFactor = isManual ? 0.45 + 0.55 * (this.clutchHealth / 100) : 1.0;
    const brakeHealthFactor = 0.45 + 0.55 * (this.brakeHealth / 100);
    const brakeFadeFactor =
      this.brakeTemp > 0.75 ? Math.max(0.45, 1 - (this.brakeTemp - 0.75) * 1.45) : 1.0;
    const tyreHealthFactor = 0.52 + 0.48 * (this.tyreHealth / 100);
    const effectiveBrakeMult = wSpec.brakeMultiplier * brakeHealthFactor * brakeFadeFactor;

    // Momentum Inertia + Gear Strength & Gear Speed Logic
    const massFactor = this.getCarMassFactor();
    const gearRatioIdx = THREE.MathUtils.clamp(activeGearNum - 1, 0, 5);
    const gearRatio = this.carSpec.gearRatios[gearRatioIdx];
    const topGearRatio = this.carSpec.gearRatios[5];
    const gearTopSpeed = this.carSpec.maxSpeed * (topGearRatio / gearRatio);
    const gearRpmNorm =
      isReverseGear
        ? THREE.MathUtils.clamp(Math.abs(Math.min(0, vForward)) / 15.5, 0, 1.35)
        : THREE.MathUtils.clamp(Math.max(0, vForward) / Math.max(5, gearTopSpeed), 0, 1.35);
    const gearStrength = THREE.MathUtils.clamp(gearRatio / 1.85, 0.5, 1.62);

    // Realistic Gear-Ratio Torque Curve, Gear Strength, Reverse Gear & Inertia
    let rawDriveAccel = 0;
    if (this.engineRunning && !brokenDown && inputs.throttle && !clutchFullyDisengaged && !isNeutralGear) {
      if (needsStandstillClutch) {
        rawDriveAccel = 0;
        if (this.isPlaying && !this.isParked && !isCountingDown && this.standstillGasWarnCooldown <= 0) {
          this.standstillGasWarnCooldown = 1.75;
          this.triggerEvent('NAIKKAN KLAC SEDIKIT (~30%) + GAS, LALU LEPAS PELAN²!', 'amber');
        }
      } else if (isReverseGear) {
        const revSpeedFactor = Math.max(0.15, 1 - Math.abs(Math.min(0, vForward)) / 16.5);
        rawDriveAccel =
          -18.5 *
          throttleAmt *
          revSpeedFactor *
          wSpec.accelMultiplier *
          engineHealthFactor *
          clutchHealthFactor *
          biteCoupling *
          (this.shiftDelayTimer > 0 ? 0.25 : 1.0);
      } else {
        // High gears have softer low-RPM pull and come alive in mid/high powerband; low gears pull hard immediately
        const lowRpmBogFactor =
          activeGearNum >= 4 && gearRpmNorm < 0.22
            ? THREE.MathUtils.lerp(0.46, 0.78, gearRpmNorm / 0.22)
            : 1.0;
        const torqueCurve =
          (0.68 + 0.42 * Math.sin(Math.min(1, gearRpmNorm) * Math.PI * 0.85)) * lowRpmBogFactor;
        const limiterScale =
          gearRpmNorm >= 1.03 ? 0 : gearRpmNorm > 0.95 ? (1.03 - gearRpmNorm) / 0.08 : 1.0;
        const launchMult =
          this.clutchLaunchTimer > 0
            ? 1.32
            : this.gearShiftBoostTimer > 0
              ? 1.14
              : this.shiftBogTimer > 0
                ? 0.72
                : 1.0;
        const shiftCut = this.shiftDelayTimer > 0 ? 0.22 : 1.0;
        rawDriveAccel =
          (this.carSpec.accel / (0.85 + 0.15 * massFactor)) *
          throttleAmt *
          gearStrength *
          torqueCurve *
          limiterScale *
          wSpec.accelMultiplier *
          engineHealthFactor *
          clutchHealthFactor *
          launchMult *
          shiftCut *
          biteCoupling;
      }
    } else if (brokenDown && inputs.throttle && !this.prevThrottle && this.isPlaying) {
      this.audio.playIgnitionFail();
      this.triggerEvent('KERETA ROSAK / MINYAK HABIS! TEKAN BAIKI & ISI MINYAK', 'red');
    } else if (!this.engineRunning && inputs.throttle && !this.prevThrottle && this.isPlaying) {
      this.audio.playIgnitionFail();
      this.triggerEvent('ENJIN MATI! TEKAN KUNCI (E) UNTUK HIDUPKAN', 'red');
    } else if (isManual && this.manualGear === 'N' && inputs.throttle && !this.prevThrottle && this.isPlaying && !this.isParked) {
      this.triggerEvent('GEAR N (NEUTRAL) · TEKAN KLAC + PILIH GEAR 1', 'amber');
    } else if (!isManual && this.autoMode === 'N' && inputs.throttle && !this.prevThrottle && this.isPlaying) {
      this.triggerEvent('GEAR N (NEUTRAL) · PILIH D UNTUK MEMANDU', 'amber');
    }

    // Drivetrain rotational inertia smoothing (snappy full hookup once clutch is released)
    const clutchLockedIn = !clutchHeld && !isNeutralGear && biteCoupling >= 0.92;
    const torqueResponse =
      (rawDriveAccel !== 0 ? (clutchLockedIn ? 18.0 : 12.0) : clutchLockedIn ? 20.0 : 16.5) /
      massFactor;
    this.drivetrainTorque = THREE.MathUtils.damp(
      this.drivetrainTorque,
      rawDriveAccel,
      torqueResponse,
      dt,
    );
    let accelForce = isCountingDown ? 0 : this.drivetrainTorque;

    if (inputs.brake) {
      const slowBrakeOnlyStop =
        isManual &&
        !isNeutralGear &&
        !clutchProtectingBrake &&
        !this.brakeOnlyStalledFast &&
        speedKmh < FAST_BRAKE_THRESHOLD_KMH;
      const fastBrakeOnlyGradual =
        isManual &&
        !isNeutralGear &&
        !clutchProtectingBrake &&
        (this.brakeOnlyStalledFast || (!this.engineRunning && speedKmh >= FAST_BRAKE_THRESHOLD_KMH));

      if (slowBrakeOnlyStop) {
        // Slow speed without clutch -> stops immediately
        if (Math.abs(vForward) < 2.6) {
          vForward = 0;
          accelForce = 0;
        } else {
          accelForce = -Math.sign(vForward) * 55 * effectiveBrakeMult;
        }
      } else if (fastBrakeOnlyGradual) {
        // Fast speed brake-only stall -> decelerates gradually ("nyahpecut perlahan²")
        if (vForward > 0.3) {
          accelForce = -9.5 * effectiveBrakeMult;
        } else if (vForward < -0.3) {
          accelForce = 9.5 * effectiveBrakeMult;
        }
      } else if (isManual && !isNeutralGear && !clutchProtectingBrake && speedKmh >= FAST_BRAKE_THRESHOLD_KMH) {
        // Initial fast brake-first window before clutch is pressed
        if (vForward > 0.45) {
          accelForce = -22 * effectiveBrakeMult;
        } else if (vForward < -0.45) {
          accelForce = 22 * effectiveBrakeMult;
        }
      } else {
        const brakeInertia = 1 / (0.88 + 0.12 * massFactor);
        if (vForward > 0.45) {
          accelForce = -38 * effectiveBrakeMult * brakeInertia;
        } else if (vForward < -0.45) {
          accelForce = 36 * effectiveBrakeMult * brakeInertia;
        }
      }
    }

    if (inputs.handbrake && !this.isParked && !isAutoParkLocked) {
      // Clutch-kick / e-brake initiation: keep momentum if throttle is held, scrub speed if coasting
      const handbrakeDrag = inputs.throttle && this.engineRunning && !isNeutralGear ? 2.2 : 6.4 * effectiveBrakeMult;
      accelForce -= Math.sign(vForward) * handbrakeDrag;
    }

    // Gear speed ceiling & engine-compression overspeed drag (downshifting slows car by gear strength)
    if (!isReverseGear && !isNeutralGear && !clutchFullyDisengaged && vForward > gearTopSpeed * 1.02 && biteCoupling > 0.25) {
      const overspeed = vForward - gearTopSpeed * 1.02;
      accelForce -= Math.min(26, overspeed * 0.65 * gearStrength * biteCoupling) / massFactor;
    }

    vForward += accelForce * dt;
    // Aerodynamic + rolling momentum inertia + gear-strength engine braking
    const aeroDrag = 0.0011 * vForward * Math.abs(vForward) / massFactor;
    vForward -= aeroDrag * dt;
    const engineBraking =
      clutchFullyDisengaged || isNeutralGear || !this.engineRunning
        ? 0.095 / massFactor
        : inputs.throttle && !needsStandstillClutch
          ? 0.14 / massFactor
          : (0.42 + gearStrength * 0.26) / massFactor;
    vForward *= Math.max(0, 1 - engineBraking * dt);
    vForward = THREE.MathUtils.clamp(vForward, -16, this.carSpec.maxSpeed);

    // Drift lateral grip & yaw dynamics (lateral momentum inertia scales with mass & speed)
    const slipAngleRad = speed > 2.5 ? Math.atan2(vLateral, Math.abs(vForward) + 0.5) : 0;
    const slipAngleDeg = Math.abs(THREE.MathUtils.radToDeg(slipAngleRad));
    const isClutchKicking = this.clutchKickTimer > 0 && speed > 4.0;
    const isClutchFullyReleased = !clutchHeld && !isNeutralGear && biteCoupling >= 0.92;
    const isPowerOversteer =
      this.engineRunning &&
      !brokenDown &&
      !isNeutralGear &&
      !isReverseGear &&
      !clutchFullyDisengaged &&
      !isClutchFullyReleased &&
      biteCoupling > 0.35 &&
      speedKmh > 38 &&
      ((throttleAmt >= 0.78 && Math.abs(rawSteerDir) >= 0.72) ||
        (slipAngleDeg >= 16 && throttleAmt >= 0.45 && Math.abs(rawSteerDir) > 0.35));
    const lateralInertiaFactor = 1 / ((0.88 + 0.12 * massFactor) * (1 + THREE.MathUtils.clamp(speedKmh / 240, 0, 0.18)));

    // Full planted grip once clutch is released in gear (unless handbrake or clutch-kick is active)
    let lateralGrip: number;
    if ((inputs.handbrake || isClutchKicking) && speed > 4.0) {
      lateralGrip = this.carSpec.driftGrip * 0.54 * wSpec.gripMultiplier * tyreHealthFactor * lateralInertiaFactor;
    } else if (isClutchFullyReleased) {
      const highAngleTrim = Math.max(0, Math.min(1, (slipAngleDeg - 18) / 26));
      const fullGripBase = Math.max(14.0, this.carSpec.driftGrip * 5.0);
      const fullGripHigh = Math.max(10.0, this.carSpec.driftGrip * 3.6);
      lateralGrip =
        THREE.MathUtils.lerp(fullGripBase, fullGripHigh, highAngleTrim) *
        wSpec.gripMultiplier *
        tyreHealthFactor *
        lateralInertiaFactor;
    } else {
      const baseSlide = Math.min(1, slipAngleDeg / 22);
      const slidingFactor = isPowerOversteer ? Math.max(baseSlide, 0.72) : baseSlide;
      const targetGrip = isPowerOversteer
        ? this.carSpec.driftGrip * 0.88
        : this.carSpec.driftGrip;
      lateralGrip =
        THREE.MathUtils.lerp(7.6, targetGrip, slidingFactor) *
        wSpec.gripMultiplier *
        tyreHealthFactor *
        lateralInertiaFactor *
        (clutchFullyDisengaged || isNeutralGear ? 0.86 : 1.0);
    }

    // Yaw rate: crisp turn-in authority + realistic sensitivity scaling + handbrake/clutch kick
    const dirSign = vForward >= -0.5 ? 1 : -1;
    const speedSteerScale = THREE.MathUtils.clamp(speed / 4.5, 0, 1);
    const driftYawBoost = inputs.handbrake
      ? 1.52
      : isClutchKicking
        ? 1.44
        : !isClutchFullyReleased && (isPowerOversteer || slipAngleDeg > 12)
          ? 1.2
          : 1.0;
    const weatherTurnAuthority = 0.88 + 0.12 * wSpec.gripMultiplier;
    const desiredAngularVel =
      (this.steerAngle / baseMaxLock) *
      this.carSpec.steerResponse *
      1.22 *
      weatherTurnAuthority *
      speedSteerScale *
      dirSign *
      driftYawBoost;

    // Natural drift counter-steer assist (stronger stabilization when full grip is engaged)
    const selfAlignTorque =
      -slipAngleRad *
      1.05 *
      (0.65 + 0.35 * wSpec.gripMultiplier) *
      (inputs.handbrake || isClutchKicking
        ? 0.22
        : isClutchFullyReleased
          ? 0.75
          : inputs.throttle
            ? 0.34
            : 0.7);
    this.angularVel = THREE.MathUtils.damp(
      this.angularVel,
      desiredAngularVel + selfAlignTorque,
      inputs.handbrake || isClutchKicking ? 11.5 : 12.5,
      dt,
    );

    this.yaw += this.angularVel * dt;

    // Recompute basis after yaw update and transfer momentum smoothly
    _vFwd.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    _vRight.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    // Reduce lateral slip according to lateral grip
    vLateral = THREE.MathUtils.damp(vLateral, 0, lateralGrip, dt);

    // Parking Brake Lock OR Automatic P Lock OR Start-Line Countdown Lock
    if (this.isParked || isAutoParkLocked || isCountingDown) {
      this.vel.set(0, 0, 0);
      this.angularVel = 0;
      vForward = 0;
      vLateral = 0;
      speed = 0;
      speedKmh = 0;
      accelForce = 0;

      if (this.isParked || isAutoParkLocked) {
        if (inputs.throttle) {
          this.parkThrottleHintTimer += dt;
          if (this.parkThrottleHintTimer > 0.55) {
            this.parkThrottleHintTimer = -2.0;
            this.triggerEvent(
              isAutoParkLocked && !this.isParked
                ? 'GEAR DI P (PARKING) · TUKAR KE D UNTUK MEMANDU'
                : 'HANDBRAKE PARK AKTIF · TEKAN P UNTUK LEPAS',
              'amber',
            );
          }
        } else {
          this.parkThrottleHintTimer = 0;
        }
      }
    } else {
      // Slope gravity momentum drag when climbing / acceleration when descending
      const slopeFwdGrav = Math.sin(-this.carSlopePitch) * 6.8 * (0.9 + 0.1 * massFactor);
      vForward -= slopeFwdGrav * dt;

      // Reconstruct world velocity
      this.vel.set(
        _vFwd.x * vForward + _vRight.x * vLateral,
        0,
        _vFwd.z * vForward + _vRight.z * vLateral,
      );

      // Substep integration + early guardrail clamp to prevent high-speed or steep-angle barrier tunneling
      const subSteps = dt > 0.016 || speed > 22 ? 2 : 1;
      const subDt = dt / subSteps;
      for (let step = 0; step < subSteps; step++) {
        this.pos.addScaledVector(this.vel, subDt);
        const subHint = this.prevOnRightBranch ? this.prevBranchIdx : this.prevSampleIdx;
        const subClosest = this.track.getClosestSample(
          this.pos,
          subHint,
          this.prevOnRightBranch,
        );
        this.prevSampleIdx = subClosest.index;
        this.prevBranchIdx = subClosest.branchIndex;
        this.prevOnRightBranch = subClosest.onRightBranch;
        const latExtent =
          Math.abs(_vFwd.x * subClosest.sample.right.x + _vFwd.z * subClosest.sample.right.z) *
            2.22 +
          Math.abs(_vRight.x * subClosest.sample.right.x + _vRight.z * subClosest.sample.right.z) *
            0.9;
        const subMaxLeft = Math.max(2.0, subClosest.maxLeftOffset - latExtent - 0.08);
        const subMaxRight = Math.max(2.0, subClosest.maxRightOffset - latExtent - 0.08);
        if (subClosest.lateralOffset < -subMaxLeft || subClosest.lateralOffset > subMaxRight) {
          const sign = subClosest.lateralOffset < -subMaxLeft ? -1 : 1;
          const excess =
            sign < 0
              ? -subClosest.lateralOffset - subMaxLeft
              : subClosest.lateralOffset - subMaxRight;
          this.pos.x -= subClosest.sample.right.x * sign * excess;
          this.pos.z -= subClosest.sample.right.z * sign * excess;
          const vOut =
            this.vel.x * subClosest.sample.right.x * sign +
            this.vel.z * subClosest.sample.right.z * sign;
          if (vOut > 0) {
            this.vel.x -= subClosest.sample.right.x * sign * vOut * 1.2;
            this.vel.z -= subClosest.sample.right.z * sign * vOut * 1.2;
            this.vel.multiplyScalar(0.84);
          }
        }
      }

      // Soft Car-to-Car fender bump collision against Bot car during Race
      if (
        this.gameMode === 'race' &&
        this.racePhase === 'racing' &&
        Math.abs(this.pos.y - this.botPos.y) < 3.0
      ) {
        const dx = this.pos.x - this.botPos.x;
        const dz = this.pos.z - this.botPos.z;
        const distSq = dx * dx + dz * dz;
        const minSep = 2.65;
        if (distSq > 0.0001 && distSq < minSep * minSep) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const nz = dz / dist;
          const overlap = minSep - dist;
          this.pos.x += nx * overlap * 0.65;
          this.pos.z += nz * overlap * 0.65;
          this.botPos.x -= nx * overlap * 0.35;
          this.botPos.z -= nz * overlap * 0.35;

          const relVn = this.vel.x * nx + this.vel.z * nz;
          if (relVn < 0) {
            this.vel.x -= nx * relVn * 1.1;
            this.vel.z -= nz * relVn * 1.1;
            const impactMag = Math.abs(relVn);
            if (impactMag > 2.0) {
              this.cameraShakeImpact = Math.max(
                this.cameraShakeImpact,
                THREE.MathUtils.clamp((impactMag - 2.0) / 14, 0.15, 0.9),
              );
            }
            if (impactMag > 3.5) {
              this.audio.playImpact();
              this.effects.spawnSparks(this.pos.x, this.pos.y + 0.45, this.pos.z, nx, nz, 12);
              this.engineHealth = Math.max(0, this.engineHealth - Math.min(10, (impactMag - 2.5) * 0.85));
              if (this.engineHealth <= 0 && this.engineRunning) {
                this.stallEngine('ENJIN ROSAK TERUK! TEKAN BAIKI KERETA');
              }
            }
          }
        }
      }

      // Moving highway traffic collisions & near-miss drift bonus
      if (this.traffic) {
        const trafficHit = this.traffic.checkCollisionsAndNearMiss(
          this.pos,
          this.vel,
          this.yaw,
          this.isPlaying,
          this.isParked,
          this.gameMode === 'race' ? this.botPos : undefined,
        );
        if (trafficHit.collided && trafficHit.impactSpeed > 2.4) {
          this.cameraShakeImpact = Math.max(
            this.cameraShakeImpact,
            THREE.MathUtils.clamp((trafficHit.impactSpeed - 2.0) / 14, 0.2, 0.95),
          );
          this.audio.playImpact();
          this.effects.spawnSparks(this.pos.x, this.pos.y + 0.45, this.pos.z, -_vFwd.x, -_vFwd.z, 14);
          this.engineHealth = Math.max(
            0,
            this.engineHealth - Math.min(16, (trafficHit.impactSpeed - 2.0) * 1.2),
          );
          if (this.engineHealth <= 0 && this.engineRunning) {
            this.stallEngine('ENJIN ROSAK AKIBAT PELANGGARAN! TEKAN BAIKI');
          }
          if (this.activeDriftPoints > 80) {
            this.activeDriftPoints = 0;
            this.comboMultiplier = 1;
            this.triggerEvent('LANGGAR TRAFIK · KOMBO HILANG', 'red');
          }
        } else if (trafficHit.nearMissCount > 0) {
          const bonus = 180 * trafficHit.nearMissCount * this.comboMultiplier;
          this.totalScore += bonus;
          if (this.activeDriftPoints > 0) {
            this.activeDriftPoints += bonus;
          }
          this.recordCareerScoreEvent(bonus);
          this.triggerEvent(`CELAH TRAFIK! +${bonus.toLocaleString()}`, 'amber');
        }
      }
    }

    // Track boundary, open mountain end barriers & strict OBB guardrail collision (post-collision pass)
    const closestHint = this.prevOnRightBranch ? this.prevBranchIdx : this.prevSampleIdx;
    const closest = this.track.getClosestSample(
      this.pos,
      closestHint,
      this.prevOnRightBranch,
    );
    const carLatExtent =
      Math.abs(_vFwd.x * closest.sample.right.x + _vFwd.z * closest.sample.right.z) * 2.22 +
      Math.abs(_vRight.x * closest.sample.right.x + _vRight.z * closest.sample.right.z) * 0.9;
    const maxLeft = Math.max(2.0, closest.maxLeftOffset - carLatExtent - 0.08);
    const maxRight = Math.max(2.0, closest.maxRightOffset - carLatExtent - 0.08);
    let hitWall = false;

    // Soft V-gore crash cushion bumper on 1→2 Hala fork divider nose
    if (
      this.track.crossroadsForkApexZ !== undefined &&
      Math.abs(this.pos.x) < 3.6 &&
      Math.abs(this.pos.z - this.track.crossroadsForkApexZ) < 3.6
    ) {
      const gx = this.pos.x;
      const gz = this.pos.z - this.track.crossroadsForkApexZ;
      const gDistSq = gx * gx + gz * gz;
      const goreRadius = 2.0;
      if (gDistSq < goreRadius * goreRadius) {
        const gDist = Math.sqrt(gDistSq);
        const nx = gDist > 0.001 ? gx / gDist : this.pos.x >= 0 ? 1 : -1;
        const nz = gDist > 0.001 ? gz / gDist : -1;
        const push = goreRadius - gDist;
        this.pos.x += nx * push;
        this.pos.z += nz * push;
        const vInto = this.vel.x * nx + this.vel.z * nz;
        if (vInto < 0) {
          this.vel.x -= nx * vInto * 1.28;
          this.vel.z -= nz * vInto * 1.28;
          this.vel.multiplyScalar(0.8);
          const impact = Math.abs(vInto);
          if (impact > 2.2) {
            hitWall = true;
            this.cameraShakeImpact = Math.max(
              this.cameraShakeImpact,
              THREE.MathUtils.clamp((impact - 2.0) / 14, 0.18, 0.9),
            );
          }
          if (impact > 4.2) {
            this.audio.playImpact();
            this.effects.spawnSparks(this.pos.x, this.pos.y + 0.42, this.pos.z, nx, nz, 12);
            this.engineHealth = Math.max(0, this.engineHealth - Math.min(10, (impact - 3.5) * 0.9));
            if (this.engineHealth <= 0 && this.engineRunning) {
              this.stallEngine('ENJIN ROSAK AKIBAT PELANGGARAN! TEKAN BAIKI');
            }
          }
        }
      }
    }

    if (closest.lateralOffset < -maxLeft || closest.lateralOffset > maxRight) {
      hitWall = true;
      const sign = closest.lateralOffset < -maxLeft ? -1 : 1;
      const excess =
        sign < 0 ? -closest.lateralOffset - maxLeft : closest.lateralOffset - maxRight;

      // Push car back inside guardrail cleanly
      this.pos.x -= closest.sample.right.x * sign * excess;
      this.pos.z -= closest.sample.right.z * sign * excess;

      // Reflect outward velocity
      const vOut =
        this.vel.x * closest.sample.right.x * sign +
        this.vel.z * closest.sample.right.z * sign;
      if (vOut > 0) {
        this.vel.x -= closest.sample.right.x * sign * vOut * 1.35;
        this.vel.z -= closest.sample.right.z * sign * vOut * 1.35;
        this.vel.multiplyScalar(0.76);

        if (vOut > 2.0) {
          this.cameraShakeImpact = Math.max(
            this.cameraShakeImpact,
            THREE.MathUtils.clamp((vOut - 2.0) / 16, 0.18, 1.0),
          );
        }
        if (vOut > 5.5) {
          this.audio.playImpact();
          this.effects.spawnSparks(
            this.pos.x,
            this.pos.y + 0.42,
            this.pos.z,
            -closest.sample.right.x * sign,
            -closest.sample.right.z * sign,
            14,
          );
          this.engineHealth = Math.max(0, this.engineHealth - Math.min(12, (vOut - 4.0) * 0.95));
          if (this.engineHealth <= 0 && this.engineRunning) {
            this.stallEngine('ENJIN ROSAK AKIBAT PELANGGARAN! TEKAN BAIKI');
          }
          if (this.activeDriftPoints > 80) {
            this.activeDriftPoints = 0;
            this.comboMultiplier = 1;
            this.triggerEvent('LANGGARAN · KOMBO HILANG', 'red');
          }
        }
      }
    }

    // Open Mountain / Crossroads End-of-Road Caps (branch-aware so Right Branch never snaps to Left Branch)
    const totalSamples = this.track.samples.length;
    const branchSamples =
      closest.onRightBranch && this.track.forkRightSamples
        ? this.track.forkRightSamples
        : this.track.samples;
    const branchTotal = branchSamples.length;
    const bIdx = closest.branchIndex;

    if (!this.track.isClosed) {
      const clampedLat = THREE.MathUtils.clamp(closest.lateralOffset, -maxLeft, maxRight);
      if (!closest.onRightBranch && bIdx <= 4) {
        const clampS = this.track.samples[5];
        this.pos.x = clampS.point.x + clampS.right.x * clampedLat;
        this.pos.z = clampS.point.z + clampS.right.z * clampedLat;
        const vAlong =
          this.vel.x * clampS.flatTangent.x + this.vel.z * clampS.flatTangent.z;
        if (vAlong < 0) {
          this.vel.x -= clampS.flatTangent.x * vAlong * 1.25;
          this.vel.z -= clampS.flatTangent.z * vAlong * 1.25;
        }
        this.vel.multiplyScalar(0.45);
      } else if (bIdx >= branchTotal - 5) {
        const clampS = branchSamples[branchTotal - 6];
        this.pos.x = clampS.point.x + clampS.right.x * clampedLat;
        this.pos.z = clampS.point.z + clampS.right.z * clampedLat;
        const vAlong =
          this.vel.x * clampS.flatTangent.x + this.vel.z * clampS.flatTangent.z;
        if (vAlong > 0) {
          this.vel.x -= clampS.flatTangent.x * vAlong * 1.25;
          this.vel.z -= clampS.flatTangent.z * vAlong * 1.25;
        }
        this.vel.multiplyScalar(0.45);
      }
    }

    // Lap Sector / Mountain Summit / Fork Branch Finish Crossing Check
    const idx = closest.index;
    if (bIdx > branchTotal * 0.4 && bIdx < branchTotal * 0.7) {
      this.reachedMidSector = true;
    }

    if (this.track.isClosed) {
      if (this.prevSampleIdx > totalSamples - 35 && idx < 35 && this.reachedMidSector) {
        if (this.currentLapTime > 8) {
          if (this.bestLapTime === null || this.currentLapTime < this.bestLapTime) {
            this.bestLapTime = this.currentLapTime;
            this.recordCareerLapTime(this.bestLapTime);
            if (this.gameMode !== 'race') {
              this.triggerEvent('REKOD PUSINGAN BAHARU!', 'cyan');
            }
          } else if (this.gameMode !== 'race') {
            this.triggerEvent(`PUSINGAN ${this.lapCount} SELESAI`, 'cyan');
          }
          this.lapCount++;
          this.currentLapTime = 0;
          this.reachedMidSector = false;

          if (this.gameMode === 'race' && this.racePhase === 'racing' && !this.playerRaceFinished) {
            if (this.playerRaceLap < 2) {
              this.playerRaceLap = 2;
              this.triggerEvent('PUSINGAN TERAKHIR (2/2)!', 'cyan');
            } else {
              this.finishPlayerRace();
            }
          }
        }
      }
    } else {
      const branchFinishIdx =
        closest.onRightBranch && this.track.forkRightSamples
          ? branchTotal - 20
          : this.track.finishIndex;
      if (bIdx >= branchFinishIdx && this.reachedMidSector && !this.summitReachedThisRun) {
        this.summitReachedThisRun = true;
        if (this.currentLapTime > 8) {
          if (this.bestLapTime === null || this.currentLapTime < this.bestLapTime) {
            this.bestLapTime = this.currentLapTime;
            this.recordCareerLapTime(this.bestLapTime);
            if (this.gameMode !== 'race') {
              this.triggerEvent('REKOD PENDAKIAN PUNCAK! +1,500', 'cyan');
            }
          } else if (this.gameMode !== 'race') {
            this.triggerEvent('PUNCAK DICAPAI! +1,500', 'cyan');
          }
          this.totalScore += 1500;
          this.recordCareerScoreEvent(1500);
          this.lapCount++;

          if (this.gameMode === 'race' && this.racePhase === 'racing' && !this.playerRaceFinished) {
            this.finishPlayerRace();
          }
        }
      } else if (
        this.summitReachedThisRun &&
        !closest.onRightBranch &&
        bIdx <= this.track.startIndex + 10
      ) {
        // Player drove back down to start plaza -> begin next timed uphill run
        this.summitReachedThisRun = false;
        this.reachedMidSector = false;
        this.currentLapTime = 0;
        this.triggerEvent('PENDAKIAN BAHARU BERMULA', 'cyan');
      }
    }
    this.prevSampleIdx = idx;
    this.prevBranchIdx = bIdx;
    this.prevOnRightBranch = closest.onRightBranch;
    this.playerRaceProgress = this.computeRaceProgress(
      idx,
      this.playerRaceLap,
      this.reachedMidSector,
      this.playerRaceFinished,
    );

    // Active Drift Scoring & Clipping Zones
    const isDrifting =
      this.isPlaying &&
      !this.isParked &&
      !hitWall &&
      speedKmh > 20 &&
      (slipAngleDeg > 9 || (inputs.handbrake && speedKmh > 22 && Math.abs(rawSteerDir) > 0.12));

    if (this.isPlaying && !this.isParked) {
      const roundedSpeed = Math.round(speedKmh);
      if (roundedSpeed > this.sessionPeakSpeedKmh) {
        this.sessionPeakSpeedKmh = roundedSpeed;
      }
    }

    if (isDrifting) {
      this.driftEndTimer = 1.15;
      const roundedAngle = Math.round(slipAngleDeg);
      if (roundedAngle > this.sessionPeakAngleDeg) {
        this.sessionPeakAngleDeg = roundedAngle;
      }
      const rate = (slipAngleDeg * 1.3 + speedKmh * 0.6) * 3.8 * wSpec.driftBonusMultiplier;
      this.activeDriftPoints += rate * this.comboMultiplier * dt;

      if (this.activeDriftPoints > 2500 && this.comboMultiplier < 5) {
        this.comboMultiplier = 5;
      } else if (this.activeDriftPoints > 1500 && this.comboMultiplier < 4) {
        this.comboMultiplier = 4;
      } else if (this.activeDriftPoints > 800 && this.comboMultiplier < 3) {
        this.comboMultiplier = 3;
      } else if (this.activeDriftPoints > 300 && this.comboMultiplier < 2) {
        this.comboMultiplier = 2;
      }

      // Check Drift Clipping Zones
      for (const cz of this.track.clipZones) {
        if (cz.cooldown > 0) continue;
        if (this.pos.distanceToSquared(cz.position) < cz.radius * cz.radius) {
          cz.cooldown = 6.0;
          const bonus = 500 * this.comboMultiplier;
          this.activeDriftPoints += bonus;
          this.triggerEvent(`APEX DRIFT +${bonus}`, 'amber');
          this.advanceDailyProgress('apex_hits', 1, 'add', slipAngleDeg);
        }
      }

      // Daily Challenge live drift metrics (combo, drift duration, live single-drift threshold)
      this.advanceDailyProgress('max_combo', this.comboMultiplier, 'max', slipAngleDeg);
      if (this.checkDailyConstraintsMet(slipAngleDeg)) {
        if (this.dailyManager.state.challenge.metric === 'drift_time_sec') {
          this.dailyDriftSecAccum += dt;
          if (this.dailyDriftSecAccum >= 0.5) {
            const whole = this.dailyDriftSecAccum;
            this.dailyDriftSecAccum = 0;
            this.advanceDailyProgress('drift_time_sec', whole, 'add', slipAngleDeg);
          }
        } else if (this.dailyManager.state.challenge.metric === 'single_drift') {
          this.advanceDailyProgress('single_drift', Math.floor(this.activeDriftPoints), 'max', slipAngleDeg);
        }
      }
    } else if (this.activeDriftPoints > 0) {
      this.driftEndTimer -= dt;
      if (this.driftEndTimer <= 0) {
        const banked = Math.round(this.activeDriftPoints);
        this.totalScore += banked;
        this.recordCareerScoreEvent(banked, banked);
        this.advanceDailyProgress('drift_score', banked, 'add');
        this.advanceDailyProgress('single_drift', banked, 'max');
        this.replayRecorder.notifyDriftEnded(
          banked,
          this.carSpec.id,
          this.carSpec.name,
          this.atmosphere,
          this.mapId,
        );
        if (banked >= 200) {
          this.triggerEvent(`DRIFT BERJAYA +${banked.toLocaleString()}`, 'amber');
        }
        this.activeDriftPoints = 0;
        this.comboMultiplier = 1;
      }
    }

    for (const cz of this.track.clipZones) {
      if (cz.cooldown > 0) cz.cooldown = Math.max(0, cz.cooldown - dt);
    }

    // Visual Car Rig Updates (ground height + slope pitch/roll, suspension roll/pitch, wheels, lights)
    this.updateCarGroundOrientation(
      closest.surfaceY,
      closest.slopeGradX,
      closest.slopeGradZ,
      dt,
    );

    const targetRoll = THREE.MathUtils.clamp(
      (vLateral * 0.012) - this.angularVel * 0.032,
      -0.085,
      0.085,
    );
    const hopProgress =
      this.clutchHopTimer > 0 ? 1 - this.clutchHopTimer / this.clutchHopDuration : 0;
    const hopOffsetY = this.clutchHopTimer > 0 ? Math.sin(hopProgress * Math.PI) * 0.16 : 0;
    const hopPitch = this.clutchHopTimer > 0 ? -Math.sin(hopProgress * Math.PI) * 0.055 : 0;
    const targetPitch = THREE.MathUtils.clamp(-accelForce * 0.0018 + hopPitch, -0.095, 0.06);
    this.bodyRoll = THREE.MathUtils.damp(this.bodyRoll, targetRoll, 10, dt);
    this.bodyPitch = THREE.MathUtils.damp(this.bodyPitch, targetPitch, 11, dt);
    this.carRig.chassisGroup.position.y = hopOffsetY;
    this.carRig.chassisGroup.rotation.z = this.bodyRoll;
    this.carRig.chassisGroup.rotation.x = this.bodyPitch;

    // Front wheels steer (visual counter-steer!)
    for (const pivot of this.carRig.frontWheelSteerPivots) {
      pivot.rotation.y = this.steerAngle;
    }

    // All 4 wheels spin
    this.wheelSpin += (vForward / 0.33) * dt;
    for (const wheel of this.carRig.wheelSpinMeshes) {
      wheel.rotation.x = this.wheelSpin;
    }

    // Brake light flare (bright when braking or parked with handbrake)
    this.carRig.brakeLightMaterial.emissiveIntensity =
      inputs.brake || inputs.handbrake || this.isParked ? 3.8 : 1.3;

    // Headlight beam positioning following elevation & slope
    this.carHeadlight.position.set(
      this.pos.x + _vFwd.x * 1.9,
      this.pos.y + 0.78,
      this.pos.z + _vFwd.z * 1.9,
    );
    this.carHeadlight.target.position.set(
      this.pos.x + _vFwd.x * 26,
      this.pos.y + 0.1 + Math.sin(-this.carSlopePitch) * 24,
      this.pos.z + _vFwd.z * 26,
    );

    // Shadow key light follows car tightly for crisp local shadows
    this.keyLight.position.set(this.pos.x + 42, this.pos.y + 68, this.pos.z + 32);
    this.keyLight.target.position.copy(this.pos);

    // Exhaust backfire flash on high-RPM throttle lift, parked rev-cut, or aggressive handbrake (only when engine running)
    if (
      this.isPlaying &&
      this.engineRunning &&
      ((this.prevThrottle && !inputs.throttle && (speedKmh > 46 || this.parkedRevRpm > 0.6)) ||
        (inputs.handbrake && inputs.throttle && speedKmh > 65 && Math.random() < 0.08))
    ) {
      this.exhaustFlameTimer = 0.16;
    }
    this.prevThrottle = inputs.throttle;

    if (this.exhaustFlameTimer > 0) {
      this.exhaustFlameTimer = Math.max(0, this.exhaustFlameTimer - dt);
      this.carRig.exhaustFlame.visible = true;
      const flicker = 0.72 + Math.random() * 0.55;
      this.carRig.exhaustFlame.scale.set(flicker, flicker, 0.75 + Math.random() * 0.85);
    } else {
      this.carRig.exhaustFlame.visible = false;
    }

    // Particle-Based Drift Tire Smoke (triggered when slip angle exceeds threshold) & Skid Marks
    const isWetOrSnow = this.weather === 'rain' || this.weather === 'snow';
    const slipThresholdExceeded =
      this.isPlaying &&
      !this.isParked &&
      speedKmh >= DRIFT_SMOKE_MIN_SPEED_KMH &&
      slipAngleDeg >= DRIFT_SMOKE_SLIP_THRESHOLD_DEG;
    const isHandbrakeSlide =
      this.isPlaying &&
      !this.isParked &&
      inputs.handbrake &&
      speedKmh >= 10 &&
      (slipAngleDeg >= 4.5 || Math.abs(rawSteerDir) > 0.12);
    const isHopBurnout = this.isPlaying && !this.isParked && this.clutchHopTimer > 0.08;
    const isSmokeDrifting = slipThresholdExceeded || isHandbrakeSlide || isHopBurnout;

    let smokeIntensity = 0;
    if (isSmokeDrifting) {
      const angleNorm = THREE.MathUtils.clamp(
        (slipAngleDeg - DRIFT_SMOKE_SLIP_THRESHOLD_DEG) /
          (DRIFT_SMOKE_FULL_SLIP_DEG - DRIFT_SMOKE_SLIP_THRESHOLD_DEG),
        0,
        1,
      );
      const speedNorm = THREE.MathUtils.clamp(
        (speedKmh - DRIFT_SMOKE_MIN_SPEED_KMH) / 96,
        0,
        1,
      );
      const handbrakeBoost = inputs.handbrake ? 0.2 : 0;
      const throttleBoost = inputs.throttle ? 0.12 : 0;
      smokeIntensity = isHopBurnout && !slipThresholdExceeded && !isHandbrakeSlide
        ? 0.55
        : THREE.MathUtils.clamp(
            0.14 + angleNorm * 0.54 + speedNorm * 0.24 + handbrakeBoost + throttleBoost,
            0.16,
            1.0,
          );
    }

    const sprayIntensity =
      !isSmokeDrifting && isWetOrSnow && this.isPlaying && !this.isParked && speedKmh > 42
        ? THREE.MathUtils.clamp((speedKmh - 42) / 160, 0.14, 0.34)
        : 0;

    const effQuality = this.getEffectiveQuality();
    const qualityScale =
      effQuality === 'low' ? 0.42 : effQuality === 'medium' ? 0.75 : 1.0;

    // 1. Decal-Based Road-Conforming Tire Mark System (drifting + any tire traction loss)
    const isLaunchWheelspin =
      this.isPlaying &&
      this.engineRunning &&
      !this.isParked &&
      inputs.throttle &&
      !clutchFullyDisengaged &&
      ((this.clutchLaunchTimer > 0 && speedKmh < 60) ||
        isHopBurnout ||
        (speedKmh >= 6 &&
          speedKmh < 38 &&
          (Math.abs(rawSteerDir) > 0.36 || (this.weather !== 'clear' && vForward > 2))));
    const isHardBrakeLockup =
      this.isPlaying &&
      !this.isParked &&
      inputs.brake &&
      vForward > 6.5 &&
      (speedKmh > 46 || this.weather === 'rain' || this.weather === 'snow');
    const isMinorLateralScrub =
      this.isPlaying && !this.isParked && speedKmh >= 18 && slipAngleDeg >= 5.5;

    const rearTractionLoss =
      isSmokeDrifting || isLaunchWheelspin || isHardBrakeLockup || isMinorLateralScrub;
    const frontTractionLoss =
      isHardBrakeLockup || (isSmokeDrifting && slipAngleDeg >= 20 && speedKmh >= 24);

    const rearDecalIntensity = isSmokeDrifting
      ? smokeIntensity
      : isHardBrakeLockup
        ? THREE.MathUtils.clamp(speedKmh / 125, 0.35, 0.78)
        : isLaunchWheelspin
          ? 0.42
          : isMinorLateralScrub
            ? THREE.MathUtils.clamp((slipAngleDeg - 5.0) / 10, 0.16, 0.38)
            : 0;
    const frontDecalIntensity = isHardBrakeLockup
      ? THREE.MathUtils.clamp(speedKmh / 130, 0.32, 0.74)
      : THREE.MathUtils.clamp((slipAngleDeg - 18) / 28, 0.16, 0.45);

    const decalStepDist =
      effQuality === 'low' ? 0.72 : 0.42;
    const travelYaw = speed > 1.2 ? Math.atan2(this.vel.x, this.vel.z) : this.yaw;

    // Rear Left & Rear Right continuous tire decals projected flush onto road plane
    for (const [streamId, side] of [
      ['playerRL', 0.84],
      ['playerRR', -0.84],
    ] as const) {
      _vTrailPos.set(
        this.pos.x - _vFwd.x * 1.3 + _vRight.x * side,
        0,
        this.pos.z - _vFwd.z * 1.3 + _vRight.z * side,
      );
      const wheelSurfaceY =
        closest.surfaceY +
        (_vTrailPos.x - this.pos.x) * closest.slopeGradX +
        (_vTrailPos.z - this.pos.z) * closest.slopeGradZ;
      this.effects.updateTireDecal(
        streamId,
        _vTrailPos.x,
        wheelSurfaceY,
        _vTrailPos.z,
        travelYaw,
        rearDecalIntensity,
        rearTractionLoss,
        decalStepDist,
      );
    }

    // Front Left & Front Right tire decals on heavy ABS-lockup braking or deep-angle scrub
    for (const [streamId, side] of [
      ['playerFL', 0.84],
      ['playerFR', -0.84],
    ] as const) {
      _vTrailPos.set(
        this.pos.x + _vFwd.x * 1.32 + _vRight.x * side,
        0,
        this.pos.z + _vFwd.z * 1.32 + _vRight.z * side,
      );
      const wheelSurfaceY =
        closest.surfaceY +
        (_vTrailPos.x - this.pos.x) * closest.slopeGradX +
        (_vTrailPos.z - this.pos.z) * closest.slopeGradZ;
      this.effects.updateTireDecal(
        streamId,
        _vTrailPos.x,
        wheelSurfaceY,
        _vTrailPos.z,
        travelYaw,
        frontDecalIntensity,
        frontTractionLoss,
        decalStepDist,
      );
    }

    // 2. Particle-Based Drift Smoke / Wet Spray (time-based cadence per rear tire, toggleable & scalable)
    const smokeSettingScale = this.settings.tireSmokeEnabled
      ? THREE.MathUtils.clamp(this.settings.tireSmokeIntensity ?? 1.0, 0, 1)
      : 0;
    const activePlumeIntensity =
      smokeSettingScale > 0.01
        ? isSmokeDrifting
          ? smokeIntensity
          : sprayIntensity
        : 0;
    if (activePlumeIntensity > 0.05) {
      const emitRateHz =
        (isSmokeDrifting ? 16 + activePlumeIntensity * 34 : 8 + activePlumeIntensity * 14) *
        qualityScale *
        smokeSettingScale;
      this.smokeEmitAccum += dt * emitRateHz;

      if (this.smokeEmitAccum >= 1) {
        const puffsPerTire = Math.min(2, Math.floor(this.smokeEmitAccum));
        this.smokeEmitAccum -= puffsPerTire;

        const latSign = Math.abs(vLateral) > 0.35 ? Math.sign(vLateral) : 0;
        const kickBack = 1.6 + activePlumeIntensity * 2.8;
        const kickLat = 0.65 + activePlumeIntensity * 1.5;

        for (let p = 0; p < puffsPerTire; p++) {
          for (const side of [-0.84, 0.84]) {
            _vTireOffset
              .set(side, 0.14, -1.3)
              .applyEuler(this.carRig.root.rotation)
              .add(this.pos);

            _vTireSmokeVel.set(
              this.vel.x * 0.22 - _vFwd.x * kickBack - _vRight.x * latSign * kickLat,
              0.65 + activePlumeIntensity * 1.15,
              this.vel.z * 0.22 - _vFwd.z * kickBack - _vRight.z * latSign * kickLat,
            );

            this.effects.spawnSmokePuff({
              x: _vTireOffset.x,
              y: _vTireOffset.y,
              z: _vTireOffset.z,
              vx: _vTireSmokeVel.x,
              vy: _vTireSmokeVel.y,
              vz: _vTireSmokeVel.z,
              intensity: activePlumeIntensity,
              isSprayOnly: !isSmokeDrifting,
            });
          }
        }
      }
    } else {
      this.smokeEmitAccum = 0;
    }

    // Component Wear, Thermal Heating, Fuel Depletion & Visual Hardware Polish
    if (this.isPlaying && !this.isParked && !isAutoParkLocked && !isCountingDown) {
      if (this.engineRunning) {
        const fuelBurn =
          dt * (0.042 + throttleAmt * 0.175 + (speedKmh / 240) * 0.13);
        this.fuelLevel = Math.max(0, this.fuelLevel - fuelBurn);
        if (this.fuelLevel <= 0) {
          this.stallEngine('MINYAK HABIS! TEKAN BAIKI & ISI MINYAK');
        }
      }

      const isBrakingNow =
        (inputs.brake && speed > 1.2) || (inputs.handbrake && speed > 3.0);
      if (isBrakingNow) {
        this.brakeTemp = Math.min(1, this.brakeTemp + dt * 0.24);
        this.brakeHealth = Math.max(
          0,
          this.brakeHealth - dt * (0.34 + (this.brakeTemp > 0.72 ? 0.85 : 0)),
        );
      } else {
        this.brakeTemp = Math.max(0, this.brakeTemp - dt * (0.09 + (speedKmh / 220) * 0.18));
      }

      if (isSmokeDrifting || isLaunchWheelspin || isHardBrakeLockup) {
        this.tyreHealth = Math.max(
          0,
          this.tyreHealth - dt * (0.48 + smokeIntensity * 0.82),
        );
      }

      if (isManual) {
        const isClutchSlipping =
          this.engineRunning &&
          this.clutchLevel > 0.12 &&
          this.clutchLevel < 0.72 &&
          inputs.throttle;
        if (isClutchSlipping) {
          this.clutchTemp = Math.min(1, this.clutchTemp + dt * 0.3);
          this.clutchHealth = Math.max(
            0,
            this.clutchHealth - dt * (0.45 + (this.clutchTemp > 0.7 ? 1.15 : 0)),
          );
          if (this.clutchHealth <= 0) {
            this.stallEngine('KLAC ROSAK TERUK! TEKAN BAIKI KERETA');
          }
        } else {
          this.clutchTemp = Math.max(0, this.clutchTemp - dt * 0.14);
        }
      }
    } else {
      this.brakeTemp = Math.max(0, this.brakeTemp - dt * 0.18);
      this.clutchTemp = Math.max(0, this.clutchTemp - dt * 0.18);
    }

    // Glowing brake rotors + dynamic headlight volumetric beams + interior shifter lever
    this.carRig.brakeDiscMaterial.emissiveIntensity = Math.max(
      0,
      (this.brakeTemp - 0.32) * 3.8,
    );
    this.carRig.headlightBeamGroup.visible =
      this.atmosphere === 'night' || this.weather === 'fog' || this.weather === 'rain';
    const shifterTilt = isReverseGear
      ? -0.24
      : isNeutralGear
        ? 0
        : isManual
          ? activeGearNum % 2 === 1
            ? 0.22
            : -0.2
          : this.autoMode === 'D'
            ? -0.18
            : 0;
    this.carRig.cabinShifterStick.rotation.x = THREE.MathUtils.damp(
      this.carRig.cabinShifterStick.rotation.x,
      shifterTilt,
      16,
      dt,
    );

    // Compute realistic gearbox & RPM telemetry + rev-limiter damage check
    const idleRatio = Math.max(0.11, this.carSpec.idleRpm / this.carSpec.redlineRpm);
    let gear = '1';
    let rpmRatio = idleRatio;
    if (!this.engineRunning) {
      gear = this.isParked || isAutoParkLocked ? 'P' : 'OFF';
      rpmRatio = 0;
      this.clutchFreeRevRpm = 0;
      this.parkedRevRpm = 0;
    } else if (this.isParked || isAutoParkLocked) {
      gear = 'P';
      const parkedTarget = inputs.throttle ? idleRatio + throttleAmt * (0.95 - idleRatio) : idleRatio;
      this.parkedRevRpm = THREE.MathUtils.damp(
        this.parkedRevRpm,
        parkedTarget,
        inputs.throttle ? 14 : 7,
        dt,
      );
      rpmRatio = this.parkedRevRpm;
    } else if (isCountingDown) {
      gear = isManual ? this.manualGear : this.autoMode;
      const countdownMax = clutchHeld || isNeutralGear ? 0.94 : 0.48;
      const countdownRevTarget = inputs.throttle
        ? idleRatio + throttleAmt * (countdownMax - idleRatio)
        : idleRatio;
      this.parkedRevRpm = THREE.MathUtils.damp(
        this.parkedRevRpm,
        countdownRevTarget,
        inputs.throttle ? 14 : 7,
        dt,
      );
      rpmRatio = this.parkedRevRpm;
    } else if (isNeutralGear || clutchHeld) {
      gear = isManual ? this.manualGear : this.autoMode;
      const freeMax = clutchHeld ? 0.46 + (1 - biteCoupling) * 0.5 : 0.96;
      const freeRev = inputs.throttle
        ? idleRatio + throttleAmt * (freeMax - idleRatio)
        : idleRatio;
      const coupledGearRpm = THREE.MathUtils.clamp(
        idleRatio + gearRpmNorm * (0.98 - idleRatio) + throttleAmt * 0.04,
        idleRatio,
        1.0,
      );
      const blendedTarget =
        clutchHeld && !isNeutralGear && !isReverseGear && biteCoupling > 0.05
          ? THREE.MathUtils.lerp(freeRev, coupledGearRpm, biteCoupling)
          : freeRev;
      this.clutchFreeRevRpm = THREE.MathUtils.damp(
        this.clutchFreeRevRpm,
        blendedTarget,
        inputs.throttle ? 16 : 9,
        dt,
      );
      rpmRatio = this.clutchFreeRevRpm;
    } else if (isReverseGear) {
      gear = 'R';
      const revTarget = THREE.MathUtils.clamp(
        idleRatio + gearRpmNorm * 0.78 + throttleAmt * 0.06,
        idleRatio,
        0.96,
      );
      this.clutchFreeRevRpm = THREE.MathUtils.damp(this.clutchFreeRevRpm, revTarget, 22, dt);
      rpmRatio = this.clutchFreeRevRpm;
    } else {
      gear = isManual ? this.manualGear : `D${activeGearNum}`;
      const lowRpmDip = this.lowRpmWarning ? 0.12 : 0;
      const wheelspinSpike = isDrifting && inputs.throttle ? 0.08 * throttleAmt : 0;
      const launchSpike = this.clutchLaunchTimer > 0 ? 0.08 : 0;
      const targetRpm = THREE.MathUtils.clamp(
        idleRatio +
          gearRpmNorm * (0.98 - idleRatio) +
          throttleAmt * 0.03 +
          wheelspinSpike +
          launchSpike -
          lowRpmDip,
        0.09,
        1.0,
      );
      this.clutchFreeRevRpm = THREE.MathUtils.damp(this.clutchFreeRevRpm, targetRpm, 24, dt);
      rpmRatio = this.clutchFreeRevRpm;
    }

    if (this.engineRunning && this.isPlaying && rpmRatio >= 0.94 && inputs.throttle) {
      this.engineHealth = Math.max(0, this.engineHealth - dt * 0.85 * throttleAmt);
      if (this.revLimiterTimer <= 0) {
        this.revLimiterTimer = 0.22;
        this.audio.playRevLimiter();
      }
      if (this.engineHealth <= 0) {
        this.stallEngine('ENJIN OVER-REV ROSAK! TEKAN BAIKI KERETA');
      }
    }

    this.actualRpm = this.engineRunning
      ? Math.round(
          THREE.MathUtils.clamp(rpmRatio, 0.08, 1.0) * this.carSpec.redlineRpm,
        )
      : 0;

    const previewIdle = !this.isPlaying && this.engineRunning;
    this.audio.update(
      rpmRatio,
      this.engineRunning ? throttleAmt : 0,
      isSmokeDrifting ? smokeIntensity : 0,
      this.weather,
      this.engineRunning,
      previewIdle,
    );

    // Record frame into Replay ring buffer while actively driving
    if (this.isPlaying) {
      this.replayRecorder.recordStep(
        dt,
        {
          posX: this.pos.x,
          posY: this.pos.y,
          posZ: this.pos.z,
          yaw: this.yaw,
          steerAngle: this.steerAngle,
          bodyRoll: this.bodyRoll,
          bodyPitch: this.bodyPitch,
          wheelSpin: this.wheelSpin,
          speedKmh: Math.round(speedKmh),
          rpmRatio,
          gear,
          slipAngleDeg: Math.round(slipAngleDeg),
          isDrifting,
          activeDriftPoints: Math.round(this.activeDriftPoints),
          comboMultiplier: this.comboMultiplier,
          exhaustFlame: this.carRig.exhaustFlame.visible,
          throttle: this.engineRunning && inputs.throttle,
          brake: inputs.brake,
          handbrake: inputs.handbrake || this.isParked,
          clutch: clutchHeld,
          steerAnalog: rawSteerDir,
        },
        this.carSpec.id,
        this.carSpec.name,
        this.atmosphere,
        this.mapId,
      );
    }

    return {
      speedKmh: Math.round(speedKmh),
      rpmRatio,
      gear,
      slipAngleDeg: Math.round(slipAngleDeg),
      isDrifting,
      progressNorm: closest.sample.t,
    };
  }

  private applyCameraShake(
    dt: number,
    speedKmh: number,
    slipAngleDeg: number,
    modeScale: number,
  ): void {
    this.cameraShakeImpact = Math.max(0, this.cameraShakeImpact - dt * 5.2);

    const speedNorm = THREE.MathUtils.clamp((speedKmh - 20) / 145, 0, 1);
    const driftFactor =
      speedKmh > 16 && slipAngleDeg > 6
        ? THREE.MathUtils.clamp((slipAngleDeg - 6) / 38, 0, 1)
        : 0;
    const driftShake = driftFactor * (0.28 + 0.72 * speedNorm);
    const speedRumble = Math.pow(speedNorm, 2.2) * 0.22;
    const targetShake = Math.min(
      1.15,
      Math.max(driftShake + speedRumble * 0.6, this.cameraShakeImpact),
    );

    const lambda = targetShake > this.cameraShakeIntensity ? 14 : 8;
    this.cameraShakeIntensity = THREE.MathUtils.damp(
      this.cameraShakeIntensity,
      targetShake,
      lambda,
      dt,
    );

    const amp = this.cameraShakeIntensity * modeScale;
    if (amp <= 0.004) return;

    this.cameraShakePhase +=
      dt * (24 + speedNorm * 22 + this.cameraShakeIntensity * 16);
    const p = this.cameraShakePhase;

    const sx = Math.sin(p) * 0.58 + Math.sin(p * 2.37 + 1.1) * 0.42;
    const sy = Math.cos(p * 1.31 + 0.7) * 0.6 + Math.sin(p * 2.93 + 2.4) * 0.4;
    const sRoll = Math.sin(p * 1.73 + 0.4) * 0.65 + Math.cos(p * 3.11) * 0.35;

    _vShakeRight.set(1, 0, 0).applyQuaternion(this.camera.quaternion);
    _vShakeUp.set(0, 1, 0).applyQuaternion(this.camera.quaternion);

    this.camera.position.addScaledVector(_vShakeRight, sx * 0.145 * amp);
    this.camera.position.addScaledVector(_vShakeUp, sy * 0.1 * amp);
    this.camera.rotateZ(sRoll * 0.021 * amp);
  }

  private updateCamera(dt: number, speedKmh: number, slipAngleDeg: number): void {
    _vFwd.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    _vRight.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    if (this.isPlaying && this.isParked) {
      this.cameraShakeIntensity = THREE.MathUtils.damp(this.cameraShakeIntensity, 0, 10, dt);
      this.cameraShakeImpact = 0;

      // Interactive free orbit camera around the parked car & white-shirt driver
      this.parkOrbitYaw = THREE.MathUtils.damp(this.parkOrbitYaw, this.parkOrbitTargetYaw, 12, dt);
      this.parkOrbitPitch = THREE.MathUtils.damp(
        this.parkOrbitPitch,
        this.parkOrbitTargetPitch,
        12,
        dt,
      );
      this.parkOrbitDist = THREE.MathUtils.damp(
        this.parkOrbitDist,
        this.parkOrbitTargetDist,
        12,
        dt,
      );

      const cosP = Math.cos(this.parkOrbitPitch);
      const sinP = Math.sin(this.parkOrbitPitch);
      _vCamTarget.set(
        this.pos.x + Math.sin(this.parkOrbitYaw) * cosP * this.parkOrbitDist,
        Math.max(this.pos.y + 0.45, this.pos.y + 0.95 + sinP * this.parkOrbitDist),
        this.pos.z + Math.cos(this.parkOrbitYaw) * cosP * this.parkOrbitDist,
      );
      _vLookTarget.set(
        this.pos.x - _vRight.x * 0.35,
        this.pos.y + 0.95,
        this.pos.z - _vRight.z * 0.35,
      );

      this.camPos.x = THREE.MathUtils.damp(this.camPos.x, _vCamTarget.x, 12, dt);
      this.camPos.y = THREE.MathUtils.damp(this.camPos.y, _vCamTarget.y, 12, dt);
      this.camPos.z = THREE.MathUtils.damp(this.camPos.z, _vCamTarget.z, 12, dt);
      this.camLook.x = THREE.MathUtils.damp(this.camLook.x, _vLookTarget.x, 14, dt);
      this.camLook.y = THREE.MathUtils.damp(this.camLook.y, _vLookTarget.y, 14, dt);
      this.camLook.z = THREE.MathUtils.damp(this.camLook.z, _vLookTarget.z, 14, dt);

      this.camera.up.set(0, 1, 0);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      const nextFov = THREE.MathUtils.damp(this.camera.fov, this.getResponsiveFov(56), 8, dt);
      if (Math.abs(nextFov - this.camera.fov) > 0.02) {
        this.camera.fov = nextFov;
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    if (!this.isPlaying) {
      this.cameraShakeIntensity = THREE.MathUtils.damp(this.cameraShakeIntensity, 0, 10, dt);
      this.cameraShakeImpact = 0;

      // Smooth showcase orbit framing both the JDM car and the white-shirt anime driver beside it
      this.previewOrbitAngle += dt * 0.22;
      const aspect = this.camera.aspect || 1.77;
      const dist = aspect < 0.85 ? 7.6 : 6.4;
      _vCamTarget.set(
        this.pos.x + Math.sin(this.previewOrbitAngle) * dist,
        this.pos.y + (aspect < 0.85 ? 2.35 : 2.1),
        this.pos.z + Math.cos(this.previewOrbitAngle) * dist,
      );
      _vLookTarget.set(
        this.pos.x - _vRight.x * 0.45,
        this.pos.y + 0.92,
        this.pos.z - _vRight.z * 0.45,
      );

      this.camPos.x = THREE.MathUtils.damp(this.camPos.x, _vCamTarget.x, 4.5, dt);
      this.camPos.y = THREE.MathUtils.damp(this.camPos.y, _vCamTarget.y, 4.5, dt);
      this.camPos.z = THREE.MathUtils.damp(this.camPos.z, _vCamTarget.z, 4.5, dt);
      this.camLook.x = THREE.MathUtils.damp(this.camLook.x, _vLookTarget.x, 6, dt);
      this.camLook.y = THREE.MathUtils.damp(this.camLook.y, _vLookTarget.y, 6, dt);
      this.camLook.z = THREE.MathUtils.damp(this.camLook.z, _vLookTarget.z, 6, dt);

      this.camera.up.set(0, 1, 0);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      const nextFov = THREE.MathUtils.damp(this.camera.fov, this.getResponsiveFov(54), 5, dt);
      if (Math.abs(nextFov - this.camera.fov) > 0.02) {
        this.camera.fov = nextFov;
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    if (this.cameraMode === 'cockpit' || this.cameraMode === 'dashboard') {
      const isDash = this.cameraMode === 'dashboard';
      const apexOffset = THREE.MathUtils.clamp(slipAngleDeg / 45, 0, 1) * (this.angularVel >= 0 ? 1.8 : -1.8);
      _vCamTarget
        .set(isDash ? -0.34 : -0.34, isDash ? 0.92 : 1.04, isDash ? 0.28 : 0.04)
        .applyEuler(this.carRig.root.rotation)
        .add(this.pos);
      _vLookTarget
        .set(-0.28 + apexOffset, isDash ? 0.86 : 0.96, 22)
        .applyEuler(this.carRig.root.rotation)
        .add(this.pos);
      this.camera.up.set(0, 1, 0);
      this.camera.position.copy(_vCamTarget);
      this.camera.lookAt(_vLookTarget);
      this.applyCameraShake(dt, speedKmh, slipAngleDeg, isDash ? 0.34 : 0.42);
      const targetFov = this.getResponsiveFov((isDash ? 66 : 72) + Math.min(10, speedKmh * 0.055));
      const nextFov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      if (Math.abs(nextFov - this.camera.fov) > 0.02) {
        this.camera.fov = nextFov;
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    if (this.cameraMode === 'hood') {
      const slopeRise = Math.sin(-this.carSlopePitch);
      _vCamTarget.set(
        this.pos.x + _vFwd.x * 0.65,
        this.pos.y + 1.35 + slopeRise * 0.65,
        this.pos.z + _vFwd.z * 0.65,
      );
      _vLookTarget.set(
        this.pos.x + _vFwd.x * 22,
        this.pos.y + 1.05 + slopeRise * 22,
        this.pos.z + _vFwd.z * 22,
      );
      this.camera.up.set(0, 1, 0);
      this.camera.position.copy(_vCamTarget);
      this.camera.lookAt(_vLookTarget);
      this.applyCameraShake(dt, speedKmh, slipAngleDeg, 0.38);
      const targetFov = this.getResponsiveFov(66 + Math.min(14, speedKmh * 0.08));
      const nextFov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
      if (Math.abs(nextFov - this.camera.fov) > 0.02) {
        this.camera.fov = nextFov;
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    // Velocity-blended chase / drift camera following road elevation cleanly
    const velMag = this.vel.length();
    let camDirX = _vFwd.x;
    let camDirZ = _vFwd.z;
    if (velMag > 4) {
      const vxNorm = this.vel.x / velMag;
      const vzNorm = this.vel.z / velMag;
      const blend = this.cameraMode === 'drift' ? 0.58 : 0.35;
      camDirX = THREE.MathUtils.lerp(_vFwd.x, vxNorm, blend);
      camDirZ = THREE.MathUtils.lerp(_vFwd.z, vzNorm, blend);
      const len = Math.hypot(camDirX, camDirZ) || 1;
      camDirX /= len;
      camDirZ /= len;
    }

    const portraitPad = (this.camera.aspect || 1.77) < 0.85 ? 1.15 : 0;
    const backDist = (this.cameraMode === 'drift' ? 8.2 : 7.0) + portraitPad;
    const camHeight = (this.cameraMode === 'drift' ? 3.25 : 2.65) + portraitPad * 0.35;
    const dampLambda = this.cameraMode === 'drift' ? 6.2 : 8.5;

    _vCamTarget.set(
      this.pos.x - camDirX * backDist,
      this.pos.y + camHeight - Math.sin(-this.carSlopePitch) * 2.2,
      this.pos.z - camDirZ * backDist,
    );
    _vLookTarget.set(
      this.pos.x + _vFwd.x * 4.5,
      this.pos.y + 0.95 + Math.sin(-this.carSlopePitch) * 2.5,
      this.pos.z + _vFwd.z * 4.5,
    );

    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, _vCamTarget.x, dampLambda, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, _vCamTarget.y, dampLambda, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, _vCamTarget.z, dampLambda, dt);

    this.camLook.x = THREE.MathUtils.damp(this.camLook.x, _vLookTarget.x, 12, dt);
    this.camLook.y = THREE.MathUtils.damp(this.camLook.y, _vLookTarget.y, 12, dt);
    this.camLook.z = THREE.MathUtils.damp(this.camLook.z, _vLookTarget.z, 12, dt);

    this.camera.up.set(0, 1, 0);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    this.applyCameraShake(
      dt,
      speedKmh,
      slipAngleDeg,
      this.cameraMode === 'drift' ? 1.15 : 0.95,
    );

    const targetFov = this.getResponsiveFov(60 + Math.min(15, speedKmh * 0.085));
    const nextFov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5, dt);
    if (Math.abs(nextFov - this.camera.fov) > 0.02) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }
  }

  private updateTracksideAnchor(atTime: number): void {
    if (!this.replayClip) return;
    sampleReplayClip(this.replayClip, Math.min(this.replayClip.duration, atTime + 0.9), _replaySample);
    const samplePos = _vLookTarget.set(_replaySample.posX, _replaySample.posY, _replaySample.posZ);
    const closest = this.track.getClosestSample(samplePos);
    const side = closest.lateralOffset >= 0 ? -1 : 1;
    _tracksideAnchor.set(
      closest.sample.point.x + closest.sample.right.x * side * 12.2 + closest.sample.flatTangent.x * 16,
      closest.surfaceY + 2.25,
      closest.sample.point.z + closest.sample.right.z * side * 12.2 + closest.sample.flatTangent.z * 16,
    );
  }

  private stepReplay(dt: number): {
    speedKmh: number;
    rpmRatio: number;
    gear: string;
    slipAngleDeg: number;
    isDrifting: boolean;
    progressNorm: number;
  } {
    const clip = this.replayClip!;
    if (!this.replayPaused) {
      this.replayTime += dt * this.replaySpeed;
      if (this.videoExportActive && this.videoExportOnProgress) {
        const pct = Math.min(1, this.replayTime / Math.max(0.1, clip.duration));
        this.videoExportOnProgress(pct);
      }
      if (this.replayTime >= clip.duration) {
        if (this.videoExportActive) {
          this.replayTime = clip.duration;
          this.replayPaused = true;
          this.videoExportFinishFn?.();
        } else {
          this.replayTime = 0;
          this.replayAutoCutIndex = -1;
          this.replaySmokeAccum = 0;
          this.effects.clearSkids();
          this.effects.clearSmoke();
          this.updateTracksideAnchor(0);
        }
      }
    }

    sampleReplayClip(clip, this.replayTime, _replaySample);
    this.pos.set(_replaySample.posX, _replaySample.posY, _replaySample.posZ);
    this.yaw = _replaySample.yaw;
    this.steerAngle = _replaySample.steerAngle;

    const closest = this.track.getClosestSample(this.pos);
    this.updateCarGroundOrientation(
      Number.isFinite(_replaySample.posY) ? _replaySample.posY : closest.surfaceY,
      closest.slopeGradX,
      closest.slopeGradZ,
      dt,
      true,
    );
    this.carRig.chassisGroup.rotation.z = _replaySample.bodyRoll;
    this.carRig.chassisGroup.rotation.x = _replaySample.bodyPitch;

    for (const pivot of this.carRig.frontWheelSteerPivots) {
      pivot.rotation.y = _replaySample.steerAngle;
    }
    for (const wheel of this.carRig.wheelSpinMeshes) {
      wheel.rotation.x = _replaySample.wheelSpin;
    }

    this.carRig.brakeLightMaterial.emissiveIntensity =
      _replaySample.brake || _replaySample.handbrake ? 3.8 : 1.3;

    if (_replaySample.exhaustFlame && !this.replayPaused) {
      this.carRig.exhaustFlame.visible = true;
      const flicker = 0.72 + Math.random() * 0.55;
      this.carRig.exhaustFlame.scale.set(flicker, flicker, 0.8 + Math.random() * 0.8);
    } else {
      this.carRig.exhaustFlame.visible = false;
    }

    _vFwd.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    _vRight.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    this.carHeadlight.position.set(
      this.pos.x + _vFwd.x * 1.9,
      this.pos.y + 0.78,
      this.pos.z + _vFwd.z * 1.9,
    );
    this.carHeadlight.target.position.set(
      this.pos.x + _vFwd.x * 26,
      this.pos.y + 0.1 + Math.sin(-this.carSlopePitch) * 24,
      this.pos.z + _vFwd.z * 26,
    );

    this.keyLight.position.set(this.pos.x + 42, this.pos.y + 68, this.pos.z + 32);
    this.keyLight.target.position.copy(this.pos);

    // Compute instantaneous velocity direction between replay samples for accurate tire trails
    const dx = this.pos.x - this.replayPrevPosX;
    const dz = this.pos.z - this.replayPrevPosZ;
    const stepDist = Math.hypot(dx, dz);
    const travelYaw = stepDist > 0.02 ? Math.atan2(dx, dz) : this.yaw;
    this.replayPrevPosX = this.pos.x;
    this.replayPrevPosZ = this.pos.z;

    const replaySlipThresholdMet =
      _replaySample.speedKmh >= DRIFT_SMOKE_MIN_SPEED_KMH &&
      (_replaySample.slipAngleDeg >= DRIFT_SMOKE_SLIP_THRESHOLD_DEG ||
        (_replaySample.isDrifting && _replaySample.handbrake));

    const slipIntensity = replaySlipThresholdMet
      ? THREE.MathUtils.clamp(
          0.22 +
            THREE.MathUtils.clamp(
              (_replaySample.slipAngleDeg - DRIFT_SMOKE_SLIP_THRESHOLD_DEG) /
                (DRIFT_SMOKE_FULL_SLIP_DEG - DRIFT_SMOKE_SLIP_THRESHOLD_DEG),
              0,
              1,
            ) *
              0.72 +
            (_replaySample.handbrake ? 0.22 : 0),
          0.2,
          1.0,
        )
      : 0;

    const replayRearLoss =
      replaySlipThresholdMet ||
      (_replaySample.speedKmh >= 16 && _replaySample.slipAngleDeg >= 5.5) ||
      (_replaySample.brake && _replaySample.speedKmh > 46);
    const replayFrontLoss = _replaySample.brake && _replaySample.speedKmh > 46;
    const replayDecalIntensity = replaySlipThresholdMet
      ? slipIntensity
      : replayFrontLoss
        ? THREE.MathUtils.clamp(_replaySample.speedKmh / 130, 0.32, 0.72)
        : THREE.MathUtils.clamp((_replaySample.slipAngleDeg - 5.0) / 10, 0.16, 0.36);

    if (!this.replayPaused) {
      const effQuality = this.getEffectiveQuality();
      const decalStepDist = effQuality === 'low' ? 0.72 : 0.42;

      for (const [streamId, side] of [
        ['playerRL', 0.84],
        ['playerRR', -0.84],
      ] as const) {
        _vTrailPos.set(
          this.pos.x - _vFwd.x * 1.3 + _vRight.x * side,
          0,
          this.pos.z - _vFwd.z * 1.3 + _vRight.z * side,
        );
        const wheelSurfaceY =
          closest.surfaceY +
          (_vTrailPos.x - this.pos.x) * closest.slopeGradX +
          (_vTrailPos.z - this.pos.z) * closest.slopeGradZ;
        this.effects.updateTireDecal(
          streamId,
          _vTrailPos.x,
          wheelSurfaceY,
          _vTrailPos.z,
          travelYaw,
          replayDecalIntensity,
          replayRearLoss,
          decalStepDist,
        );
      }

      for (const [streamId, side] of [
        ['playerFL', 0.84],
        ['playerFR', -0.84],
      ] as const) {
        _vTrailPos.set(
          this.pos.x + _vFwd.x * 1.32 + _vRight.x * side,
          0,
          this.pos.z + _vFwd.z * 1.32 + _vRight.z * side,
        );
        const wheelSurfaceY =
          closest.surfaceY +
          (_vTrailPos.x - this.pos.x) * closest.slopeGradX +
          (_vTrailPos.z - this.pos.z) * closest.slopeGradZ;
        this.effects.updateTireDecal(
          streamId,
          _vTrailPos.x,
          wheelSurfaceY,
          _vTrailPos.z,
          travelYaw,
          replayDecalIntensity,
          replayFrontLoss,
          decalStepDist,
        );
      }

      const replaySmokeSetting = this.settings.tireSmokeEnabled
        ? THREE.MathUtils.clamp(this.settings.tireSmokeIntensity ?? 1.0, 0, 1)
        : 0;
      if (slipIntensity > 0.12 && replaySmokeSetting > 0.01) {
        const qualityScale =
          effQuality === 'low' ? 0.42 : effQuality === 'medium' ? 0.75 : 1.0;
        const emitRateHz = (16 + slipIntensity * 34) * qualityScale * replaySmokeSetting;
        this.replaySmokeAccum += dt * this.replaySpeed * emitRateHz;
        if (this.replaySmokeAccum >= 1) {
          const puffsPerTire = Math.min(2, Math.floor(this.replaySmokeAccum));
          this.replaySmokeAccum -= puffsPerTire;
          const kickBack = 1.6 + slipIntensity * 2.6;
          for (let p = 0; p < puffsPerTire; p++) {
            for (const side of [-0.84, 0.84]) {
              _vTireOffset
                .set(side, 0.14, -1.3)
                .applyEuler(this.carRig.root.rotation)
                .add(this.pos);
              this.effects.spawnSmokePuff({
                x: _vTireOffset.x,
                y: _vTireOffset.y,
                z: _vTireOffset.z,
                vx: -_vFwd.x * kickBack,
                vy: 0.7 + slipIntensity * 1.1,
                vz: -_vFwd.z * kickBack,
                intensity: slipIntensity,
              });
            }
          }
        }
      } else {
        this.replaySmokeAccum = 0;
      }
    }

    if (!this.replayPaused) {
      this.audio.update(_replaySample.rpmRatio, _replaySample.throttle, slipIntensity);
    }

    this.updateReplayCamera(dt, travelYaw);

    return {
      speedKmh: _replaySample.speedKmh,
      rpmRatio: _replaySample.rpmRatio,
      gear: _replaySample.gear,
      slipAngleDeg: _replaySample.slipAngleDeg,
      isDrifting: _replaySample.isDrifting,
      progressNorm: closest.sample.t,
    };
  }

  private updateReplayCamera(dt: number, travelYaw: number): void {
    const AUTO_ANGLES: Array<Exclude<ReplayCameraMode, 'auto'>> = [
      'trackside',
      'lowWheel',
      'drone',
      'heli',
    ];
    let activeAngle: Exclude<ReplayCameraMode, 'auto'>;
    if (this.replayCameraMode === 'auto') {
      const cutIdx = Math.floor(this.replayTime / 3.6) % AUTO_ANGLES.length;
      activeAngle = AUTO_ANGLES[cutIdx];
      if (cutIdx !== this.replayAutoCutIndex) {
        this.replayAutoCutIndex = cutIdx;
        if (activeAngle === 'trackside') {
          this.updateTracksideAnchor(this.replayTime);
        }
      }
    } else {
      activeAngle = this.replayCameraMode;
    }

    _vFwd.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    _vRight.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    this.camera.up.set(0, 1, 0);
    let targetFov = 58;
    if (activeAngle === 'trackside') {
      const distSq = this.pos.distanceToSquared(_tracksideAnchor);
      if (distSq > 48 * 48) {
        this.updateTracksideAnchor(this.replayTime);
      }
      this.camera.position.copy(_tracksideAnchor);
      _vLookTarget.set(this.pos.x, this.pos.y + 0.8, this.pos.z);
      this.camera.lookAt(_vLookTarget);
      const dist = Math.sqrt(this.pos.distanceToSquared(_tracksideAnchor));
      targetFov = THREE.MathUtils.clamp(56 - dist * 0.35, 36, 54);
    } else if (activeAngle === 'lowWheel') {
      const sideSign = _replaySample.steerAngle >= 0 ? -1 : 1;
      _vCamTarget.set(
        this.pos.x - _vFwd.x * 2.75 + _vRight.x * sideSign * 2.05,
        this.pos.y + 0.68,
        this.pos.z - _vFwd.z * 2.75 + _vRight.z * sideSign * 2.05,
      );
      _vLookTarget.set(
        this.pos.x + _vFwd.x * 1.4,
        this.pos.y + 0.62,
        this.pos.z + _vFwd.z * 1.4,
      );
      this.camera.position.copy(_vCamTarget);
      this.camera.lookAt(_vLookTarget);
      if (!this.replayPaused) {
        this.applyCameraShake(
          dt * this.replaySpeed,
          _replaySample.speedKmh,
          _replaySample.slipAngleDeg,
          0.75,
        );
      }
      targetFov = 68;
    } else if (activeAngle === 'heli') {
      const orbitAngle = this.replayTime * 0.25;
      _vCamTarget.set(
        this.pos.x + Math.sin(orbitAngle) * 16.5,
        this.pos.y + 11.2,
        this.pos.z + Math.cos(orbitAngle) * 16.5,
      );
      _vLookTarget.set(this.pos.x, this.pos.y + 0.8, this.pos.z);
      this.camPos.x = THREE.MathUtils.damp(this.camPos.x, _vCamTarget.x, 6, dt);
      this.camPos.y = THREE.MathUtils.damp(this.camPos.y, _vCamTarget.y, 6, dt);
      this.camPos.z = THREE.MathUtils.damp(this.camPos.z, _vCamTarget.z, 6, dt);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(_vLookTarget);
      targetFov = 50;
    } else {
      // FPV Drone chase offset to the outside of the drift trajectory
      const vx = Math.sin(travelYaw);
      const vz = Math.cos(travelYaw);
      const sideSign = _replaySample.steerAngle >= 0 ? -1 : 1;
      _vCamTarget.set(
        this.pos.x - vx * 7.8 + _vRight.x * sideSign * 2.4,
        this.pos.y + 3.2,
        this.pos.z - vz * 7.8 + _vRight.z * sideSign * 2.4,
      );
      _vLookTarget.set(
        this.pos.x + _vFwd.x * 2.8,
        this.pos.y + 0.9,
        this.pos.z + _vFwd.z * 2.8,
      );
      this.camPos.x = THREE.MathUtils.damp(this.camPos.x, _vCamTarget.x, 7.5, dt);
      this.camPos.y = THREE.MathUtils.damp(this.camPos.y, _vCamTarget.y, 7.5, dt);
      this.camPos.z = THREE.MathUtils.damp(this.camPos.z, _vCamTarget.z, 7.5, dt);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(_vLookTarget);
      if (!this.replayPaused) {
        this.applyCameraShake(
          dt * this.replaySpeed,
          _replaySample.speedKmh,
          _replaySample.slipAngleDeg,
          0.55,
        );
      }
      targetFov = 64;
    }

    const nextFov = THREE.MathUtils.damp(this.camera.fov, this.getResponsiveFov(targetFov), 8, dt);
    if (Math.abs(nextFov - this.camera.fov) > 0.02) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }
  }

  private getResponsiveFov(baseVerticalFov: number): number {
    const aspect = this.camera.aspect || 1.77;
    if (aspect >= 1.25) return baseVerticalFov;
    const clampedAspect = Math.max(0.45, aspect);
    const halfBaseRad = THREE.MathUtils.degToRad(baseVerticalFov * 0.5);
    const boost = Math.pow(1.25 / clampedAspect, 0.62);
    const adaptedRad = 2 * Math.atan(Math.tan(halfBaseRad) * boost);
    return THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(adaptedRad), baseVerticalFov, 94);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = requestAnimationFrame(cb);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const nowMs = performance.now();
    if (this.lastRafCallbackMs > 0) {
      const rafDelta = nowMs - this.lastRafCallbackMs;
      if (rafDelta > 2.5 && rafDelta < 100) {
        if (rafDelta < 7.5) {
          this.detectedDisplayHz = 144;
          this.slowRafStreak = 0;
        } else if (rafDelta < 9.6) {
          if (this.detectedDisplayHz < 120) this.detectedDisplayHz = 120;
          this.slowRafStreak = 0;
        } else if (rafDelta < 12.8) {
          if (this.detectedDisplayHz < 90) this.detectedDisplayHz = 90;
          this.slowRafStreak = 0;
        } else {
          this.slowRafStreak++;
          if (this.slowRafStreak > 120 && this.detectedDisplayHz > 60) {
            this.detectedDisplayHz = 60;
            this.slowRafStreak = 0;
          }
        }
      }
    }
    this.lastRafCallbackMs = nowMs;

    // Keep 120 FPS natively unlocked on <=120Hz screens so software pacing never drops frames to 60 FPS;
    // enforce interval limiter cleanly for 30/60 FPS caps or >120Hz panels.
    const shouldGateFps =
      !this.isSoftwareGl &&
      this.settings.fpsLimit > 0 &&
      (this.settings.fpsLimit < 120 || this.detectedDisplayHz > this.settings.fpsLimit + 6);
    if (shouldGateFps) {
      const minIntervalMs = 1000 / this.settings.fpsLimit;
      const tolerance = this.settings.fpsLimit >= 120 ? minIntervalMs * 0.46 : 3.2;
      if (this.fpsNextFrameMs > 0 && nowMs + tolerance < this.fpsNextFrameMs) {
        this.frameId = requestAnimationFrame(this.tick);
        return;
      }
      this.fpsNextFrameMs = Math.max(nowMs, (this.fpsNextFrameMs || nowMs) + minIntervalMs);
    } else {
      this.fpsNextFrameMs = 0;
    }

    const workStartMs = performance.now();
    const frameGapMs = this.lastFrameTimeMs > 0 ? nowMs - this.lastFrameTimeMs : 16.6;
    this.lastFrameTimeMs = nowMs;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    this.animTime += dt;

    if (this.adaptiveUpgradeCooldownSec > 0) {
      this.adaptiveUpgradeCooldownSec = Math.max(0, this.adaptiveUpgradeCooldownSec - dt);
    }
    if (this.shadowUpgradeCooldownSec > 0) {
      this.shadowUpgradeCooldownSec = Math.max(0, this.shadowUpgradeCooldownSec - dt);
    }

    // Measure live FPS & work budget every 400ms; dynamically scale graphics DOWN and UP while keeping FPS smooth
    const requestedCeiling =
      this.settings.fpsLimit > 0 ? this.settings.fpsLimit : this.detectedDisplayHz;
    const effectiveTargetFps = Math.min(requestedCeiling, this.detectedDisplayHz);
    const frameBudgetMs = 1000 / Math.max(30, effectiveTargetFps);
    if (frameGapMs < 150 && frameGapMs > frameBudgetMs * 1.68) {
      this.stutterFrameCount++;
    }

    this.fpsSampleFrames++;
    const fpsElapsed = nowMs - this.fpsSampleStartMs;
    if (fpsElapsed >= 400) {
      this.measuredFps = Math.round((this.fpsSampleFrames * 1000) / fpsElapsed);
      const avgWorkMs = this.frameWorkMsSum / Math.max(1, this.fpsSampleFrames);
      const stutters = this.stutterFrameCount;
      this.fpsSampleFrames = 0;
      this.frameWorkMsSum = 0;
      this.stutterFrameCount = 0;
      this.fpsSampleStartMs = nowMs;

      if (!this.isSoftwareGl && this.settings.autoGraphics && !document.hidden) {
        const isSevereLag =
          this.measuredFps < effectiveTargetFps * 0.65 ||
          avgWorkMs > frameBudgetMs * 0.94;
        const isLagging =
          isSevereLag ||
          this.measuredFps < effectiveTargetFps * 0.86 ||
          avgWorkMs > frameBudgetMs * 0.72 ||
          stutters >= 2;
        const isSmooth =
          !isLagging &&
          this.measuredFps >= effectiveTargetFps * 0.94 &&
          avgWorkMs < frameBudgetMs * 0.52 &&
          stutters === 0;

        if (isLagging) {
          this.adaptiveHighFpsStreak = 0;
          this.adaptiveLowFpsStreak += isSevereLag ? 2 : 1;
          if (this.adaptiveLowFpsStreak >= 2 && this.adaptiveTier < 4) {
            const prevTier = this.adaptiveTier;
            const prevEffQuality = this.getEffectiveQuality();
            this.adaptiveTier = Math.min(4, this.adaptiveTier + 1);
            this.adaptiveLowFpsStreak = 0;
            this.adaptiveUpgradeCooldownSec = 5.0;
            if (prevTier <= 2 && this.adaptiveTier >= 3) {
              this.shadowUpgradeCooldownSec = 14.0;
            }
            this.applyGraphicsQuality(this.settings.graphicsQuality);
            const nextEffQuality = this.getEffectiveQuality();
            if (nextEffQuality !== prevEffQuality) {
              this.weatherEffects.setWeather(this.weather, this.atmosphere, nextEffQuality);
            }
          }
        } else if (isSmooth) {
          this.adaptiveLowFpsStreak = 0;
          if (this.adaptiveTier > 0 && this.adaptiveUpgradeCooldownSec <= 0) {
            const nextCandidateTier = this.adaptiveTier - 1;
            const crossesShadowBoundary = this.adaptiveTier >= 3 && nextCandidateTier <= 2;
            if (!crossesShadowBoundary || this.shadowUpgradeCooldownSec <= 0) {
              this.adaptiveHighFpsStreak++;
              if (this.adaptiveHighFpsStreak >= 6) {
                const prevEffQuality = this.getEffectiveQuality();
                this.adaptiveTier = nextCandidateTier;
                this.adaptiveHighFpsStreak = 0;
                this.adaptiveUpgradeCooldownSec = 3.5;
                this.applyGraphicsQuality(this.settings.graphicsQuality);
                const nextEffQuality = this.getEffectiveQuality();
                if (nextEffQuality !== prevEffQuality) {
                  this.weatherEffects.setWeather(this.weather, this.atmosphere, nextEffQuality);
                }
              }
            }
          }
        } else {
          this.adaptiveLowFpsStreak = 0;
          this.adaptiveHighFpsStreak = Math.max(0, this.adaptiveHighFpsStreak - 1);
        }
      }
    }

    if (this.eventBannerTimer > 0) {
      this.eventBannerTimer -= dt;
      if (this.eventBannerTimer <= 0) {
        this.lastEventText = null;
        this.lastEventTone = null;
      }
    }

    const engineShouldBeActive =
      !document.hidden &&
      !this.photoModeActive &&
      (this.isPlaying ||
        (!this.isPlaying && this.engineRunning) ||
        (this.replayActive && !this.replayPaused));
    this.audio.setEngineActive(engineShouldBeActive);

    let phys = this.photoFrozenPhys;
    if (this.photoModeActive) {
      this.traffic?.setVisible(!this.replayActive);
      this.updatePhotoCamera(dt);
      this.track.updateScenery(0, this.pos, false);
      this.weatherEffects.update(0, this.pos, Math.sin(this.yaw), Math.cos(this.yaw), 0);
      this.effects.update(0, this.camera.quaternion);
      this.audio.update(0.16, false, 0, this.weather, this.engineRunning);
    } else {
      this.traffic?.setVisible(!this.replayActive);
      if (!this.replayActive) {
        this.traffic?.update(dt, this.track, this.isPlaying, this.pos);
      }
      phys = this.replayActive
        ? this.stepReplay(dt)
        : this.gameMode === 'tribute' && this.tributePhase === 'cinematic'
          ? this.stepTributeCinematic(dt)
          : (() => {
              const p = this.stepPhysics(dt);
              if (this.gameMode === 'tribute') {
                this.stepFriendOneWay(dt);
              } else {
                this.stepBotAi(dt);
              }
              if (!(this.gameMode === 'tribute' && this.tributePhase === 'cinematic')) {
                this.updateCamera(dt, p.speedKmh, p.slipAngleDeg);
              }
              return p;
            })();
      this.photoFrozenPhys = phys;

      this.syncDriverState();
      const showSakuraPetals =
        this.atmosphere === 'sakura' && this.getEffectiveQuality() !== 'low';
      this.track.updateScenery(dt, this.pos, showSakuraPetals);
      this.weatherEffects.update(
        this.replayActive && this.replayPaused ? 0 : dt * (this.replayActive ? this.replaySpeed : 1),
        this.pos,
        Math.sin(this.yaw),
        Math.cos(this.yaw),
        this.vel.length(),
      );
      this.effects.update(
        this.replayActive && this.replayPaused ? 0 : dt * (this.replayActive ? this.replaySpeed : 1),
        this.camera.quaternion,
      );
    }

    this.renderer.render(this.scene, this.camera);
    this.frameWorkMsSum += performance.now() - workStartMs;

    // Emit HUD updates dynamically (20Hz when smooth, ~12Hz under heavy mobile load) to prevent React GC stutter
    const activeTierNow = this.getActiveGraphicsTier();
    const hudInterval = activeTierNow >= 4 ? 0.085 : activeTierNow >= 3 ? 0.065 : 0.05;
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= hudInterval) {
      this.hudEmitTimer = 0;
      const bestPoints = this.replayRecorder.peekBestPoints();
      const recentDur = this.replayRecorder.getRecentDuration();
      const activeTier = this.getActiveBotTier();
      const totalLapsRequired = this.track.isClosed ? 2 : 1;
      const raceDistTotal = this.track.isClosed
        ? this.track.totalLength * 2
        : this.track.totalLength *
          ((this.track.finishIndex - this.track.startIndex) /
            Math.max(1, this.track.samples.length));
      const gapMeters = Math.round(
        (this.playerRaceProgress - this.botRaceProgress) * raceDistTotal,
      );
      const playerPosition: 1 | 2 =
        this.raceWinner === 'player'
          ? 1
          : this.raceWinner === 'bot'
            ? 2
            : this.playerRaceProgress >= this.botRaceProgress
              ? 1
              : 2;

      const isTribute = this.gameMode === 'tribute';
      const friendOrBotPos = isTribute ? this.friendPos : this.botPos;
      const friendOrBotYaw = isTribute ? this.friendYaw : this.botYaw;
      const tributeDistanceToFork = Math.max(0, Math.round(20 - this.pos.z));
      const tributeCaption =
        this.tributePhase !== 'cinematic'
          ? ''
          : this.tributeBeat === 'slowing'
            ? 'Memperlahankan kereta di hujung jalan 1-hala...'
            : this.tributeBeat === 'glance'
              ? this.tributeCinematicTime < 5.5
                ? 'Berhenti sejenak di persimpangan... saling berpandangan.'
                : 'Setiap jalan ada destinasinya. Jumpa lagi, sahabat.'
              : 'Dua laluan berasingan — selamanya bersama dalam kenangan.';

      this.onTelemetry({
        speedKmh: phys.speedKmh,
        rpmRatio: phys.rpmRatio,
        gear: phys.gear,
        slipAngleDeg: phys.slipAngleDeg,
        isDrifting: phys.isDrifting,
        isParked: this.isParked,
        activeDriftPoints: this.replayActive
          ? _replaySample.activeDriftPoints
          : Math.round(this.activeDriftPoints),
        comboMultiplier: this.replayActive
          ? _replaySample.comboMultiplier
          : this.comboMultiplier,
        totalScore: this.totalScore,
        bestScore: this.bestScore,
        lapCount: this.lapCount,
        currentLapTime: this.currentLapTime,
        bestLapTime: this.bestLapTime,
        lastEventText: this.lastEventText,
        lastEventTone: this.lastEventTone,
        progressNorm: phys.progressNorm,
        altitudeMeters: Math.round(this.pos.y),
        fps: this.measuredFps,
        effectiveQuality: this.getEffectiveQuality(),
        effectiveRenderScale: this.appliedRenderScalePct,
        weather: this.weather,
        photo: {
          active: this.photoModeActive,
          zoomFov: Math.round(this.photoZoomFov),
          distance: Math.round(this.photoTargetDist * 10) / 10,
          exposure: Math.round(this.photoExposure * 100) / 100,
          rollDeg: Math.round(this.photoRollDeg),
          filter: this.photoFilter,
        },
        replay: {
          active: this.replayActive,
          paused: this.replayPaused,
          speed: this.replaySpeed,
          currentTime: this.replayTime,
          duration: this.replayClip?.duration ?? 0,
          cameraMode: this.replayCameraMode,
          clipSource: this.replayClipSource,
          clipPoints: this.replayClip?.points ?? 0,
          clipPeakAngle: this.replayClip?.peakAngle ?? 0,
          clipCarName: this.replayClip?.carName ?? this.carSpec.name,
          hasBestDrift: bestPoints > 0,
          bestDriftPoints: bestPoints,
          hasRecentRun: recentDur >= 1.0,
          recentDuration: recentDur,
          replaySteer: _replaySample.steerAnalog,
          replayThrottle: _replaySample.throttle,
          replayBrake: _replaySample.brake,
          replayHandbrake: _replaySample.handbrake,
          replayClutch: Boolean(_replaySample.clutch),
        },
        race: {
          mode: this.gameMode,
          botLevel: this.botLevel,
          botName: isTribute ? 'Brian' : activeTier.name,
          botTitle: isTribute ? 'Sahabat 1-Hala' : activeTier.title,
          botCarName: isTribute ? this.friendCarName : activeTier.carName,
          botAccentHex: isTribute ? '#f8fafc' : activeTier.accentHex,
          difficultyLabel: isTribute ? 'Sinematik' : activeTier.difficultyLabel,
          phase: this.racePhase,
          countdownSec: Math.max(0, Math.ceil(this.raceCountdownTimer)),
          countdownProgress:
            this.racePhase === 'countdown' && this.raceCountdownTimer > 0
              ? THREE.MathUtils.clamp(
                  Math.ceil(this.raceCountdownTimer) - this.raceCountdownTimer,
                  0,
                  1,
                )
              : 0,
          goBannerActive: this.raceGoTimer > 0,
          playerPosition,
          gapMeters,
          playerRaceProgress: this.playerRaceProgress,
          botRaceProgress: this.botRaceProgress,
          totalLapsRequired,
          playerLap: this.playerRaceLap,
          botLap: this.botLap,
          winner: this.raceWinner,
          raceElapsedTime: this.raceElapsedTime,
          playerFinishTime: this.playerFinishTime,
          botFinishTime: this.botFinishTime,
          highestBotBeaten: this.highestBotBeaten,
          minimap: {
            mapId: this.mapId,
            isClosed: this.track.isClosed,
            points: this.track.minimapPoints,
            extraPoints: this.track.extraMinimapPoints,
            startPos: this.track.minimapStartPos,
            finishPos: this.track.minimapFinishPos,
            playerPos: this.track.projectToMinimap(this.pos.x, this.pos.z),
            playerYaw: this.yaw,
            botPos: this.track.projectToMinimap(friendOrBotPos.x, friendOrBotPos.z),
            botYaw: friendOrBotYaw,
          },
        },
        tribute: {
          phase: this.tributePhase,
          beat: this.tributeBeat,
          cinematicTime: this.tributeCinematicTime,
          cinematicDuration: this.tributeCinematicDuration,
          distanceToForkMeters: tributeDistanceToFork,
          musicActive: this.audio.isTributeMusicPlaying(),
          customAudioName: this.audio.getCustomAudioName(),
          friendCarName: this.friendCarName,
          captionText: tributeCaption,
        },
        career: this.careerSnapshot,
        dailyChallenge: this.refreshDailyTimerAndRollover(),
        carSkinId: this.carSkinId,
        playerSkinId: this.playerSkinId,
        transmission: this.carSpec.transmission,
        manualGear: this.manualGear,
        autoMode: this.autoMode,
        effectiveGearNum:
          this.carSpec.transmission === 'manual'
            ? this.manualGear >= '1' && this.manualGear <= '6'
              ? parseInt(this.manualGear, 10)
              : 0
            : this.autoMode === 'D'
              ? this.effectiveAutoGear
              : 0,
        rpmActual: this.actualRpm,
        redlineRpm: this.carSpec.redlineRpm,
        hasClutch: Boolean(this.carSpec.hasClutch),
        clutchPressed: this.clutchPressed || (!this.isPlaying && this.isClutchHeldNow()),
        clutchPrimed: this.isClutchPrimedForIgnition(),
        clutchPressure: Math.max(
          this.clutchPressure,
          !this.isPlaying ? this.getRequestedClutchLevel() : 0,
        ),
        clutchKickCharge: this.clutchRevCharge,
        clutchBiteEngage:
          this.carSpec.hasClutch && this.clutchLevel > 0.06 && this.clutchLevel < 0.72
            ? THREE.MathUtils.clamp((0.72 - this.clutchLevel) / 0.64, 0, 1)
            : 0,
        clutchHopActive: this.clutchHopTimer > 0,
        throttlePressed: this.throttlePressed,
        throttlePressure: this.throttlePressure,
        engineRunning: this.engineRunning,
        engineStalled: this.engineStalled,
        lowRpmWarning: this.lowRpmWarning,
        engineHealth: Math.round(this.engineHealth),
        gearboxHealth: Math.round(this.gearboxHealth),
        clutchHealth: Math.round(this.clutchHealth),
        tyreHealth: Math.round(this.tyreHealth),
        brakeHealth: Math.round(this.brakeHealth),
        fuelLevel: Math.round(this.fuelLevel),
        brakeTemp: Math.round(this.brakeTemp * 100) / 100,
        clutchTemp: Math.round(this.clutchTemp * 100) / 100,
        gearGrindActive: this.gearGrindTimer > 0,
        isBrokenDown: this.isBrokenDown(),
        canRepair: this.canRepairNow(),
      });
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private computeRaceProgress(
    sampleIdx: number,
    lap: number,
    reachedMid: boolean,
    finished: boolean,
  ): number {
    if (finished) return 1;
    const total = this.track.samples.length;
    if (this.track.isClosed) {
      let rel = (sampleIdx - this.track.startIndex + total) % total;
      if (!reachedMid && rel > total * 0.78) {
        rel = 0;
      }
      const lapFrac = rel / total;
      return THREE.MathUtils.clamp((lap - 1 + lapFrac) / 2, 0, 0.999);
    }
    const span = Math.max(1, this.track.finishIndex - this.track.startIndex);
    return THREE.MathUtils.clamp((sampleIdx - this.track.startIndex) / span, 0, 0.999);
  }

  private finishPlayerRace(): void {
    this.playerRaceFinished = true;
    this.playerFinishTime = this.raceElapsedTime;
    this.playerRaceProgress = 1;
    if (!this.raceWinner) {
      this.raceWinner = 'player';
      const bonus = 1000 * this.botLevel;
      this.totalScore += bonus;
      this.recordCareerScoreEvent(bonus);
      if (this.botLevel > this.highestBotBeaten) {
        this.highestBotBeaten = this.botLevel;
        try {
          localStorage.setItem(HIGHEST_BOT_KEY, String(this.highestBotBeaten));
        } catch {
          // ignore storage error
        }
      }
      this.triggerEvent(`MENANG VS BOT LV.${this.botLevel}! +${bonus.toLocaleString()}`, 'amber');
      this.advanceDailyProgress('race_wins', 1, 'add');
    } else {
      this.triggerEvent(`TAMAT TEMPAT KE-2 VS BOT LV.${this.botLevel}`, 'red');
    }
    this.racePhase = 'finished';
  }

  private beginFreshCareerSession(): void {
    this.sessionId = `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    this.sessionRecorded = false;
    this.sessionScore = 0;
    this.sessionBestSingleDrift = 0;
    this.sessionPeakAngleDeg = 0;
    this.sessionPeakSpeedKmh = 0;
  }

  private syncCareerSnapshot(): void {
    this.careerSnapshot = {
      ...this.careerRecords,
      trackRecords: { ...this.careerRecords.trackRecords },
      sessions: this.careerRecords.sessions.map((s) => ({ ...s })),
    };
  }

  private saveCareerRecords(): void {
    this.syncCareerSnapshot();
    try {
      localStorage.setItem(CAREER_RECORDS_KEY, JSON.stringify(this.careerRecords));
      localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
    } catch {
      // ignore storage errors
    }
  }

  private recordCareerScoreEvent(pointsAdded: number, singleDriftPoints = 0): void {
    if (pointsAdded <= 0 && singleDriftPoints <= 0) return;
    this.sessionScore += pointsAdded;
    this.careerRecords.cumulativeDriftScore += pointsAdded;

    if (singleDriftPoints > this.sessionBestSingleDrift) {
      this.sessionBestSingleDrift = singleDriftPoints;
    }
    if (this.sessionScore > this.careerRecords.bestOverallScore) {
      this.careerRecords.bestOverallScore = this.sessionScore;
    }
    if (singleDriftPoints > this.careerRecords.bestSingleDrift) {
      this.careerRecords.bestSingleDrift = singleDriftPoints;
    }
    if (this.sessionPeakAngleDeg > this.careerRecords.peakDriftAngleDeg) {
      this.careerRecords.peakDriftAngleDeg = this.sessionPeakAngleDeg;
    }
    if (!this.sessionRecorded) {
      this.sessionRecorded = true;
      this.careerRecords.totalSessions += 1;
    }

    const mapSpec = TRACK_MAPS.find((m) => m.id === this.mapId);
    const mapLabel = mapSpec?.shortLabel ?? this.mapId;
    const entry: CareerRecordEntry = {
      id: this.sessionId,
      sessionScore: this.sessionScore,
      bestSingleDrift: this.sessionBestSingleDrift,
      peakAngleDeg: this.sessionPeakAngleDeg,
      peakSpeedKmh: this.sessionPeakSpeedKmh,
      bestLapTime: this.bestLapTime,
      carId: this.carSpec.id,
      carName: this.carSpec.name,
      mapId: this.mapId,
      mapName: mapLabel,
      weather: this.weather,
      timestamp: Date.now(),
    };

    const existingIdx = this.careerRecords.sessions.findIndex((s) => s.id === this.sessionId);
    if (existingIdx >= 0) {
      this.careerRecords.sessions[existingIdx] = entry;
    } else {
      this.careerRecords.sessions.push(entry);
    }

    this.careerRecords.sessions.sort(
      (a, b) =>
        b.sessionScore - a.sessionScore ||
        b.bestSingleDrift - a.bestSingleDrift ||
        b.timestamp - a.timestamp,
    );
    if (this.careerRecords.sessions.length > MAX_CAREER_SESSIONS) {
      this.careerRecords.sessions.length = MAX_CAREER_SESSIONS;
    }

    const prevTrack = this.careerRecords.trackRecords[this.mapId];
    const nextTrackBestScore = Math.max(prevTrack?.bestSessionScore ?? 0, this.sessionScore);
    const nextTrackBestDrift = Math.max(
      prevTrack?.bestSingleDrift ?? 0,
      this.sessionBestSingleDrift,
    );
    const nextTrackBestLap =
      this.bestLapTime !== null &&
      (prevTrack?.bestLapTime === null ||
        prevTrack?.bestLapTime === undefined ||
        this.bestLapTime < prevTrack.bestLapTime)
        ? this.bestLapTime
        : (prevTrack?.bestLapTime ?? null);

    this.careerRecords.trackRecords[this.mapId] = {
      bestSessionScore: nextTrackBestScore,
      bestSingleDrift: nextTrackBestDrift,
      bestLapTime: nextTrackBestLap,
      carId:
        this.sessionScore >= (prevTrack?.bestSessionScore ?? 0)
          ? this.carSpec.id
          : (prevTrack?.carId ?? this.carSpec.id),
      carName:
        this.sessionScore >= (prevTrack?.bestSessionScore ?? 0)
          ? this.carSpec.name
          : (prevTrack?.carName ?? this.carSpec.name),
    };

    this.bestScore = Math.max(
      this.bestScore,
      this.careerRecords.bestOverallScore,
      this.totalScore,
    );
    this.saveCareerRecords();
    this.hudEmitTimer = 1;
  }

  private recordCareerLapTime(lapTime: number): void {
    const prevTrack = this.careerRecords.trackRecords[this.mapId];
    const improved =
      prevTrack?.bestLapTime === null ||
      prevTrack?.bestLapTime === undefined ||
      lapTime < prevTrack.bestLapTime;
    if (improved) {
      this.careerRecords.trackRecords[this.mapId] = {
        bestSessionScore: prevTrack?.bestSessionScore ?? this.sessionScore,
        bestSingleDrift: prevTrack?.bestSingleDrift ?? this.sessionBestSingleDrift,
        bestLapTime: lapTime,
        carId: prevTrack?.carId ?? this.carSpec.id,
        carName: prevTrack?.carName ?? this.carSpec.name,
      };
    }
    const activeIdx = this.careerRecords.sessions.findIndex((s) => s.id === this.sessionId);
    if (activeIdx >= 0) {
      this.careerRecords.sessions[activeIdx].bestLapTime = lapTime;
    }
    this.saveCareerRecords();
    this.hudEmitTimer = 1;
  }

  public clearCareerRecords(): void {
    this.careerRecords = createEmptyCareerRecords();
    this.bestScore = 0;
    this.beginFreshCareerSession();
    this.syncCareerSnapshot();
    try {
      localStorage.removeItem(CAREER_RECORDS_KEY);
      localStorage.removeItem(BEST_SCORE_KEY);
    } catch {
      // ignore storage errors
    }
    this.hudEmitTimer = 1;
    this.triggerEvent('REKOD KERJAYA DIPADAM', 'amber');
  }

  private syncDailySnapshot(): void {
    const s = this.dailyManager.state;
    this.dailySnapshot = {
      ...s,
      unlockedLiveries: [...s.unlockedLiveries],
      unlockedTitles: [...s.unlockedTitles],
    };
  }

  private refreshDailyTimerAndRollover(): DailyChallengeState {
    const now = new Date();
    const todayKey = getLocalDayKey(now);
    const msUntilReset = getMsUntilLocalMidnight(now);

    if (this.dailyManager.state.dayKey !== todayKey) {
      const prevKey = getPreviousDayKey(now);
      const streakAlive =
        this.dailyManager.lastCompletedDayKey === todayKey ||
        this.dailyManager.lastCompletedDayKey === prevKey;
      const challenge = getChallengeForDay(
        todayKey,
        this.dailyManager.state.unlockedLiveries,
        this.dailyManager.state.unlockedTitles,
      );
      this.dailyManager = {
        ...this.dailyManager,
        state: {
          ...this.dailyManager.state,
          dayKey: todayKey,
          challenge,
          progress: 0,
          completed: false,
          completedAt: null,
          msUntilReset,
          streakDays: streakAlive ? this.dailyManager.state.streakDays : 0,
        },
      };
      this.dailyDriftSecAccum = 0;
      saveDailyChallengeManagerState(this.dailyManager);
      this.syncDailySnapshot();
    } else {
      this.dailyManager.state.msUntilReset = msUntilReset;
      this.dailySnapshot = {
        ...this.dailySnapshot,
        msUntilReset,
      };
    }

    return this.dailySnapshot;
  }

  private checkDailyConstraintsMet(slipAngleDeg?: number): boolean {
    const c = this.dailyManager.state.challenge;
    if (c.requiredMap && this.mapId !== c.requiredMap) return false;
    if (c.requiredCar && this.carSpec.id !== c.requiredCar) return false;
    if (c.requiredWeather && this.weather !== c.requiredWeather) return false;
    if (
      c.minSlipAngleDeg !== undefined &&
      (slipAngleDeg === undefined || slipAngleDeg < c.minSlipAngleDeg)
    ) {
      return false;
    }
    return true;
  }

  private advanceDailyProgress(
    metric: DailyChallengeMetric,
    value: number,
    mode: 'add' | 'max',
    slipAngleDeg?: number,
  ): void {
    this.refreshDailyTimerAndRollover();
    const state = this.dailyManager.state;
    if (state.completed) return;
    if (state.challenge.metric !== metric) return;
    if (!this.checkDailyConstraintsMet(slipAngleDeg)) return;

    const prevProgress = state.progress;
    const nextRaw =
      mode === 'add' ? prevProgress + value : Math.max(prevProgress, value);
    const clamped = Math.min(state.challenge.target, nextRaw);

    if (clamped <= prevProgress) return;
    state.progress = clamped;

    if (state.progress >= state.challenge.target) {
      state.progress = state.challenge.target;
      state.completed = true;
      state.completedAt = Date.now();
      state.totalCompleted += 1;

      const todayKey = state.dayKey;
      const prevKey = getPreviousDayKey();
      if (this.dailyManager.lastCompletedDayKey === prevKey) {
        state.streakDays += 1;
      } else if (this.dailyManager.lastCompletedDayKey !== todayKey) {
        state.streakDays = 1;
      }
      this.dailyManager.lastCompletedDayKey = todayKey;

      const reward = state.challenge.reward;
      if (reward.type === 'livery') {
        if (!state.unlockedLiveries.includes(reward.liveryId)) {
          state.unlockedLiveries.push(reward.liveryId);
        }
      } else {
        if (!state.unlockedTitles.includes(reward.titleId)) {
          state.unlockedTitles.push(reward.titleId);
        }
        if (state.equippedTitle === null) {
          state.equippedTitle = reward.titleId;
        }
      }

      const rewardInfo = getRewardLabel(reward);
      this.triggerEvent(
        `CABARAN HARIAN SELESAI! DIBUKA: ${rewardInfo.name.toUpperCase()}`,
        'amber',
      );
      saveDailyChallengeManagerState(this.dailyManager);
      this.syncDailySnapshot();
      this.hudEmitTimer = 1;
      return;
    }

    // Throttle persistence slightly for continuous drift_time_sec
    if (mode === 'add' && metric === 'drift_time_sec') {
      if (Math.floor(clamped) > Math.floor(prevProgress)) {
        saveDailyChallengeManagerState(this.dailyManager);
      }
    } else {
      saveDailyChallengeManagerState(this.dailyManager);
    }
    this.syncDailySnapshot();
  }

  public equipLivery(liveryId: LiveryId): void {
    const state = this.dailyManager.state;
    if (liveryId !== 'default' && !state.unlockedLiveries.includes(liveryId)) {
      return;
    }
    if (state.equippedLivery === liveryId) return;
    state.equippedLivery = liveryId;
    saveDailyChallengeManagerState(this.dailyManager);
    this.syncDailySnapshot();
    this.applyCarSpec(this.carSpec);

    const spec = CUSTOM_LIVERIES.find((l) => l.id === liveryId);
    this.triggerEvent(
      spec ? `LIVERY DIPAKAI: ${spec.name.toUpperCase()}` : 'LIVERY ASAL KILANG',
      'cyan',
    );
    this.hudEmitTimer = 1;
  }

  public equipTitle(titleId: TitleId | null): void {
    const state = this.dailyManager.state;
    if (titleId !== null && !state.unlockedTitles.includes(titleId)) {
      return;
    }
    if (state.equippedTitle === titleId) return;
    state.equippedTitle = titleId;
    saveDailyChallengeManagerState(this.dailyManager);
    this.syncDailySnapshot();

    const spec = titleId ? PLAYER_TITLES.find((t) => t.id === titleId) : null;
    this.triggerEvent(
      spec ? `GELARAN DIPAKAI: ${spec.name.toUpperCase()}` : 'GELARAN DITANGGALKAN',
      'cyan',
    );
    this.hudEmitTimer = 1;
  }

  private stepBotAi(dt: number): void {
    if (!this.botRig || this.gameMode !== 'race') return;

    if (!this.isPlaying || this.racePhase === 'idle' || this.racePhase === 'countdown') {
      this.botRig.brakeLightMaterial.emissiveIntensity =
        this.racePhase === 'countdown' ? 2.6 : 1.2;
      this.botRig.exhaustFlame.visible = false;
      return;
    }

    const tier = this.getActiveBotTier();
    const baseSpec = JAPANESE_CARS.find((c) => c.id === tier.carId) ?? JAPANESE_CARS[0];
    const samples = this.track.samples;
    const totalSamples = samples.length;

    const getSampleAt = (idx: number) => {
      if (this.track.isClosed) {
        const wrapped = ((idx % totalSamples) + totalSamples) % totalSamples;
        return samples[wrapped];
      }
      return samples[THREE.MathUtils.clamp(idx, 0, totalSamples - 1)];
    };

    // Measure upcoming curvature across lookahead window
    const curSample = getSampleAt(this.botSampleIdx);
    let maxTurn = 0;
    let signedTurn = 0;
    for (const step of [8, 14, 22, 28]) {
      const ahead = getSampleAt(this.botSampleIdx + step);
      const crossY =
        curSample.flatTangent.x * ahead.flatTangent.z -
        curSample.flatTangent.z * ahead.flatTangent.x;
      const dot = THREE.MathUtils.clamp(
        curSample.flatTangent.x * ahead.flatTangent.x +
          curSample.flatTangent.z * ahead.flatTangent.z,
        -1,
        1,
      );
      const ang = Math.acos(dot);
      if (ang > maxTurn) {
        maxTurn = ang;
        signedTurn = Math.sign(crossY);
      }
    }

    // Difficulty-scaled straight speed, corner grip speed (weather-aware), and adaptive race pressure
    const wSpec = WEATHER_SPECS[this.weather];
    const botWeatherGrip = 0.74 + 0.26 * wSpec.gripMultiplier;
    let targetSpeed = baseSpec.maxSpeed * tier.targetSpeedRatio * (0.9 + 0.1 * wSpec.accelMultiplier);
    if (maxTurn > 0.14) {
      const cornerCap =
        ((16 + 34 * tier.cornerGripFactor) * botWeatherGrip) /
        Math.max(0.32, maxTurn * 1.95);
      targetSpeed = Math.min(targetSpeed, cornerCap);
    }

    if (this.botFinished) {
      targetSpeed = Math.min(targetSpeed, 14);
    } else {
      const progressGap = this.playerRaceProgress - this.botRaceProgress;
      if (progressGap > 0.025) {
        const boost = Math.min(0.18, progressGap * 1.8) * (0.35 + tier.rubberbandBoost * 4.5);
        targetSpeed *= 1 + boost;
      } else if (progressGap < -0.09 && tier.level <= 3) {
        // Friendly breathing room on lower difficulties if bot gets way ahead
        targetSpeed *= 0.91;
      }
    }

    const prevSpeed = this.botSpeed;
    const accelRate =
      this.botSpeed < targetSpeed
        ? baseSpec.accel * (0.85 + tier.level * 0.08) * wSpec.accelMultiplier
        : 30 * wSpec.brakeMultiplier;
    this.botSpeed = THREE.MathUtils.damp(this.botSpeed, targetSpeed, accelRate * 0.14, dt);
    const isBraking = this.botSpeed < prevSpeed - 0.18;

    // Optimal inside apex offset + car-to-car overtake avoidance (scaled to road width)
    const laneScale = this.track.roadHalfWidth / 9.0;
    let targetLateral = -signedTurn * 3.8 * laneScale * tier.apexPrecision;
    if (this.traffic) {
      const avoid = this.traffic.getBotAvoidanceOffset(this.botPos, this.botYaw);
      if (avoid.steerOffset !== 0) {
        targetLateral += avoid.steerOffset;
      }
      if (avoid.speedCap !== null) {
        targetSpeed = Math.min(targetSpeed, avoid.speedCap);
        this.botSpeed = Math.min(this.botSpeed, avoid.speedCap + 4);
      }
    }
    const dxP = this.pos.x - this.botPos.x;
    const dzP = this.pos.z - this.botPos.z;
    const distToPlayer = Math.hypot(dxP, dzP);
    if (distToPlayer < 15) {
      const fwdDot = dxP * Math.sin(this.botYaw) + dzP * Math.cos(this.botYaw);
      if (fwdDot > -1) {
        const playerClosest = this.track.getClosestSample(this.pos, this.prevSampleIdx);
        targetLateral = playerClosest.lateralOffset >= 0 ? -3.4 * laneScale : 3.4 * laneScale;
      }
    }
    targetLateral = THREE.MathUtils.clamp(
      targetLateral,
      -(this.track.guardrailHalfWidth - 2.8),
      this.track.guardrailHalfWidth - 2.8,
    );

    const lookOffset = Math.round(7 + this.botSpeed * 0.24);
    const aimSample = getSampleAt(this.botSampleIdx + lookOffset);
    const aimX = aimSample.point.x + aimSample.right.x * targetLateral;
    const aimZ = aimSample.point.z + aimSample.right.z * targetLateral;
    const desiredYaw = Math.atan2(aimX - this.botPos.x, aimZ - this.botPos.z);

    let yawDiff = desiredYaw - this.botYaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;

    const turnRate = 3.2 + tier.apexPrecision * 2.4;
    const yawStep = THREE.MathUtils.clamp(yawDiff * turnRate, -3.4, 3.4);
    this.botYaw += yawStep * dt;

    // Visual drift slide angle when sweeping high-speed corners (wider in rain/snow)
    const isCornerSliding = maxTurn > 0.2 && this.botSpeed > 13;
    const weatherSlipScale = 1 + (1 - wSpec.gripMultiplier) * 0.45;
    const targetDriftSlip = isCornerSliding
      ? THREE.MathUtils.clamp(yawStep * 0.24 * tier.driftAggression * weatherSlipScale, -0.64, 0.64)
      : 0;
    this.botDriftSlip = THREE.MathUtils.damp(this.botDriftSlip, targetDriftSlip, 7, dt);

    const renderYaw = this.botYaw + this.botDriftSlip;
    this.botPos.x += Math.sin(this.botYaw) * this.botSpeed * dt;
    this.botPos.z += Math.cos(this.botYaw) * this.botSpeed * dt;

    const closest = this.track.getClosestSample(this.botPos, this.botSampleIdx);
    const botFwdX = Math.sin(renderYaw);
    const botFwdZ = Math.cos(renderYaw);
    const botRightX = Math.cos(renderYaw);
    const botRightZ = -Math.sin(renderYaw);
    const botLatExtent =
      Math.abs(botFwdX * closest.sample.right.x + botFwdZ * closest.sample.right.z) * 2.2 +
      Math.abs(botRightX * closest.sample.right.x + botRightZ * closest.sample.right.z) * 0.9;
    const maxLat = Math.max(2.0, this.track.guardrailHalfWidth - botLatExtent - 0.1);
    if (Math.abs(closest.lateralOffset) > maxLat) {
      const sign = Math.sign(closest.lateralOffset);
      const excess = Math.abs(closest.lateralOffset) - maxLat;
      this.botPos.x -= closest.sample.right.x * sign * excess;
      this.botPos.z -= closest.sample.right.z * sign * excess;
    }

    const botBranchLen =
      closest.onRightBranch && this.track.forkRightSamples
        ? this.track.forkRightSamples.length
        : totalSamples;
    if (!this.track.isClosed && closest.branchIndex >= botBranchLen - 5) {
      this.botSpeed = Math.min(this.botSpeed, 4);
    }

    this.botSampleIdx = closest.index;

    // Update Bot ground slope, roll, wheels & counter-steer visuals
    const savedYaw = this.botYaw;
    this.botYaw = renderYaw;
    this.updateBotGroundOrientation(
      closest.surfaceY,
      closest.slopeGradX,
      closest.slopeGradZ,
      dt,
    );
    this.botYaw = savedYaw;

    const targetRoll = THREE.MathUtils.clamp(-yawStep * 0.025, -0.075, 0.075);
    const targetPitch = THREE.MathUtils.clamp((prevSpeed - this.botSpeed) * 0.04, -0.045, 0.045);
    this.botBodyRoll = THREE.MathUtils.damp(this.botBodyRoll, targetRoll, 9, dt);
    this.botBodyPitch = THREE.MathUtils.damp(this.botBodyPitch, targetPitch, 9, dt);
    this.botRig.chassisGroup.rotation.z = this.botBodyRoll;
    this.botRig.chassisGroup.rotation.x = this.botBodyPitch;

    const targetSteer = isCornerSliding
      ? -this.botDriftSlip * 0.85
      : THREE.MathUtils.clamp(yawDiff * 0.7, -0.45, 0.45);
    this.botSteerAngle = THREE.MathUtils.damp(this.botSteerAngle, targetSteer, 10, dt);
    for (const pivot of this.botRig.frontWheelSteerPivots) {
      pivot.rotation.y = this.botSteerAngle;
    }

    this.botWheelSpin += (this.botSpeed / 0.33) * dt;
    for (const wheel of this.botRig.wheelSpinMeshes) {
      wheel.rotation.x = this.botWheelSpin;
    }

    this.botRig.brakeLightMaterial.emissiveIntensity = isBraking ? 3.8 : 1.3;
    this.botRig.exhaustFlame.visible =
      !this.botFinished && this.botSpeed > 24 && Math.random() < 0.03 * tier.level;

    // Bot tire decals & smoke when losing traction or drifting corners
    const botSlipDeg = THREE.MathUtils.radToDeg(Math.abs(this.botDriftSlip));
    const botTractionLoss =
      this.botSpeed > 11 && (botSlipDeg >= 6.5 || (isBraking && this.botSpeed > 20));
    const botIntensity = THREE.MathUtils.clamp(
      0.24 +
        ((botSlipDeg - DRIFT_SMOKE_SLIP_THRESHOLD_DEG) /
          (DRIFT_SMOKE_FULL_SLIP_DEG - DRIFT_SMOKE_SLIP_THRESHOLD_DEG)) *
          0.75,
      0.22,
      0.95,
    );
    _botFwd.set(Math.sin(renderYaw), 0, Math.cos(renderYaw));
    _botRight.set(Math.cos(renderYaw), 0, -Math.sin(renderYaw));

    const botEffQuality = this.getEffectiveQuality();
    const botDecalStep = botEffQuality === 'low' ? 0.82 : 0.48;
    for (const [streamId, side] of [
      ['botRL', 0.8],
      ['botRR', -0.8],
    ] as const) {
      _botTrailPos.set(
        this.botPos.x - _botFwd.x * 1.25 + _botRight.x * side,
        0,
        this.botPos.z - _botFwd.z * 1.25 + _botRight.z * side,
      );
      const wheelSurfaceY =
        closest.surfaceY +
        (_botTrailPos.x - this.botPos.x) * closest.slopeGradX +
        (_botTrailPos.z - this.botPos.z) * closest.slopeGradZ;
      this.effects.updateTireDecal(
        streamId,
        _botTrailPos.x,
        wheelSurfaceY,
        _botTrailPos.z,
        this.botYaw,
        botIntensity,
        botTractionLoss,
        botDecalStep,
      );
    }

    const botSmokeSetting = this.settings.tireSmokeEnabled
      ? THREE.MathUtils.clamp(this.settings.tireSmokeIntensity ?? 1.0, 0, 1)
      : 0;
    if (
      botSmokeSetting > 0.01 &&
      botSlipDeg >= DRIFT_SMOKE_SLIP_THRESHOLD_DEG &&
      this.botSpeed > 11
    ) {
      const botQualityScale =
        botEffQuality === 'low' ? 0.35 : botEffQuality === 'medium' ? 0.65 : 0.9;
      this.botSmokeAccum += dt * (14 + botIntensity * 26) * botQualityScale * botSmokeSetting;
      if (this.botSmokeAccum >= 1) {
        this.botSmokeAccum -= Math.floor(this.botSmokeAccum);
        for (const side of [-0.8, 0.8]) {
          _botTrailPos.set(
            this.botPos.x - _botFwd.x * 1.28 + _botRight.x * side,
            this.botPos.y + 0.14,
            this.botPos.z - _botFwd.z * 1.28 + _botRight.z * side,
          );
          this.effects.spawnSmokePuff({
            x: _botTrailPos.x,
            y: _botTrailPos.y,
            z: _botTrailPos.z,
            vx: -_botFwd.x * (1.5 + botIntensity * 2.2),
            vy: 0.65 + botIntensity * 0.9,
            vz: -_botFwd.z * (1.5 + botIntensity * 2.2),
            intensity: botIntensity,
          });
        }
      }
    } else {
      this.botSmokeAccum = 0;
    }

    // Track Bot lap & finish state
    const idx = closest.index;
    if (idx > totalSamples * 0.4 && idx < totalSamples * 0.7) {
      this.botReachedMid = true;
    }
    if (this.track.isClosed) {
      if (this.botPrevSampleIdx > totalSamples - 35 && idx < 35 && this.botReachedMid) {
        this.botReachedMid = false;
        if (this.botLap < 2) {
          this.botLap = 2;
        } else if (!this.botFinished) {
          this.botFinished = true;
          this.botFinishTime = this.raceElapsedTime;
          this.botRaceProgress = 1;
          if (!this.raceWinner) {
            this.raceWinner = 'bot';
            this.triggerEvent(`${tier.name.toUpperCase()} MENANG! TERUSKAN KEJAR!`, 'red');
          }
        }
      }
    } else if (idx >= this.track.finishIndex && this.botReachedMid && !this.botFinished) {
      this.botFinished = true;
      this.botFinishTime = this.raceElapsedTime;
      this.botRaceProgress = 1;
      if (!this.raceWinner) {
        this.raceWinner = 'bot';
        this.triggerEvent(`${tier.name.toUpperCase()} SAMPAI PUNCAK DAHULU!`, 'red');
      }
    }
    this.botPrevSampleIdx = idx;
    this.botRaceProgress = this.computeRaceProgress(
      idx,
      this.botLap,
      this.botReachedMid,
      this.botFinished,
    );
  }

  private sampleBranchAtDistance(
    srcSamples: TrackSample[],
    targetDist: number,
  ): void {
    const count = srcSamples.length;
    if (count === 0) return;
    const maxDist = srcSamples[count - 1].distance;
    const d = THREE.MathUtils.clamp(targetDist, 0, maxDist);

    let lo = 0;
    let hi = count - 2;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (srcSamples[mid].distance <= d) lo = mid;
      else hi = mid - 1;
    }

    const a = srcSamples[lo];
    const b = srcSamples[Math.min(count - 1, lo + 1)];
    const span = Math.max(0.0001, b.distance - a.distance);
    const f = THREE.MathUtils.clamp((d - a.distance) / span, 0, 1);

    _tributeBranchOut.x = THREE.MathUtils.lerp(a.point.x, b.point.x, f);
    _tributeBranchOut.y = THREE.MathUtils.lerp(a.point.y, b.point.y, f);
    _tributeBranchOut.z = THREE.MathUtils.lerp(a.point.z, b.point.z, f);
    const fx = THREE.MathUtils.lerp(a.flatTangent.x, b.flatTangent.x, f);
    const fz = THREE.MathUtils.lerp(a.flatTangent.z, b.flatTangent.z, f);
    const fLen = Math.hypot(fx, fz) || 1;
    _tributeBranchOut.fwdX = fx / fLen;
    _tributeBranchOut.fwdZ = fz / fLen;
    const rx = THREE.MathUtils.lerp(a.right.x, b.right.x, f);
    const rz = THREE.MathUtils.lerp(a.right.z, b.right.z, f);
    const rLen = Math.hypot(rx, rz) || 1;
    _tributeBranchOut.rightX = rx / rLen;
    _tributeBranchOut.rightZ = rz / rLen;
    _tributeBranchOut.slopeGradX = THREE.MathUtils.lerp(a.slopeGradX, b.slopeGradX, f);
    _tributeBranchOut.slopeGradZ = THREE.MathUtils.lerp(a.slopeGradZ, b.slopeGradZ, f);
  }

  private enterTributeCinematic(): void {
    this.tributePhase = 'cinematic';
    this.tributeBeat = 'slowing';
    this.tributeCinematicTime = 0;
    this.isParked = false;
    this.clearAllInputs();
    this.activeDriftPoints = 0;
    this.comboMultiplier = 1;
    this.tributeCinStartPlayerX = this.pos.x;
    this.tributeCinStartPlayerZ = Math.min(18, this.pos.z);
    this.tributeCinStartPlayerYaw = this.yaw;
    this.tributeCinStartFriendX = this.friendPos.x;
    this.tributeCinStartFriendZ = Math.min(18, this.friendPos.z);
    this.tributeCinStartFriendYaw = this.friendYaw;
    this.audio.setTributeMusicEmphasis('cinematic');
    if (!this.audio.isTributeMusicPlaying()) {
      this.audio.startTributeMusic(false);
    }
    this.effects.endAllTireStreams();
    this.hudEmitTimer = 1;
  }

  private finishTributeCinematic(): void {
    this.tributePhase = 'finished';
    this.playerHeadYaw = 0;
    this.playerHeadPitch = 0;
    this.friendHeadYaw = 0;
    this.friendHeadPitch = 0;
    this.audio.setTributeMusicEmphasis('cruise');

    // Place Player smoothly along Left Branch (+X) at end of split so free drive continues seamlessly
    const splitOriginSample = this.track.getClosestSample(_vSplitOrigin.set(0, 0, 20));
    const endDist = splitOriginSample.sample.distance + 155;
    this.sampleBranchAtDistance(this.track.samples, endDist);
    this.pos.set(_tributeBranchOut.x, _tributeBranchOut.y, _tributeBranchOut.z);
    this.yaw = Math.atan2(_tributeBranchOut.fwdX, _tributeBranchOut.fwdZ);
    this.vel.set(_tributeBranchOut.fwdX * 26, 0, _tributeBranchOut.fwdZ * 26);
    this.angularVel = 0;
    this.steerAngle = 0;
    this.friendSteerAngle = 0;
    this.bodyRoll = 0;
    this.bodyPitch = 0;
    this.reachedMidSector = true;
    this.carRig.chassisGroup.rotation.set(0, 0, 0);
    this.carRig.exhaustFlame.visible = false;
    for (const pivot of this.carRig.frontWheelSteerPivots) {
      pivot.rotation.y = 0;
    }
    const postClosest = this.track.getClosestSample(this.pos);
    this.prevSampleIdx = postClosest.index;
    this.prevBranchIdx = postClosest.branchIndex;
    this.prevOnRightBranch = postClosest.onRightBranch;
    this.updateCarGroundOrientation(
      _tributeBranchOut.y,
      _tributeBranchOut.slopeGradX,
      _tributeBranchOut.slopeGradZ,
      0.016,
      true,
    );

    if (this.friendRig && this.track.forkRightSamples) {
      this.sampleBranchAtDistance(this.track.forkRightSamples, 149);
      this.friendPos.set(_tributeBranchOut.x, _tributeBranchOut.y, _tributeBranchOut.z);
      this.friendYaw = Math.atan2(_tributeBranchOut.fwdX, _tributeBranchOut.fwdZ);
      this.friendRig.exhaustFlame.visible = false;
      this.friendRig.chassisGroup.rotation.set(0, 0, 0);
      for (const pivot of this.friendRig.frontWheelSteerPivots) {
        pivot.rotation.y = 0;
      }
      this.updateFriendGroundOrientation(
        _tributeBranchOut.y,
        _tributeBranchOut.slopeGradX,
        _tributeBranchOut.slopeGradZ,
        0.016,
        true,
      );
    }

    this.camera.up.set(0, 1, 0);
    this.camera.fov = this.getResponsiveFov(62);
    this.camera.updateProjectionMatrix();
    this.triggerEvent('JALAN BERPECAH · TERUSKAN MEMANDU', 'amber');
  }

  private stepFriendOneWay(dt: number): void {
    if (!this.friendRig || this.gameMode !== 'tribute') return;

    if (!this.isPlaying || this.tributePhase === 'idle') {
      this.friendRig.brakeLightMaterial.emissiveIntensity = 1.4;
      this.friendRig.exhaustFlame.visible = false;
      return;
    }

    if (this.tributePhase === 'finished') {
      // Friend gently cruises ahead along Right Branch out into the distance
      if (this.track.forkRightSamples) {
        const totalDist =
          this.track.forkRightSamples[this.track.forkRightSamples.length - 1].distance;
        const curClosest = this.track.getClosestSample(this.friendPos, undefined, true);
        const curDist = curClosest.onRightBranch
          ? Math.min(totalDist - 8, curClosest.sample.distance + 18 * dt)
          : 149;
        this.sampleBranchAtDistance(this.track.forkRightSamples, curDist);
        const moving = curDist < totalDist - 10;
        this.friendPos.set(_tributeBranchOut.x, _tributeBranchOut.y, _tributeBranchOut.z);
        this.friendYaw = Math.atan2(_tributeBranchOut.fwdX, _tributeBranchOut.fwdZ);
        this.friendWheelSpin += (moving ? 18 / 0.33 : 0) * dt;
        for (const wheel of this.friendRig.wheelSpinMeshes) {
          wheel.rotation.x = this.friendWheelSpin;
        }
        this.friendRig.brakeLightMaterial.emissiveIntensity = moving ? 1.3 : 3.2;
        this.updateFriendGroundOrientation(
          _tributeBranchOut.y,
          _tributeBranchOut.slopeGradX,
          _tributeBranchOut.slopeGradZ,
          dt,
        );
      }
      return;
    }

    if (this.tributePhase !== 'oneway') return;

    // Trigger Fast & Furious intersection cinematic right before the Two-Way Y-fork
    if (this.pos.z >= -4.5) {
      this.enterTributeCinematic();
      return;
    }

    const playerSpeed = this.vel.length();
    const desiredZ = Math.min(10, this.pos.z + 0.6);
    const zGap = desiredZ - this.friendPos.z;
    const targetSpeed =
      playerSpeed < 1.2 && Math.abs(zGap) < 3.5
        ? 0
        : THREE.MathUtils.clamp(playerSpeed + zGap * 1.45, 0, 40);

    const prevSpeed = this.friendSpeed;
    this.friendSpeed = THREE.MathUtils.damp(
      this.friendSpeed,
      targetSpeed,
      targetSpeed > this.friendSpeed ? 3.5 : 4.2,
      dt,
    );
    const isBraking = this.friendSpeed < prevSpeed - 0.15 || this.friendSpeed < 0.8;

    // Stay smoothly aligned in the Right lane (-2.85 X) on the One-Way straight
    this.friendPos.x = THREE.MathUtils.damp(this.friendPos.x, -2.85, 6.5, dt);
    this.friendPos.z += Math.cos(this.friendYaw) * this.friendSpeed * dt;
    this.friendPos.z = Math.min(this.friendPos.z, 10);

    const desiredYaw = Math.atan2(-2.85 - this.friendPos.x, 12);
    let yawDiff = desiredYaw - this.friendYaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    this.friendYaw += THREE.MathUtils.clamp(yawDiff * 4.5, -1.8, 1.8) * dt;

    // Subtle soft side-by-side separation if player steers into Friend's lane on One-Way
    const dx = this.pos.x - this.friendPos.x;
    const dz = this.pos.z - this.friendPos.z;
    const distSq = dx * dx + dz * dz;
    if (distSq > 0.0001 && distSq < 2.6 * 2.6) {
      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const nz = dz / dist;
      const push = 2.6 - dist;
      this.pos.x += nx * push * 0.65;
      this.pos.z += nz * push * 0.65;
      this.friendPos.x -= nx * push * 0.35;
      this.friendPos.z -= nz * push * 0.35;
    }

    const closest = this.track.getClosestSample(this.friendPos);
    this.updateFriendGroundOrientation(
      closest.surfaceY,
      closest.slopeGradX,
      closest.slopeGradZ,
      dt,
    );

    this.friendSteerAngle = THREE.MathUtils.damp(
      this.friendSteerAngle,
      THREE.MathUtils.clamp(yawDiff * 0.7, -0.35, 0.35),
      10,
      dt,
    );
    for (const pivot of this.friendRig.frontWheelSteerPivots) {
      pivot.rotation.y = this.friendSteerAngle;
    }

    this.friendWheelSpin += (this.friendSpeed / 0.33) * dt;
    for (const wheel of this.friendRig.wheelSpinMeshes) {
      wheel.rotation.x = this.friendWheelSpin;
    }

    const targetPitch = THREE.MathUtils.clamp((prevSpeed - this.friendSpeed) * 0.035, -0.04, 0.04);
    this.friendBodyPitch = THREE.MathUtils.damp(this.friendBodyPitch, targetPitch, 9, dt);
    this.friendRig.chassisGroup.rotation.set(this.friendBodyPitch, 0, 0);
    this.friendRig.brakeLightMaterial.emissiveIntensity = isBraking ? 3.4 : 1.3;
    this.friendRig.exhaustFlame.visible = false;
  }

  private stepTributeCinematic(dt: number): {
    speedKmh: number;
    rpmRatio: number;
    gear: string;
    slipAngleDeg: number;
    isDrifting: boolean;
    progressNorm: number;
  } {
    this.tributeCinematicTime += dt;
    const t = this.tributeCinematicTime;

    let displaySpeedMs = 0;
    let rpmRatio = 0.22;
    let throttleOn = false;
    let brakingOn = false;

    const smooth01 = (val: number) => {
      const c = THREE.MathUtils.clamp(val, 0, 1);
      return c * c * (3 - 2 * c);
    };

    if (t < 2.8) {
      // Beat 1: Both cars decelerate smoothly side-by-side right before the Two-Way split (z = +20)
      this.tributeBeat = 'slowing';
      const u = smooth01(t / 2.8);
      const easeDecel = 1 - Math.pow(1 - u, 2.2);
      brakingOn = u < 0.92;
      displaySpeedMs = (1 - u) * 20;
      rpmRatio = THREE.MathUtils.lerp(0.55, 0.2, u);

      this.pos.set(
        THREE.MathUtils.lerp(this.tributeCinStartPlayerX, 2.85, easeDecel),
        0,
        THREE.MathUtils.lerp(this.tributeCinStartPlayerZ, 20, easeDecel),
      );
      this.yaw = THREE.MathUtils.lerp(this.tributeCinStartPlayerYaw, 0, easeDecel);

      this.friendPos.set(
        THREE.MathUtils.lerp(this.tributeCinStartFriendX, -2.85, easeDecel),
        0,
        THREE.MathUtils.lerp(this.tributeCinStartFriendZ, 20, easeDecel),
      );
      this.friendYaw = THREE.MathUtils.lerp(this.tributeCinStartFriendYaw, 0, easeDecel);

      this.playerHeadYaw = THREE.MathUtils.damp(this.playerHeadYaw, 0, 8, dt);
      this.playerHeadPitch = THREE.MathUtils.damp(this.playerHeadPitch, 0, 8, dt);
      this.friendHeadYaw = THREE.MathUtils.damp(this.friendHeadYaw, 0, 8, dt);
      this.friendHeadPitch = THREE.MathUtils.damp(this.friendHeadPitch, 0, 8, dt);

      this.bodyPitch = Math.sin(u * Math.PI) * 0.032;
      this.friendBodyPitch = Math.sin(u * Math.PI) * 0.032;
      this.carRig.exhaustFlame.visible = false;
      if (this.friendRig) this.friendRig.exhaustFlame.visible = false;

      // Sweeping side-front dolly as both cars come to rest under the split gantry
      _vCamTarget.set(
        THREE.MathUtils.lerp(5.8, 6.2, u),
        THREE.MathUtils.lerp(2.7, 1.85, u),
        THREE.MathUtils.lerp(this.tributeCinStartPlayerZ - 7.5, 25.4, u),
      );
      _vLookTarget.set(0, 0.96, THREE.MathUtils.lerp(this.tributeCinStartPlayerZ + 4, 20.0, u));
      this.camPos.lerp(_vCamTarget, 1 - Math.exp(-6.5 * dt));
      this.camLook.lerp(_vLookTarget, 1 - Math.exp(-7.5 * dt));
      this.camera.up.set(0, 1, 0);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, this.getResponsiveFov(52), 6, dt);
      this.camera.updateProjectionMatrix();
    } else if (t < 8.2) {
      // Beat 2: Both cars paused at z = 20; drivers turn heads & share a quiet look before parting ways
      this.tributeBeat = 'glance';
      const beatT = t - 2.8; // 0..5.4s
      brakingOn = true;
      displaySpeedMs = 0;
      rpmRatio = 0.21;

      this.pos.set(2.85, 0, 20);
      this.yaw = 0;
      this.friendPos.set(-2.85, 0, 20);
      this.friendYaw = 0;
      this.bodyPitch = THREE.MathUtils.damp(this.bodyPitch, 0, 10, dt);
      this.friendBodyPitch = THREE.MathUtils.damp(this.friendBodyPitch, 0, 10, dt);

      // Player sits on Left (+X), looks Right (-rotation.y) toward Friend; Friend looks Left (+rotation.y)
      this.playerHeadYaw = THREE.MathUtils.damp(this.playerHeadYaw, -1.02, 5.2, dt);
      this.friendHeadYaw = THREE.MathUtils.damp(this.friendHeadYaw, 1.02, 5.2, dt);

      const playerNod =
        beatT > 1.2 && beatT < 2.2 ? Math.sin(((beatT - 1.2) / 1.0) * Math.PI) * 0.11 : 0;
      const friendNod =
        beatT > 3.1 && beatT < 4.1 ? Math.sin(((beatT - 3.1) / 1.0) * Math.PI) * 0.12 : 0;
      this.playerHeadPitch = THREE.MathUtils.damp(this.playerHeadPitch, playerNod, 10, dt);
      this.friendHeadPitch = THREE.MathUtils.damp(this.friendHeadPitch, friendNod, 10, dt);

      this.steerAngle = THREE.MathUtils.damp(this.steerAngle, 0, 12, dt);
      this.friendSteerAngle = THREE.MathUtils.damp(this.friendSteerAngle, 0, 12, dt);
      this.camera.up.set(0, 1, 0);
      if (beatT < 2.0) {
        // Shot A: Clean side-gap close-up through Player's single driver window at eye height
        const uA = beatT / 2.0;
        this.camera.position.set(
          THREE.MathUtils.lerp(0.65, 0.55, uA),
          0.98,
          THREE.MathUtils.lerp(20.95, 20.75, uA),
        );
        this.camera.lookAt(2.51, 0.92, 20.02);
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, this.getResponsiveFov(34), 16, dt);
      } else if (beatT < 4.0) {
        // Shot B: Clean front-gap 3/4 close-up into Friend's window & windshield (unobstructed)
        const uB = (beatT - 2.0) / 2.0;
        this.camera.position.set(
          THREE.MathUtils.lerp(-1.45, -1.55, uB),
          1.0,
          THREE.MathUtils.lerp(21.55, 21.35, uB),
        );
        this.camera.lookAt(-3.19, 0.92, 20.02);
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, this.getResponsiveFov(33), 16, dt);
      } else {
        // Shot C: Iconic front two-shot under the Two-Way split gantry
        const uC = smooth01((beatT - 4.0) / 1.4);
        this.camera.position.set(0, THREE.MathUtils.lerp(1.22, 1.46, uC), THREE.MathUtils.lerp(25.8, 27.6, uC));
        this.camera.lookAt(0, 1.05, 20.0);
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, this.getResponsiveFov(48), 12, dt);
      }
      this.camera.updateProjectionMatrix();
    } else if (t < this.tributeCinematicDuration) {
      // Beat 3: Launch together under the split gantry and diverge onto Left & Right branches!
      this.tributeBeat = 'split';
      const splitDur = this.tributeCinematicDuration - 8.2; // 6.6s
      const u = THREE.MathUtils.clamp((t - 8.2) / splitDur, 0, 1);
      throttleOn = true;
      brakingOn = false;

      // Smooth accelerating distance curve (starts v=0, ramps smoothly up to ~155m)
      const distTraveled = 155 * (u * u * (2.6 - 1.6 * u));
      displaySpeedMs = THREE.MathUtils.clamp(u * 52, 0, 38);
      rpmRatio = THREE.MathUtils.clamp(0.38 + u * 0.56, 0.35, 0.94);

      this.steerAngle = THREE.MathUtils.damp(this.steerAngle, 0, 12, dt);
      this.friendSteerAngle = THREE.MathUtils.damp(this.friendSteerAngle, 0, 12, dt);
      this.playerHeadYaw = THREE.MathUtils.damp(this.playerHeadYaw, 0, 8, dt);
      this.playerHeadPitch = THREE.MathUtils.damp(this.playerHeadPitch, 0, 8, dt);
      this.friendHeadYaw = THREE.MathUtils.damp(this.friendHeadYaw, 0, 8, dt);
      this.friendHeadPitch = THREE.MathUtils.damp(this.friendHeadPitch, 0, 8, dt);

      const splitOriginSample = this.track.getClosestSample(_vSplitOrigin.set(0, 0, 20));
      const baseDist = splitOriginSample.sample.distance;
      const mergeBlend = 1 - smooth01(distTraveled / 36);

      // Player follows Left Branch (+X)
      this.sampleBranchAtDistance(this.track.samples, baseDist + distTraveled);
      const pLat = -2.85 * mergeBlend;
      this.pos.set(
        _tributeBranchOut.x + _tributeBranchOut.rightX * pLat,
        _tributeBranchOut.y,
        _tributeBranchOut.z + _tributeBranchOut.rightZ * pLat,
      );
      this.yaw = Math.atan2(_tributeBranchOut.fwdX, _tributeBranchOut.fwdZ);

      // Friend follows Right Branch (-X)
      if (distTraveled < 6 || !this.track.forkRightSamples) {
        this.friendPos.set(-2.85, 0, 20 + distTraveled);
        this.friendYaw = 0;
      } else {
        this.sampleBranchAtDistance(this.track.forkRightSamples, distTraveled - 6);
        const fLat = 2.85 * mergeBlend;
        this.friendPos.set(
          _tributeBranchOut.x + _tributeBranchOut.rightX * fLat,
          _tributeBranchOut.y,
          _tributeBranchOut.z + _tributeBranchOut.rightZ * fLat,
        );
        this.friendYaw = Math.atan2(_tributeBranchOut.fwdX, _tributeBranchOut.fwdZ);
      }

      // Subtle launch squat + backfire exhaust flare
      this.bodyPitch = -0.032 * Math.sin(Math.min(1, u * 2.2) * Math.PI);
      this.friendBodyPitch = this.bodyPitch;
      const launchFlare = u > 0.04 && u < 0.16;
      this.carRig.exhaustFlame.visible = launchFlare;
      if (this.friendRig) this.friendRig.exhaustFlame.visible = launchFlare;

      const tributeSmokeSetting = this.settings.tireSmokeEnabled
        ? THREE.MathUtils.clamp(this.settings.tireSmokeIntensity ?? 1.0, 0, 1)
        : 0;
      if (u > 0.02 && u < 0.28 && tributeSmokeSetting > 0.01) {
        this.friendSmokeAccum += dt * 26 * tributeSmokeSetting;
        if (this.friendSmokeAccum >= 1) {
          this.friendSmokeAccum -= Math.floor(this.friendSmokeAccum);
          for (const side of [-0.82, 0.82]) {
            _friendTrailPos.set(this.pos.x + side, this.pos.y + 0.14, this.pos.z - 1.3);
            this.effects.spawnSmokePuff({
              x: _friendTrailPos.x,
              y: _friendTrailPos.y,
              z: _friendTrailPos.z,
              vx: 0,
              vy: 0.75,
              vz: -1.8,
              intensity: 0.45,
            });
            _friendTrailPos.set(this.friendPos.x + side, this.friendPos.y + 0.14, this.friendPos.z - 1.3);
            this.effects.spawnSmokePuff({
              x: _friendTrailPos.x,
              y: _friendTrailPos.y,
              z: _friendTrailPos.z,
              vx: 0,
              vy: 0.75,
              vz: -1.8,
              intensity: 0.45,
            });
          }
        }
      }

      // Rising Helicopter / Crane Camera framing both diverging roads toward the horizon
      const craneEase = smooth01(u);
      const midZ = (this.pos.z + this.friendPos.z) * 0.5;
      _vCamTarget.set(
        0,
        THREE.MathUtils.lerp(3.4, 27.5, craneEase),
        THREE.MathUtils.lerp(10.5, midZ - 46, craneEase),
      );
      _vLookTarget.set(
        0,
        THREE.MathUtils.lerp(1.1, 3.2, craneEase),
        midZ + THREE.MathUtils.lerp(24, 92, craneEase),
      );
      this.camPos.lerp(_vCamTarget, 1 - Math.exp(-5.5 * dt));
      this.camLook.lerp(_vLookTarget, 1 - Math.exp(-6.5 * dt));
      this.camera.up.set(0, 1, 0);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, this.getResponsiveFov(58), 5, dt);
      this.camera.updateProjectionMatrix();
    } else {
      this.finishTributeCinematic();
      return {
        speedKmh: Math.round(this.vel.length() * 3.6),
        rpmRatio: 0.48,
        gear: '3',
        slipAngleDeg: 0,
        isDrifting: false,
        progressNorm: 0.65,
      };
    }

    // Sync car & friend rig ground transforms, wheels, headlights & audio
    const pClosest = this.track.getClosestSample(this.pos);
    this.updateCarGroundOrientation(
      pClosest.surfaceY,
      pClosest.slopeGradX,
      pClosest.slopeGradZ,
      dt,
      true,
    );
    this.carRig.chassisGroup.rotation.set(this.bodyPitch, 0, 0);
    for (const pivot of this.carRig.frontWheelSteerPivots) {
      pivot.rotation.y = this.steerAngle;
    }
    this.wheelSpin += (displaySpeedMs / 0.33) * dt;
    for (const wheel of this.carRig.wheelSpinMeshes) {
      wheel.rotation.x = this.wheelSpin;
    }
    this.carRig.brakeLightMaterial.emissiveIntensity = brakingOn ? 3.8 : 1.5;

    _vFwd.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    this.carHeadlight.position.set(this.pos.x + _vFwd.x * 1.9, this.pos.y + 0.78, this.pos.z + _vFwd.z * 1.9);
    this.carHeadlight.target.position.set(this.pos.x + _vFwd.x * 26, this.pos.y + 0.1, this.pos.z + _vFwd.z * 26);
    this.keyLight.position.set(this.pos.x + 42, this.pos.y + 68, this.pos.z + 32);
    this.keyLight.target.position.copy(this.pos);

    if (this.friendRig) {
      const fClosest = this.track.getClosestSample(this.friendPos, undefined, true);
      this.updateFriendGroundOrientation(
        fClosest.surfaceY,
        fClosest.slopeGradX,
        fClosest.slopeGradZ,
        dt,
        true,
      );
      this.friendRig.chassisGroup.rotation.set(this.friendBodyPitch, 0, 0);
      for (const pivot of this.friendRig.frontWheelSteerPivots) {
        pivot.rotation.y = this.friendSteerAngle;
      }
      this.friendWheelSpin += (displaySpeedMs / 0.33) * dt;
      for (const wheel of this.friendRig.wheelSpinMeshes) {
        wheel.rotation.x = this.friendWheelSpin;
      }
      this.friendRig.brakeLightMaterial.emissiveIntensity = brakingOn ? 3.8 : 1.5;
    }

    this.audio.update(rpmRatio, throttleOn, 0, this.weather);

    const speedKmh = Math.round(displaySpeedMs * 3.6);
    const gear =
      speedKmh < 2 ? 'N' : speedKmh < 40 ? '1' : speedKmh < 82 ? '2' : '3';
    return {
      speedKmh,
      rpmRatio,
      gear,
      slipAngleDeg: 0,
      isDrifting: false,
      progressNorm: pClosest.sample.t,
    };
  }

  private clearAllInputs = (): void => {
    this.keysDown.clear();
    this.clutchPressed = false;
    this.clutchLevel = 0;
    this.prevClutchLevel = 0;
    this.clutchDropRate = 0;
    this.clutchLaunchPrimed = false;
    this.clutchBiteZonePeak = 0;
    this.clutchHopTimer = 0;
    this.standstillGasWarnCooldown = 0;
    this.lastClutchHeldAtMs = 0;
    this.clutchRevCharge = 0;
    this.throttlePressed = false;
    this.throttlePressure = 0;
    this.clutchPressure = 0;
    this.touchInputs = {
      throttle: false,
      throttleAnalog: undefined,
      brake: false,
      left: false,
      right: false,
      handbrake: false,
      clutch: false,
      clutchAnalog: undefined,
      steerAnalog: undefined,
    };
  };

  private handleWindowBlur = (): void => {
    this.clearAllInputs();
    this.audio.setBackgrounded(true);
  };

  private handleWindowFocus = (): void => {
    if (!document.hidden) {
      this.audio.setBackgrounded(false);
    }
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearAllInputs();
      this.audio.setBackgrounded(true);
    } else {
      this.audio.setBackgrounded(false);
    }
  };

  private handleResize = (): void => {
    const rect = this.container.getBoundingClientRect();
    const fallbackW = window.visualViewport?.width ?? window.innerWidth;
    const fallbackH = window.visualViewport?.height ?? window.innerHeight;
    const w = Math.max(
      1,
      Math.ceil(rect.width) || this.container.clientWidth || Math.ceil(fallbackW),
    );
    const h = Math.max(
      1,
      Math.ceil(rect.height) || this.container.clientHeight || Math.ceil(fallbackH),
    );
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.applyGraphicsQuality(this.settings.graphicsQuality);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.keysDown.add(e.code);
    if ((e.code === 'KeyQ' || e.code === 'KeyK') && this.carSpec.hasClutch) {
      this.lastClutchHeldAtMs = performance.now();
    }
    if (
      (e.code === 'Space' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight') &&
      !(document.activeElement instanceof HTMLInputElement)
    ) {
      e.preventDefault();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysDown.delete(e.code);
    if (e.code === 'Space' && !(document.activeElement instanceof HTMLInputElement)) {
      e.preventDefault();
    }
  };

  private updatePhotoCamera(dt: number): void {
    this.photoOrbitYaw = THREE.MathUtils.damp(this.photoOrbitYaw, this.photoTargetYaw, 14, dt);
    this.photoOrbitPitch = THREE.MathUtils.damp(
      this.photoOrbitPitch,
      this.photoTargetPitch,
      14,
      dt,
    );
    this.photoOrbitDist = THREE.MathUtils.damp(
      this.photoOrbitDist,
      this.photoTargetDist,
      14,
      dt,
    );

    const cosP = Math.cos(this.photoOrbitPitch);
    const sinP = Math.sin(this.photoOrbitPitch);
    _vCamTarget.set(
      this.pos.x + Math.sin(this.photoOrbitYaw) * cosP * this.photoOrbitDist,
      Math.max(this.pos.y + 0.35, this.pos.y + 0.95 + sinP * this.photoOrbitDist),
      this.pos.z + Math.cos(this.photoOrbitYaw) * cosP * this.photoOrbitDist,
    );
    _vLookTarget.set(this.pos.x, this.pos.y + 0.95, this.pos.z);

    this.camera.position.copy(_vCamTarget);
    _vFwd.subVectors(_vLookTarget, _vCamTarget).normalize();
    this.camera.up.set(0, 1, 0).applyAxisAngle(_vFwd, THREE.MathUtils.degToRad(this.photoRollDeg));
    this.camera.lookAt(_vLookTarget);

    const nextFov = THREE.MathUtils.damp(this.camera.fov, this.getResponsiveFov(this.photoZoomFov), 14, dt);
    if (Math.abs(nextFov - this.camera.fov) > 0.02) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }
    this.renderer.toneMappingExposure = this.photoExposure;
  }

  private canOrbitCameraNow(): boolean {
    return (
      this.photoModeActive ||
      (this.isParked && this.isPlaying && !this.replayActive)
    );
  }

  private handleCanvasPointerDown = (e: PointerEvent): void => {
    if (!this.canOrbitCameraNow()) return;
    this.orbitPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      this.renderer.domElement.setPointerCapture(e.pointerId);
    } catch {
      // ignore capture failure
    }
  };

  private handleCanvasPointerMove = (e: PointerEvent): void => {
    if (!this.canOrbitCameraNow()) return;
    const prev = this.orbitPointers.get(e.pointerId);
    if (!prev) return;

    if (this.orbitPointers.size === 1) {
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;

      if (this.photoModeActive) {
        this.photoTargetYaw -= dx * 0.0065;
        this.photoTargetPitch = THREE.MathUtils.clamp(
          this.photoTargetPitch + dy * 0.0052,
          -0.05,
          1.15,
        );
      } else if (this.isParked) {
        this.parkOrbitTargetYaw -= dx * 0.0065;
        this.parkOrbitTargetPitch = THREE.MathUtils.clamp(
          this.parkOrbitTargetPitch + dy * 0.0052,
          0.04,
          1.05,
        );
      }
      prev.x = e.clientX;
      prev.y = e.clientY;
    } else if (this.orbitPointers.size === 2) {
      const entries = Array.from(this.orbitPointers.entries());
      const other = entries.find(([id]) => id !== e.pointerId)?.[1];
      if (other) {
        const prevDist = Math.hypot(prev.x - other.x, prev.y - other.y);
        prev.x = e.clientX;
        prev.y = e.clientY;
        const nextDist = Math.hypot(prev.x - other.x, prev.y - other.y);
        const pinchDelta = (prevDist - nextDist) * 0.02;
        if (this.photoModeActive) {
          this.photoTargetDist = THREE.MathUtils.clamp(
            this.photoTargetDist + pinchDelta,
            3.2,
            15.0,
          );
          this.hudEmitTimer = 1;
        } else if (this.isParked) {
          this.parkOrbitTargetDist = THREE.MathUtils.clamp(
            this.parkOrbitTargetDist + pinchDelta,
            3.6,
            13.5,
          );
        }
      }
    }
  };

  private handleCanvasPointerUp = (e: PointerEvent): void => {
    this.orbitPointers.delete(e.pointerId);
    try {
      if (this.renderer.domElement.hasPointerCapture(e.pointerId)) {
        this.renderer.domElement.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore release failure
    }
  };

  private handleCanvasWheel = (e: WheelEvent): void => {
    if (!this.canOrbitCameraNow()) return;
    e.preventDefault();
    const delta = e.deltaY * 0.006;
    if (this.photoModeActive) {
      this.photoTargetDist = THREE.MathUtils.clamp(this.photoTargetDist + delta, 3.2, 15.0);
      this.hudEmitTimer = 1;
    } else if (this.isParked) {
      this.parkOrbitTargetDist = THREE.MathUtils.clamp(this.parkOrbitTargetDist + delta, 3.6, 13.5);
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.onContextStatus(true);
  };

  private handleContextRestored = (): void => {
    this.onContextStatus(false);
    this.handleResize();
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('focus', this.handleWindowFocus);
    window.removeEventListener('pagehide', this.handleWindowBlur);
    window.removeEventListener('pageshow', this.handleWindowFocus);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);

    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.renderer.domElement.removeEventListener('pointerdown', this.handleCanvasPointerDown);
    this.renderer.domElement.removeEventListener('pointermove', this.handleCanvasPointerMove);
    this.renderer.domElement.removeEventListener('pointerup', this.handleCanvasPointerUp);
    this.renderer.domElement.removeEventListener('pointercancel', this.handleCanvasPointerUp);
    this.renderer.domElement.removeEventListener('wheel', this.handleCanvasWheel);

    this.carRig.dispose();
    this.botRig?.dispose();
    this.friendRig?.dispose();
    this.traffic?.dispose();
    this.track.dispose();
    this.effects.dispose();
    this.weatherEffects.dispose();
    this.textures.dispose();
    this.envMapTexture?.dispose();
    this.audio.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
