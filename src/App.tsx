import { useCallback, useEffect, useRef, useState } from 'react';
import { DriftGameEngine } from './engine/DriftGameEngine';
import { GameHud } from './components/GameHud';
import {
  AtmosphereMode,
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
  LiveryId,
  PHOTO_FILTERS,
  PhotoModeState,
  PlayerSkinId,
  ReplayCameraMode,
  ReplayClipSource,
  TitleId,
  TOUCH_LAYOUT_PRESETS,
  TouchLayoutMap,
  TrackMapId,
  WeatherMode,
} from './types/game';
import { loadDailyChallengeManagerState } from './engine/dailyChallenge';

const SETTINGS_STORAGE_KEY = 'touge_drift_settings_v1';
const TOUCH_LAYOUT_STORAGE_KEY = 'touge_drift_touch_layout_v3';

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
  fps: 60,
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
    },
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
};

function loadSavedSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GAME_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      steerSensitivityLeft:
        typeof parsed.steerSensitivityLeft === 'number'
          ? parsed.steerSensitivityLeft
          : DEFAULT_GAME_SETTINGS.steerSensitivityLeft,
      steerSensitivityRight:
        typeof parsed.steerSensitivityRight === 'number'
          ? parsed.steerSensitivityRight
          : DEFAULT_GAME_SETTINGS.steerSensitivityRight,
      graphicsQuality:
        parsed.graphicsQuality === 'low' ||
        parsed.graphicsQuality === 'medium' ||
        parsed.graphicsQuality === 'high'
          ? parsed.graphicsQuality
          : DEFAULT_GAME_SETTINGS.graphicsQuality,
      fpsLimit:
        parsed.fpsLimit === 30 ||
        parsed.fpsLimit === 60 ||
        parsed.fpsLimit === 120 ||
        parsed.fpsLimit === 0
          ? parsed.fpsLimit
          : DEFAULT_GAME_SETTINGS.fpsLimit,
      tireSmokeEnabled:
        typeof parsed.tireSmokeEnabled === 'boolean'
          ? parsed.tireSmokeEnabled
          : DEFAULT_GAME_SETTINGS.tireSmokeEnabled,
    };
  } catch {
    return { ...DEFAULT_GAME_SETTINGS };
  }
}

