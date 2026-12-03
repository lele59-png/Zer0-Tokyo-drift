import { useCallback, useEffect, useRef, useState } from 'react';
import { DriftGameEngine } from './engine/DriftGameEngine';
import { GameHud } from './components/GameHud';
import {
  AtmosphereMode,
  AutoGearMode,
  BOT_TIERS,
  BotLevel,
  CameraMode,
  CarId,
  CarSkinId,
  ControlInputs,
  DEFAULT_GAME_SETTINGS,
  GameMode,
  GameSettings,
  HudTelemetry,
  JAPANESE_CARS,
  LiveryId,
  ManualGear,
  PHOTO_FILTERS,
  PhotoAlbumEntry,
  PhotoModeState,
  PlayerSkinId,
  ReplayAlbumEntry,
  ReplayCameraMode,
  ReplayClipSource,
  TitleId,
  TOUCH_LAYOUT_PRESETS,
  TouchLayoutMap,
  TRACK_MAPS,
  TrackMapId,
  WeatherMode,
} from './types/game';
import { loadDailyChallengeManagerState } from './engine/dailyChallenge';
import {
  clearPhotoAlbum,
  clearReplayAlbum,
  deletePhotoFromAlbum,
  deleteReplayFromAlbum,
  GallerySaveResult,
  getStoragePermissionState,
  loadPhotoAlbum,
  loadReplayAlbum,
  parseImportedReplayFile,
  requestStoragePermission,
  savePhotoToAlbum,
  savePhotoToDeviceGallery,
  saveReplayClipJsonToDevice,
  saveReplayToAlbum,
  saveReplayVideoToDevice,
  StoragePermissionState,
} from './engine/photoAlbum';

const SETTINGS_STORAGE_KEY = 'touge_drift_settings_v1';
const TOUCH_LAYOUT_STORAGE_KEY = 'touge_drift_touch_layout_v4';

const INITIAL_TELEMETRY: HudTelemetry = {
  speedKmh: 0,
  rpmRatio: 0.16,
  gear: 'N',
  slipAngleDeg: 0,
  isDrifting: false,
  isParked: false,
  activeDriftPoints: 0,
  comboMultiplier: 1,
  totalScore: 0,
  bestScore: 0,
  lapCount: 1,
  currentLapTime: 0,
  bestLapTime: null,
  lastEventText: null,
  lastEventTone: null,
  progressNorm: 0,
  altitudeMeters: 0,
  fps: 120,
  effectiveQuality: 'medium',
  effectiveRenderScale: 100,
  weather: 'clear',
  replay: {
    active: false,
    paused: false,
    speed: 1,
    currentTime: 0,
    duration: 0,
    cameraMode: 'auto',
    clipSource: 'best',
    clipPoints: 0,
    clipPeakAngle: 0,
    clipCarName: 'Sprinter Trueno AE86',
    hasBestDrift: false,
    bestDriftPoints: 0,
    hasRecentRun: false,
    recentDuration: 0,
    replaySteer: 0,
    replayThrottle: false,
    replayBrake: false,
    replayHandbrake: false,
    replayClutch: false,
  },
  race: {
    mode: 'solo',
    botLevel: 1,
    botName: BOT_TIERS[0].name,
    botTitle: BOT_TIERS[0].title,
    botCarName: BOT_TIERS[0].carName,
    botAccentHex: BOT_TIERS[0].accentHex,
    difficultyLabel: BOT_TIERS[0].difficultyLabel,
    phase: 'idle',
    countdownSec: 0,
    countdownProgress: 0,
    goBannerActive: false,
    playerPosition: 1,
    gapMeters: 0,
    playerRaceProgress: 0,
    botRaceProgress: 0,
    totalLapsRequired: 2,
    playerLap: 1,
    botLap: 1,
    winner: null,
    raceElapsedTime: 0,
    playerFinishTime: null,
    botFinishTime: null,
    highestBotBeaten: 0,
    minimap: {
      mapId: 'circuit',
      isClosed: true,
      points: [],
      startPos: { x: 50, y: 50 },
      finishPos: { x: 50, y: 50 },
      playerPos: { x: 50, y: 50 },
      playerYaw: 0,
      botPos: { x: 50, y: 50 },
      botYaw: 0,
      extraPoints: undefined,
    },
  },
  tribute: {
    phase: 'idle',
    beat: 'slowing',
    cinematicTime: 0,
    cinematicDuration: 14.8,
    distanceToForkMeters: 300,
    musicActive: false,
    customAudioName: null,
    friendCarName: 'Brian · Supra Putih',
    captionText: '',
  },
  photo: {
    active: false,
    zoomFov: 58,
    distance: 6.8,
    exposure: 1.1,
    rollDeg: 0,
    filter: 'none',
  },
  career: {
    bestOverallScore: 0,
    bestSingleDrift: 0,
    peakDriftAngleDeg: 0,
    totalSessions: 0,
    cumulativeDriftScore: 0,
    trackRecords: {},
    sessions: [],
  },
  dailyChallenge: loadDailyChallengeManagerState().state,
  carSkinId: 'default',
  playerSkinId: 'takumi_hoodie',
  transmission: 'manual',
  manualGear: '1',
  autoMode: 'P',
  effectiveGearNum: 1,
  rpmActual: 0,
  redlineRpm: 8200,
  hasClutch: true,
  clutchPressed: false,
  clutchPrimed: false,
  clutchPressure: 0,
  clutchKickCharge: 0,
  clutchBiteEngage: 0,
  clutchHopActive: false,
  throttlePressed: false,
  throttlePressure: 0,
  engineRunning: false,
  engineStalled: false,
  lowRpmWarning: false,
  engineHealth: 100,
  gearboxHealth: 100,
  clutchHealth: 100,
  tyreHealth: 100,
  brakeHealth: 100,
  fuelLevel: 100,
  brakeTemp: 0,
  clutchTemp: 0,
  gearGrindActive: false,
  isBrokenDown: false,
  canRepair: false,
};

function detectMobileDefaultSettings(): GameSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_GAME_SETTINGS };
  const isTouchPhone =
    (window.matchMedia?.('(pointer: coarse)').matches ?? false) ||
    Math.min(window.innerWidth, window.innerHeight) < 600;
  if (!isTouchPhone) return { ...DEFAULT_GAME_SETTINGS };

  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : 4;
  const memGb = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 4;
  const isBudgetAndroid = cores <= 4 || memGb <= 3;

  return {
    ...DEFAULT_GAME_SETTINGS,
    graphicsQuality: isBudgetAndroid ? 'low' : 'medium',
    autoGraphics: true,
    fpsLimit: 120,
    tireSmokeIntensity: isBudgetAndroid ? 0.6 : 0.85,
  };
}

function loadSavedSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return detectMobileDefaultSettings();
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const migrated120Key = 'touge_drift_android_120fps_auto_v1';
    let migrated120Already = false;
    try {
      migrated120Already = localStorage.getItem(migrated120Key) === '1';
      if (!migrated120Already) {
        localStorage.setItem(migrated120Key, '1');
      }
    } catch {
      migrated120Already = true;
    }

    return {
      steerSensitivityLeft:
        typeof parsed.steerSensitivityLeft === 'number'
          ? parsed.steerSensitivityLeft
          : DEFAULT_GAME_SETTINGS.steerSensitivityLeft,
      steerSensitivityRight:
        typeof parsed.steerSensitivityRight === 'number'
          ? parsed.steerSensitivityRight
          : DEFAULT_GAME_SETTINGS.steerSensitivityRight,
      clutchSensitivity:
        typeof parsed.clutchSensitivity === 'number' && !Number.isNaN(parsed.clutchSensitivity)
          ? Math.min(2.0, Math.max(0.4, parsed.clutchSensitivity))
          : DEFAULT_GAME_SETTINGS.clutchSensitivity,
      clutchShape:
        parsed.clutchShape === 'slider' ||
        parsed.clutchShape === 'pedal' ||
        parsed.clutchShape === 'compact'
          ? parsed.clutchShape
          : DEFAULT_GAME_SETTINGS.clutchShape,
      clutchMode: (() => {
        const migratedKey = 'touge_drift_clutch_spring_v5';
        let alreadyMigrated = false;
        try {
          alreadyMigrated = localStorage.getItem(migratedKey) === '1';
          if (!alreadyMigrated) {
            localStorage.setItem(migratedKey, '1');
          }
        } catch {
          alreadyMigrated = true;
        }
        if (!alreadyMigrated) {
          return DEFAULT_GAME_SETTINGS.clutchMode;
        }
        return parsed.clutchMode === 'sticky' || parsed.clutchMode === 'spring'
          ? parsed.clutchMode
          : DEFAULT_GAME_SETTINGS.clutchMode;
      })(),
      graphicsQuality:
        parsed.graphicsQuality === 'low' ||
        parsed.graphicsQuality === 'medium' ||
        parsed.graphicsQuality === 'high'
          ? parsed.graphicsQuality
          : DEFAULT_GAME_SETTINGS.graphicsQuality,
      autoGraphics: !migrated120Already
        ? true
        : typeof parsed.autoGraphics === 'boolean'
          ? parsed.autoGraphics
          : DEFAULT_GAME_SETTINGS.autoGraphics,
      fpsLimit: !migrated120Already
        ? 120
        : parsed.fpsLimit === 30 ||
            parsed.fpsLimit === 60 ||
            parsed.fpsLimit === 120 ||
            parsed.fpsLimit === 0
          ? parsed.fpsLimit
          : DEFAULT_GAME_SETTINGS.fpsLimit,
      tireSmokeEnabled:
        typeof parsed.tireSmokeEnabled === 'boolean'
          ? parsed.tireSmokeEnabled
          : DEFAULT_GAME_SETTINGS.tireSmokeEnabled,
      tireSmokeIntensity:
        typeof parsed.tireSmokeIntensity === 'number' && !Number.isNaN(parsed.tireSmokeIntensity)
          ? Math.min(1, Math.max(0, parsed.tireSmokeIntensity))
          : DEFAULT_GAME_SETTINGS.tireSmokeIntensity,
    };
  } catch {
    return detectMobileDefaultSettings();
  }
}