function loadSavedTouchLayout(): TouchLayoutMap {
  try {
    const raw = localStorage.getItem(TOUCH_LAYOUT_STORAGE_KEY);
    if (!raw) return structuredClone(TOUCH_LAYOUT_PRESETS.classic);
    const parsed = JSON.parse(raw) as Partial<TouchLayoutMap>;
    const base = structuredClone(TOUCH_LAYOUT_PRESETS.classic);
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
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editingLayout, setEditingLayout] = useState(false);
  const [settings, setSettings] = useState<GameSettings>(loadSavedSettings);
  const [touchLayout, setTouchLayout] = useState<TouchLayoutMap>(loadSavedTouchLayout);
  const [showTouchControls, setShowTouchControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLandscapeRotated, setIsLandscapeRotated] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false,
  );
  const [contextLost, setContextLost] = useState(false);
  const [telemetry, setTelemetry] = useState<HudTelemetry>(INITIAL_TELEMETRY);
  const [photoHudHidden, setPhotoHudHidden] = useState(false);
  const [lastPhotoUrl, setLastPhotoUrl] = useState<string | null>(null);
  const photoPreviewTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new DriftGameEngine(
      mount,
      (nextTelemetry) => setTelemetry(nextTelemetry),
      (lost) => setContextLost(lost),
    );
    engine.updateSettings(loadSavedSettings());
    engine.setLandscapeRotated(window.innerHeight > window.innerWidth);
    engineRef.current = engine;

    return () => {
      if (photoPreviewTimerRef.current !== null) {
        window.clearTimeout(photoPreviewTimerRef.current);
      }
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const lockLandscapeOrientation = useCallback(async () => {
    try {
      const orientation = screen.orientation as unknown as {
        lock?: (mode: string) => Promise<void>;
      };
      if (orientation?.lock) {
        await orientation.lock('landscape').catch(async () => {
          await orientation.lock?.('landscape-primary').catch(() => {});
        });
      }
    } catch {
      // Ignore unsupported orientation lock (e.g., iOS Safari or non-fullscreen desktop)
    }
  }, []);

  // Keep stage always in landscape (native lock when supported + rotated CSS stage fallback)
  useEffect(() => {
    const updateOrientation = () => {
      const portrait = window.innerHeight > window.innerWidth;
      setIsLandscapeRotated(portrait);
      requestAnimationFrame(() => {
        window.dispatchEvent(new Event('resize'));
      });
    };
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (active) {
        void lockLandscapeOrientation();
      }
      requestAnimationFrame(() => {
        window.dispatchEvent(new Event('resize'));
      });
    };

    const onResize = () => {
      setIsLandscapeRotated(window.innerHeight > window.innerWidth);
    };

    void lockLandscapeOrientation();
    window.addEventListener('orientationchange', updateOrientation);
    window.addEventListener('resize', onResize);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('orientationchange', updateOrientation);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, [lockLandscapeOrientation]);

  // Ensure Three.js canvas and pointer orbit match rotated landscape container dimensions
  useEffect(() => {
    engineRef.current?.setLandscapeRotated(isLandscapeRotated);
    const raf = requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'));
    });
    return () => cancelAnimationFrame(raf);
  }, [isLandscapeRotated]);

  const enterLandscapeFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement
          .requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions)
          .catch(() => document.documentElement.requestFullscreen());
      }
      await lockLandscapeOrientation();
    } catch {
      // Ignore fullscreen denial in restricted iframes
    }
  }, [lockLandscapeOrientation]);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await enterLandscapeFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial in restricted iframes
    }
  }, [enterLandscapeFullscreen]);

  // Global keyboard shortcuts: Camera (C), Reset (R), Hide HUD/Dock (H), Mute (M), Fullscreen (F), Park (P), Replay (V), Photo Mode (O)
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
            prev === 'chase' ? 'drift' : prev === 'drift' ? 'hood' : 'chase';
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
      } else if (e.code === 'KeyF') {
        void handleToggleFullscreen();
      } else if (e.code === 'KeyP') {
        engineRef.current?.toggleParkBrake();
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
    handleToggleFullscreen,
    telemetry.photo.active,
    telemetry.replay.active,
    telemetry.replay.hasBestDrift,
  ]);

  const handleStartGame = useCallback(() => {
    setIsPlaying(true);
    setSettingsOpen(false);
    setEditingLayout(false);
    if (gameMode === 'race') {
      engineRef.current?.startRace();
    } else {
      engineRef.current?.setPlaying(true);
    }
    void enterLandscapeFullscreen();
  }, [enterLandscapeFullscreen, gameMode]);

  const handleSelectGameMode = useCallback((mode: GameMode) => {
    setGameMode(mode);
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
    engineRef.current?.setBotLevel(nextLevel);
    engineRef.current?.startRace();
  }, [botLevel]);

  const handleRestartRace = useCallback(() => {
    setGameMode('race');
    setIsPlaying(true);
    engineRef.current?.startRace();
  }, []);

  const handleSelectCar = useCallback((id: CarId) => {
    setSelectedCar(id);
    engineRef.current?.selectCar(id);
  }, []);

  const handleSelectMap = useCallback((mapId: TrackMapId) => {
    setSelectedMap(mapId);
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

  const handleCapturePhoto = useCallback(() => {
    const dataUrl = engineRef.current?.capturePhotoDataUrl();
    if (!dataUrl) return;

    const stamp = new Date()
      .toISOString()
      .replace(/[:.]/g, '-')
      .slice(0, 19);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `tokyo-zer0-drift-${stamp}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setLastPhotoUrl(dataUrl);
    if (photoPreviewTimerRef.current !== null) {
      window.clearTimeout(photoPreviewTimerRef.current);
    }
    photoPreviewTimerRef.current = window.setTimeout(() => {
      setLastPhotoUrl(null);
      photoPreviewTimerRef.current = null;
    }, 3500);
  }, []);

  const activePhotoFilterCss = telemetry.photo.active
    ? (PHOTO_FILTERS.find((f) => f.id === telemetry.photo.filter)?.cssFilter ?? 'none')
    : 'none';

  return (
    <main className="relative h-dvh w-dvw overflow-hidden bg-[#080a0f]">
      {/* Always-Landscape Stage (rotates 90deg seamlessly if device is held upright) */}
      <div
        className={
          isLandscapeRotated
            ? 'fixed top-1/2 left-1/2 h-[100vw] w-[100dvh] -translate-x-1/2 -translate-y-1/2 rotate-90 overflow-hidden bg-[#080a0f] [container-type:size]'
            : 'relative h-full w-full overflow-hidden bg-[#080a0f] [container-type:size]'
        }
      >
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
          isFullscreen={isFullscreen}
          isLandscapeRotated={isLandscapeRotated}
          showPortraitPrompt={false}
          contextLost={contextLost}
          settings={settings}
          touchLayout={touchLayout}
          telemetry={telemetry}
          photoHudHidden={photoHudHidden}
          lastPhotoUrl={lastPhotoUrl}
          onStartGame={handleStartGame}
          onSelectGameMode={handleSelectGameMode}
          onSelectBotLevel={handleSelectBotLevel}
          onRestartRace={handleRestartRace}
          onChallengeNextBot={handleChallengeNextBot}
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
          onToggleFullscreen={() => void handleToggleFullscreen()}
          onDismissPortraitPrompt={() => {}}
          onEnterLayoutEditor={handleEnterLayoutEditor}
          onExitLayoutEditor={() => setEditingLayout(false)}
          onResetCar={handleResetCar}
          onUpdateSettings={handleUpdateSettings}
          onUpdateTouchLayout={handleUpdateTouchLayout}
          onTouchInput={handleTouchInput}
          onToggleParkBrake={handleToggleParkBrake}
          onStartReplay={handleStartReplay}
          onStopReplay={handleStopReplay}
          onToggleReplayPause={handleToggleReplayPause}
          onSelectReplaySpeed={handleSelectReplaySpeed}
          onSeekReplay={handleSeekReplay}
          onSelectReplayCamera={handleSelectReplayCamera}
          onEnterPhotoMode={handleEnterPhotoMode}
          onExitPhotoMode={handleExitPhotoMode}
          onTogglePhotoHud={() => setPhotoHudHidden((v) => !v)}
          onUpdatePhotoSettings={handleUpdatePhotoSettings}
          onResetPhotoCamera={handleResetPhotoCamera}
          onCapturePhoto={handleCapturePhoto}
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