function loadSavedTouchLayout(): TouchLayoutMap {
  try {
    const raw = localStorage.getItem(TOUCH_LAYOUT_STORAGE_KEY);
    if (!raw) return structuredClone(TOUCH_LAYOUT_PRESETS.classic);
    const parsed = JSON.parse(raw) as Partial<TouchLayoutMap>;
    const base = structuredClone(TOUCH_LAYOUT_PRESETS.classic);
    const opaqueMigratedKey = 'touge_drift_opaque_buttons_v1';
    let opaqueMigrated = false;
    try {
      opaqueMigrated = localStorage.getItem(opaqueMigratedKey) === '1';
      if (!opaqueMigrated) {
        localStorage.setItem(opaqueMigratedKey, '1');
      }
    } catch {
      opaqueMigrated = true;
    }

    for (const key of Object.keys(base) as Array<keyof TouchLayoutMap>) {
      const item = parsed[key];
      if (
        item &&
        typeof item.x === 'number' &&
        typeof item.y === 'number' &&
        typeof item.scale === 'number'
      ) {
        base[key] = {
          x: Math.min(95, Math.max(5, item.x)),
          y: Math.min(94, Math.max(15, item.y)),
          scale: Math.min(1.75, Math.max(0.75, item.scale)),
          opacity: !opaqueMigrated
            ? 1
            : typeof item.opacity === 'number' && !Number.isNaN(item.opacity)
              ? Math.min(1, Math.max(0.15, item.opacity))
              : base[key].opacity ?? 1,
        };
      }
    }
    return base;
  } catch {
    return structuredClone(TOUCH_LAYOUT_PRESETS.classic);
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DriftGameEngine | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [gameMode, setGameMode] = useState<GameMode>('solo');
  const [botLevel, setBotLevel] = useState<BotLevel>(1);
  const [selectedMap, setSelectedMap] = useState<TrackMapId>('circuit');
  const [selectedCar, setSelectedCar] = useState<CarId>('ae86');
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [atmosphere, setAtmosphere] = useState<AtmosphereMode>('night');
  const [weather, setWeather] = useState<WeatherMode>('clear');
  const [muted, setMuted] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(() =>
    typeof window !== 'undefined'
      ? window.innerWidth < 768 || window.innerHeight < 620
      : false,
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [canFullscreen] = useState(() =>
    typeof document !== 'undefined' &&
    typeof document.documentElement?.requestFullscreen === 'function' &&
    window.location.protocol !== 'capacitor:',
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editingLayout, setEditingLayout] = useState(false);
  const [settings, setSettings] = useState<GameSettings>(loadSavedSettings);
  const [touchLayout, setTouchLayout] = useState<TouchLayoutMap>(loadSavedTouchLayout);
  const [showTouchControls, setShowTouchControls] = useState(true);
  const [contextLost, setContextLost] = useState(false);
  const [telemetry, setTelemetry] = useState<HudTelemetry>(INITIAL_TELEMETRY);
  const [photoHudHidden, setPhotoHudHidden] = useState(false);
  const [photoAlbum, setPhotoAlbum] = useState<PhotoAlbumEntry[]>([]);
  const [replayAlbum, setReplayAlbum] = useState<ReplayAlbumEntry[]>([]);
  const [lastCapturedPhoto, setLastCapturedPhoto] = useState<PhotoAlbumEntry | null>(null);
  const [lastSavedReplay, setLastSavedReplay] = useState<ReplayAlbumEntry | null>(null);
  const [replayExportState, setReplayExportState] = useState<{
    active: boolean;
    progress: number;
    title: string;
  }>({ active: false, progress: 0, title: '' });
  const [readyReplayVideo, setReadyReplayVideo] = useState<{
    blob: Blob;
    fileName: string;
    mimeType: string;
    title: string;
    subtitle: string;
  } | null>(null);
  const [storagePermission, setStoragePermission] = useState<StoragePermissionState>(() =>
    getStoragePermissionState(),
  );
  const [gallerySaveFeedback, setGallerySaveFeedback] = useState<GallerySaveResult | null>(null);
  const photoPreviewTimerRef = useRef<number | null>(null);
  const replayPreviewTimerRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  const lockLandscapeOrientation = useCallback(() => {
    try {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (lockType: 'landscape' | 'landscape-primary') => Promise<void>;
      };
      if (orientation && typeof orientation.lock === 'function') {
        void orientation.lock('landscape').catch(() => {
          // Some browsers only allow orientation.lock in installed PWA / Capacitor / fullscreen
        });
      }
    } catch {
      // Ignore unsupported orientation API
    }
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new DriftGameEngine(
      mount,
      (nextTelemetry) => setTelemetry(nextTelemetry),
      (lost) => setContextLost(lost),
    );
    engine.updateSettings(loadSavedSettings());
    engineRef.current = engine;

    void loadPhotoAlbum().then((items) => {
      setPhotoAlbum(items);
    });
    void loadReplayAlbum().then((items) => {
      setReplayAlbum(items);
    });

    lockLandscapeOrientation();

    return () => {
      if (photoPreviewTimerRef.current !== null) {
        window.clearTimeout(photoPreviewTimerRef.current);
      }
      if (replayPreviewTimerRef.current !== null) {
        window.clearTimeout(replayPreviewTimerRef.current);
      }
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      engine.dispose();
      engineRef.current = null;
    };
  }, [lockLandscapeOrientation]);

  const shouldAutoCollapseDock = useCallback(() => {
    if (typeof window === 'undefined') return false;
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    return isCoarse || window.innerWidth < 1024 || window.innerHeight < 580;
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    try {
      if (!document.fullscreenElement) {
        const req = document.documentElement.requestFullscreen?.();
        if (req) {
          void req
            .then(() => {
              lockLandscapeOrientation();
            })
            .catch(() => {
              // Ignore if blocked by iframe or browser policy
            });
        }
      } else {
        void document.exitFullscreen?.().catch(() => {});
      }
    } catch {
      // Ignore unsupported fullscreen API
    }
  }, [lockLandscapeOrientation]);

  // Track device orientation, fullscreen state, visualViewport dimensions, and unlock Android WebAudio on gesture
  useEffect(() => {
    const syncViewportVars = () => {
      const vw = Math.ceil(
        Math.max(
          window.innerWidth || 0,
          document.documentElement?.clientWidth || 0,
          window.visualViewport?.width || 0,
        ),
      );
      const vh = Math.ceil(
        Math.max(
          window.innerHeight || 0,
          document.documentElement?.clientHeight || 0,
          window.visualViewport?.height || 0,
        ),
      );
      if (vw > 0 && vh > 0) {
        document.documentElement.style.setProperty('--app-w', `${vw}px`);
        document.documentElement.style.setProperty('--app-h', `${vh}px`);
      }
      if (window.scrollX !== 0 || window.scrollY !== 0) {
        window.scrollTo(0, 0);
      }
    };

    let rafId = 0;
    let delayedTimer = 0;
    const updateOrientation = () => {
      syncViewportVars();
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        syncViewportVars();
        engineRef.current?.forceResize();
      });
      window.clearTimeout(delayedTimer);
      delayedTimer = window.setTimeout(() => {
        syncViewportVars();
        engineRef.current?.forceResize();
      }, 220);
    };

    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      updateOrientation();
    };

    const onFirstGesture = () => {
      engineRef.current?.unlockAudio();
    };

    syncViewportVars();
    window.addEventListener('orientationchange', updateOrientation);
    window.addEventListener('resize', updateOrientation);
    window.visualViewport?.addEventListener('resize', updateOrientation);
    window.visualViewport?.addEventListener('scroll', syncViewportVars);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('pointerdown', onFirstGesture, { passive: true, capture: true });
    window.addEventListener('touchstart', onFirstGesture, { passive: true, capture: true });
    window.addEventListener('keydown', onFirstGesture, { passive: true, capture: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(delayedTimer);
      window.removeEventListener('orientationchange', updateOrientation);
      window.removeEventListener('resize', updateOrientation);
      window.visualViewport?.removeEventListener('resize', updateOrientation);
      window.visualViewport?.removeEventListener('scroll', syncViewportVars);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('touchstart', onFirstGesture, true);
      window.removeEventListener('keydown', onFirstGesture, true);
    };
  }, []);

  // Global keyboard shortcuts: Camera (C), Reset (R), Hide HUD/Dock (H), Mute (M), Park (P), Replay (V), Photo Mode (O)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.code === 'KeyO') {
        if (telemetry.photo.active) {
          setPhotoHudHidden(false);
          engineRef.current?.exitPhotoMode();
        } else {
          setSettingsOpen(false);
          setEditingLayout(false);
          setPhotoHudHidden(false);
          engineRef.current?.enterPhotoMode();
        }
      } else if (e.code === 'KeyC') {
        if (telemetry.photo.active) return;
        setCameraMode((prev) => {
          const next: CameraMode =
            prev === 'chase'
              ? 'drift'
              : prev === 'drift'
                ? 'hood'
                : prev === 'hood'
                  ? 'cockpit'
                  : prev === 'cockpit'
                    ? 'dashboard'
                    : 'chase';
          engineRef.current?.setCameraMode(next);
          return next;
        });
      } else if (e.code === 'KeyR') {
        if (telemetry.photo.active) {
          engineRef.current?.resetPhotoCamera();
        } else {
          engineRef.current?.resetCarToTrack();
        }
      } else if (e.code === 'KeyH') {
        if (telemetry.photo.active) {
          setPhotoHudHidden((prev) => !prev);
        } else {
          setDockCollapsed((prev) => !prev);
        }
      } else if (e.code === 'KeyM') {
        setMuted((prev) => {
          const next = !prev;
          engineRef.current?.setMuted(next);
          return next;
        });
      } else if (e.code === 'KeyP') {
        engineRef.current?.toggleParkBrake();
      } else if (e.code === 'KeyE' || e.code === 'KeyI') {
        if (!telemetry.photo.active && !telemetry.replay.active) {
          engineRef.current?.turnIgnition();
        }
      } else if (e.code === 'KeyF') {
        if (!telemetry.photo.active && !telemetry.replay.active) {
          engineRef.current?.repairAndRefuelCar();
        }
      } else if (
        e.code === 'Digit1' ||
        e.code === 'Digit2' ||
        e.code === 'Digit3' ||
        e.code === 'Digit4' ||
        e.code === 'Digit5' ||
        e.code === 'Digit6'
      ) {
        if (!telemetry.photo.active && !telemetry.replay.active) {
          engineRef.current?.shiftManualGear(e.code.replace('Digit', '') as ManualGear);
        }
      } else if (e.code === 'Digit0' || e.code === 'KeyN') {
        if (!telemetry.photo.active && !telemetry.replay.active) {
          if (telemetry.transmission === 'automatic') {
            engineRef.current?.setAutoMode('N');
          } else {
            engineRef.current?.shiftManualGear('N');
          }
        }
      } else if (e.code === 'KeyB') {
        if (!telemetry.photo.active && !telemetry.replay.active) {
          if (telemetry.transmission === 'automatic') {
            engineRef.current?.setAutoMode('R');
          } else {
            engineRef.current?.shiftManualGear('R');
          }
        }
      } else if (e.code === 'BracketRight' || e.code === 'KeyZ') {
        if (!telemetry.photo.active && !telemetry.replay.active) {
          engineRef.current?.shiftManualStep(1);
        }
      } else if (e.code === 'BracketLeft' || e.code === 'KeyX') {
        if (!telemetry.photo.active && !telemetry.replay.active) {
          engineRef.current?.shiftManualStep(-1);
        }
      } else if (e.code === 'KeyV') {
        if (telemetry.photo.active) return;
        if (telemetry.replay.active) {
          engineRef.current?.stopReplay();
        } else {
          setSettingsOpen(false);
          setEditingLayout(false);
          engineRef.current?.startReplay(telemetry.replay.hasBestDrift ? 'best' : 'recent');
        }
      } else if (e.code === 'Escape') {
        if (telemetry.photo.active) {
          setPhotoHudHidden(false);
          engineRef.current?.exitPhotoMode();
        } else {
          setSettingsOpen(false);
          setEditingLayout(false);
          engineRef.current?.stopReplay();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    telemetry.photo.active,
    telemetry.replay.active,
    telemetry.replay.hasBestDrift,
    telemetry.transmission,
  ]);

  const handleStartGame = useCallback(() => {
    lockLandscapeOrientation();
    setIsPlaying(true);
    setSettingsOpen(false);
    setEditingLayout(false);
    if (shouldAutoCollapseDock()) {
      setDockCollapsed(true);
    }
    if (gameMode === 'race') {
      engineRef.current?.startRace();
    } else {
      engineRef.current?.setPlaying(true);
    }
  }, [gameMode, lockLandscapeOrientation, shouldAutoCollapseDock]);

  const handleSelectGameMode = useCallback((mode: GameMode) => {
    setGameMode(mode);
    if (mode === 'tribute') {
      setSelectedMap('crossroads');
    }
    engineRef.current?.setGameMode(mode);
  }, []);

  const handleSelectBotLevel = useCallback((level: BotLevel) => {
    setBotLevel(level);
    engineRef.current?.setBotLevel(level);
  }, []);

  const handleChallengeNextBot = useCallback(() => {
    const nextLevel = Math.min(5, botLevel + 1) as BotLevel;
    setBotLevel(nextLevel);
    setGameMode('race');
    setIsPlaying(true);
    if (shouldAutoCollapseDock()) {
      setDockCollapsed(true);
    }
    engineRef.current?.setBotLevel(nextLevel);
    engineRef.current?.startRace();
  }, [botLevel, shouldAutoCollapseDock]);

  const handleRestartRace = useCallback(() => {
    setGameMode('race');
    setIsPlaying(true);
    if (shouldAutoCollapseDock()) {
      setDockCollapsed(true);
    }
    engineRef.current?.startRace();
  }, [shouldAutoCollapseDock]);

  const handleSelectCar = useCallback((id: CarId) => {
    setSelectedCar(id);
    engineRef.current?.selectCar(id);
  }, []);

  const handleSelectMap = useCallback((mapId: TrackMapId) => {
    setSelectedMap(mapId);
    if (mapId === 'crossroads') {
      setGameMode('tribute');
    } else {
      setGameMode((prev) => (prev === 'tribute' ? 'solo' : prev));
    }
    engineRef.current?.selectMap(mapId);
  }, []);

  const handleSelectCamera = useCallback((mode: CameraMode) => {
    setCameraMode(mode);
    engineRef.current?.setCameraMode(mode);
  }, []);

  const handleToggleAtmosphere = useCallback(() => {
    setAtmosphere((prev) => {
      const next: AtmosphereMode = prev === 'night' ? 'sakura' : 'night';
      engineRef.current?.setAtmosphere(next);
      return next;
    });
  }, []);

  const handleSelectAtmosphere = useCallback((mode: AtmosphereMode) => {
    setAtmosphere(mode);
    engineRef.current?.setAtmosphere(mode);
  }, []);

  const handleSelectWeather = useCallback((nextWeather: WeatherMode) => {
    setWeather(nextWeather);
    engineRef.current?.setWeather(nextWeather);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      engineRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handleResetCar = useCallback(() => {
    engineRef.current?.resetCarToTrack();
  }, []);

  const handleTurnIgnition = useCallback(() => {
    engineRef.current?.turnIgnition();
  }, []);

  const handleShiftManualGear = useCallback((gear: ManualGear) => {
    engineRef.current?.shiftManualGear(gear);
  }, []);

  const handleShiftManualStep = useCallback((delta: 1 | -1) => {
    engineRef.current?.shiftManualStep(delta);
  }, []);

  const handleSetAutoMode = useCallback((mode: AutoGearMode) => {
    engineRef.current?.setAutoMode(mode);
  }, []);

  const handleRepairAndRefuel = useCallback(() => {
    engineRef.current?.repairAndRefuelCar();
  }, []);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    engineRef.current?.updateSettings(next);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleUpdateTouchLayout = useCallback((next: TouchLayoutMap) => {
    setTouchLayout(next);
    try {
      localStorage.setItem(TOUCH_LAYOUT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleEnterLayoutEditor = useCallback(() => {
    setShowTouchControls(true);
    setSettingsOpen(false);
    setEditingLayout(true);
    engineRef.current?.setTouchInputs({
      throttle: false,
      brake: false,
      handbrake: false,
      clutch: false,
      steerAnalog: undefined,
    });
  }, []);

  const handleTouchInput = useCallback((inputs: Partial<ControlInputs>) => {
    engineRef.current?.setTouchInputs(inputs);
  }, []);

  const handleToggleParkBrake = useCallback(() => {
    engineRef.current?.toggleParkBrake();
  }, []);

  const handleStartReplay = useCallback((source: ReplayClipSource) => {
    setSettingsOpen(false);
    setEditingLayout(false);
    engineRef.current?.startReplay(source);
  }, []);

  const handleStopReplay = useCallback(() => {
    engineRef.current?.stopReplay();
  }, []);

  const handleToggleReplayPause = useCallback(() => {
    engineRef.current?.setReplayPaused(!telemetry.replay.paused);
  }, [telemetry.replay.paused]);

  const handleSelectReplaySpeed = useCallback((speed: 0.5 | 1 | 1.5) => {
    engineRef.current?.setReplaySpeed(speed);
  }, []);

  const handleSeekReplay = useCallback((timeSec: number) => {
    engineRef.current?.seekReplay(timeSec);
  }, []);

  const handleSelectReplayCamera = useCallback((mode: ReplayCameraMode) => {
    engineRef.current?.setReplayCameraMode(mode);
  }, []);

  const handleEnterPhotoMode = useCallback(() => {
    setSettingsOpen(false);
    setEditingLayout(false);
    setPhotoHudHidden(false);
    engineRef.current?.enterPhotoMode();
  }, []);

  const handleExitPhotoMode = useCallback(() => {
    setPhotoHudHidden(false);
    engineRef.current?.exitPhotoMode();
  }, []);

  const handleUpdatePhotoSettings = useCallback(
    (patch: Partial<Omit<PhotoModeState, 'active'>>) => {
      engineRef.current?.updatePhotoSettings(patch);
    },
    [],
  );

  const handleResetPhotoCamera = useCallback(() => {
    engineRef.current?.resetPhotoCamera();
  }, []);

  const handleClearCareerRecords = useCallback(() => {
    engineRef.current?.clearCareerRecords();
  }, []);

  const handleEquipLivery = useCallback((liveryId: LiveryId) => {
    engineRef.current?.equipLivery(liveryId);
  }, []);

  const handleEquipTitle = useCallback((titleId: TitleId | null) => {
    engineRef.current?.equipTitle(titleId);
  }, []);

  const handleSelectCarSkin = useCallback((skinId: CarSkinId) => {
    engineRef.current?.selectCarSkin(skinId);
  }, []);

  const handleSelectPlayerSkin = useCallback((skinId: PlayerSkinId) => {
    engineRef.current?.selectPlayerSkin(skinId);
  }, []);

  const handleApplyDailySetup = useCallback(() => {
    const c = telemetry.dailyChallenge.challenge;
    if (c.requiredMap && c.requiredMap !== selectedMap) {
      setSelectedMap(c.requiredMap);
      engineRef.current?.selectMap(c.requiredMap);
    }
    if (c.requiredCar && c.requiredCar !== selectedCar) {
      setSelectedCar(c.requiredCar);
      engineRef.current?.selectCar(c.requiredCar);
    }
    if (c.requiredWeather && c.requiredWeather !== weather) {
      setWeather(c.requiredWeather);
      engineRef.current?.setWeather(c.requiredWeather);
    }
    if (c.metric === 'race_wins' && gameMode !== 'race') {
      setGameMode('race');
      engineRef.current?.setGameMode('race');
    }
  }, [
    gameMode,
    selectedCar,
    selectedMap,
    telemetry.dailyChallenge.challenge,
    weather,
  ]);

  const showGalleryFeedback = useCallback((result: GallerySaveResult) => {
    setGallerySaveFeedback(result);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setGallerySaveFeedback(null);
      feedbackTimerRef.current = null;
    }, 5000);
  }, []);

  const handleRestartTribute = useCallback(() => {
    lockLandscapeOrientation();
    setGameMode('tribute');
    setSelectedMap('crossroads');
    setIsPlaying(true);
    setSettingsOpen(false);
    setEditingLayout(false);
    if (shouldAutoCollapseDock()) {
      setDockCollapsed(true);
    }
    engineRef.current?.restartTributeScene();
  }, [lockLandscapeOrientation, shouldAutoCollapseDock]);

  const handleTriggerTributeCinematic = useCallback(() => {
    lockLandscapeOrientation();
    setGameMode('tribute');
    setSelectedMap('crossroads');
    setIsPlaying(true);
    setSettingsOpen(false);
    setEditingLayout(false);
    if (shouldAutoCollapseDock()) {
      setDockCollapsed(true);
    }
    engineRef.current?.triggerTributeCinematicNow();
  }, [lockLandscapeOrientation, shouldAutoCollapseDock]);

  const handleSkipTributeCinematic = useCallback(() => {
    engineRef.current?.skipTributeCinematic();
  }, []);

  const handleToggleTributeMusic = useCallback(() => {
    engineRef.current?.toggleTributeMusic();
  }, []);

  const handleSelectCustomTributeAudio = useCallback(
    (file: File | null) => {
      const name = engineRef.current?.setCustomTributeAudioFile(file);
      showGalleryFeedback({
        status: 'gallery',
        message: name
          ? `Lagu "${name}" dimuatkan untuk mod 1→2 Hala!`
          : 'Muzik latar dipadamkan (tiada fail MP3 dipilih).',
      });
    },
    [showGalleryFeedback],
  );

  const handleRequestStoragePermission = useCallback(async (): Promise<StoragePermissionState> => {
    const next = await requestStoragePermission();
    setStoragePermission(next);
    if (next === 'granted') {
      showGalleryFeedback({
        status: 'gallery',
        message: 'Kebenaran storan dibenarkan! Gambar boleh disimpan ke Album zer0 Tokyo.',
      });
    } else {
      showGalleryFeedback({
        status: 'denied',
        message: 'Kebenaran storan ditolak. Sila benarkan akses foto/storan dalam tetapan.',
      });
    }
    return next;
  }, [showGalleryFeedback]);

  const handleCapturePhoto = useCallback(async () => {
    const dataUrl = engineRef.current?.capturePhotoDataUrl();
    if (!dataUrl) return;

    if (storagePermission !== 'granted') {
      const perm = await requestStoragePermission();
      setStoragePermission(perm);
    }

    const now = new Date();
    const stamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const carName =
      JAPANESE_CARS.find((c) => c.id === selectedCar)?.name ?? 'Kereta JDM';
    const mapName =
      TRACK_MAPS.find((m) => m.id === selectedMap)?.shortLabel ?? 'Touge';
    const filterLabel =
      PHOTO_FILTERS.find((f) => f.id === telemetry.photo.filter)?.label ?? 'Asli';

    const entry: PhotoAlbumEntry = {
      id: `z0t_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      albumName: 'zer0 Tokyo',
      fileName: `zer0-Tokyo-${stamp}.png`,
      dataUrl,
      createdAt: now.getTime(),
      carName,
      mapName,
      filterLabel,
    };

    void savePhotoToAlbum(entry).then((updated) => {
      setPhotoAlbum(updated);
    });

    const saveResult = await savePhotoToDeviceGallery(entry, false);
    setStoragePermission(getStoragePermissionState());
    showGalleryFeedback(saveResult);

    setLastCapturedPhoto(entry);
    if (photoPreviewTimerRef.current !== null) {
      window.clearTimeout(photoPreviewTimerRef.current);
    }
    photoPreviewTimerRef.current = window.setTimeout(() => {
      setLastCapturedPhoto(null);
      photoPreviewTimerRef.current = null;
    }, 6000);
  }, [selectedCar, selectedMap, showGalleryFeedback, storagePermission, telemetry.photo.filter]);

  const handleSavePhotoToGallery = useCallback(
    async (entry: PhotoAlbumEntry, preferShareSheet = true) => {
      if (storagePermission !== 'granted') {
        const perm = await requestStoragePermission();
        setStoragePermission(perm);
        if (perm === 'denied') {
          showGalleryFeedback({
            status: 'denied',
            message: 'Sila benarkan akses storan galeri terlebih dahulu.',
          });
          return;
        }
      }
      const res = await savePhotoToDeviceGallery(entry, preferShareSheet);
      setStoragePermission(getStoragePermissionState());
      showGalleryFeedback(res);
    },
    [showGalleryFeedback, storagePermission],
  );

  const handleDeleteAlbumPhoto = useCallback((id: string) => {
    void deletePhotoFromAlbum(id).then((updated) => {
      setPhotoAlbum(updated);
    });
  }, []);

  const handleClearPhotoAlbum = useCallback(() => {
    void clearPhotoAlbum().then((updated) => {
      setPhotoAlbum(updated);
    });
  }, []);

  const handleSaveReplayToAlbum = useCallback((): ReplayAlbumEntry | null => {
    const snap = engineRef.current?.captureReplaySnapshot();
    if (!snap) {
      showGalleryFeedback({
        status: 'error',
        message: 'Tiada rakaman replay tersedia untuk disimpan lagi.',
      });
      return null;
    }

    const now = new Date();
    const stamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const entry: ReplayAlbumEntry = {
      id: `z0r_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      albumName: 'zer0 Tokyo',
      fileName: `zer0-Tokyo-Replay-${stamp}.webm`,
      thumbnailDataUrl: snap.thumbnailDataUrl,
      createdAt: now.getTime(),
      clip: snap.clip,
      mapName: snap.mapName,
      clipSource: snap.clipSource,
      weather: snap.weather,
      carSkinId: snap.carSkinId,
      playerSkinId: snap.playerSkinId,
      equippedLivery: snap.equippedLivery,
    };

    void saveReplayToAlbum(entry).then((updated) => {
      setReplayAlbum(updated);
    });

    setLastSavedReplay(entry);
    if (replayPreviewTimerRef.current !== null) {
      window.clearTimeout(replayPreviewTimerRef.current);
    }
    replayPreviewTimerRef.current = window.setTimeout(() => {
      setLastSavedReplay(null);
      replayPreviewTimerRef.current = null;
    }, 7000);

    showGalleryFeedback({
      status: 'gallery',
      message: `Replay (${entry.clip.carName}) disimpan ke Album zer0 Tokyo!`,
    });
    return entry;
  }, [showGalleryFeedback]);

  const handlePlaySavedReplay = useCallback(
    (entry: ReplayAlbumEntry) => {
      setSettingsOpen(false);
      setEditingLayout(false);
      const ok = engineRef.current?.playSavedReplay(entry);
      if (!ok) {
        showGalleryFeedback({
          status: 'error',
          message: 'Gagal memainkan klip replay yang dipilih.',
        });
      }
    },
    [showGalleryFeedback],
  );

  const handleExportReplayVideo = useCallback(
    async (entry?: ReplayAlbumEntry) => {
      if (replayExportState.active) return;

      if (storagePermission !== 'granted') {
        const perm = await requestStoragePermission();
        setStoragePermission(perm);
        if (perm === 'denied') {
          showGalleryFeedback({
            status: 'denied',
            message: 'Sila benarkan akses storan telefon untuk simpan video replay.',
          });
          return;
        }
      }

      const clipName = entry?.clip.carName ?? telemetry.replay.clipCarName;
      const mapLabel =
        entry?.mapName ??
        (TRACK_MAPS.find((m) => m.id === selectedMap)?.shortLabel ?? 'Touge');

      setReadyReplayVideo(null);
      setReplayExportState({
        active: true,
        progress: 0,
        title: `${clipName} · ${mapLabel}`,
      });

      const result = await engineRef.current?.startReplayVideoExport(
        entry?.clip ?? null,
        (progress) => {
          setReplayExportState((prev) => ({ ...prev, progress }));
        },
      );

      setReplayExportState({ active: false, progress: 0, title: '' });

      if (!result) {
        if (entry) {
          const fallbackRes = await saveReplayClipJsonToDevice(entry, false);
          showGalleryFeedback({
            status: fallbackRes.status === 'error' ? 'error' : 'downloaded',
            message:
              'Peranti tidak menyokong rakaman video terus; fail klip .z0replay.json dimuat turun sebagai ganti.',
          });
        } else {
          showGalleryFeedback({
            status: 'error',
            message: 'Rakaman video dibatalkan atau tidak disokong pada pelayar ini.',
          });
        }
        return;
      }

      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const fileName = `zer0-Tokyo-Replay-${stamp}.${result.ext}`;
      const readyPayload = {
        blob: result.blob,
        fileName,
        mimeType: result.mimeType,
        title: `Replay ${clipName}`,
        subtitle: `${clipName} · ${mapLabel} (Album zer0 Tokyo)`,
      };
      setReadyReplayVideo(readyPayload);

      const autoSaveRes = await saveReplayVideoToDevice(
        result.blob,
        fileName,
        result.mimeType,
        readyPayload.title,
        readyPayload.subtitle,
        false,
      );
      showGalleryFeedback(autoSaveRes);
    },
    [
      replayExportState.active,
      selectedMap,
      showGalleryFeedback,
      storagePermission,
      telemetry.replay.clipCarName,
    ],
  );

  const handleCancelReplayExport = useCallback(() => {
    engineRef.current?.cancelReplayVideoExport();
    setReplayExportState({ active: false, progress: 0, title: '' });
  }, []);

  const handleSaveReadyReplayVideo = useCallback(
    async (preferShareSheet = true) => {
      if (!readyReplayVideo) return;
      const res = await saveReplayVideoToDevice(
        readyReplayVideo.blob,
        readyReplayVideo.fileName,
        readyReplayVideo.mimeType,
        readyReplayVideo.title,
        readyReplayVideo.subtitle,
        preferShareSheet,
      );
      showGalleryFeedback(res);
    },
    [readyReplayVideo, showGalleryFeedback],
  );

  const handleExportReplayJson = useCallback(
    async (entry: ReplayAlbumEntry, preferShareSheet = false) => {
      const res = await saveReplayClipJsonToDevice(entry, preferShareSheet);
      showGalleryFeedback(res);
    },
    [showGalleryFeedback],
  );

  const handleImportReplayFile = useCallback(
    async (file: File) => {
      const parsed = await parseImportedReplayFile(file);
      if (!parsed) {
        showGalleryFeedback({
          status: 'error',
          message: 'Fail klip replay tidak sah. Pilih fail .z0replay.json daripada permainan ini.',
        });
        return;
      }
      const updated = await saveReplayToAlbum(parsed);
      setReplayAlbum(updated);
      showGalleryFeedback({
        status: 'gallery',
        message: `Klip replay (${parsed.clip.carName}) berjaya diimport ke Album zer0 Tokyo!`,
      });
    },
    [showGalleryFeedback],
  );

  const handleDeleteAlbumReplay = useCallback((id: string) => {
    void deleteReplayFromAlbum(id).then((updated) => {
      setReplayAlbum(updated);
    });
  }, []);

  const handleClearReplayAlbum = useCallback(() => {
    void clearReplayAlbum().then((updated) => {
      setReplayAlbum(updated);
    });
  }, []);

  const activePhotoFilterCss = telemetry.photo.active
    ? (PHOTO_FILTERS.find((f) => f.id === telemetry.photo.filter)?.cssFilter ?? 'none')
    : 'none';

  return (
    <main className="fixed inset-0 h-full w-full overflow-hidden bg-[#080a0f]">
      <div className="absolute inset-0 h-full w-full overflow-hidden bg-[#080a0f]">
        {/* Dedicated isolated WebGL canvas mount */}
        <div
          ref={canvasMountRef}
          style={activePhotoFilterCss !== 'none' ? { filter: activePhotoFilterCss } : undefined}
          className="absolute inset-0 h-full w-full"
          aria-label="Paparan 3D Permainan Drift Kereta Jepun"
        />

        {/* Semantic HUD Overlay */}
        <GameHud
          isPlaying={isPlaying}
          gameMode={gameMode}
          botLevel={botLevel}
          selectedMap={selectedMap}
          selectedCar={selectedCar}
          cameraMode={cameraMode}
          atmosphere={atmosphere}
          weather={weather}
          muted={muted}
          dockCollapsed={dockCollapsed}
          settingsOpen={settingsOpen}
          editingLayout={editingLayout}
          showTouchControls={showTouchControls}
          contextLost={contextLost}
          settings={settings}
          touchLayout={touchLayout}
          telemetry={telemetry}
          photoHudHidden={photoHudHidden}
          photoAlbum={photoAlbum}
          replayAlbum={replayAlbum}
          lastCapturedPhoto={lastCapturedPhoto}
          lastSavedReplay={lastSavedReplay}
          replayExportState={replayExportState}
          readyReplayVideo={readyReplayVideo}
          storagePermission={storagePermission}
          gallerySaveFeedback={gallerySaveFeedback}
          isFullscreen={isFullscreen}
          canFullscreen={canFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onStartGame={handleStartGame}
          onSelectGameMode={handleSelectGameMode}
          onSelectBotLevel={handleSelectBotLevel}
          onRestartRace={handleRestartRace}
          onChallengeNextBot={handleChallengeNextBot}
          onRestartTribute={handleRestartTribute}
          onTriggerTributeCinematic={handleTriggerTributeCinematic}
          onSkipTributeCinematic={handleSkipTributeCinematic}
          onToggleTributeMusic={handleToggleTributeMusic}
          onSelectCustomTributeAudio={handleSelectCustomTributeAudio}
          onSelectMap={handleSelectMap}
          onSelectCar={handleSelectCar}
          onSelectCamera={handleSelectCamera}
          onToggleAtmosphere={handleToggleAtmosphere}
          onSelectAtmosphere={handleSelectAtmosphere}
          onSelectWeather={handleSelectWeather}
          onToggleMute={handleToggleMute}
          onToggleDock={() => setDockCollapsed((v) => !v)}
          onToggleSettings={() => setSettingsOpen((v) => !v)}
          onToggleTouch={() => setShowTouchControls((v) => !v)}
          onEnterLayoutEditor={handleEnterLayoutEditor}
          onExitLayoutEditor={() => setEditingLayout(false)}
          onResetCar={handleResetCar}
          onUpdateSettings={handleUpdateSettings}
          onUpdateTouchLayout={handleUpdateTouchLayout}
          onTouchInput={handleTouchInput}
          onToggleParkBrake={handleToggleParkBrake}
          onTurnIgnition={handleTurnIgnition}
          onShiftManualGear={handleShiftManualGear}
          onShiftManualStep={handleShiftManualStep}
          onSetAutoMode={handleSetAutoMode}
          onRepairAndRefuel={handleRepairAndRefuel}
          onStartReplay={handleStartReplay}
          onStopReplay={handleStopReplay}
          onToggleReplayPause={handleToggleReplayPause}
          onSelectReplaySpeed={handleSelectReplaySpeed}
          onSeekReplay={handleSeekReplay}
          onSelectReplayCamera={handleSelectReplayCamera}
          onSaveReplayToAlbum={handleSaveReplayToAlbum}
          onPlaySavedReplay={handlePlaySavedReplay}
          onExportReplayVideo={(entry) => void handleExportReplayVideo(entry)}
          onCancelReplayExport={handleCancelReplayExport}
          onSaveReadyReplayVideo={(preferShare) =>
            void handleSaveReadyReplayVideo(preferShare)
          }
          onDismissReadyReplayVideo={() => setReadyReplayVideo(null)}
          onExportReplayJson={(entry, preferShare) =>
            void handleExportReplayJson(entry, preferShare)
          }
          onImportReplayFile={(file) => void handleImportReplayFile(file)}
          onDeleteAlbumReplay={handleDeleteAlbumReplay}
          onClearReplayAlbum={handleClearReplayAlbum}
          onEnterPhotoMode={handleEnterPhotoMode}
          onExitPhotoMode={handleExitPhotoMode}
          onTogglePhotoHud={() => setPhotoHudHidden((v) => !v)}
          onUpdatePhotoSettings={handleUpdatePhotoSettings}
          onResetPhotoCamera={handleResetPhotoCamera}
          onCapturePhoto={() => void handleCapturePhoto()}
          onRequestStoragePermission={() => void handleRequestStoragePermission()}
          onSavePhotoToGallery={(entry, preferShare) =>
            void handleSavePhotoToGallery(entry, preferShare)
          }
          onDeleteAlbumPhoto={handleDeleteAlbumPhoto}
          onClearPhotoAlbum={handleClearPhotoAlbum}
          onClearCareerRecords={handleClearCareerRecords}
          onEquipLivery={handleEquipLivery}
          onEquipTitle={handleEquipTitle}
          onSelectCarSkin={handleSelectCarSkin}
          onSelectPlayerSkin={handleSelectPlayerSkin}
          onApplyDailySetup={handleApplyDailySetup}
        />
      </div>
    </main>
  );
}
