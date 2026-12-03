import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Aperture,
  ArrowLeft,
  Award,
  BookmarkPlus,
  BookOpen,
  Building2,
  Camera,
  CarFront,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  CloudFog,
  CloudRain,
  Cog,
  Crown,
  Download,
  Eye,
  EyeOff,
  FileJson,
  Film,
  Flag,
  Flame,
  Fuel,
  Gamepad2,
  Gauge,
  GitFork,
  HelpCircle,
  Images,
  KeyRound,
  Lock,
  Maximize2,
  Minimize2,
  Moon,
  Mountain,
  Move,
  Music,
  Palette,
  ParkingSquare,
  Pause,
  Play,
  RotateCcw,
  Route,
  Share2,
  SlidersHorizontal,
  Smartphone,
  Snowflake,
  Sparkles,
  Sun,
  Swords,
  Trash2,
  Trophy,
  Upload,
  User,
  Video,
  Volume2,
  VolumeX,
  Wind,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  AtmosphereMode,
  AutoGearMode,
  BOT_TIERS,
  BotLevel,
  CameraMode,
  CAR_SKINS,
  CarId,
  CarSkinId,
  ClutchMode,
  ClutchShapeId,
  ControlInputs,
  CUSTOM_LIVERIES,
  FpsLimit,
  GameMode,
  GameSettings,
  GraphicsQuality,
  HudTelemetry,
  JAPANESE_CARS,
  LiveryId,
  ManualGear,
  PHOTO_FILTERS,
  PhotoAlbumEntry,
  PhotoModeState,
  PLAYER_SKINS,
  PLAYER_TITLES,
  PlayerSkinId,
  ReplayAlbumEntry,
  ReplayCameraMode,
  ReplayClipSource,
  TitleId,
  TOUCH_LAYOUT_PRESETS,
  TRACK_MAPS,
  TouchButtonId,
  TouchLayoutMap,
  TrackMapId,
  WEATHER_MODES,
  WEATHER_SPECS,
  WeatherMode,
} from '../types/game';
import { getRewardLabel } from '../engine/dailyChallenge';
import { GallerySaveResult, StoragePermissionState } from '../engine/photoAlbum';
import { SteeringWheelControl } from './SteeringWheelControl';
import { OfflineIndicator, PWAInstallButton } from './PWAInstallButton';

interface GameHudProps {
  isPlaying: boolean;
  gameMode: GameMode;
  botLevel: BotLevel;
  selectedMap: TrackMapId;
  selectedCar: CarId;
  cameraMode: CameraMode;
  atmosphere: AtmosphereMode;
  weather: WeatherMode;
  muted: boolean;
  dockCollapsed: boolean;
  settingsOpen: boolean;
  editingLayout: boolean;
  showTouchControls: boolean;
  contextLost: boolean;
  settings: GameSettings;
  touchLayout: TouchLayoutMap;
  telemetry: HudTelemetry;
  photoHudHidden: boolean;
  photoAlbum: PhotoAlbumEntry[];
  replayAlbum: ReplayAlbumEntry[];
  lastCapturedPhoto: PhotoAlbumEntry | null;
  lastSavedReplay: ReplayAlbumEntry | null;
  replayExportState: { active: boolean; progress: number; title: string };
  readyReplayVideo: {
    blob: Blob;
    fileName: string;
    mimeType: string;
    title: string;
    subtitle: string;
  } | null;
  storagePermission: StoragePermissionState;
  gallerySaveFeedback: GallerySaveResult | null;
  isFullscreen: boolean;
  canFullscreen: boolean;
  onToggleFullscreen: () => void;
  onStartGame: () => void;
  onSelectGameMode: (mode: GameMode) => void;
  onSelectBotLevel: (level: BotLevel) => void;
  onRestartRace: () => void;
  onChallengeNextBot: () => void;
  onRestartTribute: () => void;
  onTriggerTributeCinematic: () => void;
  onSkipTributeCinematic: () => void;
  onToggleTributeMusic: () => void;
  onSelectCustomTributeAudio: (file: File | null) => void;
  onSelectMap: (mapId: TrackMapId) => void;
  onSelectCar: (id: CarId) => void;
  onSelectCamera: (mode: CameraMode) => void;
  onToggleAtmosphere: () => void;
  onSelectAtmosphere: (mode: AtmosphereMode) => void;
  onSelectWeather: (weather: WeatherMode) => void;
  onToggleMute: () => void;
  onToggleDock: () => void;
  onToggleSettings: () => void;
  onToggleTouch: () => void;
  onEnterLayoutEditor: () => void;
  onExitLayoutEditor: () => void;
  onResetCar: () => void;
  onUpdateSettings: (next: GameSettings) => void;
  onUpdateTouchLayout: (next: TouchLayoutMap) => void;
  onTouchInput: (inputs: Partial<ControlInputs>) => void;
  onToggleParkBrake: () => void;
  onTurnIgnition: () => void;
  onShiftManualGear: (gear: ManualGear) => void;
  onShiftManualStep: (delta: 1 | -1) => void;
  onSetAutoMode: (mode: AutoGearMode) => void;
  onRepairAndRefuel: () => void;
  onStartReplay: (source: ReplayClipSource) => void;
  onStopReplay: () => void;
  onToggleReplayPause: () => void;
  onSelectReplaySpeed: (speed: 0.5 | 1 | 1.5) => void;
  onSeekReplay: (timeSec: number) => void;
  onSelectReplayCamera: (mode: ReplayCameraMode) => void;
  onSaveReplayToAlbum: () => ReplayAlbumEntry | null;
  onPlaySavedReplay: (entry: ReplayAlbumEntry) => void;
  onExportReplayVideo: (entry?: ReplayAlbumEntry) => void;
  onCancelReplayExport: () => void;
  onSaveReadyReplayVideo: (preferShareSheet?: boolean) => void;
  onDismissReadyReplayVideo: () => void;
  onExportReplayJson: (entry: ReplayAlbumEntry, preferShareSheet?: boolean) => void;
  onImportReplayFile: (file: File) => void;
  onDeleteAlbumReplay: (id: string) => void;
  onClearReplayAlbum: () => void;
  onEnterPhotoMode: () => void;
  onExitPhotoMode: () => void;
  onTogglePhotoHud: () => void;
  onUpdatePhotoSettings: (patch: Partial<Omit<PhotoModeState, 'active'>>) => void;
  onResetPhotoCamera: () => void;
  onCapturePhoto: () => void;
  onRequestStoragePermission: () => void;
  onSavePhotoToGallery: (entry: PhotoAlbumEntry, preferShareSheet?: boolean) => void;
  onDeleteAlbumPhoto: (id: string) => void;
  onClearPhotoAlbum: () => void;
  onClearCareerRecords: () => void;
  onEquipLivery: (liveryId: LiveryId) => void;
  onEquipTitle: (titleId: TitleId | null) => void;
  onSelectCarSkin: (skinId: CarSkinId) => void;
  onSelectPlayerSkin: (skinId: PlayerSkinId) => void;
  onApplyDailySetup: () => void;
}

const TOUCH_BUTTON_META: Record<
  TouchButtonId,
  { label: string; widthClass: string; colorClass: string }
> = {
  steering: {
    label: 'Stereng',
    widthClass: 'h-22 w-22 sm:h-26 sm:w-26 lg:h-32 lg:w-32 rounded-full',
    colorClass: 'border-white/20 bg-[#0a0d14]/85 text-slate-100',
  },
  clutch: {
    label: 'Klac (Q)',
    widthClass: 'h-14 w-14 rounded-xl',
    colorClass: 'border-cyan-400/55 bg-[#071822]/92 text-cyan-200 active:bg-cyan-900/60',
  },
  brake: {
    label: 'Brek',
    widthClass: 'h-14 w-14 rounded-xl',
    colorClass: 'border-red-400/50 bg-[#1a0a0d]/92 text-red-300 active:bg-red-900/60',
  },
  handbrake: {
    label: 'Drift / Park',
    widthClass: 'h-12 px-3 rounded-xl',
    colorClass: 'border-amber-400/50 bg-[#191408]/92 text-amber-300 active:bg-amber-900/60',
  },
  throttle: {
    label: 'Gas',
    widthClass: 'h-20 w-14 rounded-xl',
    colorClass: 'border-emerald-400/50 bg-[#091912]/92 text-emerald-300 active:bg-emerald-900/60',
  },
  ignition: {
    label: 'Kunci (E)',
    widthClass: 'h-12 w-22 rounded-xl',
    colorClass: 'border-amber-400/65 bg-[#1b1407]/92 text-amber-200',
  },
  gear: {
    label: 'Gear Vertikal',
    widthClass: 'h-48 w-10 rounded-xl',
    colorClass: 'border-cyan-400/55 bg-[#080d18]/92 text-cyan-200',
  },
};

function formatLapTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds % 1) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

function formatResetCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const RADIAL_SPEED_LINES = Array.from({ length: 36 }, (_, i) => {
  const angle = (i / 36) * Math.PI * 2;
  const innerR = i % 2 === 0 ? 310 : 355;
  const outerR = 720;
  return {
    x1: 500 + Math.cos(angle) * innerR,
    y1: 300 + Math.sin(angle) * (innerR * 0.68),
    x2: 500 + Math.cos(angle) * outerR,
    y2: 300 + Math.sin(angle) * (outerR * 0.68),
    isGoldCandidate: i % 3 === 0,
    strokeWidth: i % 2 === 0 ? 2.6 : 1.4,
  };
});

const RPM_SEGMENT_INDICES = Array.from({ length: 16 }, (_, idx) => idx);

const GameHudComponent: React.FC<GameHudProps> = ({
  isPlaying,
  gameMode,
  botLevel,
  selectedMap,
  selectedCar,
  cameraMode,
  atmosphere,
  weather,
  muted,
  dockCollapsed,
  settingsOpen,
  editingLayout,
  showTouchControls,
  contextLost,
  settings,
  touchLayout,
  telemetry,
  photoHudHidden,
  photoAlbum,
  replayAlbum,
  lastCapturedPhoto,
  lastSavedReplay,
  replayExportState,
  readyReplayVideo,
  storagePermission,
  gallerySaveFeedback,
  isFullscreen,
  canFullscreen,
  onToggleFullscreen,
  onStartGame,
  onSelectGameMode,
  onSelectBotLevel,
  onRestartRace,
  onChallengeNextBot,
  onRestartTribute,
  onTriggerTributeCinematic,
  onSkipTributeCinematic,
  onToggleTributeMusic,
  onSelectCustomTributeAudio,
  onSelectMap,
  onSelectCar,
  onSelectCamera,
  onToggleAtmosphere,
  onSelectAtmosphere,
  onSelectWeather,
  onToggleMute,
  onToggleDock,
  onToggleSettings,
  onToggleTouch,
  onEnterLayoutEditor,
  onExitLayoutEditor,
  onResetCar,
  onUpdateSettings,
  onUpdateTouchLayout,
  onTouchInput,
  onToggleParkBrake,
  onTurnIgnition,
  onShiftManualGear,
  onShiftManualStep,
  onSetAutoMode,
  onRepairAndRefuel,
  onStartReplay,
  onStopReplay,
  onToggleReplayPause,
  onSelectReplaySpeed,
  onSeekReplay,
  onSelectReplayCamera,
  onSaveReplayToAlbum,
  onPlaySavedReplay,
  onExportReplayVideo,
  onCancelReplayExport,
  onSaveReadyReplayVideo,
  onDismissReadyReplayVideo,
  onExportReplayJson,
  onImportReplayFile,
  onDeleteAlbumReplay,
  onClearReplayAlbum,
  onEnterPhotoMode,
  onExitPhotoMode,
  onTogglePhotoHud,
  onUpdatePhotoSettings,
  onResetPhotoCamera,
  onCapturePhoto,
  onRequestStoragePermission,
  onSavePhotoToGallery,
  onDeleteAlbumPhoto,
  onClearPhotoAlbum,
  onClearCareerRecords,
  onEquipLivery,
  onEquipTitle,
  onSelectCarSkin,
  onSelectPlayerSkin,
  onApplyDailySetup,
}) => {
  const [linkSteering, setLinkSteering] = useState(true);
  const [atmosphereOpen, setAtmosphereOpen] = useState(false);
  const [careerOpen, setCareerOpen] = useState(false);
  const [dailyOpen, setDailyOpen] = useState(false);
  const [dailyTab, setDailyTab] = useState<'challenge' | 'liveries' | 'titles'>('challenge');
  const [skinOpen, setSkinOpen] = useState(false);
  const [skinTab, setSkinTab] = useState<'car' | 'player'>('car');
  const [albumOpen, setAlbumOpen] = useState(false);
  const [albumTab, setAlbumTab] = useState<'all' | 'photos' | 'replays'>('all');
  const [selectedAlbumPhoto, setSelectedAlbumPhoto] = useState<PhotoAlbumEntry | null>(null);
  const [selectedAlbumReplay, setSelectedAlbumReplay] = useState<ReplayAlbumEntry | null>(null);
  const [confirmClearAlbum, setConfirmClearAlbum] = useState(false);
  const [confirmClearCareer, setConfirmClearCareer] = useState(false);
  const importReplayInputRef = useRef<HTMLInputElement | null>(null);
  const customTributeAudioInputRef = useRef<HTMLInputElement | null>(null);
  const [tributeFinaleDismissed, setTributeFinaleDismissed] = useState(false);
  const [selectedEditButton, setSelectedEditButton] = useState<TouchButtonId>('steering');
  const [activeGas, setActiveGas] = useState(false);
  const [gasSliderLevel, setGasSliderLevel] = useState(0);
  const [activeBrake, setActiveBrake] = useState(false);
  const [activeDrift, setActiveDrift] = useState(false);
  const [activeClutch, setActiveClutch] = useState(false);
  const [clutchSliderLevel, setClutchSliderLevel] = useState(0);
  const clutchSliderRef = useRef(0);
  const gearTapLockRef = useRef<number>(0);
  const [settingsOpacityTarget, setSettingsOpacityTarget] = useState<'all' | TouchButtonId>('all');
  const [clutchTutorialOpen, setClutchTutorialOpen] = useState(false);
  const [topLeftHudHidden, setTopLeftHudHidden] = useState(false);
  const [topRightMeterHidden, setTopRightMeterHidden] = useState(false);
  const [shiftShock, setShiftShock] = useState<{ tick: number; strong: boolean }>({
    tick: 0,
    strong: false,
  });
  const prevGearForShockRef = useRef<string>(telemetry.gear);
  const recentPeakRpmRef = useRef<{ rpm: number; atMs: number }>({ rpm: 0, atMs: 0 });
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.visualViewport?.width ?? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.visualViewport?.height ?? window.innerHeight : 720,
  }));

  useEffect(() => {
    const onResize = () => {
      setViewport({
        w: window.visualViewport?.width ?? window.innerWidth,
        h: window.visualViewport?.height ?? window.innerHeight,
      });
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('scroll', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('scroll', onResize);
    };
  }, []);

  const minViewportDim = Math.min(viewport.w, viewport.h);
  const isPortrait = viewport.w < viewport.h;
  const isShortLandscape = !isPortrait && viewport.h < 460;
  const isCompactPhone = viewport.w < 380 || viewport.h < 390;
  const isPhoneViewport = minViewportDim < 600 || (!isPortrait && viewport.h < 500);
  const compactTouchScale = isPortrait
    ? viewport.w <= 345
      ? 0.62
      : viewport.w < 395
        ? 0.68
        : viewport.w < 460
          ? 0.76
          : viewport.w < 600
            ? 0.84
            : 1
    : viewport.h < 345
      ? 0.6
      : viewport.h < 385
        ? 0.66
        : viewport.h < 430
          ? 0.72
          : viewport.h < 490
            ? 0.78
            : viewport.h < 560
              ? 0.86
              : 1;

  const effectiveTouchLayout = useMemo<TouchLayoutMap>(() => {
    const isPresetGearDefault =
      (touchLayout.gear.x === 46 || touchLayout.gear.x === 48 || touchLayout.gear.x === 54) &&
      touchLayout.gear.y === 62;
    if (isPortrait && viewport.w < 600) {
      const isLeftHanded = touchLayout.steering.x > 50;
      const portraitGear = isPresetGearDefault
        ? {
            x: isLeftHanded ? 89 : 11,
            y: 42,
            scale: touchLayout.gear.scale,
            opacity: touchLayout.gear.opacity,
          }
        : touchLayout.gear;
      if (isLeftHanded) {
        return {
          steering: {
            x: 80,
            y: 78,
            scale: touchLayout.steering.scale,
            opacity: touchLayout.steering.opacity,
          },
          clutch: {
            x: 42,
            y: 60,
            scale: touchLayout.clutch.scale,
            opacity: touchLayout.clutch.opacity,
          },
          brake: {
            x: 40,
            y: 82,
            scale: touchLayout.brake.scale,
            opacity: touchLayout.brake.opacity,
          },
          throttle: {
            x: 14,
            y: 77,
            scale: touchLayout.throttle.scale,
            opacity: touchLayout.throttle.opacity,
          },
          handbrake: {
            x: 15,
            y: 53,
            scale: touchLayout.handbrake.scale,
            opacity: touchLayout.handbrake.opacity,
          },
          ignition: {
            x: 26,
            y: 37,
            scale: touchLayout.ignition.scale,
            opacity: touchLayout.ignition.opacity,
          },
          gear: portraitGear,
        };
      }
      return {
        steering: {
          x: 20,
          y: 78,
          scale: touchLayout.steering.scale,
          opacity: touchLayout.steering.opacity,
        },
        clutch: {
          x: 58,
          y: 60,
          scale: touchLayout.clutch.scale,
          opacity: touchLayout.clutch.opacity,
        },
        brake: {
          x: 60,
          y: 82,
          scale: touchLayout.brake.scale,
          opacity: touchLayout.brake.opacity,
        },
        throttle: {
          x: 86,
          y: 77,
          scale: touchLayout.throttle.scale,
          opacity: touchLayout.throttle.opacity,
        },
        handbrake: {
          x: 85,
          y: 53,
          scale: touchLayout.handbrake.scale,
          opacity: touchLayout.handbrake.opacity,
        },
        ignition: {
          x: 74,
          y: 37,
          scale: touchLayout.ignition.scale,
          opacity: touchLayout.ignition.opacity,
        },
        gear: portraitGear,
      };
    }

    if (isShortLandscape && touchLayout.ignition.y <= 27) {
      return {
        ...touchLayout,
        ignition: {
          ...touchLayout.ignition,
          y: 28,
        },
      };
    }
    return touchLayout;
  }, [isPortrait, isShortLandscape, touchLayout, viewport.w]);

  const getClampedTouchStyle = (
    pos: { x: number; y: number; scale: number; opacity?: number },
    baseHalfW: number,
    baseHalfTop: number,
    baseHalfBottom: number,
  ): React.CSSProperties => {
    const finalScale = pos.scale * compactTouchScale;
    const padX = Math.max(18, Math.round(baseHalfW * finalScale));
    const padTop = Math.max(20, Math.round(baseHalfTop * finalScale));
    const padBottom = Math.max(18, Math.round(baseHalfBottom * finalScale));
    const clampedOpacity = Math.min(1, Math.max(0.15, pos.opacity ?? 1));
    return {
      left: `clamp(calc(var(--safe-left) + ${padX}px), ${pos.x}%, calc(100% - var(--safe-right) - ${padX}px))`,
      top: `clamp(calc(var(--safe-top) + ${padTop}px), ${pos.y}%, calc(100% - var(--safe-bottom) - ${padBottom}px))`,
      transform: `translate(-50%, -50%) scale(${finalScale})`,
      opacity: clampedOpacity,
    };
  };

  const minimapPath = useMemo(() => {
    const pts = telemetry.race.minimap.points;
    if (pts.length < 2) return '';
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      d += ` L ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)}`;
    }
    if (telemetry.race.minimap.isClosed) d += ' Z';
    return d;
  }, [telemetry.race.minimap.points, telemetry.race.minimap.isClosed]);

  const minimapExtraPath = useMemo(() => {
    const pts = telemetry.race.minimap.extraPoints;
    if (!pts || pts.length < 2) return '';
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      d += ` L ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)}`;
    }
    return d;
  }, [telemetry.race.minimap.extraPoints]);
  const pedalPointerRef = useRef<{
    throttle: number | null;
    brake: number | null;
    handbrake: number | null;
    clutch: number | null;
  }>({ throttle: null, brake: null, handbrake: null, clutch: null });
  const dragStateRef = useRef<{
    id: TouchButtonId;
    pointerId: number;
  } | null>(null);

  const activeSpec =
    JAPANESE_CARS.find((c) => c.id === selectedCar) ?? JAPANESE_CARS[0];
  const activeMap =
    TRACK_MAPS.find((m) => m.id === selectedMap) ?? TRACK_MAPS[0];
  const activeWeather = WEATHER_SPECS[weather];

  const rpmSegments = 16;
  const activeSegments = Math.round(telemetry.rpmRatio * rpmSegments);
  const isReplay = telemetry.replay.active;
  const isPhoto = telemetry.photo.active;
  const isTributeCinematic =
    gameMode === 'tribute' && telemetry.tribute.phase === 'cinematic';
  const isGearActiveForGlow =
    (isReplay || (telemetry.engineRunning && !telemetry.isParked)) &&
    telemetry.gear !== 'P' &&
    telemetry.gear !== 'OFF';
  const isGearShiftAlert = isGearActiveForGlow && telemetry.rpmRatio >= 0.8;
  const isGearRedline = isGearActiveForGlow && telemetry.rpmRatio >= 0.91;
  const shiftShockClass =
    shiftShock.tick === 0
      ? ''
      : shiftShock.strong
        ? shiftShock.tick % 2 === 1
          ? 'animate-shift-shock-strong-a'
          : 'animate-shift-shock-strong-b'
        : shiftShock.tick % 2 === 1
          ? 'animate-shift-shock-a'
          : 'animate-shift-shock-b';
  const canShowParkButton = telemetry.speedKmh <= 6 || telemetry.isParked;
  const totalAlbumCount = photoAlbum.length + replayAlbum.length;

  const activeTitleSpec = telemetry.dailyChallenge.equippedTitle
    ? PLAYER_TITLES.find((t) => t.id === telemetry.dailyChallenge.equippedTitle) ?? null
    : null;
  const activeLiverySpec =
    telemetry.dailyChallenge.equippedLivery !== 'default'
      ? CUSTOM_LIVERIES.find((l) => l.id === telemetry.dailyChallenge.equippedLivery) ?? null
      : null;
  const activeCarSkin =
    CAR_SKINS.find((s) => s.id === telemetry.carSkinId) ?? CAR_SKINS[0];
  const activePlayerSkin =
    PLAYER_SKINS.find((s) => s.id === telemetry.playerSkinId) ?? PLAYER_SKINS[0];

  useEffect(() => {
    if (telemetry.tribute.phase !== 'finished') {
      setTributeFinaleDismissed(false);
    }
  }, [telemetry.tribute.phase]);

  useEffect(() => {
    if (settingsOpen || dockCollapsed || editingLayout || isReplay || isPhoto || isTributeCinematic) {
      setAtmosphereOpen(false);
      setCareerOpen(false);
      setDailyOpen(false);
      setSkinOpen(false);
      setConfirmClearCareer(false);
    }
    if (settingsOpen || editingLayout || isReplay || isTributeCinematic) {
      setAlbumOpen(false);
      setSelectedAlbumPhoto(null);
      setSelectedAlbumReplay(null);
      setConfirmClearAlbum(false);
    }
    if (editingLayout || isReplay || isPhoto || isTributeCinematic) {
      setClutchTutorialOpen(false);
    }
  }, [settingsOpen, dockCollapsed, editingLayout, isReplay, isPhoto, isTributeCinematic]);

  useEffect(() => {
    if (!activeSpec.hasClutch) return;
    try {
      const seenKey = 'touge_drift_clutch_tutorial_seen_v2';
      if (!localStorage.getItem(seenKey)) {
        localStorage.setItem(seenKey, '1');
        setClutchTutorialOpen(true);
      }
    } catch {
      // ignore storage errors
    }
  }, [activeSpec.hasClutch]);

  useEffect(() => {
    if (!careerOpen) {
      setConfirmClearCareer(false);
    }
  }, [careerOpen]);

  useEffect(() => {
    if (!albumOpen) {
      setSelectedAlbumPhoto(null);
      setSelectedAlbumReplay(null);
      setConfirmClearAlbum(false);
    }
  }, [albumOpen]);

  useEffect(() => {
    if (canShowParkButton && activeDrift) {
      pedalPointerRef.current.handbrake = null;
      setActiveDrift(false);
      onTouchInput({ handbrake: false });
    }
  }, [canShowParkButton, activeDrift, onTouchInput]);

  useEffect(() => {
    if (!isPlaying || !showTouchControls || editingLayout || isReplay || isPhoto || isTributeCinematic) {
      pedalPointerRef.current = {
        ...pedalPointerRef.current,
        throttle: null,
        brake: null,
        handbrake: null,
      };
      setActiveGas(false);
      setGasSliderLevel(0);
      setActiveBrake(false);
      setActiveDrift(false);
      const shouldResetClutch =
        editingLayout ||
        isReplay ||
        isPhoto ||
        isTributeCinematic ||
        !activeSpec.hasClutch ||
        (!isPlaying && settings.clutchMode === 'spring');
      if (shouldResetClutch) {
        pedalPointerRef.current.clutch = null;
        clutchSliderRef.current = 0;
        setActiveClutch(false);
        setClutchSliderLevel(0);
      }
      onTouchInput({
        throttle: false,
        throttleAnalog: 0,
        brake: false,
        handbrake: false,
        ...(shouldResetClutch ? { clutch: false, clutchAnalog: 0 } : {}),
        steerAnalog: undefined,
      });
    }
  }, [
    activeSpec.hasClutch,
    editingLayout,
    isPhoto,
    isPlaying,
    isReplay,
    isTributeCinematic,
    onTouchInput,
    settings.clutchMode,
    showTouchControls,
  ]);

  useEffect(() => {
    if (
      isPlaying &&
      settings.clutchMode === 'spring' &&
      pedalPointerRef.current.clutch === null &&
      clutchSliderLevel > 0
    ) {
      clutchSliderRef.current = 0;
      setActiveClutch(false);
      setClutchSliderLevel(0);
      onTouchInput({ clutch: false, clutchAnalog: 0 });
    }
  }, [isPlaying, settings.clutchMode, clutchSliderLevel, onTouchInput]);

  useEffect(() => {
    if (!activeSpec.hasClutch && (activeClutch || clutchSliderLevel > 0)) {
      pedalPointerRef.current.clutch = null;
      clutchSliderRef.current = 0;
      setActiveClutch(false);
      setClutchSliderLevel(0);
      onTouchInput({ clutch: false, clutchAnalog: 0 });
    }
  }, [activeSpec.hasClutch, activeClutch, clutchSliderLevel, onTouchInput]);

  useEffect(() => {
    if (telemetry.isParked && (activeClutch || clutchSliderLevel > 0)) {
      pedalPointerRef.current.clutch = null;
      clutchSliderRef.current = 0;
      setActiveClutch(false);
      setClutchSliderLevel(0);
      onTouchInput({ clutch: false, clutchAnalog: 0 });
    }
  }, [telemetry.isParked, activeClutch, clutchSliderLevel, onTouchInput]);

  useEffect(() => {
    const releaseClutchNow = () => {
      pedalPointerRef.current.clutch = null;
      if (settings.clutchMode === 'spring') {
        clutchSliderRef.current = 0;
        setActiveClutch(false);
        setClutchSliderLevel(0);
        onTouchInput({ clutch: false, clutchAnalog: 0 });
      }
    };

    const resetActivePedals = () => {
      pedalPointerRef.current = {
        throttle: null,
        brake: null,
        handbrake: null,
        clutch: null,
      };
      dragStateRef.current = null;
      setActiveGas(false);
      setGasSliderLevel(0);
      setActiveBrake(false);
      setActiveDrift(false);
      if (settings.clutchMode === 'spring') {
        clutchSliderRef.current = 0;
        setActiveClutch(false);
        setClutchSliderLevel(0);
      }
      onTouchInput({
        throttle: false,
        throttleAnalog: 0,
        brake: false,
        handbrake: false,
        ...(settings.clutchMode === 'spring' ? { clutch: false, clutchAnalog: 0 } : {}),
      });
    };

    const onWindowPointerEnd = (e: PointerEvent) => {
      if (pedalPointerRef.current.clutch === e.pointerId) {
        releaseClutchNow();
      }
      if (pedalPointerRef.current.throttle === e.pointerId) {
        pedalPointerRef.current.throttle = null;
        setActiveGas(false);
        setGasSliderLevel(0);
        onTouchInput({ throttle: false, throttleAnalog: 0 });
      }
      if (pedalPointerRef.current.brake === e.pointerId) {
        pedalPointerRef.current.brake = null;
        setActiveBrake(false);
        onTouchInput({ brake: false });
      }
      if (pedalPointerRef.current.handbrake === e.pointerId) {
        pedalPointerRef.current.handbrake = null;
        setActiveDrift(false);
        onTouchInput({ handbrake: false });
      }
    };

    const onWindowTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        const hadAny =
          pedalPointerRef.current.clutch !== null ||
          pedalPointerRef.current.throttle !== null ||
          pedalPointerRef.current.brake !== null ||
          pedalPointerRef.current.handbrake !== null;
        if (hadAny) {
          resetActivePedals();
        }
      }
    };

    const onVisibility = () => {
      if (document.hidden) resetActivePedals();
    };
    window.addEventListener('pointerup', onWindowPointerEnd, true);
    window.addEventListener('pointercancel', onWindowPointerEnd, true);
    window.addEventListener('touchend', onWindowTouchEnd, true);
    window.addEventListener('touchcancel', onWindowTouchEnd, true);
    window.addEventListener('blur', resetActivePedals);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pointerup', onWindowPointerEnd, true);
      window.removeEventListener('pointercancel', onWindowPointerEnd, true);
      window.removeEventListener('touchend', onWindowTouchEnd, true);
      window.removeEventListener('touchcancel', onWindowTouchEnd, true);
      window.removeEventListener('blur', resetActivePedals);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [onTouchInput, settings.clutchMode]);

  useEffect(() => {
    const now = performance.now();
    if (
      telemetry.rpmRatio >= recentPeakRpmRef.current.rpm ||
      now - recentPeakRpmRef.current.atMs > 550
    ) {
      recentPeakRpmRef.current = { rpm: telemetry.rpmRatio, atMs: now };
    }

    const prevGear = prevGearForShockRef.current;
    const nextGear = telemetry.gear;
    if (prevGear !== nextGear) {
      const validGearChange =
        prevGear !== 'OFF' &&
        prevGear !== 'P' &&
        nextGear !== 'OFF' &&
        nextGear !== 'P' &&
        (isReplay || (telemetry.engineRunning && !telemetry.isParked));
      const peakRecentRpm =
        now - recentPeakRpmRef.current.atMs <= 550 ? recentPeakRpmRef.current.rpm : 0;
      const shockRpm = Math.max(telemetry.rpmRatio, peakRecentRpm);
      if (validGearChange && shockRpm >= 0.68) {
        setShiftShock((prev) => ({
          tick: prev.tick + 1,
          strong: shockRpm >= 0.84,
        }));
      }
      prevGearForShockRef.current = nextGear;
    }
  }, [telemetry.gear, telemetry.rpmRatio, telemetry.engineRunning, telemetry.isParked, isReplay]);

  useEffect(() => {
    if (shiftShock.tick === 0) return;
    const timer = window.setTimeout(() => {
      setShiftShock((prev) => (prev.tick === 0 ? prev : { tick: 0, strong: false }));
    }, 290);
    return () => window.clearTimeout(timer);
  }, [shiftShock.tick]);

  const speedLinesOpacity =
    !editingLayout && !isPhoto && !telemetry.isParked && (isPlaying || isReplay)
      ? telemetry.isDrifting
        ? Math.min(0.52, 0.24 + (telemetry.slipAngleDeg / 55) * 0.28)
        : telemetry.speedKmh > 95
          ? Math.min(0.42, ((telemetry.speedKmh - 95) / 110) * 0.42)
          : 0
      : 0;
  const motionBlurOpacity =
    !editingLayout && !isPhoto && !telemetry.isParked && (isPlaying || isReplay)
      ? Math.max(0, Math.min(0.7, (telemetry.speedKmh - 85) / 135))
      : 0;

  if (contextLost) {
    return (
      <div className="pointer-events-auto fixed inset-0 z-20 flex items-center justify-center bg-[#080a0f] p-6">
        <div className="max-w-md rounded-xl border border-white/10 bg-[#11151f] p-6 text-center">
          <h2 className="font-display text-xl font-bold text-slate-100">
            Konteks Grafik 3D Tergendala
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Pelayar sedang memulihkan konteks WebGL. Sila muat semula halaman jika paparan tidak kembali.
          </p>
        </div>
      </div>
    );
  }

  // Drag handlers for on-screen layout customizer
  const handleEditPointerDown = (
    id: TouchButtonId,
    e: React.PointerEvent<HTMLElement>,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedEditButton(id);
    dragStateRef.current = { id, pointerId: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleEditPointerMove = (
    id: TouchButtonId,
    e: React.PointerEvent<HTMLElement>,
  ) => {
    const drag = dragStateRef.current;
    if (!drag || drag.id !== id || drag.pointerId !== e.pointerId) return;
    const vw = window.visualViewport?.width || window.innerWidth || 1;
    const vh = window.visualViewport?.height || window.innerHeight || 1;
    const rawX = (e.clientX / vw) * 100;
    const rawY = (e.clientY / vh) * 100;
    const xPct = Math.min(95, Math.max(5, rawX));
    const yPct = Math.min(94, Math.max(15, rawY));
    onUpdateTouchLayout({
      ...touchLayout,
      [id]: {
        ...touchLayout[id],
        x: Math.round(xPct * 10) / 10,
        y: Math.round(yPct * 10) / 10,
      },
    });
  };

  const handleEditPointerUp = (
    id: TouchButtonId,
    e: React.PointerEvent<HTMLElement>,
  ) => {
    const drag = dragStateRef.current;
    if (!drag || drag.id !== id || drag.pointerId !== e.pointerId) return;
    dragStateRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const computeSliderFromPointer = (
    el: HTMLElement,
    clientY: number,
  ): number => {
    const rect = el.getBoundingClientRect();
    const pad = Math.min(14, rect.height * 0.12);
    const usableH = Math.max(12, rect.height - pad * 2);
    const raw = 1 - (clientY - (rect.top + pad)) / usableH;
    return Math.round(Math.min(1, Math.max(0, raw)) * 100) / 100;
  };

  const applyGasSliderValue = (nextVal: number) => {
    setGasSliderLevel(nextVal);
    setActiveGas(nextVal > 0.03);
    onTouchInput({
      throttleAnalog: nextVal,
      throttle: nextVal > 0.03,
    });
  };

  const applyClutchSliderValue = (nextVal: number) => {
    const snapped = nextVal <= 0.08 ? 0 : nextVal;
    clutchSliderRef.current = snapped;
    setClutchSliderLevel(snapped);
    setActiveClutch(snapped > 0.05);
    onTouchInput({
      clutchAnalog: snapped,
      clutch: snapped > 0.06,
    });
  };

  const releasePedal = (
    pedal: 'throttle' | 'brake' | 'handbrake' | 'clutch',
    e: React.PointerEvent<HTMLElement>,
  ) => {
    if (pedalPointerRef.current[pedal] !== e.pointerId) return;
    pedalPointerRef.current[pedal] = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore release failure
    }
    if (pedal === 'throttle') {
      applyGasSliderValue(0);
    } else if (pedal === 'brake') {
      setActiveBrake(false);
      onTouchInput({ brake: false });
    } else if (pedal === 'clutch') {
      if (settings.clutchMode === 'spring' || clutchSliderRef.current <= 0.08) {
        applyClutchSliderValue(0);
      }
    } else {
      setActiveDrift(false);
      onTouchInput({ handbrake: false });
    }
  };

  return (
    <div
      onClickCapture={(e) => {
        const btn = (e.target as HTMLElement | null)?.closest('button');
        if (btn) {
          btn.blur();
        }
      }}
      className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between overflow-hidden"
    >
      <OfflineIndicator />
      {/* Forza-Style Peripheral Motion Blur Vignette at High Speed (GPU-safe gradient) */}
      {motionBlurOpacity > 0.01 && (
        <div
          aria-hidden="true"
          style={{
            opacity: motionBlurOpacity,
            background:
              'radial-gradient(ellipse at center, rgba(0,0,0,0) 56%, rgba(14,23,42,0.38) 84%, rgba(2,6,23,0.72) 100%)',
          }}
          className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-150"
        />
      )}

      {/* Anime Radial Manga Speed-Lines Overlay at high speed or active drift */}
      {speedLinesOpacity > 0.01 && (
        <svg
          aria-hidden="true"
          viewBox="0 0 1000 600"
          preserveAspectRatio="none"
          style={{ opacity: speedLinesOpacity }}
          className="pointer-events-none fixed inset-0 z-0 h-full w-full transition-opacity duration-150"
        >
          {RADIAL_SPEED_LINES.map((line, i) => (
            <line
              key={i}
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke={telemetry.isDrifting && line.isGoldCandidate ? '#fbbf24' : '#e0f2fe'}
              strokeWidth={line.strokeWidth}
              strokeLinecap="round"
            />
          ))}
        </svg>
      )}

      {/* On-Screen Layout Editor Mode Overlay */}
      {editingLayout && (
        <div className="pointer-events-none fixed inset-0 z-30 hud-safe-area">
          {/* Top Editor Toolbar */}
          <div className="pointer-events-auto touch-scroll-y mx-auto mt-1 sm:mt-2 flex max-h-[34dvh] w-[min(860px,calc(100%-0.5rem))] flex-wrap items-center justify-between gap-1.5 sm:gap-2 rounded-xl border border-amber-400/40 bg-[#0a0d14]/95 px-2.5 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Move className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-400 shrink-0" />
              <span className="font-display font-bold text-slate-100">
                Susun Atur Tombol ({TOUCH_BUTTON_META[selectedEditButton].label})
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <label className="flex items-center gap-1.5 text-slate-300">
                <span>Saiz</span>
                <input
                  type="range"
                  min={0.75}
                  max={1.75}
                  step={0.05}
                  value={touchLayout[selectedEditButton].scale}
                  onChange={(e) => {
                    const nextScale = parseFloat(e.target.value);
                    onUpdateTouchLayout({
                      ...touchLayout,
                      [selectedEditButton]: {
                        ...touchLayout[selectedEditButton],
                        scale: nextScale,
                      },
                    });
                  }}
                  className="h-1.5 w-18 sm:w-20 cursor-pointer accent-amber-400"
                />
                <span className="font-mono-tabular w-9 text-right text-slate-100">
                  {touchLayout[selectedEditButton].scale.toFixed(2)}x
                </span>
              </label>

              <div className="flex items-center gap-1.5 text-slate-300">
                <label className="flex items-center gap-1.5">
                  <span>Tembus</span>
                  <input
                    type="range"
                    min={0.15}
                    max={1}
                    step={0.05}
                    value={touchLayout[selectedEditButton].opacity ?? 1}
                    onChange={(e) => {
                      const nextOpacity = parseFloat(e.target.value);
                      onUpdateTouchLayout({
                        ...touchLayout,
                        [selectedEditButton]: {
                          ...touchLayout[selectedEditButton],
                          opacity: nextOpacity,
                        },
                      });
                    }}
                    className="h-1.5 w-18 sm:w-20 cursor-pointer accent-cyan-400"
                  />
                  <span className="font-mono-tabular w-8 text-right text-cyan-200">
                    {Math.round((touchLayout[selectedEditButton].opacity ?? 1) * 100)}%
                  </span>
                </label>
                <button
                  type="button"
                  title="Guna tahap tembus pandang ini pada semua tombol"
                  onClick={() => {
                    const targetOpacity = touchLayout[selectedEditButton].opacity ?? 1;
                    const updated = { ...touchLayout };
                    (Object.keys(updated) as TouchButtonId[]).forEach((key) => {
                      updated[key] = { ...updated[key], opacity: targetOpacity };
                    });
                    onUpdateTouchLayout(updated);
                  }}
                  className="rounded-md border border-cyan-400/35 bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-bold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                >
                  Semua
                </button>
              </div>

              {selectedEditButton === 'clutch' && (
                <div className="flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-slate-900 p-0.5">
                  <span className="px-1 text-[10px] font-semibold text-cyan-200">
                    Bentuk:
                  </span>
                  {(
                    [
                      { id: 'slider', label: 'Gelangsar' },
                      { id: 'pedal', label: 'Pedal' },
                      { id: 'compact', label: 'Padat' },
                    ] as Array<{ id: ClutchShapeId; label: string }>
                  ).map((shape) => (
                    <button
                      key={shape.id}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ ...settings, clutchShape: shape.id })
                      }
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
                        settings.clutchShape === shape.id
                          ? 'bg-cyan-400 text-slate-950'
                          : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {shape.label}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() =>
                  onUpdateTouchLayout(structuredClone(TOUCH_LAYOUT_PRESETS.classic))
                }
                className="rounded-lg border border-white/15 bg-slate-900 px-2 py-1 font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                Klasik
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateTouchLayout(structuredClone(TOUCH_LAYOUT_PRESETS.ergonomic))
                }
                className="rounded-lg border border-white/15 bg-slate-900 px-2 py-1 font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                Ergonomik
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateTouchLayout(structuredClone(TOUCH_LAYOUT_PRESETS.lefthanded))
                }
                className="rounded-lg border border-white/15 bg-slate-900 px-2 py-1 font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                Tukar Tangan
              </button>
              <button
                type="button"
                onClick={onExitLayoutEditor}
                className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 font-display font-bold text-white hover:bg-emerald-500 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Siap</span>
              </button>
            </div>
          </div>

          {/* Draggable Touch Controls (Stereng, Klac [Manual], Gas, Brek, Handbrake, Kunci & Gear Vertikal) */}
          {(Object.keys(TOUCH_BUTTON_META) as TouchButtonId[])
            .filter((btnId) => btnId !== 'clutch' || activeSpec.hasClutch)
            .map((btnId) => {
            const pos = touchLayout[btnId];
            const meta = TOUCH_BUTTON_META[btnId];
            const selected = selectedEditButton === btnId;
            const dynamicWidthClass =
              btnId === 'clutch'
                ? settings.clutchShape === 'pedal'
                  ? 'h-22 w-20 sm:h-24 sm:w-22 rounded-xl'
                  : settings.clutchShape === 'compact'
                    ? 'h-20 w-12 sm:h-22 sm:w-14 rounded-xl'
                    : 'h-24 w-14 sm:h-28 sm:w-16 rounded-xl'
                : btnId === 'throttle'
                  ? 'h-24 w-14 sm:h-28 sm:w-16 rounded-xl'
                  : btnId === 'gear'
                    ? activeSpec.transmission === 'manual'
                      ? 'w-10 py-1 px-0.5 rounded-xl flex-col gap-0.5'
                      : 'w-10 py-1 px-0.5 rounded-xl flex-col gap-0.5'
                    : meta.widthClass;
            return (
              <div
                key={btnId}
                role="button"
                tabIndex={0}
                onPointerDown={(e) => handleEditPointerDown(btnId, e)}
                onPointerMove={(e) => handleEditPointerMove(btnId, e)}
                onPointerUp={(e) => handleEditPointerUp(btnId, e)}
                onPointerCancel={(e) => handleEditPointerUp(btnId, e)}
                style={getClampedTouchStyle(
                  pos,
                  btnId === 'steering' ? 48 : btnId === 'clutch' ? 36 : btnId === 'ignition' ? 46 : btnId === 'gear' ? 24 : 32,
                  btnId === 'steering' ? 50 : btnId === 'clutch' ? 50 : btnId === 'gear' ? (activeSpec.transmission === 'manual' ? 106 : 68) : 42,
                  btnId === 'steering' ? 48 : btnId === 'clutch' ? 50 : btnId === 'gear' ? (activeSpec.transmission === 'manual' ? 106 : 68) : 38,
                )}
                className={`pointer-events-auto fixed touch-none flex items-center justify-center font-display text-[11px] font-bold cursor-grab active:cursor-grabbing ${
                  btnId === 'steering'
                    ? 'rounded-full p-1'
                    : `border-2 ${dynamicWidthClass} ${meta.colorClass}`
                } ${
                  selected
                    ? 'ring-2 ring-amber-400 border-dashed border-amber-300'
                    : 'border-dashed'
                }`}
              >
                {btnId === 'steering' ? (
                  <SteeringWheelControl
                    disabled
                    onSteerChange={() => {}}
                  />
                ) : btnId === 'gear' ? (
                  <>
                    <span className="text-[8px] text-amber-300">GEAR</span>
                    {(activeSpec.transmission === 'manual'
                      ? ['6', '5', '4', '3', '2', '1', 'N', 'R']
                      : ['P', 'R', 'N', 'D']
                    ).map((g) => (
                      <span
                        key={g}
                        className="flex h-4 w-7 items-center justify-center rounded bg-slate-900/90 text-[9px] font-black text-slate-200"
                      >
                        {g}
                      </span>
                    ))}
                  </>
                ) : (
                  meta.label
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Photo Mode Studio Overlay (HUD stripped, scene frozen, orbit + camera sliders + filters + screenshot) */}
      {!editingLayout && isPhoto && (
        <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-1.5 sm:p-2.5 hud-safe-area">
          {!photoHudHidden && (
            <>
              {/* Subtle Viewfinder Corner Frame */}
              <div className="pointer-events-none fixed inset-2 sm:inset-3 border border-white/10" aria-hidden="true">
                <div className="absolute -top-px -left-px h-4 w-4 border-t-2 border-l-2 border-sky-400/70" />
                <div className="absolute -top-px -right-px h-4 w-4 border-t-2 border-r-2 border-sky-400/70" />
                <div className="absolute -bottom-px -left-px h-4 w-4 border-b-2 border-l-2 border-sky-400/70" />
                <div className="absolute -bottom-px -right-px h-4 w-4 border-b-2 border-r-2 border-sky-400/70" />
              </div>

              {/* Photo Mode Top Header */}
              <div className="relative z-10 flex flex-wrap items-start justify-between gap-2">
                <div className="pointer-events-auto rounded-xl border border-sky-400/40 bg-[#080d18]/92 px-3.5 py-2 text-xs shadow-lg">
                  <div className="flex items-center gap-2">
                    <Aperture className="h-4 w-4 text-sky-400 shrink-0" />
                    <span className="font-display text-sm font-bold tracking-wide text-slate-100">
                      MOD FOTO · ADEGAN BEKU
                    </span>
                    <span className="rounded bg-sky-400/20 px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold text-sky-300">
                      {activeSpec.name}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-300">
                    Seret skrin untuk pusing kamera · Tatal / cubit 2 jari untuk zum
                  </div>
                </div>

                <div className="pointer-events-auto flex flex-col items-end gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAlbumOpen(true)}
                      className="flex items-center gap-1.5 rounded-lg border border-amber-400/45 bg-[#080d18]/92 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-slate-800 cursor-pointer"
                      title="Buka Album Gambar zer0 Tokyo"
                    >
                      <Images className="h-3.5 w-3.5 text-amber-400" />
                      <span>Album zer0 Tokyo ({totalAlbumCount})</span>
                    </button>
                    <button
                      type="button"
                      onClick={onTogglePhotoHud}
                      className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#080d18]/92 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                      title="Sembunyi UI Foto (H)"
                    >
                      <EyeOff className="h-3.5 w-3.5 text-sky-300" />
                      <span>Sembunyi UI (H)</span>
                    </button>
                    <button
                      type="button"
                      onClick={onResetPhotoCamera}
                      className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#080d18]/92 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                      title="Reset Sudut & Tetapan Kamera (R)"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset</span>
                    </button>
                    <button
                      type="button"
                      onClick={onExitPhotoMode}
                      className="flex items-center gap-1 rounded-lg bg-red-600 px-3.5 py-1.5 font-display text-xs font-bold text-white hover:bg-red-500 cursor-pointer"
                      title="Keluar Mod Foto (Esc)"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Keluar (Esc)</span>
                    </button>
                  </div>

                  {storagePermission !== 'granted' && (
                    <div className="flex items-center gap-2 rounded-xl border border-amber-400/55 bg-[#191206]/95 px-3 py-1.5 text-xs text-amber-200 shadow-lg">
                      <Lock className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                      <span>Kebenaran storan diperlukan untuk simpan ke galeri</span>
                      <button
                        type="button"
                        onClick={onRequestStoragePermission}
                        className="rounded-md bg-amber-400 px-2.5 py-1 font-display text-[11px] font-bold text-slate-950 hover:bg-amber-300 cursor-pointer shrink-0"
                      >
                        Benarkan Storan
                      </button>
                    </div>
                  )}

                  {lastCapturedPhoto && (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-[#080d18]/95 p-1.5 text-xs text-emerald-200 shadow-lg">
                      <img
                        src={lastCapturedPhoto.dataUrl}
                        alt="Pratonton tangkapan skrin"
                        className="h-10 w-16 rounded border border-white/15 object-cover"
                      />
                      <div className="pr-1">
                        <div className="font-display text-[11px] font-bold text-emerald-300">
                          Disimpan ke Album zer0 Tokyo!
                        </div>
                        <div className="text-[10px] text-slate-300 max-w-[200px] truncate">
                          {gallerySaveFeedback?.message ?? 'Fail PNG disimpan & sedia ke galeri'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSavePhotoToGallery(lastCapturedPhoto, true)}
                        className="flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1.5 font-display text-[11px] font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer shrink-0"
                      >
                        <Share2 className="h-3 w-3" />
                        <span>Simpan Galeri</span>
                      </button>
                    </div>
                  )}

                  {!lastCapturedPhoto && gallerySaveFeedback && (
                    <div
                      className={`rounded-xl border px-3 py-1.5 text-[11px] font-semibold shadow-lg ${
                        gallerySaveFeedback.status === 'denied' || gallerySaveFeedback.status === 'error'
                          ? 'border-red-400/50 bg-[#1a0a0d]/95 text-red-200'
                          : 'border-emerald-400/50 bg-[#080d18]/95 text-emerald-200'
                      }`}
                    >
                      {gallerySaveFeedback.message}
                    </div>
                  )}
                </div>
              </div>

              {/* Photo Mode Bottom Camera Controls */}
              <div className="pointer-events-auto touch-scroll-y relative z-10 mx-auto max-h-[48dvh] w-full max-w-[900px] rounded-xl border border-sky-400/35 bg-[#080d18]/94 p-2.5 sm:p-3 text-xs text-slate-200 shadow-2xl">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <label className="flex flex-col gap-1">
                    <div className="flex justify-between text-[11px] text-slate-300">
                      <span>Zum Lensa (FOV)</span>
                      <span className="font-mono-tabular font-semibold text-sky-300">
                        {Math.round(telemetry.photo.zoomFov)}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={26}
                      max={82}
                      step={1}
                      value={telemetry.photo.zoomFov}
                      onChange={(e) =>
                        onUpdatePhotoSettings({ zoomFov: parseFloat(e.target.value) })
                      }
                      className="h-1.5 w-full cursor-pointer accent-sky-400"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <div className="flex justify-between text-[11px] text-slate-300">
                      <span>Jarak Kamera</span>
                      <span className="font-mono-tabular font-semibold text-sky-300">
                        {telemetry.photo.distance.toFixed(1)}m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={3.2}
                      max={15}
                      step={0.2}
                      value={telemetry.photo.distance}
                      onChange={(e) =>
                        onUpdatePhotoSettings({ distance: parseFloat(e.target.value) })
                      }
                      className="h-1.5 w-full cursor-pointer accent-sky-400"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <div className="flex justify-between text-[11px] text-slate-300">
                      <span>Pendedahan (Exposure)</span>
                      <span className="font-mono-tabular font-semibold text-amber-300">
                        {telemetry.photo.exposure.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.45}
                      max={2.1}
                      step={0.05}
                      value={telemetry.photo.exposure}
                      onChange={(e) =>
                        onUpdatePhotoSettings({ exposure: parseFloat(e.target.value) })
                      }
                      className="h-1.5 w-full cursor-pointer accent-amber-400"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <div className="flex justify-between text-[11px] text-slate-300">
                      <span>Miring (Roll)</span>
                      <span className="font-mono-tabular font-semibold text-amber-300">
                        {telemetry.photo.rollDeg > 0
                          ? `+${Math.round(telemetry.photo.rollDeg)}°`
                          : `${Math.round(telemetry.photo.rollDeg)}°`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-20}
                      max={20}
                      step={1}
                      value={telemetry.photo.rollDeg}
                      onChange={(e) =>
                        onUpdatePhotoSettings({ rollDeg: parseFloat(e.target.value) })
                      }
                      className="h-1.5 w-full cursor-pointer accent-amber-400"
                    />
                  </label>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                  <div className="flex flex-wrap items-center gap-1">
                    {PHOTO_FILTERS.map((f) => {
                      const active = telemetry.photo.filter === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => onUpdatePhotoSettings({ filter: f.id })}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-amber-400 text-slate-950 font-bold'
                              : 'border border-white/10 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white'
                          }`}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={onCapturePhoto}
                    className="flex items-center gap-2 rounded-lg bg-sky-400 px-4 py-2 font-display text-xs font-black tracking-wide text-slate-950 hover:bg-sky-300 cursor-pointer shrink-0"
                  >
                    <Download className="h-4 w-4" />
                    <span>Tangkap Gambar (PNG)</span>
                  </button>
                </div>
              </div>
            </>
          )}

          {photoHudHidden && (
            <div className="mt-auto flex items-end justify-between">
              <div>
                {lastCapturedPhoto && (
                  <div className="pointer-events-auto flex items-center gap-2 rounded-lg border border-emerald-400/50 bg-[#080d18]/90 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300">
                    <span>Disimpan ke Album zer0 Tokyo!</span>
                  </div>
                )}
              </div>
              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onCapturePhoto}
                  className="flex items-center gap-1.5 rounded-lg bg-sky-400/90 px-3 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-sky-300 cursor-pointer"
                  title="Tangkap Gambar (PNG)"
                >
                  <Aperture className="h-3.5 w-3.5" />
                  <span>Tangkap</span>
                </button>
                <button
                  type="button"
                  onClick={onTogglePhotoHud}
                  className="flex items-center gap-1.5 rounded-lg border border-white/20 bg-[#080d18]/85 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:bg-slate-800 cursor-pointer"
                  title="Papar UI Foto (H)"
                >
                  <Eye className="h-3.5 w-3.5 text-sky-300" />
                  <span>Papar UI (H)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Top Bar: Replay Cinema Header OR Live Driving Scoreboard */}
      {!editingLayout && isReplay && !isPhoto && (
        <div className="relative z-20 flex flex-wrap items-start justify-between gap-2 pb-1.5 sm:pb-2.5 hud-safe-top">
          <div className="pointer-events-auto rounded-xl border border-amber-400/40 bg-[#0a0d14]/92 px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Film className="h-4 w-4 text-amber-400 shrink-0" />
              <span className="font-display text-sm sm:text-base font-bold text-slate-100">
                REPLAY SINEMATIK
              </span>
              <span className="rounded bg-amber-400/20 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                {telemetry.replay.clipSource === 'album'
                  ? `Klip Album · ${telemetry.replay.clipPoints.toLocaleString()} mata · ${telemetry.replay.clipPeakAngle}°`
                  : telemetry.replay.clipSource === 'best'
                    ? `Drift Terbaik · ${telemetry.replay.clipPoints.toLocaleString()} mata · ${telemetry.replay.clipPeakAngle}°`
                    : `Larian Semasa · ${telemetry.replay.clipPeakAngle}°`}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="text-slate-200 font-medium">{telemetry.replay.clipCarName}</span>
              {telemetry.replay.hasBestDrift && telemetry.replay.hasRecentRun && (
                <div className="ml-1 flex items-center gap-1 rounded-md bg-slate-900 p-0.5">
                  <button
                    type="button"
                    onClick={() => onStartReplay('best')}
                    className={`rounded px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                      telemetry.replay.clipSource === 'best'
                        ? 'bg-amber-400 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Drift Terbaik
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartReplay('recent')}
                    className={`rounded px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                      telemetry.replay.clipSource === 'recent'
                        ? 'bg-amber-400 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Larian Semasa
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="pointer-events-auto flex flex-col items-end gap-2">
            {/* Recorded Input & Speed Monitor */}
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0a0d14]/92 px-3.5 py-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                <span
                  className={`rounded border px-2 py-0.5 font-mono-tabular ${
                    Math.abs(telemetry.replay.replaySteer) > 0.08
                      ? 'border-amber-400/60 bg-amber-400/15 text-amber-300'
                      : 'border-white/10 bg-slate-900 text-slate-400'
                  }`}
                >
                  {telemetry.replay.replaySteer > 0.08
                    ? `◀ ${Math.round(telemetry.replay.replaySteer * 100)}%`
                    : telemetry.replay.replaySteer < -0.08
                      ? `${Math.round(-telemetry.replay.replaySteer * 100)}% ▶`
                      : 'LURUS'}
                </span>
                <span
                  className={`rounded border px-2 py-0.5 ${
                    telemetry.replay.replayThrottle
                      ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-300'
                      : 'border-white/10 bg-slate-900 text-slate-500'
                  }`}
                >
                  GAS
                </span>
                <span
                  className={`rounded border px-2 py-0.5 ${
                    telemetry.replay.replayBrake
                      ? 'border-red-400/60 bg-red-500/20 text-red-300'
                      : 'border-white/10 bg-slate-900 text-slate-500'
                  }`}
                >
                  BREK
                </span>
                {telemetry.replay.replayHandbrake && (
                  <span className="rounded border border-amber-400/60 bg-amber-500/20 px-2 py-0.5 text-amber-300">
                    HB
                  </span>
                )}
                {telemetry.replay.replayClutch && (
                  <span className="rounded border border-cyan-400/60 bg-cyan-500/20 px-2 py-0.5 text-cyan-300">
                    KLAC
                  </span>
                )}
              </div>

              <div className="h-6 w-px bg-white/10" />

              <div className="text-right">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono-tabular text-xl font-bold leading-none text-slate-100">
                    {telemetry.speedKmh}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400">KM/J</span>
                  <span
                    className={`ml-0.5 inline-flex h-5 min-w-6 px-1 items-center justify-center rounded border font-display text-xs font-black transition-all duration-100 ${shiftShockClass} ${
                      isGearRedline
                        ? 'border-red-200 bg-red-500 text-white ring-2 ring-red-400/85 shadow-[0_0_16px_rgba(239,68,68,0.95)] animate-pulse'
                        : isGearShiftAlert
                          ? 'border-amber-200 bg-amber-400 text-slate-950 ring-1 ring-amber-300/80 shadow-[0_0_12px_rgba(245,158,11,0.85)]'
                          : 'border-white/15 bg-slate-900 text-amber-400'
                    }`}
                  >
                    {telemetry.gear}
                  </span>
                </div>
                <div className="mt-0.5 font-mono-tabular text-[11px] text-amber-300">
                  Sudut {telemetry.slipAngleDeg}°
                </div>
              </div>
            </div>

            {lastSavedReplay && !replayExportState.active && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-[#080d18]/95 p-1.5 text-xs text-emerald-200 shadow-lg">
                {lastSavedReplay.thumbnailDataUrl && (
                  <img
                    src={lastSavedReplay.thumbnailDataUrl}
                    alt="Pratonton replay disimpan"
                    className="h-10 w-16 rounded border border-white/15 object-cover"
                  />
                )}
                <div className="pr-1">
                  <div className="font-display text-[11px] font-bold text-emerald-300">
                    Replay Disimpan ke Album zer0 Tokyo!
                  </div>
                  <div className="text-[10px] text-slate-300 max-w-[200px] truncate">
                    {lastSavedReplay.clip.carName} · {formatLapTime(lastSavedReplay.clip.duration)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onExportReplayVideo(lastSavedReplay)}
                  className="flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1.5 font-display text-[11px] font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer shrink-0"
                >
                  <Smartphone className="h-3 w-3" />
                  <span>Save Telefon</span>
                </button>
              </div>
            )}

            {!lastSavedReplay && gallerySaveFeedback && !replayExportState.active && (
              <div
                className={`rounded-xl border px-3 py-1.5 text-[11px] font-semibold shadow-lg ${
                  gallerySaveFeedback.status === 'denied' || gallerySaveFeedback.status === 'error'
                    ? 'border-red-400/50 bg-[#1a0a0d]/95 text-red-200'
                    : 'border-emerald-400/50 bg-[#080d18]/95 text-emerald-200'
                }`}
              >
                {gallerySaveFeedback.message}
              </div>
            )}
          </div>
        </div>
      )}

      {!editingLayout && !isReplay && !isPhoto && !isTributeCinematic && (
        <div
          className={`relative z-20 shrink-0 flex hud-safe-top pb-0.5 sm:pb-1.5 ${
            !isPortrait && viewport.w >= 520 ? 'flex-nowrap' : 'flex-wrap lg:flex-nowrap'
          } items-start justify-between gap-1 sm:gap-2`}
        >
          {/* Top-Left: Clean Title, Tabular Telemetry & Race Minimap (with Hide Toggle) */}
          <div
            className={`pointer-events-none flex min-w-0 ${
              topLeftHudHidden
                ? 'max-w-none'
                : !isPlaying && !canFullscreen
                  ? 'max-w-full md:max-w-[54%] lg:max-w-none'
                  : isPortrait
                    ? 'max-w-[54%] sm:max-w-[52%]'
                    : 'max-w-[44%] sm:max-w-[46%] lg:max-w-none'
            } flex-col items-start gap-0.5 sm:gap-1.5`}
          >
            {topLeftHudHidden ? (
              <button
                type="button"
                onClick={() => setTopLeftHudHidden(false)}
                className="pointer-events-auto flex items-center gap-1 rounded-lg border border-sky-400/45 bg-[#080d18]/88 px-2 py-1 text-[9px] sm:text-[11px] font-bold text-sky-200 hover:bg-slate-800 cursor-pointer shadow-[2px_2px_0_rgba(2,6,23,0.9)]"
                title="Papar Widget Info Litar"
                aria-label="Papar Widget Info Atas Kiri"
              >
                <Eye className="h-3 w-3 text-sky-300" />
                <span>Info</span>
              </button>
            ) : (
              <>
                <div
                  className={`pointer-events-auto max-w-full rounded-lg sm:rounded-xl border border-sky-400/35 sm:border-2 bg-[#080d18]/90 shadow-[2px_2px_0_rgba(2,6,23,0.9)] ${
                    isPhoneViewport || isShortLandscape || isCompactPhone
                      ? 'px-1.5 py-0.5 sm:px-2.5 sm:py-1'
                      : 'px-2.5 py-1.5 sm:px-3.5 sm:py-2'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5 min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-1 sm:gap-x-2 gap-y-0.5 min-w-0">
                      <h1
                        className={`font-display text-[10px] sm:text-sm md:text-base font-bold tracking-tight text-slate-100 truncate ${
                          !isPlaying && !canFullscreen ? 'max-w-none' : 'max-w-[104px] sm:max-w-none'
                        }`}
                      >
                        {activeMap.name}
                      </h1>
                      <span className="hidden md:inline text-xs font-bold text-amber-400 whitespace-nowrap">
                        {activeSpec.jpName} · 頭文字
                      </span>
                      {activeTitleSpec && (
                        <button
                          type="button"
                          onClick={() => {
                            if (settingsOpen) onToggleSettings();
                            setAtmosphereOpen(false);
                            setCareerOpen(false);
                            setDailyTab('titles');
                            setDailyOpen(true);
                          }}
                          className="inline-flex items-center gap-0.5 sm:gap-1 rounded border border-amber-400/45 bg-amber-500/15 px-1 sm:px-1.5 py-[1px] sm:py-0.5 text-[8px] sm:text-[10px] font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer whitespace-nowrap"
                          title="Gelaran Pemain Aktif (Klik untuk tukar)"
                        >
                          <Crown className="h-2 w-2 sm:h-2.5 sm:w-2.5 text-amber-300" />
                          <span>{activeTitleSpec.name}</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setTopLeftHudHidden(true)}
                      className="shrink-0 flex items-center gap-0.5 rounded border border-white/15 bg-slate-900/90 px-1 py-[1px] text-[8px] sm:text-[10px] font-semibold text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                      title="Sembunyi Widget Info Atas Kiri"
                      aria-label="Sembunyi Widget Info Atas Kiri"
                    >
                      <EyeOff className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-slate-400" />
                      <span className="hidden sm:inline">Hide</span>
                    </button>
                  </div>

                  <div className="mt-0.5 flex flex-wrap items-center gap-x-1 sm:gap-x-2 gap-y-0 text-[9px] sm:text-xs text-slate-400 leading-tight">
                    <span>
                      Skor{' '}
                      <strong className="font-mono-tabular text-slate-100">
                        {telemetry.totalScore.toLocaleString()}
                      </strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (settingsOpen) onToggleSettings();
                        setAtmosphereOpen(false);
                        setDailyOpen(false);
                        setCareerOpen((v) => !v);
                      }}
                      className="rounded px-0.5 -mx-0.5 hover:bg-white/10 transition-colors cursor-pointer"
                      title="Buka Papan Rekod Kerjaya (Career Records)"
                    >
                      Rekod{' '}
                      <strong className="font-mono-tabular text-amber-400">
                        {telemetry.bestScore.toLocaleString()}
                      </strong>
                    </button>
                    <span aria-hidden="true">·</span>
                    {selectedMap === 'mountain' ? (
                      <>
                        <span>
                          Alt{' '}
                          <strong className="font-mono-tabular text-sky-300">
                            {telemetry.altitudeMeters}m
                          </strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          <strong className="font-mono-tabular text-slate-100">
                            {Math.round(telemetry.progressNorm * 100)}%
                          </strong>
                        </span>
                      </>
                    ) : (
                      <span>
                        Lap{' '}
                        <strong className="font-mono-tabular text-slate-100">
                          {telemetry.lapCount}
                        </strong>
                      </span>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>
                      <strong className="font-mono-tabular text-slate-100">
                        {formatLapTime(telemetry.currentLapTime)}
                      </strong>
                    </span>
                    {telemetry.bestLapTime !== null && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="hidden sm:inline">
                          Terbaik{' '}
                          <strong className="font-mono-tabular text-cyan-400">
                            {formatLapTime(telemetry.bestLapTime)}
                          </strong>
                        </span>
                        <span className="sm:hidden">
                          <strong className="font-mono-tabular text-cyan-400">
                            {formatLapTime(telemetry.bestLapTime)}
                          </strong>
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>
                      <strong className="font-mono-tabular text-emerald-400">
                        {telemetry.fps}
                      </strong>{' '}
                      FPS
                    </span>
                    {weather !== 'clear' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-sky-300">
                          {activeWeather.shortLabel}{' '}
                          <strong className="font-mono-tabular text-amber-300">
                            {Math.round(activeWeather.gripMultiplier * 100)}%
                          </strong>
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (settingsOpen) onToggleSettings();
                        setAtmosphereOpen(false);
                        setCareerOpen(false);
                        setDailyOpen(false);
                        setSkinOpen(false);
                        setAlbumOpen(false);
                        setClutchTutorialOpen(true);
                      }}
                      className="inline-flex items-center gap-0.5 sm:gap-1 rounded border border-cyan-400/45 bg-cyan-500/15 px-1 sm:px-1.5 py-[1px] sm:py-0.5 text-[8px] sm:text-[10px] font-bold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer whitespace-nowrap"
                      title="Buka Panduan Transmisi, Klac & Kunci"
                    >
                      <HelpCircle className="h-2.5 w-2.5 text-cyan-300" />
                      <span className="hidden sm:inline">
                        {activeSpec.transmission === 'manual' ? 'Panduan Klac & Gear' : 'Panduan Auto'}
                      </span>
                      <span className="sm:hidden">Panduan</span>
                    </button>
                  </div>
                </div>

            {/* Compact Live Minimap in Lumba vs Bot & 1→2 Hala showing Player & Bot/Friend positions */}
            {isPlaying && (gameMode === 'race' || gameMode === 'tribute') && minimapPath && (
              <div
                className="pointer-events-auto rounded-lg sm:rounded-xl border border-amber-400/35 sm:border-2 bg-[#080d18]/90 p-1 sm:p-1.5 shadow-[2px_2px_0_rgba(2,6,23,0.9)]"
                aria-label={gameMode === 'tribute' ? 'Peta Laluan 1→2 Hala' : 'Peta Kecil Kedudukan Lumba'}
              >
                <div className="mb-0.5 flex items-center justify-between gap-1.5 text-[8px] sm:text-[10px] font-semibold">
                  <span className="font-display text-slate-200">{activeMap.shortLabel}</span>
                  <span className="font-mono-tabular text-amber-300">
                    {gameMode === 'tribute'
                      ? telemetry.tribute.distanceToForkMeters > 0
                        ? `${telemetry.tribute.distanceToForkMeters}m`
                        : '2-Hala'
                      : telemetry.race.gapMeters >= 0
                        ? `+${telemetry.race.gapMeters}m`
                        : `${telemetry.race.gapMeters}m`}
                  </span>
                </div>
                <svg
                  viewBox="0 0 100 100"
                  className="h-[38px] w-[44px] sm:h-[64px] sm:w-[74px] md:h-[92px] md:w-[102px] rounded bg-slate-950/75"
                >
                  <path
                    d={minimapPath}
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth={7.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {minimapExtraPath && (
                    <path
                      d={minimapExtraPath}
                      fill="none"
                      stroke="#0f172a"
                      strokeWidth={7.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  <path
                    d={minimapPath}
                    fill="none"
                    stroke="#475569"
                    strokeWidth={4.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {minimapExtraPath && (
                    <path
                      d={minimapExtraPath}
                      fill="none"
                      stroke="#475569"
                      strokeWidth={4.2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  <path
                    d={minimapPath}
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth={1.1}
                    strokeDasharray="2 2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {minimapExtraPath && (
                    <path
                      d={minimapExtraPath}
                      fill="none"
                      stroke="#fde68a"
                      strokeWidth={1.1}
                      strokeDasharray="2 2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {/* Start / Finish Marker */}
                  <circle
                    cx={telemetry.race.minimap.finishPos.x}
                    cy={telemetry.race.minimap.finishPos.y}
                    r={2.8}
                    fill="#f8fafc"
                    stroke="#0f172a"
                    strokeWidth={1}
                  />

                  {/* Bot / Friend Position Marker */}
                  <g
                    transform={`translate(${telemetry.race.minimap.botPos.x.toFixed(1)}, ${telemetry.race.minimap.botPos.y.toFixed(1)}) rotate(${((-telemetry.race.minimap.botYaw * 180) / Math.PI).toFixed(1)})`}
                  >
                    <path
                      d="M 0 5.4 L -3.6 -3.8 L 0 -1.8 L 3.6 -3.8 Z"
                      fill={telemetry.race.botAccentHex}
                      stroke="#020617"
                      strokeWidth={1.2}
                    />
                  </g>

                  {/* Player Position Marker (on top) */}
                  <g
                    transform={`translate(${telemetry.race.minimap.playerPos.x.toFixed(1)}, ${telemetry.race.minimap.playerPos.y.toFixed(1)}) rotate(${((-telemetry.race.minimap.playerYaw * 180) / Math.PI).toFixed(1)})`}
                  >
                    <path
                      d="M 0 5.8 L -3.9 -4.0 L 0 -1.9 L 3.9 -4.0 Z"
                      fill="#38bdf8"
                      stroke="#ffffff"
                      strokeWidth={1.2}
                    />
                  </g>
                </svg>
                <div className="mt-0.5 flex items-center justify-between gap-1 text-[8px] sm:text-[10px]">
                  <span className="flex items-center gap-0.5 font-semibold text-sky-300">
                    <span className="inline-block h-1.5 w-1.5 rounded-xs bg-sky-400" />
                    Anda
                  </span>
                  <span className="flex items-center gap-0.5 truncate font-semibold text-slate-300">
                    <span
                      className="inline-block h-1.5 w-1.5 rounded-xs shrink-0"
                      style={{ backgroundColor: telemetry.race.botAccentHex }}
                    />
                    <span className="truncate">
                      {gameMode === 'tribute' ? 'Brian' : telemetry.race.botName}
                    </span>
                  </span>
                </div>
              </div>
            )}
              </>
            )}
          </div>

          {/* Top-Center: Live Race Standings Bar / Tribute Cruise Bar + Drift Points / Event Notification */}
          <div
            className={`${
              !isPortrait && viewport.w >= 520
                ? 'order-none w-auto flex-1 min-w-0'
                : 'order-last w-full lg:order-none lg:w-auto lg:flex-1 min-w-0'
            } flex flex-col items-center gap-0.5 sm:gap-1.5`}
          >
            {isPlaying && gameMode === 'tribute' && (
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 rounded-lg sm:rounded-xl border border-amber-400/45 sm:border-2 bg-[#080d18]/92 px-2 py-1 sm:px-3 sm:py-1.5 text-[10px] sm:text-xs shadow-[2px_2px_0_rgba(2,6,23,0.9)]">
                <input
                  ref={customTributeAudioInputRef}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    if (file) onSelectCustomTributeAudio(file);
                    e.currentTarget.value = '';
                  }}
                />
                <span className="flex items-center gap-1 font-display font-bold text-amber-300">
                  <GitFork className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  <span>
                    {telemetry.tribute.phase === 'oneway'
                      ? `1→2 Hala (${telemetry.tribute.distanceToForkMeters}m)`
                      : '2-Hala · Sendirian'}
                  </span>
                </span>
                {telemetry.tribute.customAudioName && (
                  <button
                    type="button"
                    onClick={onToggleTributeMusic}
                    className={`flex items-center gap-1 rounded-md border px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold cursor-pointer ${
                      telemetry.tribute.musicActive
                        ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                        : 'border-white/15 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                    title={`Hidup / Hentikan ${telemetry.tribute.customAudioName}`}
                  >
                    <Music className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    <span>{telemetry.tribute.musicActive ? 'Lagu ON' : 'Lagu OFF'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => customTributeAudioInputRef.current?.click()}
                  className="flex items-center gap-1 rounded-md border border-sky-400/45 bg-sky-500/15 px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                  title="Muat naik fail MP3/Audio anda sendiri"
                >
                  <Upload className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                  <span>{telemetry.tribute.customAudioName ? 'MP3' : 'Muat MP3'}</span>
                </button>
                {telemetry.tribute.phase === 'oneway' && (
                  <button
                    type="button"
                    onClick={onTriggerTributeCinematic}
                    className="flex items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 font-display text-[10px] sm:text-[11px] font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                    title="Terus ke adegan sinematik persimpangan Fast & Furious"
                  >
                    <Film className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    <span>Sinematik</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onRestartTribute}
                  className="flex items-center gap-1 rounded-md border border-white/15 bg-slate-900 px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                  title="Ulang dari jalan 1-Hala"
                >
                  <RotateCcw className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-400" />
                  <span>Ulang</span>
                </button>
              </div>
            )}

            {isPlaying && gameMode === 'race' && (
              <div className="pointer-events-auto flex flex-col gap-1 rounded-lg sm:rounded-xl border border-amber-400/45 sm:border-2 bg-[#080d18]/92 px-2 py-1 sm:px-3.5 sm:py-1.5 shadow-[2px_2px_0_rgba(2,6,23,0.9)]">
                <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs">
                  <span
                    className={`rounded px-1.5 py-[1px] sm:py-0.5 font-display font-black tracking-wide ${
                      telemetry.race.playerPosition === 1
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-rose-500 text-white'
                    }`}
                  >
                    POS {telemetry.race.playerPosition}/2
                  </span>
                  <span className="font-mono-tabular font-bold text-slate-100">
                    {telemetry.race.gapMeters >= 0
                      ? `+${telemetry.race.gapMeters}m`
                      : `${telemetry.race.gapMeters}m`}
                  </span>
                  <span className="text-slate-400 hidden sm:inline">·</span>
                  <span className="font-semibold text-amber-300">
                    vs {telemetry.race.botName} Lv.{telemetry.race.botLevel}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="font-mono-tabular text-sky-300">
                    {selectedMap === 'mountain'
                      ? `${Math.round(telemetry.race.playerRaceProgress * 100)}%`
                      : `Lap ${telemetry.race.playerLap}/${telemetry.race.totalLapsRequired}`}
                  </span>
                  {telemetry.race.phase === 'racing' && (
                    <button
                      type="button"
                      onClick={onRestartRace}
                      className="flex items-center gap-0.5 rounded border border-white/15 bg-slate-900 px-1.5 py-[1px] text-[9px] sm:text-[11px] font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                      title="Mula Semula Perlumbaan (3-2-1)"
                    >
                      <RotateCcw className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-400" />
                      <span>Ulang</span>
                    </button>
                  )}
                </div>
                <div className="relative h-1.5 w-32 sm:w-56 rounded-full bg-slate-800 mx-auto">
                  <div
                    className="absolute top-1/2 h-2 w-2 sm:h-2.5 sm:w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-amber-400"
                    style={{
                      left: `${Math.min(100, Math.max(0, telemetry.race.botRaceProgress * 100))}%`,
                    }}
                    title={telemetry.race.botName}
                  />
                  <div
                    className="absolute top-1/2 h-2.5 w-2.5 sm:h-3 sm:w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-sky-400"
                    style={{
                      left: `${Math.min(100, Math.max(0, telemetry.race.playerRaceProgress * 100))}%`,
                    }}
                    title="Anda"
                  />
                </div>
              </div>
            )}

            {telemetry.activeDriftPoints > 0 && (
              <div className="rounded-lg sm:rounded-xl border border-amber-400/70 sm:border-2 bg-[#080d18]/90 px-2.5 py-1 sm:px-4 sm:py-1.5 text-center shadow-[2px_2px_0_rgba(2,6,23,0.9)]">
                <div className="flex items-baseline justify-center gap-1.5 sm:gap-2.5">
                  <span className="rounded bg-red-600 px-1 py-[1px] text-[8px] sm:text-[10px] font-black tracking-wider text-white">
                    ドリフト!!
                  </span>
                  <span className="font-mono-tabular text-base sm:text-2xl font-bold text-amber-400">
                    +{telemetry.activeDriftPoints.toLocaleString()}
                  </span>
                  <span className="font-display text-[10px] sm:text-sm font-bold text-slate-100">
                    {telemetry.comboMultiplier}x
                  </span>
                  <span className="font-mono-tabular text-[10px] sm:text-xs text-sky-300">
                    {telemetry.slipAngleDeg}°
                  </span>
                </div>
                <div className="mt-0.5 h-1 sm:h-1.5 w-28 sm:w-44 mx-auto overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-amber-400 transition-[width] duration-75"
                    style={{
                      width: `${Math.min(100, (telemetry.slipAngleDeg / 55) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {telemetry.lastEventText && (
              <div
                className={`rounded-md sm:rounded-lg border px-2 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-xs font-semibold tracking-wide text-center ${
                  telemetry.lastEventTone === 'red'
                    ? 'border-red-500/40 bg-[#1a0b0e]/90 text-red-300'
                    : telemetry.lastEventTone === 'cyan'
                      ? 'border-cyan-400/40 bg-[#08161f]/90 text-cyan-300'
                      : 'border-amber-400/40 bg-[#171207]/90 text-amber-300'
                }`}
              >
                {telemetry.lastEventText}
              </div>
            )}

            {/* In-Game Ignition Key Alert Banner when Touch Widgets are hidden (Keyboard mode) */}
            {isPlaying &&
              !isTributeCinematic &&
              !telemetry.engineRunning &&
              !showTouchControls && (
                <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 rounded-xl border-2 border-amber-400/75 bg-[#0c0d16]/95 px-2.5 py-1.5 sm:px-3 sm:py-2 shadow-[0_6px_22px_rgba(0,0,0,0.75)]">
                  <div className="flex flex-col text-left leading-tight">
                    <span className="font-display text-[10px] sm:text-[11px] font-black tracking-wide text-red-300">
                      {telemetry.engineStalled ? 'ENJIN MATI!' : 'ENJIN BELUM HIDUP'}
                    </span>
                    <span className="text-[9px] sm:text-[10px] font-medium text-slate-300">
                      Terus tekan KUNCI (E) untuk hidupkan enjin tanpa perlu klac atau gas
                    </span>
                  </div>

                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onTurnIgnition();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onTurnIgnition();
                      }
                    }}
                    className="flex items-center gap-1.5 rounded-lg border-2 border-amber-200 bg-amber-400 px-3 py-1.5 font-display text-xs font-black tracking-wide text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.75)] animate-pulse cursor-pointer"
                  >
                    <KeyRound className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span>KUNCI (E) ON</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setClutchTutorialOpen(true)}
                    className="flex items-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-500/15 px-2 py-1.5 text-[10px] font-bold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    <span>Panduan</span>
                  </button>
                </div>
              )}

            {/* Breakdown / Empty Fuel Urgent Repair Alert */}
            {isPlaying && !isTributeCinematic && telemetry.isBrokenDown && (
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-xl border-2 border-red-400/85 bg-[#20090c]/96 px-3 py-2 shadow-xl">
                <AlertTriangle className="h-4 w-4 text-red-400 animate-pulse shrink-0" />
                <span className="font-display text-xs font-black text-red-200">
                  {telemetry.fuelLevel <= 0
                    ? 'MINYAK HABIS! KERETA BERHENTI'
                    : 'KEROSAKAN KRITIKAL! TIDAK BOLEH DIPANDU'}
                </span>
                <button
                  type="button"
                  onClick={onRepairAndRefuel}
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3 py-1 font-display text-xs font-black text-slate-950 hover:bg-emerald-300 cursor-pointer"
                >
                  <Wrench className="h-3.5 w-3.5" />
                  <span>Baiki &amp; Isi Minyak (F)</span>
                </button>
              </div>
            )}
          </div>

          {/* Top-Right: Car Spec (Idle) or Forza Telemetry & Health Dashboard (Driving) */}
          {!isPlaying ? (
            <div className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
              {canFullscreen && (
                <button
                  type="button"
                  onClick={onToggleFullscreen}
                  className="flex md:hidden items-center gap-1 rounded-lg border border-sky-400/40 bg-[#080d18]/92 px-2.5 py-1.5 text-[11px] font-semibold text-sky-200 hover:bg-slate-800 cursor-pointer shadow-[2px_2px_0_rgba(2,6,23,0.9)]"
                  title={isFullscreen ? 'Keluar Skrin Penuh' : 'Skrin Penuh'}
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-3.5 w-3.5 text-sky-300" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5 text-sky-300" />
                  )}
                  <span>{isFullscreen ? 'Kecilkan' : 'Skrin Penuh'}</span>
                </button>
              )}
              <div className="hidden md:block rounded-xl border-2 border-sky-400/30 bg-[#080d18]/92 px-4 py-3 text-right shadow-[3px_3px_0_rgba(2,6,23,0.9)]">
                <div className="flex items-center justify-end gap-2 font-display text-sm font-bold text-slate-100">
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-black ${
                      activeSpec.transmission === 'manual'
                        ? 'border-cyan-400/55 bg-cyan-500/20 text-cyan-200'
                        : 'border-amber-400/55 bg-amber-500/20 text-amber-200'
                    }`}
                  >
                    {activeSpec.transmission === 'manual' ? 'MANUAL (KLAC)' : 'AUTOMATIK (P/R/N/D)'}
                  </span>
                  <span>{activeSpec.name}</span>
                </div>
                <div className="mt-0.5 text-xs text-slate-300">
                  {activeSpec.chassis} · {activeSpec.powerLabel} · {activeSpec.weightLabel}
                </div>
                <div className="mt-1 flex items-center justify-end gap-2 text-[11px] font-semibold text-sky-300">
                  <span>
                    Pemandu: {activePlayerSkin.shortLabel} · Skin:{' '}
                    {activeLiverySpec ? activeLiverySpec.name : activeCarSkin.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (settingsOpen) onToggleSettings();
                      setAtmosphereOpen(false);
                      setCareerOpen(false);
                      setDailyOpen(false);
                      setSkinTab('car');
                      setSkinOpen(true);
                    }}
                    className="rounded border border-sky-400/50 bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-200 hover:bg-sky-500/30 cursor-pointer"
                  >
                    Tukar Skin
                  </button>
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  WASD Pandu · Space Drift · E Kunci ·{' '}
                  {activeSpec.transmission === 'manual' ? 'Q Klac · 1-6/N/B Gear' : 'Z/X/N/B Auto Gear'} ·
                  F Baiki · P Park · C Kamera
                </div>
              </div>
            </div>
          ) : (
            <div className="pointer-events-auto flex flex-col items-end gap-0.5 sm:gap-1 shrink-0">
              {topRightMeterHidden ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setTopRightMeterHidden(false)}
                    className="flex items-center gap-1 rounded-lg border border-sky-400/45 bg-[#080d18]/88 px-2 py-1 text-[9px] sm:text-[11px] font-bold text-sky-200 hover:bg-slate-800 cursor-pointer shadow-[2px_2px_0_rgba(2,6,23,0.9)]"
                    title="Papar UI Meter Kanan Atas"
                    aria-label="Papar UI Meter Kanan Atas"
                  >
                    <Eye className="h-3 w-3 text-sky-300" />
                    <span className="font-mono-tabular">{telemetry.speedKmh}</span>
                    <span>Meter</span>
                  </button>
                </div>
              ) : (
                <div
                  className={`rounded-lg sm:rounded-xl border bg-[#080d18]/90 px-1.5 py-0.5 sm:px-2 sm:py-1 text-right transition-shadow duration-150 ${
                    telemetry.gearGrindActive || telemetry.isBrokenDown
                      ? 'border-red-500/90 animate-pulse shadow-[2px_2px_0_rgba(2,6,23,0.9)]'
                      : !telemetry.engineRunning
                        ? 'border-red-500/70 shadow-[2px_2px_0_rgba(2,6,23,0.9)]'
                        : telemetry.lowRpmWarning
                          ? 'border-amber-400/80 animate-pulse shadow-[2px_2px_0_rgba(2,6,23,0.9)]'
                          : isGearRedline
                            ? 'border-red-400/85 shadow-[0_0_16px_rgba(239,68,68,0.45)]'
                            : isGearShiftAlert
                              ? 'border-amber-400/75 shadow-[0_0_12px_rgba(245,158,11,0.32)]'
                              : 'border-sky-400/35 shadow-[2px_2px_0_rgba(2,6,23,0.9)]'
                  }`}
                >
                  <div className="flex items-center justify-end gap-1 sm:gap-1.5">
                    <button
                      type="button"
                      onClick={() => setTopRightMeterHidden(true)}
                      className="flex h-4 sm:h-5 items-center justify-center rounded border border-white/15 bg-slate-900/90 px-1 text-[8px] font-semibold text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                      title="Sembunyi UI Meter"
                      aria-label="Sembunyi UI Meter"
                    >
                      <EyeOff className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-slate-400" />
                    </button>

                    <div className="flex items-baseline gap-0.5 sm:gap-1">
                      <span className="font-mono-tabular text-sm sm:text-xl md:text-2xl font-bold leading-none text-slate-100">
                        {telemetry.speedKmh}
                      </span>
                      <span className="font-display text-[7px] sm:text-[10px] font-semibold text-slate-400">
                        KM/J
                      </span>
                      <span
                        className={`rounded border px-1 py-[0.5px] font-display text-[6.5px] sm:text-[8px] font-black tracking-wide ${
                          telemetry.transmission === 'manual'
                            ? 'border-cyan-400/45 bg-cyan-500/15 text-cyan-300'
                            : 'border-amber-400/45 bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {telemetry.transmission === 'manual' ? 'M' : 'A'}
                      </span>
                      {telemetry.transmission === 'manual' && telemetry.hasClutch && (
                        <span
                          className={`inline-flex h-3.5 sm:h-4 items-center justify-center rounded border px-1 font-display text-[6.5px] sm:text-[8px] font-black tracking-wide transition-colors ${
                            telemetry.clutchPressed
                              ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                              : 'border-cyan-400/40 bg-cyan-500/10 text-cyan-300'
                          }`}
                        >
                          KLC
                        </span>
                      )}
                    </div>

                    {/* Compact Current Gear Visual Indicator with Redline Glow & High-RPM Shift Shock Shake */}
                    <div
                      aria-label={`Penunjuk Gear Semasa: ${
                        !telemetry.engineRunning && !telemetry.isParked && telemetry.transmission === 'manual'
                          ? telemetry.manualGear
                          : telemetry.gear
                      }`}
                      className={`ml-0.5 flex min-w-6 sm:min-w-8 flex-col items-center justify-center rounded border px-1 py-[1px] sm:px-1.5 sm:py-0.5 transition-all duration-100 ${shiftShockClass} ${
                        telemetry.gearGrindActive
                          ? 'border-red-300 bg-red-600 text-white shadow-[0_0_12px_rgba(239,68,68,0.85)] animate-pulse'
                          : !telemetry.engineRunning && !telemetry.isParked
                            ? 'border-red-500/75 bg-red-950/60 text-red-200'
                            : telemetry.isParked || telemetry.gear === 'P'
                              ? 'border-amber-400/70 bg-amber-500/20 text-amber-300'
                              : isGearRedline
                                ? 'border-red-200 bg-gradient-to-b from-red-500 to-rose-700 text-white ring-1 ring-red-400/90 shadow-[0_0_14px_rgba(239,68,68,0.95)] animate-pulse'
                                : isGearShiftAlert
                                  ? 'border-amber-200 bg-gradient-to-b from-amber-400 to-orange-600 text-slate-950 ring-1 ring-amber-300/80 shadow-[0_0_10px_rgba(245,158,11,0.85)]'
                                  : shiftShockClass
                                    ? 'border-amber-300 bg-amber-500/25 text-amber-200 shadow-[0_0_8px_rgba(245,158,11,0.65)]'
                                    : 'border-sky-400/35 bg-slate-900/95 text-amber-300'
                      }`}
                    >
                      <span
                        className={`font-display text-[5.5px] sm:text-[6.5px] font-black tracking-wider leading-none ${
                          isGearRedline
                            ? 'text-red-100'
                            : isGearShiftAlert
                              ? 'text-slate-950'
                              : !telemetry.engineRunning && !telemetry.isParked
                                ? 'text-red-300'
                                : 'text-slate-400'
                        }`}
                      >
                        {!telemetry.engineRunning && !telemetry.isParked
                          ? 'MATI'
                          : isGearRedline
                            ? 'RED'
                            : isGearShiftAlert
                              ? 'SHIFT'
                              : 'GEAR'}
                      </span>
                      <span className="font-display text-[11px] sm:text-sm font-black leading-none tracking-tight">
                        {!telemetry.engineRunning && !telemetry.isParked && telemetry.transmission === 'manual'
                          ? telemetry.manualGear
                          : telemetry.gear}
                      </span>
                    </div>
                  </div>

                  {/* Compact RPM Tachometer Strip + Exact RPM Readout */}
                  <div className="mt-0.5 flex items-center justify-end gap-1">
                    <span
                      className={`font-mono-tabular text-[7px] sm:text-[9px] font-bold leading-none transition-colors ${
                        isGearRedline
                          ? 'text-red-300 drop-shadow-[0_0_6px_rgba(239,68,68,0.8)]'
                          : isGearShiftAlert
                            ? 'text-amber-300'
                            : 'text-slate-300'
                      }`}
                    >
                      {telemetry.rpmActual.toLocaleString()} RPM
                    </span>
                    <div className="flex items-center gap-[1px] sm:gap-[1.5px]">
                      {RPM_SEGMENT_INDICES.map((idx) => {
                        const lit = telemetry.engineRunning && idx < activeSegments;
                        const isRedline = idx >= rpmSegments - 3;
                        return (
                          <span
                            key={idx}
                            className={`h-1 w-[2px] sm:h-1.5 sm:w-1 rounded-[1px] transition-shadow ${
                              lit
                                ? isRedline
                                  ? 'bg-red-500 shadow-[0_0_5px_rgba(239,68,68,0.9)]'
                                  : 'bg-amber-400'
                                : 'bg-slate-800'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {!telemetry.engineRunning && (
                    <div className="mt-[1px] font-display text-[7px] sm:text-[9px] font-black leading-tight tracking-wide text-red-300">
                      ENJIN MATI · KUNCI (E)
                    </div>
                  )}
                  {telemetry.gearGrindActive && (
                    <div className="mt-[1px] font-display text-[7px] sm:text-[9px] font-black leading-tight tracking-wide text-red-300">
                      GEAR GRIND! TEKAN KLAC
                    </div>
                  )}
                  {!telemetry.gearGrindActive && isGearShiftAlert && (
                    <div
                      className={`mt-[1px] font-display text-[7px] sm:text-[9px] font-black leading-tight tracking-wider ${
                        isGearRedline
                          ? 'text-red-300 drop-shadow-[0_0_6px_rgba(239,68,68,0.95)] animate-pulse'
                          : 'text-amber-300 drop-shadow-[0_0_5px_rgba(245,158,11,0.75)]'
                      }`}
                    >
                      {isGearRedline ? 'REDLINE! TUKAR GEAR' : 'HAMPIR REDLINE'}
                    </div>
                  )}
                  {telemetry.transmission === 'manual' && telemetry.engineRunning && telemetry.lowRpmWarning && (
                    <div className="mt-[1px] font-display text-[7px] sm:text-[9px] font-black leading-tight tracking-wide text-amber-300 animate-pulse">
                      RPM RENDAH · NAIKKAN KLAC!
                    </div>
                  )}

                  {(() => {
                    const hudGasPct = Math.round(
                      Math.min(1, Math.max(gasSliderLevel, telemetry.throttlePressure)) * 100,
                    );
                    const hudClutchPct = Math.round(
                      Math.min(1, Math.max(clutchSliderLevel, telemetry.clutchPressure)) * 100,
                    );
                    return (
                      <div className="mt-0.5 flex items-center justify-end gap-1.5 border-t border-white/10 pt-[2px]">
                        {telemetry.transmission === 'manual' && telemetry.hasClutch && (
                          <div className="flex items-center gap-0.5">
                            <span className="font-display text-[6.5px] sm:text-[8px] font-bold tracking-wider text-cyan-300/90">
                              KLC {hudClutchPct}%
                            </span>
                            <div className="h-[3px] w-4 sm:h-1 sm:w-6 overflow-hidden rounded-full bg-slate-800">
                              <div
                                style={{ width: `${hudClutchPct}%` }}
                                className="h-full rounded-full bg-cyan-400 transition-[width] duration-75 ease-out"
                              />
                            </div>
                          </div>
                        )}
                        <div className="flex items-center gap-0.5">
                          <span className="font-display text-[6.5px] sm:text-[8px] font-bold tracking-wider text-emerald-300/90">
                            GAS {hudGasPct}%
                          </span>
                          <div className="h-[3px] w-4 sm:h-1 sm:w-6 overflow-hidden rounded-full bg-slate-800">
                            <div
                              style={{ width: `${hudGasPct}%` }}
                              className="h-full rounded-full bg-emerald-400 transition-[width] duration-75 ease-out"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Compact Forza Component Health & Fuel Telemetry Strip */}
                  <div className="mt-[2px] grid grid-cols-3 gap-x-1 sm:gap-x-1.5 gap-y-0 border-t border-white/10 pt-[2px] text-left font-mono-tabular text-[6.5px] sm:text-[8px] leading-tight">
                    {[
                      { label: 'ENJ', val: telemetry.engineHealth },
                      { label: 'GBX', val: telemetry.gearboxHealth },
                      ...(telemetry.transmission === 'manual'
                        ? [{ label: 'KLC', val: telemetry.clutchHealth }]
                        : []),
                      { label: 'TYR', val: telemetry.tyreHealth },
                      {
                        label: telemetry.brakeTemp > 0.7 ? 'BRK!' : 'BRK',
                        val: telemetry.brakeHealth,
                        hot: telemetry.brakeTemp > 0.7,
                      },
                      { label: 'MIN', val: telemetry.fuelLevel, fuel: true },
                    ].map((item) => {
                      const color =
                        item.val <= 25 || item.hot
                          ? 'text-red-400'
                          : item.val <= 55
                            ? 'text-amber-300'
                            : item.fuel
                              ? 'text-sky-300'
                              : 'text-emerald-300';
                      return (
                        <div key={item.label} className="flex items-center justify-between gap-0.5">
                          <span className="text-slate-400 font-semibold">{item.label}</span>
                          <span className={`font-bold ${color}`}>{item.val}%</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-1">
                {telemetry.canRepair && (
                  <button
                    type="button"
                    onClick={onRepairAndRefuel}
                    className={`flex items-center gap-0.5 sm:gap-1 rounded-md sm:rounded-lg border px-1.5 py-[2px] sm:px-2 sm:py-0.5 text-[8px] sm:text-[10px] font-bold cursor-pointer ${
                      telemetry.isBrokenDown
                        ? 'border-emerald-300 bg-emerald-400 text-slate-950 animate-pulse'
                        : 'border-emerald-400/55 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/35'
                    }`}
                    title="Baiki semua komponen & isi penuh tangki minyak (F)"
                  >
                    <Wrench className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    <span>Baiki</span>
                  </button>
                )}

                {canShowParkButton && (
                  <button
                    type="button"
                    onClick={onToggleParkBrake}
                    className={`flex items-center gap-0.5 sm:gap-1 rounded-md sm:rounded-lg border px-1.5 py-[2px] sm:px-2 sm:py-0.5 text-[8px] sm:text-[10px] font-semibold cursor-pointer ${
                      telemetry.isParked
                        ? 'border-amber-400/70 bg-amber-500/25 text-amber-200'
                        : 'border-white/15 bg-[#0a0d14]/90 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <ParkingSquare className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-400" />
                    <span>Park</span>
                  </button>
                )}
              </div>
              {canShowParkButton && telemetry.isParked && (
                <div className="hidden sm:block rounded-lg border border-amber-400/40 bg-[#0a0d14]/90 px-2 py-0.5 text-[9px] font-medium text-amber-200">
                  Seret skrin gerak kamera · Tatal/Cubit untuk zum
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Race Start Visual 3-2-1-GO Countdown Sequence */}
      {isPlaying &&
        !editingLayout &&
        !isReplay &&
        !isPhoto &&
        gameMode === 'race' &&
        (telemetry.race.phase === 'countdown' || telemetry.race.goBannerActive) && (() => {
          const isGo = telemetry.race.goBannerActive && telemetry.race.phase !== 'countdown';
          const countNum = Math.min(3, Math.max(1, telemetry.race.countdownSec || 1));
          const litCount = isGo ? 3 : 4 - countNum; // 3 -> 1 light, 2 -> 2 lights, 1 -> 3 lights, GO -> 3 green lights
          const stepKey = isGo ? 'go' : `step-${countNum}`;

          const frameBorder = isGo
            ? 'border-emerald-400/90'
            : countNum === 3
              ? 'border-red-500/85'
              : countNum === 2
                ? 'border-amber-400/85'
                : 'border-yellow-300/90';

          const digitColor = isGo
            ? 'text-emerald-300'
            : countNum === 3
              ? 'text-red-400'
              : countNum === 2
                ? 'text-amber-300'
                : 'text-yellow-200';

          const barColor = isGo
            ? 'bg-emerald-400'
            : countNum === 3
              ? 'bg-red-500'
              : countNum === 2
                ? 'bg-amber-400'
                : 'bg-yellow-300';

          return (
            <div
              role="status"
              aria-live="assertive"
              aria-label={isGo ? 'Perlumbaan bermula' : `Kiraan mula ${countNum}`}
              className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center p-2 sm:p-4 hud-safe-area"
            >
              <div
                className={`touch-scroll-y flex max-h-[88dvh] min-w-[230px] max-w-full sm:min-w-[330px] flex-col items-center rounded-2xl border-2 ${frameBorder} bg-[#080d18]/94 px-4 py-3 sm:px-7 sm:py-5 text-center shadow-[0_14px_38px_rgba(2,6,23,0.85)]`}
              >
                {/* Opponent Header */}
                <div className="font-display text-xs font-bold tracking-wider text-slate-300">
                  Lumba vs <span className="text-amber-300">{telemetry.race.botName}</span> · Lv.{telemetry.race.botLevel} ({telemetry.race.difficultyLabel})
                </div>

                {/* 3-Stage Starting Signal Lights */}
                <div
                  aria-hidden="true"
                  className="mt-3 flex items-center gap-3 rounded-xl border border-white/10 bg-slate-950/95 px-4 py-2"
                >
                  {[1, 2, 3].map((idx) => {
                    const active = idx <= litCount;
                    const lampStyle = isGo
                      ? 'bg-emerald-400 border-emerald-200 shadow-[0_0_16px_rgba(52,211,153,0.9)]'
                      : active
                        ? countNum === 1
                          ? 'bg-amber-400 border-amber-200 shadow-[0_0_14px_rgba(251,191,36,0.85)]'
                          : 'bg-red-500 border-red-300 shadow-[0_0_14px_rgba(239,68,68,0.85)]'
                        : 'bg-slate-800 border-slate-700';
                    return (
                      <span
                        key={idx}
                        className={`h-5 w-5 sm:h-6 sm:w-6 rounded-full border-2 transition-colors duration-150 ${lampStyle}`}
                      />
                    );
                  })}
                </div>

                {/* Central Animated 3 - 2 - 1 - MULA! Display */}
                <div
                  key={stepKey}
                  className={`animate-race-pop mt-2 font-display font-black leading-none tracking-tight tabular-nums ${
                    isGo ? 'text-5xl sm:text-6xl' : 'text-7xl sm:text-8xl'
                  } ${digitColor}`}
                >
                  {isGo ? 'MULA!' : countNum}
                </div>

                {/* Per-Second Beat Progress Bar */}
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full origin-left ${barColor}`}
                    style={{
                      transform: `scaleX(${
                        isGo ? 1 : Math.max(0.04, 1 - telemetry.race.countdownProgress)
                      })`,
                    }}
                  />
                </div>

                {/* Launch Instruction */}
                <div className="mt-2.5 text-xs font-medium text-slate-300">
                  {isGo
                    ? 'Pecut sekarang ke garisan penamat!'
                    : countNum === 1
                      ? 'Sedia berlepas di garisan mula!'
                      : 'Tekan GAS untuk rev enjin sebelum mula'}
                </div>
              </div>
            </div>
          );
        })()}

      {/* Race Finish Result Card */}
      {isPlaying &&
        !editingLayout &&
        !isReplay &&
        !isPhoto &&
        gameMode === 'race' &&
        telemetry.race.phase === 'finished' && (
          <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center p-2 sm:p-4 hud-safe-area">
            <div className="pointer-events-auto touch-scroll-y flex max-h-[88dvh] w-full max-w-[460px] flex-col items-center gap-2 sm:gap-3 rounded-2xl border-2 border-amber-400/60 bg-[#080d18]/96 px-4 py-3.5 sm:px-6 sm:py-5 text-center shadow-[6px_6px_0_rgba(2,6,23,0.95)]">
              <div className="flex items-center gap-2">
                <Trophy
                  className={`h-6 w-6 ${
                    telemetry.race.winner === 'player' ? 'text-amber-400' : 'text-rose-400'
                  }`}
                />
                <h2
                  className={`font-display text-2xl font-black tracking-wide ${
                    telemetry.race.winner === 'player' ? 'text-amber-300' : 'text-rose-300'
                  }`}
                >
                  {telemetry.race.winner === 'player' ? 'ANDA MENANG!!' : 'BOT MENANG!'}
                </h2>
              </div>

              <p className="text-xs text-slate-300">
                Lawan: <strong className="text-white">{telemetry.race.botName}</strong> ·{' '}
                {telemetry.race.botTitle} (Lv.{telemetry.race.botLevel} · {telemetry.race.difficultyLabel})
              </p>

              <div className="grid w-full grid-cols-2 gap-2 rounded-xl border border-white/10 bg-slate-900/90 p-3 text-xs">
                <div>
                  <div className="text-slate-400">Masa Anda</div>
                  <div className="mt-0.5 font-mono-tabular text-base font-bold text-sky-300">
                    {telemetry.race.playerFinishTime !== null
                      ? formatLapTime(telemetry.race.playerFinishTime)
                      : '--:--.-'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Masa Bot</div>
                  <div className="mt-0.5 font-mono-tabular text-base font-bold text-amber-300">
                    {telemetry.race.botFinishTime !== null
                      ? formatLapTime(telemetry.race.botFinishTime)
                      : 'Masih berlumba'}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {telemetry.race.winner === 'player' && botLevel < 5 && (
                  <button
                    type="button"
                    onClick={onChallengeNextBot}
                    className="flex items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 font-display text-xs font-black text-slate-950 hover:bg-amber-300 cursor-pointer"
                  >
                    <Swords className="h-3.5 w-3.5" />
                    <span>Cabar Bot Lv.{botLevel + 1}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onRestartRace}
                  className="flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 font-display text-xs font-bold text-white hover:bg-red-500 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Lumba Semula</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectGameMode('solo')}
                  className="rounded-lg border border-white/15 bg-slate-900 px-3.5 py-2 font-display text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  Tukar ke Solo
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Fast & Furious 2.39:1 Letterbox Tribute Cinematic Overlay */}
      {isTributeCinematic && (
        <div
          role="region"
          aria-label="Adegan Sinematik Perpisahan 1→2 Hala"
          className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between"
        >
          {/* Top Cinema Bar */}
          <div className="pointer-events-auto flex min-h-10 sm:h-16 items-center justify-between border-b border-white/10 bg-[#04060b] pt-[max(0.375rem,var(--safe-top))] pb-1.5 pl-[max(0.75rem,var(--safe-left))] pr-[max(0.75rem,var(--safe-right))] sm:pl-[max(1.5rem,var(--safe-left))] sm:pr-[max(1.5rem,var(--safe-right))]">
            <div className="flex items-center gap-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 font-display font-bold text-amber-300">
                <Film className="h-3.5 w-3.5" />
                <span>
                  {telemetry.tribute.customAudioName ?? 'Mod Sinematik 1→2 Hala'}
                </span>
              </span>
              <span className="hidden sm:inline text-slate-400">
                {activeSpec.name} · {telemetry.tribute.friendCarName}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {telemetry.tribute.customAudioName && (
                <button
                  type="button"
                  onClick={onToggleTributeMusic}
                  className="flex items-center gap-1 rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  {telemetry.tribute.musicActive ? (
                    <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-slate-400" />
                  )}
                  <span>{telemetry.tribute.musicActive ? 'Lagu ON' : 'Lagu OFF'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onSkipTributeCinematic}
                className="rounded-lg border border-amber-400/50 bg-amber-500/20 px-3 py-1 font-display text-xs font-bold text-amber-200 hover:bg-amber-500/30 cursor-pointer"
              >
                Langkau ⏭
              </button>
            </div>
          </div>

          {/* Bottom Cinema Bar with Subtitle & Progress */}
          <div className="pointer-events-auto flex min-h-[68px] sm:min-h-[82px] flex-col items-center justify-center gap-2 border-t border-white/10 bg-[#04060b] pt-2.5 pb-[max(0.625rem,var(--safe-bottom))] pl-[max(1rem,var(--safe-left))] pr-[max(1rem,var(--safe-right))] text-center">
            <p className="font-display text-sm sm:text-base font-semibold tracking-wide text-slate-100">
              {telemetry.tribute.captionText ||
                'Sebuah perjalanan dari jalan sehala hingga persimpangan berasingan...'}
            </p>
            <div className="flex w-full max-w-md items-center gap-2.5">
              <span className="font-mono-tabular text-[10px] text-slate-400">
                {telemetry.tribute.cinematicTime.toFixed(1)}s
              </span>
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-amber-400 transition-[width] duration-75"
                  style={{
                    width: `${Math.min(
                      100,
                      (telemetry.tribute.cinematicTime /
                        Math.max(0.1, telemetry.tribute.cinematicDuration)) *
                        100,
                    )}%`,
                  }}
                />
              </div>
              <span className="font-mono-tabular text-[10px] text-slate-400">
                {telemetry.tribute.cinematicDuration.toFixed(1)}s
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Tribute Split Finale Card */}
      {isPlaying &&
        !editingLayout &&
        !isReplay &&
        !isPhoto &&
        gameMode === 'tribute' &&
        telemetry.tribute.phase === 'finished' &&
        !tributeFinaleDismissed && (
          <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center p-2 sm:p-4 hud-safe-area">
            <div className="pointer-events-auto touch-scroll-y flex max-h-[88dvh] w-full max-w-[470px] flex-col items-center gap-2.5 sm:gap-3 rounded-2xl border-2 border-amber-400/55 bg-[#080d18]/96 px-4 py-4 sm:px-5 sm:py-5 text-center shadow-[6px_6px_0_rgba(2,6,23,0.95)]">
              <div className="flex items-center gap-2">
                <GitFork className="h-6 w-6 text-amber-400" />
                <h2 className="font-display text-xl sm:text-2xl font-black tracking-wide text-amber-300">
                  Jalan Berpecah · 1→2 Hala
                </h2>
              </div>

              <p className="text-xs leading-relaxed text-slate-300">
                Dari jalan <strong className="text-white">1-Hala</strong> bersama{' '}
                <strong className="text-amber-200">{telemetry.tribute.friendCarName}</strong>,
                anda kini menuju ke laluan <strong className="text-sky-300">2-Hala Kiri</strong>{' '}
                sementara rakan anda mengambil laluan berasingan ke kanan.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setTributeFinaleDismissed(true)}
                  className="rounded-lg bg-emerald-500 px-4 py-2 font-display text-xs font-black text-slate-950 hover:bg-emerald-400 cursor-pointer"
                >
                  Teruskan Memandu
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTributeFinaleDismissed(false);
                    onRestartTribute();
                  }}
                  className="flex items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 font-display text-xs font-black text-slate-950 hover:bg-amber-300 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>
                    {telemetry.tribute.customAudioName ? 'Ulang Adegan & Lagu' : 'Ulang Adegan'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectGameMode('solo')}
                  className="rounded-lg border border-white/15 bg-slate-900 px-3.5 py-2 font-display text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  Mod Solo
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Center Start Prompt Banner */}
      {!isPlaying && !editingLayout && !isReplay && !isPhoto && (
        <div className="pointer-events-none touch-scroll-y relative z-20 min-h-0 flex-1 flex flex-col items-center py-1 pb-2 hud-safe-x">
          <div
            className={`pointer-events-auto my-auto flex w-[min(780px,calc(100%-0.5rem))] flex-col items-center rounded-xl border border-sky-400/30 sm:border-2 bg-[#080d18]/94 text-center shadow-[3px_3px_0_rgba(2,6,23,0.9)] ${
              isShortLandscape || isCompactPhone || isPhoneViewport
                ? 'gap-1 px-2 py-1.5'
                : 'gap-1.5 sm:gap-2 px-2.5 py-2 sm:px-4 sm:py-2.5'
            }`}
          >
            {/* Mode + Map Selector Row */}
            <div className="flex w-full flex-wrap items-center justify-center gap-1 sm:gap-2">
              <div className="flex flex-wrap items-center justify-center gap-1 rounded-lg bg-slate-900/90 p-0.5 sm:p-1">
                <button
                  type="button"
                  onClick={() => onSelectGameMode('solo')}
                  className={`rounded-md px-2 sm:px-2.5 py-1 font-display text-[11px] sm:text-xs font-bold transition-colors cursor-pointer ${
                    gameMode === 'solo'
                      ? 'bg-emerald-400 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  Drift Solo
                </button>
                <button
                  type="button"
                  onClick={() => onSelectGameMode('race')}
                  className={`flex items-center gap-1 rounded-md px-2 sm:px-2.5 py-1 font-display text-[11px] sm:text-xs font-bold transition-colors cursor-pointer ${
                    gameMode === 'race'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Swords className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  <span>Lumba vs Bot</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectGameMode('tribute')}
                  className={`flex items-center gap-1 rounded-md px-2 sm:px-2.5 py-1 font-display text-[11px] sm:text-xs font-bold transition-colors cursor-pointer ${
                    gameMode === 'tribute'
                      ? 'bg-sky-300 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <GitFork className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  <span>1→2 Hala</span>
                </button>
              </div>

              <div className="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-lg bg-slate-900/90 p-1">
                {TRACK_MAPS.map((m) => {
                  const active = m.id === selectedMap;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSelectMap(m.id)}
                      className={`flex items-center gap-1 rounded-md px-2 py-1 font-display text-[11px] sm:text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-sky-400 text-slate-950'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      {m.id === 'mountain' ? (
                        <Mountain className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                      ) : m.id === 'city' ? (
                        <Building2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                      ) : m.id === 'f1' ? (
                        <Flag className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                      ) : m.id === 'practice' ? (
                        <Gauge className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                      ) : m.id === 'highway' ? (
                        <CarFront className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                      ) : m.id === 'crossroads' ? (
                        <GitFork className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                      ) : (
                        <Route className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                      )}
                      <span>{m.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Compact Car Selector Row (always accessible & wrapped cleanly on phones) */}
            <div className="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-lg bg-slate-900/80 px-1.5 py-1">
              {JAPANESE_CARS.map((car) => {
                const active = car.id === selectedCar;
                return (
                  <button
                    key={car.id}
                    type="button"
                    onClick={() => onSelectCar(car.id)}
                    className={`flex items-center gap-1 rounded-md px-2 sm:px-2.5 py-0.5 sm:py-1 font-display text-[11px] sm:text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-slate-100 text-slate-950'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <span>{car.shortLabel}</span>
                    <span
                      className={`rounded px-1 py-[1px] text-[8px] sm:text-[9px] font-black tracking-tight ${
                        car.transmission === 'manual'
                          ? active
                            ? 'bg-cyan-600 text-white'
                            : 'bg-cyan-500/20 text-cyan-300'
                          : active
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {car.transmission === 'manual' ? 'M' : 'A'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Bot Level Difficulty Picker / Tribute Banner / Map Description */}
            {gameMode === 'race' ? (
              <div className="flex w-full flex-col items-center gap-1 rounded-lg border border-amber-400/25 bg-slate-900/80 px-2.5 py-1.5">
                <div className="flex flex-wrap items-center justify-center gap-1">
                  {BOT_TIERS.map((tier) => {
                    const active = tier.level === botLevel;
                    const beaten = telemetry.race.highestBotBeaten >= tier.level;
                    return (
                      <button
                        key={tier.level}
                        type="button"
                        onClick={() => onSelectBotLevel(tier.level)}
                        className={`flex items-center gap-1 rounded-md px-2 py-0.5 sm:px-2.5 sm:py-1 font-display text-[10px] sm:text-[11px] font-bold transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-400 text-slate-950'
                            : 'border border-white/10 bg-slate-950/70 text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <span>Lv.{tier.level}</span>
                        <span className="opacity-80">· {tier.difficultyLabel}</span>
                        {beaten && <Check className="h-3 w-3 text-emerald-500" />}
                      </button>
                    );
                  })}
                </div>
                <div className="text-[10px] sm:text-[11px] text-slate-300">
                  Lawan:{' '}
                  <strong className="text-amber-300">
                    {telemetry.race.botName} ({telemetry.race.botTitle})
                  </strong>{' '}
                  · {telemetry.race.botCarName}
                  {!isShortLandscape && (
                    <> · {(BOT_TIERS.find((b) => b.level === botLevel) ?? BOT_TIERS[0]).description}</>
                  )}
                </div>
              </div>
            ) : gameMode === 'tribute' ? (
              <div className="flex w-full flex-col items-center gap-0.5 rounded-lg border border-sky-400/30 bg-slate-900/85 px-2.5 py-1.5 text-[10px] sm:text-[11px] text-slate-300">
                <div className="flex items-center gap-1.5 font-display font-bold text-amber-300">
                  <GitFork className="h-3.5 w-3.5" />
                  <span>Mod Sinematik 1→2 Hala · Sokong MP3 Sendiri</span>
                </div>
                {!isShortLandscape && (
                  <p>
                    Memandu bersama <strong className="text-white">Brian · Supra Putih</strong> dari
                    jalan 1-Hala, berhenti sekejap di persimpangan untuk saling berpandang ala Fast
                    &amp; Furious, sebelum berpisah ke laluan berasingan.
                  </p>
                )}
              </div>
            ) : (
              !isShortLandscape && (
                <p className="text-[11px] sm:text-xs font-medium text-slate-300">
                  {activeMap.description} · {activeMap.jpName}
                </p>
              )
            )}

            {/* Universal Transmission & Ignition Bar (Pre-Game: Manual requires Clutch >=45% + Key; Auto requires P/N + Key) */}
            {telemetry.engineRunning ? (
              <div className="flex flex-wrap items-center justify-center gap-2 rounded-lg border border-emerald-400/45 bg-emerald-500/15 px-3 py-1 font-display text-[11px] font-bold text-emerald-200">
                <span className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-300" />
                  <span>
                    {activeSpec.transmission === 'manual'
                      ? 'Enjin Hidup (Manual) · Naikkan Klac ke Zon Gigit + Gas & Lepas Pelan²!'
                      : `Enjin Hidup (Automatik · Gear ${telemetry.autoMode}) · Pilih D untuk Memandu!`}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setClutchTutorialOpen(true)}
                  className="flex items-center gap-1 rounded border border-cyan-400/50 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                >
                  <HelpCircle className="h-3 w-3 text-cyan-300" />
                  <span>Panduan</span>
                </button>
              </div>
            ) : (
              <div className="flex w-full flex-wrap items-center justify-center gap-1.5 sm:gap-2 rounded-lg border border-amber-400/45 bg-amber-950/35 px-2.5 py-1.5">
                {activeSpec.transmission === 'automatic' && (
                  <div className="flex items-center gap-1 rounded-lg border border-amber-400/35 bg-slate-900/90 p-0.5">
                    {(['P', 'R', 'N', 'D'] as AutoGearMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => onSetAutoMode(m)}
                        className={`rounded px-2 py-1 font-display text-[11px] font-black cursor-pointer ${
                          telemetry.autoMode === m
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onTurnIgnition();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onTurnIgnition();
                    }
                  }}
                  className="flex items-center gap-1.5 rounded-lg border-2 border-amber-200 bg-amber-400 px-3.5 py-1.5 font-display text-xs font-black tracking-wide text-slate-950 shadow-[0_0_14px_rgba(251,191,36,0.6)] animate-pulse cursor-pointer"
                >
                  <KeyRound className="h-4 w-4 rotate-45" />
                  <span>KUNCI (E) · HIDUPKAN ENJIN</span>
                </button>

                <button
                  type="button"
                  onClick={() => setClutchTutorialOpen(true)}
                  className="flex items-center gap-1 rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-2.5 py-1.5 font-display text-[11px] font-bold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                >
                  <HelpCircle className="h-3.5 w-3.5 text-cyan-300" />
                  <span>Panduan</span>
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={onStartGame}
                className="rounded-lg bg-red-600 px-5 sm:px-6 py-1.5 sm:py-2 font-display text-xs sm:text-sm font-bold tracking-wide text-white transition-colors hover:bg-red-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {gameMode === 'race'
                  ? `Mula Lumba vs Bot Lv.${botLevel}`
                  : gameMode === 'tribute'
                    ? 'Mula Mod 1→2 Hala'
                    : 'Mula Memandu'}
              </button>
              <PWAInstallButton />
              <button
                type="button"
                onClick={() => {
                  if (settingsOpen) onToggleSettings();
                  setAtmosphereOpen(false);
                  setCareerOpen(false);
                  setDailyOpen(false);
                  setSkinTab('car');
                  setSkinOpen(true);
                }}
                className="flex items-center gap-1.5 rounded-lg border border-sky-400/50 bg-sky-500/15 px-3.5 py-2 font-display text-xs font-semibold text-sky-200 hover:bg-sky-500/25 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Palette className="h-3.5 w-3.5 text-sky-300" />
                <span>Skin Kereta & Pemain</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (settingsOpen) onToggleSettings();
                  setAtmosphereOpen(false);
                  setCareerOpen(false);
                  setSkinOpen(false);
                  setDailyTab('challenge');
                  setDailyOpen(true);
                }}
                className={`flex items-center gap-1.5 rounded-lg border px-3.5 py-2 font-display text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  telemetry.dailyChallenge.completed
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                    : 'border-rose-400/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                }`}
              >
                <Flame className="h-3.5 w-3.5 text-amber-400" />
                <span>
                  {telemetry.dailyChallenge.completed
                    ? 'Cabaran Harian ✓'
                    : `Cabaran Harian (${Math.min(
                        100,
                        Math.round(
                          (telemetry.dailyChallenge.progress /
                            Math.max(1, telemetry.dailyChallenge.challenge.target)) *
                            100,
                        ),
                      )}%)`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (settingsOpen) onToggleSettings();
                  setAtmosphereOpen(false);
                  setDailyOpen(false);
                  setSkinOpen(false);
                  setCareerOpen((v) => !v);
                }}
                className={`flex items-center gap-1.5 rounded-lg border px-4 py-2 font-display text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  careerOpen
                    ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                    : 'border-amber-400/45 bg-amber-500/12 text-amber-200 hover:bg-amber-500/22'
                }`}
              >
                <Award className="h-3.5 w-3.5" />
                <span>
                  Career Records
                  {telemetry.career.sessions.length > 0
                    ? ` (${telemetry.career.sessions.length})`
                    : ''}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (settingsOpen) onToggleSettings();
                  setAtmosphereOpen(false);
                  setCareerOpen(false);
                  setDailyOpen(false);
                  setSkinOpen(false);
                  setAlbumOpen(true);
                }}
                className="flex items-center gap-1.5 rounded-lg border border-sky-400/45 bg-sky-500/12 px-3.5 py-2 font-display text-xs font-semibold text-sky-200 hover:bg-sky-500/22 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Images className="h-3.5 w-3.5 text-sky-300" />
                <span>
                  Album zer0 Tokyo
                  {totalAlbumCount > 0 ? ` (${totalAlbumCount})` : ''}
                </span>
              </button>
              {(telemetry.replay.hasBestDrift || telemetry.replay.hasRecentRun) && (
                <button
                  type="button"
                  onClick={() =>
                    onStartReplay(telemetry.replay.hasBestDrift ? 'best' : 'recent')
                  }
                  className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 px-4 py-2 font-display text-xs font-semibold text-amber-200 hover:bg-amber-500/25 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Film className="h-3.5 w-3.5" />
                  <span>
                    {telemetry.replay.hasBestDrift
                      ? `Replay Terbaik (${telemetry.replay.bestDriftPoints.toLocaleString()})`
                      : 'Tonton Replay'}
                  </span>
                </button>
              )}
            </div>

            {/* Compact Live Daily Challenge Summary Strip */}
            {(() => {
              const dc = telemetry.dailyChallenge;
              const pct = Math.min(
                100,
                Math.round((dc.progress / Math.max(1, dc.challenge.target)) * 100),
              );
              const rewardInfo = getRewardLabel(dc.challenge.reward);
              return (
                <button
                  type="button"
                  onClick={() => {
                    if (settingsOpen) onToggleSettings();
                    setAtmosphereOpen(false);
                    setCareerOpen(false);
                    setDailyTab('challenge');
                    setDailyOpen(true);
                  }}
                  className="mt-0.5 flex w-full items-center justify-between gap-2.5 rounded-lg border border-white/10 bg-slate-900/80 px-3 py-1.5 text-left hover:border-amber-400/40 cursor-pointer"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                    <span className="font-display text-[11px] font-bold text-slate-100 truncate">
                      {dc.challenge.title}
                    </span>
                    <span className="hidden sm:inline text-[10px] text-slate-400 truncate">
                      · Hadiah: <strong className="text-amber-300">{rewardInfo.name}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full ${dc.completed ? 'bg-emerald-400' : 'bg-amber-400'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono-tabular text-[10px] font-bold text-slate-200">
                      {dc.completed
                        ? 'SELESAI'
                        : `${Math.floor(dc.progress).toLocaleString()}/${dc.challenge.target.toLocaleString()}`}
                    </span>
                  </div>
                </button>
              );
            })()}
          </div>
        </div>
      )}

      {/* Customizable Positioned On-Screen Controls: Steering Wheel, Gas, Brake + Drift / Park */}
      {isPlaying &&
        showTouchControls &&
        !editingLayout &&
        !isReplay &&
        !isPhoto &&
        !isTributeCinematic && (
        <div className="pointer-events-none fixed inset-0 z-10">
          {/* Steering Wheel */}
          <div
            style={getClampedTouchStyle(effectiveTouchLayout.steering, 48, 50, 48)}
            className="pointer-events-auto fixed"
          >
            <SteeringWheelControl
              onSteerChange={(analog) =>
                onTouchInput({
                  steerAnalog: analog,
                  left: false,
                  right: false,
                })
              }
            />
          </div>

          {/* Variable Leveling Gas / Accelerator Slider (0% bottom -> 100% top, auto-returns to 0%) */}
          {(() => {
            const displayGasLevel = Math.min(
              1,
              Math.max(gasSliderLevel, telemetry.throttlePressure),
            );
            const gasPressed = activeGas || gasSliderLevel > 0.03 || telemetry.throttlePressed;
            const gasFillPct = Math.round(displayGasLevel * 100);
            const litGasBars = Math.round((gasFillPct / 100) * 4);
            const engineBlocked = !telemetry.engineRunning || telemetry.isBrokenDown;

            return (
              <div
                style={getClampedTouchStyle(effectiveTouchLayout.throttle, 32, 54, 52)}
                className="pointer-events-auto fixed touch-none select-none"
              >
                <div className="relative">
                  <div
                    role="slider"
                    tabIndex={0}
                    aria-label="Gelangsar Gas Pemecut Boleh Ubah (0% bawah = Lepas, 100% atas = Penuh)"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={gasFillPct}
                    onContextMenu={(e) => e.preventDefault()}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      pedalPointerRef.current.throttle = e.pointerId;
                      try {
                        e.currentTarget.setPointerCapture(e.pointerId);
                      } catch {
                        // ignore capture failure
                      }
                      const nextVal = computeSliderFromPointer(e.currentTarget, e.clientY);
                      applyGasSliderValue(nextVal);
                    }}
                    onPointerMove={(e) => {
                      if (pedalPointerRef.current.throttle !== e.pointerId) return;
                      e.preventDefault();
                      const nextVal = computeSliderFromPointer(e.currentTarget, e.clientY);
                      applyGasSliderValue(nextVal);
                    }}
                    onPointerUp={(e) => releasePedal('throttle', e)}
                    onPointerCancel={(e) => releasePedal('throttle', e)}
                    onLostPointerCapture={(e) => releasePedal('throttle', e)}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        applyGasSliderValue(Math.min(1, gasSliderLevel + 0.1));
                      } else if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        applyGasSliderValue(Math.max(0, gasSliderLevel - 0.1));
                      }
                    }}
                    className={`relative flex h-24 w-14 sm:h-28 sm:w-16 flex-col items-center justify-between overflow-hidden rounded-xl border-2 py-1 px-1 font-display text-[11px] font-bold transition-colors duration-100 cursor-ns-resize shadow-xl ${
                      gasPressed
                        ? engineBlocked
                          ? 'border-amber-300 bg-[#221608] text-amber-100 ring-2 ring-amber-400/70 shadow-[0_0_14px_rgba(245,158,11,0.5)]'
                          : 'border-emerald-200 bg-emerald-950 text-white ring-2 ring-emerald-400/80 shadow-[0_0_16px_rgba(16,185,129,0.65)]'
                        : 'border-emerald-400/60 bg-[#091912] text-emerald-200'
                    }`}
                  >
                    {/* Rising real-time leveling gas fill */}
                    <div
                      aria-hidden="true"
                      style={{ height: `${gasFillPct}%` }}
                      className={`pointer-events-none absolute inset-x-0 bottom-0 transition-[height] duration-75 ease-out ${
                        engineBlocked
                          ? 'bg-gradient-to-t from-amber-500/75 via-amber-400/40 to-amber-300/15'
                          : 'bg-gradient-to-t from-emerald-500/80 via-emerald-400/45 to-lime-300/20'
                      } ${gasFillPct > 4 ? 'border-t-2 border-emerald-200' : ''}`}
                    />

                    {/* Top label + live percentage */}
                    <div className="relative z-10 flex w-full items-center justify-between px-0.5 text-[7px] sm:text-[8px] font-bold tracking-wider text-emerald-200/95">
                      <span>GAS</span>
                      <span className="font-mono-tabular">
                        {gasPressed && engineBlocked ? 'MATI' : `${gasFillPct}%`}
                      </span>
                    </div>

                    {/* Segmented throttle power bars */}
                    <div className="relative z-10 flex w-full flex-col-reverse gap-0.5 px-1 pointer-events-none">
                      {[0, 1, 2, 3].map((barIdx) => {
                        const activeBar = barIdx < litGasBars;
                        const isPeakBar = barIdx === 3 && telemetry.rpmRatio > 0.78;
                        return (
                          <span
                            key={barIdx}
                            className={`h-1 w-full rounded-full transition-all duration-100 ${
                              activeBar
                                ? engineBlocked
                                  ? 'bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.85)]'
                                  : isPeakBar
                                    ? 'bg-lime-200 shadow-[0_0_8px_rgba(190,242,100,0.95)]'
                                    : 'bg-emerald-200 shadow-[0_0_7px_rgba(110,231,183,0.9)]'
                                : 'bg-emerald-300/30'
                            }`}
                          />
                        );
                      })}
                    </div>

                    {/* Bottom 0% release marker */}
                    <div className="relative z-10 flex w-full items-center justify-center rounded bg-slate-950/70 px-0.5 py-[1px] text-[7px] font-black tracking-wider text-slate-200 pointer-events-none">
                      {gasFillPct <= 4 ? '0%' : '▲▼'}
                    </div>

                    {/* Draggable Thumb Indicator Bar */}
                    <div
                      aria-hidden="true"
                      style={{
                        bottom: `calc(${Math.min(92, Math.max(8, gasFillPct))}% - 4px)`,
                      }}
                      className={`pointer-events-none absolute inset-x-1 h-2 rounded-full border shadow-md transition-[bottom] duration-75 ${
                        gasPressed
                          ? engineBlocked
                            ? 'border-white bg-amber-300'
                            : 'border-white bg-emerald-300'
                          : 'border-emerald-200/70 bg-slate-200/85'
                      }`}
                    />
                  </div>

                  {/* Direct Drag Handle to reposition Gas widget freely */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label="Seret untuk alih widget Gas"
                    title="Seret untuk gerakkan widget Gas"
                    onContextMenu={(e) => e.preventDefault()}
                    onPointerDown={(e) => handleEditPointerDown('throttle', e)}
                    onPointerMove={(e) => handleEditPointerMove('throttle', e)}
                    onPointerUp={(e) => handleEditPointerUp('throttle', e)}
                    onPointerCancel={(e) => handleEditPointerUp('throttle', e)}
                    className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full border border-emerald-300/75 bg-[#071912] text-emerald-300 shadow-md cursor-grab active:cursor-grabbing hover:bg-slate-800"
                  >
                    <Move className="h-2.5 w-2.5" />
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Variable & Shape-Adjustable Clutch Slider/Pedal (STRICTLY Manual Clutch cars ONLY) */}
          {activeSpec.transmission === 'manual' && activeSpec.hasClutch && (() => {
            const displayLevel = Math.min(
              1,
              Math.max(clutchSliderLevel, telemetry.clutchPressure),
            );
            const clutchFillPct = Math.round(displayLevel * 100);
            const inBiteZone = clutchFillPct >= 14 && clutchFillPct <= 60;
            const kickChargePct = Math.round(
              Math.min(1, Math.max(0, telemetry.clutchKickCharge)) * 100,
            );
            const isKickCharged = displayLevel > 0.08 && kickChargePct >= 25;
            const shapeDims =
              settings.clutchShape === 'pedal'
                ? 'h-22 w-20 sm:h-24 sm:w-22'
                : settings.clutchShape === 'compact'
                  ? 'h-20 w-12 sm:h-22 sm:w-14'
                  : 'h-24 w-14 sm:h-28 sm:w-16';

            return (
              <div
                style={getClampedTouchStyle(
                  effectiveTouchLayout.clutch,
                  settings.clutchShape === 'pedal' ? 42 : 32,
                  settings.clutchShape === 'slider' ? 54 : 46,
                  settings.clutchShape === 'slider' ? 52 : 44,
                )}
                className="pointer-events-auto fixed touch-none select-none"
              >
                <div className="relative">
                  <div
                    role="slider"
                    tabIndex={0}
                    aria-label="Gelangsar Klac Boleh Ubah (0% bawah = Lepas, 100% atas = Tekan Penuh)"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={clutchFillPct}
                    onContextMenu={(e) => e.preventDefault()}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      pedalPointerRef.current.clutch = e.pointerId;
                      try {
                        e.currentTarget.setPointerCapture(e.pointerId);
                      } catch {
                        // ignore capture failure
                      }
                      const nextVal = computeSliderFromPointer(e.currentTarget, e.clientY);
                      applyClutchSliderValue(nextVal);
                    }}
                    onPointerMove={(e) => {
                      if (pedalPointerRef.current.clutch !== e.pointerId) return;
                      e.preventDefault();
                      const nextVal = computeSliderFromPointer(e.currentTarget, e.clientY);
                      applyClutchSliderValue(nextVal);
                    }}
                    onPointerUp={(e) => releasePedal('clutch', e)}
                    onPointerCancel={(e) => releasePedal('clutch', e)}
                    onLostPointerCapture={(e) => releasePedal('clutch', e)}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        applyClutchSliderValue(Math.min(1, clutchSliderLevel + 0.1));
                      } else if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        applyClutchSliderValue(Math.max(0, clutchSliderLevel - 0.1));
                      }
                    }}
                    className={`relative flex ${shapeDims} flex-col items-center justify-between overflow-hidden rounded-xl border-2 py-1 px-1 font-display text-[11px] font-bold transition-colors duration-100 cursor-ns-resize shadow-xl ${
                      isKickCharged
                        ? 'border-amber-200 bg-cyan-950 text-white ring-2 ring-amber-300/80 shadow-[0_0_16px_rgba(251,191,36,0.65)]'
                        : inBiteZone
                          ? 'border-emerald-300 bg-[#06221c] text-emerald-100 ring-2 ring-emerald-400/75 shadow-[0_0_14px_rgba(16,185,129,0.6)]'
                          : displayLevel > 0.06
                            ? 'border-cyan-200 bg-cyan-950 text-white ring-2 ring-cyan-300/75 shadow-[0_0_14px_rgba(34,211,238,0.6)]'
                            : telemetry.engineRunning && telemetry.speedKmh < 5
                              ? 'border-cyan-300/90 bg-[#071822] text-cyan-100 ring-2 ring-cyan-400/55'
                              : 'border-cyan-400/65 bg-[#071822] text-cyan-200'
                    }`}
                  >
                    {/* Highlighted Bite Zone Band (18% .. 58% from bottom) */}
                    <div
                      aria-hidden="true"
                      style={{ bottom: '18%', height: '40%' }}
                      className="pointer-events-none absolute inset-x-0 border-y border-dashed border-emerald-300/55 bg-emerald-400/15"
                    />

                    {/* Rising real-time hydraulic clutch level fill */}
                    <div
                      aria-hidden="true"
                      style={{ height: `${clutchFillPct}%` }}
                      className={`pointer-events-none absolute inset-x-0 bottom-0 transition-[height] duration-75 ease-out ${
                        isKickCharged
                          ? 'bg-gradient-to-t from-cyan-500/80 via-sky-400/50 to-amber-300/35 border-t-2 border-amber-200'
                          : inBiteZone
                            ? 'bg-gradient-to-t from-emerald-500/80 via-cyan-400/45 to-emerald-200/30 border-t-2 border-emerald-200'
                            : `bg-gradient-to-t from-cyan-500/80 via-cyan-400/45 to-cyan-300/20 ${
                                clutchFillPct > 4 ? 'border-t-2 border-cyan-200' : ''
                              }`
                      }`}
                    />

                    {/* Top Marker */}
                    <div className="relative z-10 flex w-full items-center justify-between px-0.5 text-[7px] sm:text-[8px] font-bold tracking-wider text-cyan-200/90">
                      <span>KLAC</span>
                      <span className="font-mono-tabular">{clutchFillPct}%</span>
                    </div>

                    {/* Center Bite Zone Guide */}
                    <div className="relative z-10 flex flex-col items-center text-center leading-tight pointer-events-none">
                      <span
                        className={`rounded px-1 py-[1px] text-[7px] font-black tracking-wide ${
                          inBiteZone
                            ? 'bg-emerald-400 text-slate-950'
                            : isKickCharged
                              ? 'bg-amber-300 text-slate-950'
                              : 'bg-slate-950/65 text-emerald-300/90'
                        }`}
                      >
                        {isKickCharged
                          ? `KICK ${kickChargePct}%`
                          : inBiteZone
                            ? 'GIGIT'
                            : 'GIGIT'}
                      </span>
                    </div>

                    {/* Bottom 0% release marker */}
                    <div className="relative z-10 flex w-full items-center justify-center rounded bg-slate-950/70 px-0.5 py-[1px] text-[7px] font-black tracking-wider text-slate-200">
                      {clutchFillPct <= 5 ? 'LEPAS' : '▼'}
                    </div>

                    {/* Draggable Thumb Indicator Bar */}
                    <div
                      aria-hidden="true"
                      style={{
                        bottom: `calc(${Math.min(92, Math.max(8, clutchFillPct))}% - 4px)`,
                      }}
                      className={`pointer-events-none absolute inset-x-1 h-2 rounded-full border shadow-md transition-[bottom] duration-75 ${
                        inBiteZone
                          ? 'border-white bg-emerald-300'
                          : displayLevel > 0.06
                            ? 'border-white bg-cyan-300'
                            : 'border-cyan-200/70 bg-slate-200/85'
                      }`}
                    />
                  </div>

                  {/* Direct Drag Handle to reposition Clutch widget freely */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label="Seret untuk alih widget Klac"
                    title="Seret untuk gerakkan widget Klac"
                    onContextMenu={(e) => e.preventDefault()}
                    onPointerDown={(e) => handleEditPointerDown('clutch', e)}
                    onPointerMove={(e) => handleEditPointerMove('clutch', e)}
                    onPointerUp={(e) => handleEditPointerUp('clutch', e)}
                    onPointerCancel={(e) => handleEditPointerUp('clutch', e)}
                    className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full border border-cyan-300/75 bg-[#0d1320] text-cyan-300 shadow-md cursor-grab active:cursor-grabbing hover:bg-slate-800"
                  >
                    <Move className="h-2.5 w-2.5" />
                  </div>

                  {/* Cycle Clutch Shape quick button */}
                  <button
                    type="button"
                    aria-label="Ubah bentuk Klac"
                    title="Tukar bentuk Klac (Gelangsar / Pedal / Padat)"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => {
                      const order: ClutchShapeId[] = ['slider', 'pedal', 'compact'];
                      const nextIdx = (order.indexOf(settings.clutchShape) + 1) % order.length;
                      onUpdateSettings({ ...settings, clutchShape: order[nextIdx] });
                    }}
                    className="absolute -top-2 -left-2 flex h-5 w-5 items-center justify-center rounded-full border border-emerald-300/75 bg-[#061d17] text-emerald-200 shadow-md hover:bg-emerald-900 cursor-pointer"
                  >
                    <SlidersHorizontal className="h-2.5 w-2.5" />
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Brake Pedal */}
          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              pedalPointerRef.current.brake = e.pointerId;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore capture failure
              }
              setActiveBrake(true);
              onTouchInput({ brake: true });
            }}
            onPointerUp={(e) => releasePedal('brake', e)}
            onPointerCancel={(e) => releasePedal('brake', e)}
            onLostPointerCapture={(e) => releasePedal('brake', e)}
            style={getClampedTouchStyle(effectiveTouchLayout.brake, 30, 36, 34)}
            className={`pointer-events-auto fixed touch-none select-none flex flex-col items-center justify-between rounded-xl border-2 py-2 px-2 font-display text-[11px] font-bold h-14 w-14 sm:h-16 sm:w-16 shadow-lg cursor-pointer transition-colors ${
              activeBrake
                ? 'border-red-300 bg-red-800 text-white ring-2 ring-red-400/70'
                : 'border-red-400/65 bg-[#1a0a0d] text-red-200'
            }`}
          >
            <div className="flex w-full flex-col gap-0.5 opacity-65">
              <span className="h-0.5 w-full rounded bg-red-300" />
              <span className="h-0.5 w-full rounded bg-red-300" />
            </div>
            <span className="tracking-wider">BREK</span>
          </button>

          {/* Dual-Mode Drift E-Brake (while moving) / Handbrake Park (when stopped) */}
          {canShowParkButton ? (
            <button
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onClick={() => {
                setActiveDrift(false);
                onTouchInput({ handbrake: false });
                onToggleParkBrake();
              }}
              style={getClampedTouchStyle(effectiveTouchLayout.handbrake, 40, 34, 32)}
              className={`pointer-events-auto fixed touch-none select-none flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-2.5 py-1.5 sm:px-3.5 sm:py-2 font-display shadow-lg cursor-pointer transition-colors ${
                telemetry.isParked
                  ? 'border-amber-300 bg-amber-700 text-white ring-2 ring-amber-400/60'
                  : 'border-amber-400/65 bg-[#191408] text-amber-300 active:bg-amber-900'
              }`}
            >
              <div className="flex items-center gap-1 text-[10px] sm:text-xs font-bold">
                <ParkingSquare className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span>{telemetry.isParked ? 'PARK (P)' : 'HANDBRAKE'}</span>
              </div>
              <span className="text-[8px] sm:text-[9px] font-medium tracking-wide opacity-85">
                {telemetry.isParked ? 'TEKAN LEPAS' : 'TEKAN PARK'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                pedalPointerRef.current.handbrake = e.pointerId;
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // ignore capture failure
                }
                setActiveDrift(true);
                onTouchInput({ handbrake: true });
              }}
              onPointerUp={(e) => releasePedal('handbrake', e)}
              onPointerCancel={(e) => releasePedal('handbrake', e)}
              onLostPointerCapture={(e) => releasePedal('handbrake', e)}
              style={getClampedTouchStyle(effectiveTouchLayout.handbrake, 40, 34, 32)}
              className={`pointer-events-auto fixed touch-none select-none flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-2.5 py-1.5 sm:px-3.5 sm:py-2 font-display shadow-lg cursor-pointer transition-colors ${
                activeDrift
                  ? 'border-amber-200 bg-amber-700 text-white ring-2 ring-amber-300/80'
                  : 'border-amber-400/70 bg-[#1a1306] text-amber-300'
              }`}
            >
              <div className="flex items-center gap-1 text-[10px] sm:text-xs font-black tracking-wide">
                <Zap className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span>DRIFT</span>
              </div>
              <span className="text-[8px] sm:text-[9px] font-semibold tracking-wider opacity-85">
                E-BRAKE
              </span>
            </button>
          )}

          {/* Movable & Resizable Ignition Key Widget (ALL Cars) */}
          {(() => {
            const engineOn = telemetry.engineRunning;
            const isManual = activeSpec.transmission === 'manual';
            const autoReady = telemetry.autoMode === 'P' || telemetry.autoMode === 'N';
            return (
              <div
                style={getClampedTouchStyle(effectiveTouchLayout.ignition, 44, 34, 32)}
                className="pointer-events-auto fixed touch-none select-none flex flex-col items-center gap-1"
              >
                <div className="relative">
                  <button
                    type="button"
                    aria-label="Widget Kunci Enjin (E)"
                    onContextMenu={(e) => e.preventDefault()}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      gearTapLockRef.current = performance.now();
                      onTurnIgnition();
                    }}
                    onClick={(e) => {
                      if (e.detail !== 0 && performance.now() - gearTapLockRef.current < 350) return;
                      onTurnIgnition();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onTurnIgnition();
                      }
                    }}
                    className={`flex h-12 w-22 sm:h-14 sm:w-24 flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-2 py-1 font-display shadow-xl transition-all duration-150 cursor-pointer ${
                      engineOn
                        ? 'border-emerald-400/75 bg-[#081a14] text-emerald-200 hover:border-emerald-300'
                        : 'border-amber-200 bg-amber-400 text-slate-950 ring-2 ring-amber-300/85 shadow-[0_0_18px_rgba(251,191,36,0.75)] animate-pulse'
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      <KeyRound
                        className={`h-3.5 w-3.5 sm:h-4 sm:w-4 transition-transform duration-200 ${
                          engineOn
                            ? 'rotate-90 text-emerald-300'
                            : 'rotate-45 text-slate-950'
                        }`}
                      />
                      <span className="text-[10px] sm:text-[11px] font-black tracking-wide">
                        {engineOn ? 'ENJIN ON' : 'KUNCI (E)'}
                      </span>
                    </div>
                    <span
                      className={`text-[7px] sm:text-[8px] font-bold tracking-wide ${
                        engineOn ? 'text-emerald-300/85' : 'text-slate-900'
                      }`}
                    >
                      {engineOn
                        ? telemetry.speedKmh < 4
                          ? 'TEKAN MATI'
                          : 'HIDUP ✓'
                        : isManual
                          ? 'TEKAN HIDUP'
                          : autoReady
                            ? 'GEAR P/N ✓ ON'
                            : 'TEKAN HIDUP'}
                    </span>
                  </button>

                  {/* Direct Drag Handle so Kunci widget can be moved freely on screen anytime */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label="Seret untuk alih widget Kunci"
                    title="Seret untuk gerakkan widget Kunci"
                    onContextMenu={(e) => e.preventDefault()}
                    onPointerDown={(e) => handleEditPointerDown('ignition', e)}
                    onPointerMove={(e) => handleEditPointerMove('ignition', e)}
                    onPointerUp={(e) => handleEditPointerUp('ignition', e)}
                    onPointerCancel={(e) => handleEditPointerUp('ignition', e)}
                    className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full border border-amber-300/70 bg-[#0d1320] text-amber-300 shadow-md cursor-grab active:cursor-grabbing hover:bg-slate-800"
                  >
                    <Move className="h-2.5 w-2.5" />
                  </div>

                  {/* Quick Tutorial trigger when engine is off */}
                  {!engineOn && (
                    <button
                      type="button"
                      aria-label="Buka Panduan Memandu"
                      title="Panduan"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => setClutchTutorialOpen(true)}
                      className="absolute -top-2 -left-2 flex h-5 w-5 items-center justify-center rounded-full border border-cyan-300/75 bg-[#071822] text-cyan-200 shadow-md hover:bg-cyan-900 cursor-pointer"
                    >
                      <HelpCircle className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Draggable Vertical Transmission Selector Pod (Manual: 6..1/N/R vs Automatic: P/R/N/D) */}
      {isPlaying &&
        !editingLayout &&
        !isReplay &&
        !isPhoto &&
        !isTributeCinematic && (
          <div
            style={getClampedTouchStyle(
              effectiveTouchLayout.gear,
              24,
              activeSpec.transmission === 'manual' ? 106 : 68,
              activeSpec.transmission === 'manual' ? 106 : 68,
            )}
            className="pointer-events-auto fixed z-20 touch-none select-none"
          >
            <div
              className={`flex flex-col items-center gap-0.5 rounded-xl border-2 bg-[#080d18] px-1 py-1 shadow-2xl ${shiftShockClass} ${
                telemetry.gearGrindActive
                  ? 'border-red-500 ring-2 ring-red-400/70'
                  : activeSpec.transmission === 'manual'
                    ? 'border-cyan-400/45'
                    : 'border-amber-400/45'
              }`}
            >
              {/* Direct Drag Handle so Vertical Gear Pod can be moved anywhere on screen */}
              <div
                role="button"
                tabIndex={0}
                aria-label="Seret untuk alih kedudukan Gear"
                title="Seret untuk pindah kedudukan Gear"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => handleEditPointerDown('gear', e)}
                onPointerMove={(e) => handleEditPointerMove('gear', e)}
                onPointerUp={(e) => handleEditPointerUp('gear', e)}
                onPointerCancel={(e) => handleEditPointerUp('gear', e)}
                className="touch-none flex w-full items-center justify-center gap-0.5 rounded-md border border-white/15 bg-slate-900 px-1 py-0.5 text-[8px] font-display font-bold text-cyan-300 cursor-grab active:cursor-grabbing hover:bg-slate-800"
              >
                <Move className="h-2 w-2 shrink-0" />
                <span>GEAR</span>
              </div>

              {activeSpec.transmission === 'manual' ? (() => {
                const clutchHeldForShift =
                  clutchSliderLevel >= 0.35 ||
                  (telemetry.clutchPressed && telemetry.clutchPressure >= 0.35);
                const freeShiftEngineOff = !telemetry.engineRunning;
                return (
                  <>
                    <span
                      className={`w-full rounded px-1 py-[1px] text-center font-display text-[7px] font-black tracking-wide ${
                        freeShiftEngineOff
                          ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50'
                          : clutchHeldForShift
                            ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50'
                            : 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/35'
                      }`}
                    >
                      {freeShiftEngineOff
                        ? 'BEBAS'
                        : clutchHeldForShift
                          ? 'KLAC ✓'
                          : 'KLAC 35%'}
                    </span>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        gearTapLockRef.current = performance.now();
                        onShiftManualStep(1);
                      }}
                      onClick={(e) => {
                        if (e.detail !== 0 && performance.now() - gearTapLockRef.current < 350) return;
                        onShiftManualStep(1);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onShiftManualStep(1);
                        }
                      }}
                      className="flex h-4 w-7 sm:h-4.5 sm:w-8 items-center justify-center rounded border border-white/15 bg-slate-900 font-display text-[9px] font-black text-slate-200 hover:bg-slate-800 cursor-pointer"
                      title="Naik Gear (Z / ])"
                    >
                      ▲
                    </button>
                    {(['6', '5', '4', '3', '2', '1', 'N', 'R'] as ManualGear[]).map((g) => {
                      const active = telemetry.manualGear === g;
                      return (
                        <button
                          key={g}
                          type="button"
                          onPointerDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            gearTapLockRef.current = performance.now();
                            onShiftManualGear(g);
                          }}
                          onClick={(e) => {
                            if (e.detail !== 0 && performance.now() - gearTapLockRef.current < 350) return;
                            onShiftManualGear(g);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onShiftManualGear(g);
                            }
                          }}
                          className={`flex h-4 w-7 sm:h-5 sm:w-8 items-center justify-center rounded font-display text-[10px] sm:text-xs font-black transition-all cursor-pointer ${
                            active
                              ? g === 'R'
                                ? 'bg-red-500 text-white'
                                : g === 'N'
                                  ? 'bg-sky-400 text-slate-950'
                                  : isGearRedline
                                    ? 'bg-red-500 text-white ring-2 ring-red-300 shadow-[0_0_12px_rgba(239,68,68,0.95)] animate-pulse'
                                    : isGearShiftAlert
                                      ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.85)]'
                                      : 'bg-amber-400 text-slate-950'
                              : 'bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white'
                          }`}
                        >
                          {g}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        gearTapLockRef.current = performance.now();
                        onShiftManualStep(-1);
                      }}
                      onClick={(e) => {
                        if (e.detail !== 0 && performance.now() - gearTapLockRef.current < 350) return;
                        onShiftManualStep(-1);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onShiftManualStep(-1);
                        }
                      }}
                      className="flex h-4 w-7 sm:h-4.5 sm:w-8 items-center justify-center rounded border border-white/15 bg-slate-900 font-display text-[9px] font-black text-slate-200 hover:bg-slate-800 cursor-pointer"
                      title="Turun Gear (X / [)"
                    >
                      ▼
                    </button>
                  </>
                );
              })() : (
                <>
                  <span className="py-[1px] font-display text-[8px] font-black text-amber-300">
                    AUTO
                  </span>
                  {(['P', 'R', 'N', 'D'] as AutoGearMode[]).map((m) => {
                    const active = telemetry.autoMode === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => onSetAutoMode(m)}
                        className={`flex h-5.5 w-7.5 sm:h-6.5 sm:w-8.5 items-center justify-center rounded font-display text-[11px] sm:text-xs font-black transition-all cursor-pointer ${
                          active
                            ? m === 'R'
                              ? 'bg-red-500 text-white'
                              : m === 'P'
                                ? 'bg-amber-500 text-slate-950'
                                : m === 'N'
                                  ? 'bg-sky-400 text-slate-950'
                                  : isGearRedline
                                    ? 'bg-red-500 text-white ring-2 ring-red-300 shadow-[0_0_12px_rgba(239,68,68,0.95)] animate-pulse'
                                    : isGearShiftAlert
                                      ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.85)]'
                                      : 'bg-emerald-400 text-slate-950'
                            : 'bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                  {telemetry.autoMode === 'D' && (
                    <span className="mt-0.5 rounded bg-emerald-500/20 px-1 py-[1px] font-mono-tabular text-[9px] font-bold text-emerald-300">
                      G{telemetry.effectiveGearNum}
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
        )}

      {/* Cinematic Replay Playback Control Dock */}
      {!editingLayout && isReplay && !isPhoto && (
        <div className="pointer-events-none relative z-20 shrink-0 flex flex-col items-center pb-2 sm:pb-3 px-2 sm:px-3">
          {replayExportState.active ? (
            <div className="pointer-events-auto flex w-[min(620px,94vw)] flex-col gap-2 rounded-xl border border-emerald-400/55 bg-[#080d18]/96 px-4 py-3 text-xs shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Video className="h-4 w-4 text-emerald-400 animate-pulse shrink-0" />
                  <span className="font-display font-bold text-slate-100 truncate">
                    Merakam Video Replay · {replayExportState.title}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono-tabular font-bold text-emerald-300">
                    {Math.round(replayExportState.progress * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={onCancelReplayExport}
                    className="rounded-lg border border-red-400/40 bg-red-500/15 px-2.5 py-1 text-[11px] font-bold text-red-300 hover:bg-red-500/25 cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-emerald-400 transition-[width] duration-100"
                  style={{ width: `${Math.round(replayExportState.progress * 100)}%` }}
                />
              </div>
              <div className="text-[11px] text-slate-400">
                Sila tunggu sehingga rakaman tamat untuk simpan terus ke galeri atau storan telefon anda.
              </div>
            </div>
          ) : (
            <div className="pointer-events-auto touch-scroll-y flex max-h-[42dvh] w-full max-w-[980px] flex-col gap-2 rounded-xl border border-amber-400/35 bg-[#0a0d14]/94 p-2.5 sm:p-3 text-xs">
              {/* Scrubber Row */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onToggleReplayPause}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer shrink-0"
                  aria-label={telemetry.replay.paused ? 'Mainkan Replay' : 'Jeda Replay'}
                >
                  {telemetry.replay.paused ? (
                    <Play className="h-4 w-4 fill-current" />
                  ) : (
                    <Pause className="h-4 w-4 fill-current" />
                  )}
                </button>

                <span className="font-mono-tabular w-12 text-right text-slate-200 shrink-0">
                  {formatLapTime(telemetry.replay.currentTime)}
                </span>

                <input
                  type="range"
                  min={0}
                  max={Math.max(0.1, telemetry.replay.duration)}
                  step={0.05}
                  value={telemetry.replay.currentTime}
                  onChange={(e) => onSeekReplay(parseFloat(e.target.value))}
                  className="h-1.5 flex-1 cursor-pointer accent-amber-400"
                />

                <span className="font-mono-tabular w-12 text-slate-400 shrink-0">
                  {formatLapTime(telemetry.replay.duration)}
                </span>

                <div className="flex items-center gap-1 rounded-lg bg-slate-900 p-0.5 shrink-0">
                  {([0.5, 1, 1.5] as const).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => onSelectReplaySpeed(spd)}
                      className={`rounded px-2 py-1 font-mono-tabular text-[11px] font-semibold cursor-pointer ${
                        telemetry.replay.speed === spd
                          ? 'bg-slate-100 text-slate-950'
                          : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Camera Angles + Save + Exit Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
                <div className="flex flex-wrap items-center gap-1">
                  <Camera className="mr-1 h-3.5 w-3.5 text-amber-400 shrink-0" />
                  {(
                    [
                      { id: 'auto', label: 'Sinematik Auto' },
                      { id: 'trackside', label: 'Tepi Litar' },
                      { id: 'lowWheel', label: 'Sudut Tayar' },
                      { id: 'drone', label: 'Drone Drift' },
                      { id: 'heli', label: 'Helikopter' },
                    ] as Array<{ id: ReplayCameraMode; label: string }>
                  ).map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => onSelectReplayCamera(cam.id)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                        telemetry.replay.cameraMode === cam.id
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {cam.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSaveReplayToAlbum()}
                    className="flex items-center gap-1 rounded-lg border border-amber-400/55 bg-amber-500/18 px-2.5 py-1.5 font-display text-xs font-bold text-amber-200 hover:bg-amber-500/28 cursor-pointer"
                    title="Simpan Replay ke Album zer0 Tokyo"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5 text-amber-300" />
                    <span>Simpan Album</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onExportReplayVideo()}
                    className="flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                    title="Rekod Video & Simpan ke Telefon"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    <span>Save di Telefon</span>
                  </button>
                  <button
                    type="button"
                    onClick={onEnterPhotoMode}
                    className="flex items-center gap-1 rounded-lg border border-sky-400/50 bg-sky-500/15 px-2.5 py-1.5 font-display text-xs font-semibold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                    title="Ambil Foto Adegan Ini (O)"
                  >
                    <Aperture className="h-3.5 w-3.5" />
                    <span>Mod Foto</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleMute}
                    className="flex items-center justify-center rounded-lg border border-white/10 bg-slate-900 p-1.5 text-slate-200 hover:bg-slate-800 cursor-pointer"
                    aria-label={muted ? 'Buka Bunyi' : 'Bisukan Bunyi'}
                  >
                    {muted ? (
                      <VolumeX className="h-4 w-4 text-slate-400" />
                    ) : (
                      <Volume2 className="h-4 w-4 text-emerald-400" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onStopReplay}
                    className="flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-1.5 font-display text-xs font-bold text-white hover:bg-red-500 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Tamat Replay</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Career Records Modal Overlay */}
      {!editingLayout && !isReplay && !isPhoto && careerOpen && !atmosphereOpen && !settingsOpen && !albumOpen && (
        <div
          onClick={() => setCareerOpen(false)}
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-1.5 sm:p-4 hud-safe-area"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="modal-card-bounds flex w-[min(720px,100%)] flex-col overflow-hidden rounded-xl border border-amber-400/35 bg-[#0a0d14]/97 text-xs text-slate-200 shadow-2xl"
          >
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCareerOpen(false)}
                  className="flex items-center gap-1 rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1 font-display text-xs font-bold text-slate-100 hover:border-amber-400/50 hover:bg-slate-800 cursor-pointer"
                  aria-label="Kembali"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-amber-400" />
                  <span>Kembali</span>
                </button>
                <Award className="h-4 w-4 text-amber-400 shrink-0" />
                <span className="font-display text-sm font-bold text-slate-100">
                  Career Records · Rekod Kerjaya Drift
                </span>
              </div>
              <div className="flex items-center gap-2">
                {telemetry.career.sessions.length > 0 && (
                  confirmClearCareer ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onClearCareerRecords();
                          setConfirmClearCareer(false);
                        }}
                        className="rounded-md bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-500 cursor-pointer"
                      >
                        Sahkan Padam
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearCareer(false)}
                        className="rounded-md border border-white/15 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800 cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearCareer(true)}
                      className="flex items-center gap-1 rounded-md border border-white/10 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-800 hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Padam Rekod</span>
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setCareerOpen(false)}
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                  aria-label="Tutup Career Records"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 touch-scroll-y p-3 pb-4 sm:p-3.5">
              {/* Career Summary Stats */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-lg border border-amber-400/25 bg-slate-900/90 px-3 py-2">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase">
                    Skor Sesi Terbaik
                  </div>
                  <div className="mt-0.5 font-mono-tabular text-base font-bold text-amber-300">
                    {telemetry.career.bestOverallScore.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-lg border border-sky-400/20 bg-slate-900/90 px-3 py-2">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase">
                    Kombo Drift Terbaik
                  </div>
                  <div className="mt-0.5 font-mono-tabular text-base font-bold text-sky-300">
                    {telemetry.career.bestSingleDrift.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-lg border border-white/10 bg-slate-900/90 px-3 py-2">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase">
                    Sudut Puncak
                  </div>
                  <div className="mt-0.5 font-mono-tabular text-base font-bold text-emerald-300">
                    {telemetry.career.peakDriftAngleDeg}°
                  </div>
                </div>
                <div className="rounded-lg border border-white/10 bg-slate-900/90 px-3 py-2">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase">
                    Jumlah Sesi
                  </div>
                  <div className="mt-0.5 font-mono-tabular text-base font-bold text-slate-100">
                    {telemetry.career.totalSessions}
                  </div>
                </div>
              </div>

              {/* Per-Track Best Records */}
              <div className="mt-3">
                <div className="mb-1.5 text-[11px] font-semibold text-slate-400">
                  Rekod Mengikut Litar
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
                  {TRACK_MAPS.map((m) => {
                    const rec = telemetry.career.trackRecords[m.id];
                    return (
                      <div
                        key={m.id}
                        className="rounded-lg border border-white/10 bg-slate-900/80 px-2.5 py-2"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="flex items-center gap-1 font-display text-[11px] font-bold text-slate-100">
                            {m.id === 'mountain' ? (
                              <Mountain className="h-3 w-3 text-sky-300" />
                            ) : m.id === 'city' ? (
                              <Building2 className="h-3 w-3 text-cyan-300" />
                            ) : m.id === 'f1' ? (
                              <Flag className="h-3 w-3 text-rose-400" />
                            ) : m.id === 'practice' ? (
                              <Gauge className="h-3 w-3 text-amber-300" />
                            ) : m.id === 'highway' ? (
                              <CarFront className="h-3 w-3 text-orange-300" />
                            ) : m.id === 'crossroads' ? (
                              <GitFork className="h-3 w-3 text-sky-300" />
                            ) : (
                              <Route className="h-3 w-3 text-emerald-300" />
                            )}
                            {m.shortLabel}
                          </span>
                          <span className="font-mono-tabular text-xs font-bold text-amber-300">
                            {rec ? rec.bestSessionScore.toLocaleString() : '—'}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                          <span className="truncate">{rec ? rec.carName : 'Tiada rekod'}</span>
                          <span className="font-mono-tabular text-cyan-300 shrink-0 ml-1">
                            {rec?.bestLapTime !== null && rec?.bestLapTime !== undefined
                              ? formatLapTime(rec.bestLapTime)
                              : '--:--.-'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Ranked Session Records Table */}
              <div className="mt-3">
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-400">
                    Sesi Drift Terbaik (Disimpan Lokal)
                  </span>
                  <span className="font-mono-tabular text-slate-400">
                    Jumlah Kerjaya: {telemetry.career.cumulativeDriftScore.toLocaleString()}
                  </span>
                </div>

                {telemetry.career.sessions.length === 0 ? (
                  <div className="rounded-lg border border-white/10 bg-slate-900/60 px-4 py-5 text-center text-xs text-slate-400">
                    Belum ada sesi drift direkodkan. Mula memandu dan tamatkan satu drift untuk menyimpan rekod kerjaya anda!
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {telemetry.career.sessions.map((entry, idx) => {
                      const dateStr = new Date(entry.timestamp).toLocaleDateString('ms-MY', {
                        day: '2-digit',
                        month: 'short',
                      });
                      return (
                        <div
                          key={entry.id}
                          className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 ${
                            idx === 0
                              ? 'border-amber-400/45 bg-amber-500/10'
                              : 'border-white/10 bg-slate-900/80'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-display text-xs font-black ${
                                idx === 0
                                  ? 'bg-amber-400 text-slate-950'
                                  : idx === 1
                                    ? 'bg-slate-200 text-slate-950'
                                    : idx === 2
                                      ? 'bg-orange-400 text-slate-950'
                                      : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              #{idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-display text-xs font-bold text-slate-100 truncate">
                                  {entry.carName}
                                </span>
                                <span className="text-[10px] text-sky-300 shrink-0">
                                  · {entry.mapName}
                                </span>
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[10px] text-slate-400">
                                <span>
                                  Kombo Terbaik:{' '}
                                  <strong className="font-mono-tabular text-slate-200">
                                    +{entry.bestSingleDrift.toLocaleString()}
                                  </strong>
                                </span>
                                <span>·</span>
                                <span>
                                  Puncak{' '}
                                  <strong className="font-mono-tabular text-emerald-300">
                                    {entry.peakAngleDeg}°
                                  </strong>
                                </span>
                                <span>·</span>
                                <span>
                                  <strong className="font-mono-tabular text-slate-200">
                                    {entry.peakSpeedKmh}
                                  </strong>{' '}
                                  km/j
                                </span>
                                <span>·</span>
                                <span>{dateStr}</span>
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="font-mono-tabular text-sm font-bold text-amber-300">
                              {entry.sessionScore.toLocaleString()}
                            </div>
                            {entry.bestLapTime !== null && (
                              <div className="font-mono-tabular text-[10px] text-cyan-300">
                                Lap {formatLapTime(entry.bestLapTime)}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Atmosphere & Weather Modal Overlay */}
      {!editingLayout && !isReplay && !isPhoto && atmosphereOpen && !settingsOpen && !careerOpen && !albumOpen && (
        <div
          onClick={() => setAtmosphereOpen(false)}
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-1.5 sm:p-4 hud-safe-area"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="modal-card-bounds flex w-[min(560px,100%)] flex-col overflow-hidden rounded-xl border border-sky-400/35 bg-[#0a0d14]/97 text-xs text-slate-200 shadow-2xl"
          >
            <div className="shrink-0 flex items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAtmosphereOpen(false)}
                  className="flex items-center gap-1 rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1 font-display text-xs font-bold text-slate-100 hover:border-sky-400/50 hover:bg-slate-800 cursor-pointer"
                  aria-label="Kembali"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-sky-400" />
                  <span>Kembali</span>
                </button>
                {atmosphere === 'night' ? (
                  <Moon className="h-4 w-4 text-indigo-300" />
                ) : (
                  <Sun className="h-4 w-4 text-pink-300" />
                )}
                <span className="font-display text-sm font-bold text-slate-100">
                  Suasana & Cuaca Touge
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAtmosphereOpen(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                aria-label="Tutup Panel Cuaca"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 touch-scroll-y p-3 pb-4 sm:p-3.5 flex flex-col gap-2.5">
              <div>
                <div className="mb-1 text-[11px] font-semibold text-slate-400">
                  Masa & Suasana Langit
                </div>
                <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-900 p-1">
                  <button
                    type="button"
                    onClick={() => onSelectAtmosphere('night')}
                    className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 font-display text-xs font-bold transition-colors cursor-pointer ${
                      atmosphere === 'night'
                        ? 'bg-indigo-400 text-slate-950'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Moon className="h-3.5 w-3.5" />
                    <span>Malam Tengah Malam</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectAtmosphere('sakura')}
                    className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 font-display text-xs font-bold transition-colors cursor-pointer ${
                      atmosphere === 'sakura'
                        ? 'bg-pink-400 text-slate-950'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Sun className="h-3.5 w-3.5" />
                    <span>Senja Sakura</span>
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-400">
                    Keadaan Cuaca (Cengkaman Tayar & Jarak Penglihatan)
                  </span>
                  <span className="font-mono-tabular text-sky-300">
                    +{Math.round((activeWeather.driftBonusMultiplier - 1) * 100)}% Skor Drift
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {WEATHER_MODES.map((w) => {
                    const active = w.id === weather;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => onSelectWeather(w.id)}
                        className={`flex flex-col items-start gap-0.5 rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-sky-400 bg-sky-400/20 text-white'
                            : 'border-white/10 bg-slate-900/90 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-display text-xs font-bold">
                          {w.id === 'clear' ? (
                            <Sun className="h-3.5 w-3.5 text-amber-300" />
                          ) : w.id === 'rain' ? (
                            <CloudRain className="h-3.5 w-3.5 text-sky-300" />
                          ) : w.id === 'fog' ? (
                            <CloudFog className="h-3.5 w-3.5 text-slate-300" />
                          ) : (
                            <Snowflake className="h-3.5 w-3.5 text-cyan-200" />
                          )}
                          <span>{w.shortLabel}</span>
                        </div>
                        <div className="font-mono-tabular text-[10px] text-slate-400">
                          Grip {Math.round(w.gripMultiplier * 100)}% · ~{w.visibilityMeters}m
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-slate-900/80 px-3 py-1.5 text-[11px] text-slate-300">
                <span>{activeWeather.description}</span>
                <span className="flex items-center gap-1 font-mono-tabular text-amber-300 shrink-0">
                  <Eye className="h-3.5 w-3.5" />
                  {activeWeather.visibilityMeters}m
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal Overlay with Back Button */}
      {!editingLayout && !isReplay && !isPhoto && settingsOpen && !albumOpen && (
        <div
          onClick={onToggleSettings}
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-1.5 sm:p-4 hud-safe-area"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="modal-card-bounds flex w-[min(700px,100%)] flex-col overflow-hidden rounded-xl border border-white/15 bg-[#0a0d14]/97 text-xs text-slate-200 shadow-2xl"
          >
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3 py-2 sm:px-3.5 sm:py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={onToggleSettings}
                  className="flex items-center gap-1 rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1 font-display text-xs font-bold text-slate-100 hover:border-amber-400/50 hover:bg-slate-800 cursor-pointer shrink-0"
                  aria-label="Kembali"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-amber-400" />
                  <span>Kembali</span>
                </button>
                <span className="font-display text-xs sm:text-sm font-bold text-slate-100 truncate">
                  Tetapan Stereng, Tombol Skrin, Grafik & FPS
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono-tabular text-[11px] text-slate-400">
                  Semasa:{' '}
                  <strong className="text-emerald-400">{telemetry.fps} FPS</strong>
                </span>
                <button
                  type="button"
                    onClick={() => {
                    onUpdateSettings({
                      steerSensitivityLeft: 1.0,
                      steerSensitivityRight: 1.0,
                      clutchSensitivity: 1.0,
                      clutchShape: 'slider',
                      clutchMode: 'spring',
                      graphicsQuality: 'medium',
                      autoGraphics: true,
                      fpsLimit: 120,
                      tireSmokeEnabled: true,
                      tireSmokeIntensity: 1.0,
                    });
                    onUpdateTouchLayout(structuredClone(TOUCH_LAYOUT_PRESETS.classic));
                  }}
                  className="rounded-md border border-white/10 bg-slate-900 px-2 py-1 text-[10px] sm:text-[11px] font-medium text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                >
                  Set Semula Semua
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 touch-scroll-y p-2.5 sm:p-4 pb-4">
              <div className="grid grid-cols-1 gap-3.5 sm:gap-4 sm:grid-cols-2">
                  {/* Column 1: Steering & Clutch Sensitivity + Touch Layout Customizer */}
                  <div className="flex min-w-0 flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-200">
                        Sensitiviti Stereng Kiri & Kanan
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const nextLink = !linkSteering;
                          setLinkSteering(nextLink);
                          if (nextLink) {
                            onUpdateSettings({
                              ...settings,
                              steerSensitivityRight: settings.steerSensitivityLeft,
                            });
                          }
                        }}
                        className={`rounded-md px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                          linkSteering
                            ? 'bg-amber-400 text-slate-950'
                            : 'border border-white/15 bg-slate-900 text-slate-300'
                        }`}
                      >
                        {linkSteering ? 'Segerak: Ya' : 'Segerak: Bebas'}
                      </button>
                    </div>

                    <label className="flex flex-col gap-1">
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>Sensitiviti Kiri (A / ◀)</span>
                        <span className="font-mono-tabular text-slate-100">
                          {settings.steerSensitivityLeft.toFixed(2)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.5}
                        max={2.5}
                        step={0.05}
                        value={settings.steerSensitivityLeft}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          onUpdateSettings({
                            ...settings,
                            steerSensitivityLeft: val,
                            steerSensitivityRight: linkSteering
                              ? val
                              : settings.steerSensitivityRight,
                          });
                        }}
                        className="h-1.5 w-full cursor-pointer accent-amber-400"
                      />
                    </label>

                    <label className="flex flex-col gap-1">
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>Sensitiviti Kanan (D / ▶)</span>
                        <span className="font-mono-tabular text-slate-100">
                          {settings.steerSensitivityRight.toFixed(2)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.5}
                        max={2.5}
                        step={0.05}
                        value={settings.steerSensitivityRight}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          onUpdateSettings({
                            ...settings,
                            steerSensitivityRight: val,
                            steerSensitivityLeft: linkSteering
                              ? val
                              : settings.steerSensitivityLeft,
                          });
                        }}
                        className="h-1.5 w-full cursor-pointer accent-amber-400"
                      />
                    </label>

                    {/* Clutch Sensitivity, Shape & Mode */}
                    <div className="border-t border-white/10 pt-2.5 flex flex-col gap-2">
                      <label className="flex flex-col gap-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="font-semibold text-cyan-200">
                            Sensitiviti Klac (Q / Gelangsar)
                          </span>
                          <span className="font-mono-tabular text-slate-100">
                            {settings.clutchSensitivity.toFixed(2)}x ·{' '}
                            {settings.clutchSensitivity < 0.8
                              ? 'Lembut'
                              : settings.clutchSensitivity > 1.3
                                ? 'Agresif'
                                : 'Seimbang'}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.4}
                          max={2.0}
                          step={0.05}
                          value={settings.clutchSensitivity}
                          onChange={(e) =>
                            onUpdateSettings({
                              ...settings,
                              clutchSensitivity: parseFloat(e.target.value),
                            })
                          }
                          className="h-1.5 w-full cursor-pointer accent-cyan-400"
                        />
                        <span className="text-[10px] text-slate-400">
                          Rendah = lebih pemaaf ketika lepas pelan² · Tinggi = cepat lompat/respon lumba.
                        </span>
                      </label>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <div className="mb-1 text-[10px] font-semibold text-slate-400">
                            Bentuk Klac
                          </div>
                          <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-900 p-0.5">
                            {(
                              [
                                { id: 'slider', label: 'Gelangsar' },
                                { id: 'pedal', label: 'Pedal' },
                                { id: 'compact', label: 'Padat' },
                              ] as Array<{ id: ClutchShapeId; label: string }>
                            ).map((shape) => (
                              <button
                                key={shape.id}
                                type="button"
                                onClick={() =>
                                  onUpdateSettings({ ...settings, clutchShape: shape.id })
                                }
                                className={`rounded-md py-1 text-[10px] font-bold transition-colors cursor-pointer ${
                                  settings.clutchShape === shape.id
                                    ? 'bg-cyan-400 text-slate-950'
                                    : 'text-slate-300 hover:bg-slate-800'
                                }`}
                              >
                                {shape.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <div className="mb-1 text-[10px] font-semibold text-slate-400">
                            Mod Kawalan Klac
                          </div>
                          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-900 p-0.5">
                            {(
                              [
                                { id: 'spring', label: 'Auto Turun' },
                                { id: 'sticky', label: 'Hold (Kekal)' },
                              ] as Array<{ id: ClutchMode; label: string }>
                            ).map((mode) => (
                              <button
                                key={mode.id}
                                type="button"
                                onClick={() =>
                                  onUpdateSettings({ ...settings, clutchMode: mode.id })
                                }
                                className={`rounded-md py-1 text-[10px] font-bold transition-colors cursor-pointer ${
                                  settings.clutchMode === mode.id
                                    ? 'bg-emerald-400 text-slate-950'
                                    : 'text-slate-300 hover:bg-slate-800'
                                }`}
                              >
                                {mode.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Touch Button Layout Controls */}
                    <div className="border-t border-white/10 pt-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-200">
                          Susun Atur Tombol Skrin
                        </span>
                        <button
                          type="button"
                          onClick={onToggleTouch}
                          className={`rounded-md px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                            showTouchControls
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                              : 'border border-white/15 bg-slate-900 text-slate-400'
                          }`}
                        >
                          {showTouchControls ? 'Tombol: Aktif' : 'Tombol: Tutup'}
                        </button>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={onEnterLayoutEditor}
                          className="flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                        >
                          <Move className="h-3.5 w-3.5" />
                          <span>Susun Tombol di Skrin</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateTouchLayout(
                              structuredClone(TOUCH_LAYOUT_PRESETS.classic),
                            )
                          }
                          className="rounded-lg border border-white/10 bg-slate-900 px-2.5 py-1.5 text-[11px] text-slate-300 hover:bg-slate-800 cursor-pointer"
                        >
                          Klasik
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateTouchLayout(
                              structuredClone(TOUCH_LAYOUT_PRESETS.lefthanded),
                            )
                          }
                          className="rounded-lg border border-white/10 bg-slate-900 px-2.5 py-1.5 text-[11px] text-slate-300 hover:bg-slate-800 cursor-pointer"
                        >
                          Kidal
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onToggleSettings();
                            setClutchTutorialOpen(true);
                          }}
                          className="flex items-center gap-1 rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-2.5 py-1.5 text-[11px] font-bold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                        >
                          <BookOpen className="h-3.5 w-3.5 text-cyan-300" />
                          <span>Panduan Klac</span>
                        </button>
                      </div>

                      <div className="mt-2.5 flex flex-col gap-2 rounded-lg border border-white/10 bg-slate-900/70 px-2.5 py-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-slate-300">
                            Tembus Pandang Tombol
                          </span>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="range"
                              min={0.15}
                              max={1}
                              step={0.05}
                              value={
                                settingsOpacityTarget === 'all'
                                  ? touchLayout.steering.opacity ?? 1
                                  : touchLayout[settingsOpacityTarget].opacity ?? 1
                              }
                              onChange={(e) => {
                                const nextOpacity = parseFloat(e.target.value);
                                if (settingsOpacityTarget === 'all') {
                                  const updated = { ...touchLayout };
                                  (Object.keys(updated) as TouchButtonId[]).forEach((key) => {
                                    updated[key] = { ...updated[key], opacity: nextOpacity };
                                  });
                                  onUpdateTouchLayout(updated);
                                } else {
                                  onUpdateTouchLayout({
                                    ...touchLayout,
                                    [settingsOpacityTarget]: {
                                      ...touchLayout[settingsOpacityTarget],
                                      opacity: nextOpacity,
                                    },
                                  });
                                }
                              }}
                              className="h-1.5 w-20 sm:w-24 cursor-pointer accent-cyan-400"
                            />
                            <span className="font-mono-tabular w-9 text-right text-[11px] font-bold text-cyan-200">
                              {Math.round(
                                (settingsOpacityTarget === 'all'
                                  ? touchLayout.steering.opacity ?? 1
                                  : touchLayout[settingsOpacityTarget].opacity ?? 1) * 100,
                              )}
                              %
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSettingsOpacityTarget('all')}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold cursor-pointer ${
                              settingsOpacityTarget === 'all'
                                ? 'bg-cyan-400 text-slate-950'
                                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                            }`}
                          >
                            Semua
                          </button>
                          {(Object.keys(TOUCH_BUTTON_META) as TouchButtonId[]).map((btnId) => (
                            <button
                              key={btnId}
                              type="button"
                              onClick={() => setSettingsOpacityTarget(btnId)}
                              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold cursor-pointer ${
                                settingsOpacityTarget === btnId
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                              }`}
                            >
                              {TOUCH_BUTTON_META[btnId].label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Column 2: Graphics Quality, FPS Limit & Fullscreen Landscape */}
                  <div className="flex min-w-0 flex-col gap-3">
                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-200">Kualiti Grafik</span>
                        <span className="text-[11px] text-slate-400">
                          {settings.autoGraphics ? (
                            <span className="font-medium text-emerald-300">
                              Auto:{' '}
                              {telemetry.effectiveQuality === 'low'
                                ? 'Rendah'
                                : telemetry.effectiveQuality === 'high'
                                  ? 'Tinggi'
                                  : 'Sederhana'}{' '}
                              · {telemetry.effectiveRenderScale ?? 100}% Res
                            </span>
                          ) : settings.graphicsQuality === 'low' ? (
                            'Tiada bayang · Resolusi ringan'
                          ) : settings.graphicsQuality === 'medium' ? (
                            'Bayang seimbang · Lancar'
                          ) : (
                            'Bayang 2048p · Penuh'
                          )}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-900 p-1">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSettings({ ...settings, autoGraphics: true })
                          }
                          className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                            settings.autoGraphics
                              ? 'bg-emerald-400 font-bold text-slate-950'
                              : 'text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          Auto
                        </button>
                        {(
                          [
                            { id: 'low', label: 'Rendah' },
                            { id: 'medium', label: 'Sederhana' },
                            { id: 'high', label: 'Tinggi' },
                          ] as Array<{ id: GraphicsQuality; label: string }>
                        ).map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() =>
                              onUpdateSettings({
                                ...settings,
                                autoGraphics: false,
                                graphicsQuality: g.id,
                              })
                            }
                            className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                              !settings.autoGraphics && settings.graphicsQuality === g.id
                                ? 'bg-slate-100 font-semibold text-slate-950'
                                : 'text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            {g.label}
                          </button>
                        ))}
                      </div>
                      {settings.autoGraphics && (
                        <p className="mt-1 text-[10px] text-slate-400">
                          Grafik turun &amp; naik automatik ikut prestasi telefon agar kekal lancar tanpa lag.
                        </p>
                      )}
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-200">Had FPS</span>
                        <span className="text-[11px] text-slate-400">
                          Tetap 120 FPS · Grafik auto laras
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-900 p-1">
                        {(
                          [
                            { val: 30, label: '30' },
                            { val: 60, label: '60' },
                            { val: 120, label: '120' },
                            { val: 0, label: 'Maks' },
                          ] as Array<{ val: FpsLimit; label: string }>
                        ).map((f) => (
                          <button
                            key={f.val}
                            type="button"
                            onClick={() =>
                              onUpdateSettings({ ...settings, fpsLimit: f.val })
                            }
                            className={`rounded-md py-1.5 font-mono-tabular text-xs font-medium transition-colors cursor-pointer ${
                              settings.fpsLimit === f.val
                                ? 'bg-amber-400 font-semibold text-slate-950'
                                : 'text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 rounded-lg border border-white/10 bg-slate-900/75 px-2.5 py-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Wind className="h-3.5 w-3.5 text-sky-300" />
                          <span className="font-semibold text-slate-200">Asap Tayar Drift</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const nextEnabled = !settings.tireSmokeEnabled;
                            onUpdateSettings({
                              ...settings,
                              tireSmokeEnabled: nextEnabled,
                              tireSmokeIntensity:
                                nextEnabled && settings.tireSmokeIntensity <= 0
                                  ? 1.0
                                  : settings.tireSmokeIntensity,
                            });
                          }}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                            settings.tireSmokeEnabled && settings.tireSmokeIntensity > 0
                              ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50'
                              : 'border border-white/15 bg-slate-900 text-slate-400'
                          }`}
                        >
                          {settings.tireSmokeEnabled && settings.tireSmokeIntensity > 0
                            ? 'ON · Aktif'
                            : 'OFF · Mati'}
                        </button>
                      </div>

                      {(() => {
                        const effectiveIntensity = settings.tireSmokeEnabled
                          ? settings.tireSmokeIntensity
                          : 0;
                        const pct = Math.round(effectiveIntensity * 100);
                        const tierLabel =
                          pct <= 0
                            ? 'Mati'
                            : pct <= 35
                              ? 'Ringan (Jimat GPU)'
                              : pct <= 70
                                ? 'Seimbang'
                                : 'Penuh';
                        return (
                          <label className="flex flex-col gap-1">
                            <div className="flex justify-between text-[11px] text-slate-400">
                              <span>Keamatan Zarah Asap</span>
                              <span className="font-mono-tabular text-slate-100">
                                {pct}% · {tierLabel}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={1}
                              step={0.05}
                              value={effectiveIntensity}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value);
                                onUpdateSettings({
                                  ...settings,
                                  tireSmokeEnabled: val > 0,
                                  tireSmokeIntensity: val,
                                });
                              }}
                              className="h-1.5 w-full cursor-pointer accent-sky-400"
                            />
                            <span className="text-[10px] text-slate-400">
                              Laraskan ketumpatan asap mengikut keupayaan peranti anda.
                            </span>
                          </label>
                        );
                      })()}
                    </div>

                    <div className="border-t border-white/10 pt-2.5 flex flex-col gap-2">
                      <div>
                        <div className="mb-1.5 flex items-center justify-between">
                          <span className="font-semibold text-slate-200">
                            Suasana & Cuaca
                          </span>
                          <span className="font-mono-tabular text-[11px] text-sky-300">
                            Grip {Math.round(activeWeather.gripMultiplier * 100)}% · ~{activeWeather.visibilityMeters}m
                          </span>
                        </div>
                        <div className="mb-1.5 grid grid-cols-2 gap-1 rounded-lg bg-slate-900 p-1">
                          <button
                            type="button"
                            onClick={() => onSelectAtmosphere('night')}
                            className={`flex items-center justify-center gap-1 rounded-md py-1 text-[11px] font-semibold cursor-pointer ${
                              atmosphere === 'night'
                                ? 'bg-indigo-400 text-slate-950'
                                : 'text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            <Moon className="h-3 w-3" />
                            <span>Malam</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectAtmosphere('sakura')}
                            className={`flex items-center justify-center gap-1 rounded-md py-1 text-[11px] font-semibold cursor-pointer ${
                              atmosphere === 'sakura'
                                ? 'bg-pink-400 text-slate-950'
                                : 'text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            <Sun className="h-3 w-3" />
                            <span>Sakura</span>
                          </button>
                        </div>
                        <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-900 p-1">
                          {WEATHER_MODES.map((w) => (
                            <button
                              key={w.id}
                              type="button"
                              onClick={() => onSelectWeather(w.id)}
                              className={`rounded-md py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                                weather === w.id
                                  ? 'bg-sky-400 text-slate-950'
                                  : 'text-slate-300 hover:bg-slate-800'
                              }`}
                            >
                              {w.shortLabel}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-slate-900/70 px-2.5 py-1.5 text-[11px] text-slate-300">
                        <span>Storan Galeri (Album zer0 Tokyo)</span>
                        <button
                          type="button"
                          onClick={onRequestStoragePermission}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                            storagePermission === 'granted'
                              ? 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                          }`}
                        >
                          {storagePermission === 'granted'
                            ? 'Dibenarkan ✓'
                            : 'Benarkan Storan'}
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-slate-900/70 px-2.5 py-1.5 text-[11px] text-slate-300">
                        <span>Paparan Skrin Penuh & Landskap</span>
                        <div className="flex items-center gap-1.5">
                          {canFullscreen && (
                            <button
                              type="button"
                              onClick={onToggleFullscreen}
                              className="flex items-center gap-1 rounded-md border border-sky-400/50 bg-sky-500/15 px-2.5 py-1 text-[11px] font-bold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                            >
                              {isFullscreen ? (
                                <Minimize2 className="h-3 w-3" />
                              ) : (
                                <Maximize2 className="h-3 w-3" />
                              )}
                              <span>{isFullscreen ? 'Keluar Skrin Penuh' : 'Skrin Penuh'}</span>
                            </button>
                          )}
                          <PWAInstallButton />
                        </div>
                      </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Clutch Manual Tutorial Modal Overlay */}
      {!editingLayout && !isReplay && !isPhoto && clutchTutorialOpen && (
        <div
          onClick={() => setClutchTutorialOpen(false)}
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-1.5 sm:p-4 hud-safe-area"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="modal-card-bounds flex w-[min(720px,100%)] flex-col overflow-hidden rounded-xl border border-cyan-400/45 bg-[#080d16]/98 text-xs text-slate-200 shadow-2xl"
          >
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <BookOpen className="h-4 w-4 text-cyan-300 shrink-0" />
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-bold text-slate-100 truncate">
                    Panduan Simulator Pemanduan (Manual &amp; Automatik)
                  </h2>
                  <p className="text-[11px] text-slate-400 truncate">
                    AE86 / RX-7 / Supra / 180SX (Manual) · Silvia S15 / Skyline GT-R (Automatik)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setClutchTutorialOpen(false)}
                className="flex items-center gap-1 rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 font-display text-xs font-bold text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>Tutup</span>
              </button>
            </div>

            <div className="min-h-0 flex-1 touch-scroll-y p-3 pb-4 sm:p-4 space-y-3">
              {/* Live Interactive Status Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-cyan-400/35 bg-cyan-950/30 px-3 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold text-cyan-200">
                    Transmisi Kereta Aktif:
                  </span>
                  <span className="rounded border border-cyan-400/40 bg-slate-900 px-2 py-0.5 font-display text-[10px] font-black text-cyan-200">
                    {activeSpec.transmission === 'manual' ? 'MANUAL (KLAC + 6-GEAR)' : 'AUTOMATIK (P/R/N/D)'}
                  </span>
                  {activeSpec.transmission === 'manual' && (
                    <span className="rounded border border-cyan-400/40 bg-slate-900 px-2 py-0.5 font-mono-tabular text-[10px] font-bold text-cyan-200">
                      KLAC: {Math.round(Math.max(clutchSliderLevel, telemetry.clutchPressure) * 100)}%
                    </span>
                  )}
                  <span
                    className={`rounded px-2 py-0.5 font-display text-[10px] font-black ${
                      telemetry.engineRunning
                        ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/50'
                        : 'bg-red-500/25 text-red-200 border border-red-400/50'
                    }`}
                  >
                    ENJIN: {telemetry.engineRunning ? 'HIDUP ✓' : 'MATI'}
                  </span>
                </div>
                {activeSpec.transmission === 'manual' && (
                  <span className="text-[10px] text-slate-300">
                    Sensitiviti Klac:{' '}
                    <strong className="text-cyan-300">{settings.clutchSensitivity.toFixed(2)}x</strong>
                  </span>
                )}
              </div>

              {/* 4 Tutorial Steps matching realistic Forza mechanics */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="rounded-lg border border-amber-400/35 bg-slate-900/80 p-3">
                  <div className="flex items-center gap-2 font-display text-xs font-bold text-amber-300">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[11px] font-black text-slate-950">
                      1
                    </span>
                    <span>Hidupkan Enjin (Manual vs Automatik)</span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                    • <strong className="text-cyan-300">Manual &amp; Automatik:</strong> Terus tekan{' '}
                    <strong className="text-amber-300">KUNCI (E)</strong> untuk hidupkan enjin
                    tanpa perlu tekan klac atau gas.<br />
                    • <strong className="text-emerald-300">Gelangsar Gas &amp; Klac:</strong> Leret ke atas
                    untuk kawal tahap <strong className="text-white">0%–100%</strong>, dan dilepaskan akan kembali ke <strong className="text-white">0%</strong>.
                  </p>
                </div>

                <div className="rounded-lg border border-emerald-400/40 bg-slate-900/80 p-3">
                  <div className="flex items-center gap-2 font-display text-xs font-bold text-emerald-300">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400 text-[11px] font-black text-slate-950">
                      2
                    </span>
                    <span>Tukar Gear &amp; Peraturan Gearbox</span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                    • <strong className="text-cyan-300">Manual (R/N/1-6):</strong> Klac{' '}
                    <strong className="text-white">WAJIB ditekan</strong> sebelum masuk apa² gear (termasuk{' '}
                    <strong className="text-white">R untuk undur</strong>).<br />
                    • <strong className="text-red-300">Langkau naik</strong> dari gear kecil ke gear besar ={' '}
                    <strong className="text-red-300">Gearbox rosak!</strong>{' '}
                    <strong className="text-emerald-300">Turun gear</strong> dari besar ke kecil selamat, tetapi{' '}
                    <strong className="text-amber-200">perlahankan kereta dahulu</strong>.
                  </p>
                </div>

                <div className="rounded-lg border border-red-400/40 bg-slate-900/80 p-3">
                  <div className="flex items-center gap-2 font-display text-xs font-bold text-red-300">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-400 text-[11px] font-black text-slate-950">
                      3
                    </span>
                    <span>Jalan, Lompat &amp; Berhenti</span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                    • <strong className="text-emerald-300">Jalan:</strong> Tekan Klac + masuk gear, lalu tekan{' '}
                    <strong className="text-emerald-300">Gas</strong> sambil lepas klac pelan². Lepas mengejut + Gas ={' '}
                    <strong className="text-amber-300">melompat ke hadapan</strong>; lepas mengejut tanpa Gas ={' '}
                    <strong className="text-red-300">kunci mati!</strong><br />
                    • <strong className="text-cyan-300">Berhenti:</strong> Laju = Brek → Klac → Brek. Perlahan = Klac → Brek. Hanya brek saja = <strong className="text-red-300">kunci mati</strong>!
                  </p>
                </div>

                <div className="rounded-lg border border-cyan-400/40 bg-slate-900/80 p-3">
                  <div className="flex items-center gap-2 font-display text-xs font-bold text-cyan-300">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-400 text-[11px] font-black text-slate-950">
                      4
                    </span>
                    <span>Kesihatan Komponen, Minyak &amp; Kamera</span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                    Pantau <strong className="text-white">Enjin, Gearbox, Klac, Tayar, Brek &amp; Minyak</strong> di
                    dashboard. Tekan <strong className="text-emerald-300">Baiki &amp; Minyak (F)</strong> jika
                    haus/habis. Tekan <strong className="text-amber-300">C</strong> untuk view{' '}
                    <strong className="text-white">Kokpit &amp; Dash</strong>!
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-slate-900/70 px-3 py-2 text-[11px] text-slate-300">
                <span>
                  Papan kekunci: <strong className="text-cyan-300">1-6 / Z / X / N / B</strong> (Gear),{' '}
                  <strong className="text-amber-300">E</strong> (Kunci), <strong className="text-emerald-300">F</strong> (Baiki).
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setClutchTutorialOpen(false);
                      onToggleSettings();
                    }}
                    className="flex items-center gap-1 rounded-lg border border-cyan-400/55 bg-cyan-500/15 px-3 py-1.5 font-display text-xs font-bold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>Tetapan Sensitiviti Klac</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setClutchTutorialOpen(false);
                      onEnterLayoutEditor();
                    }}
                    className="flex items-center gap-1 rounded-lg border border-amber-400/60 bg-amber-500/20 px-3 py-1.5 font-display text-xs font-bold text-amber-200 hover:bg-amber-500/30 cursor-pointer"
                  >
                    <Move className="h-3.5 w-3.5" />
                    <span>Susun &amp; Ubah Bentuk</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setClutchTutorialOpen(false)}
                    className="rounded-lg bg-cyan-400 px-3.5 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-cyan-300 cursor-pointer"
                  >
                    Faham, Teruskan!
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Garaj Skin Modal Overlay (Car Skins + Player Skins) */}
      {!editingLayout && !isReplay && !isPhoto && skinOpen && !settingsOpen && !careerOpen && !atmosphereOpen && !dailyOpen && !albumOpen && (
        <div
          onClick={() => setSkinOpen(false)}
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-1.5 sm:p-4 hud-safe-area"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="modal-card-bounds flex w-[min(780px,100%)] flex-col overflow-hidden rounded-xl border border-sky-400/40 bg-[#0a0d14]/97 text-xs text-slate-200 shadow-2xl"
          >
            {/* Header with Back Button */}
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setSkinOpen(false)}
                  className="flex items-center gap-1 rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1 font-display text-xs font-bold text-slate-100 hover:border-sky-400/50 hover:bg-slate-800 cursor-pointer shrink-0"
                  aria-label="Kembali"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-sky-400" />
                  <span>Kembali</span>
                </button>
                <Palette className="h-4 w-4 text-sky-400 shrink-0" />
                <span className="font-display text-sm font-bold text-slate-100 truncate">
                  Garaj Skin · Kereta & Pemain
                </span>
              </div>

              <button
                type="button"
                onClick={() => setSkinOpen(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                aria-label="Tutup Garaj Skin"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Active Setup Summary Strip */}
            <div className="shrink-0 grid grid-cols-1 gap-1.5 border-b border-white/10 bg-slate-950/75 px-3.5 py-2 sm:grid-cols-3">
              <div className="rounded-lg border border-white/10 bg-slate-900/70 px-2.5 py-1.5">
                <div className="text-[10px] text-slate-400">Model Kereta</div>
                <div className="font-display text-xs font-bold text-slate-100 truncate">
                  {activeSpec.name}
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-slate-900/70 px-2.5 py-1.5">
                <div className="text-[10px] text-slate-400">Skin Kereta Aktif</div>
                <div className="font-display text-xs font-bold text-sky-300 truncate">
                  {activeLiverySpec ? `${activeLiverySpec.name} (Harian)` : activeCarSkin.name}
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-slate-900/70 px-2.5 py-1.5">
                <div className="text-[10px] text-slate-400">Skin Pemain Aktif</div>
                <div className="font-display text-xs font-bold text-amber-300 truncate">
                  {activePlayerSkin.name}
                </div>
              </div>
            </div>

            {/* Sub-Tabs */}
            <div className="shrink-0 touch-scroll-x no-scrollbar flex items-center gap-1.5 border-b border-white/10 bg-slate-950/50 px-3.5 py-2">
              <button
                type="button"
                onClick={() => setSkinTab('car')}
                className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg px-3 py-1.5 font-display text-xs font-bold cursor-pointer ${
                  skinTab === 'car'
                    ? 'bg-sky-400 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <CarFront className="h-3.5 w-3.5" />
                <span>Skin Kereta ({CAR_SKINS.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setSkinTab('player')}
                className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg px-3 py-1.5 font-display text-xs font-bold cursor-pointer ${
                  skinTab === 'player'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <User className="h-3.5 w-3.5" />
                <span>Skin Pemain ({PLAYER_SKINS.length})</span>
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="min-h-0 flex-1 touch-scroll-y p-3 pb-4 sm:p-4">
              {skinTab === 'car' && (
                <div className="flex flex-col gap-3">
                  {/* Quick Car Model Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2">
                    <span className="text-[11px] font-semibold text-slate-300">
                      Pilih Model Kereta:
                    </span>
                    <div className="flex flex-wrap items-center gap-1">
                      {JAPANESE_CARS.map((car) => {
                        const active = car.id === selectedCar;
                        return (
                          <button
                            key={car.id}
                            type="button"
                            onClick={() => onSelectCar(car.id)}
                            className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-display text-xs font-bold transition-colors cursor-pointer ${
                              active
                                ? 'bg-slate-100 text-slate-950'
                                : 'border border-white/10 bg-slate-950/70 text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            <span>{car.shortLabel}</span>
                            {car.hasClutch && (
                              <span
                                className={`rounded px-1 text-[9px] font-black ${
                                  active ? 'bg-cyan-600 text-white' : 'bg-cyan-500/20 text-cyan-300'
                                }`}
                              >
                                KLAC
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Free Car Skins Grid */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {CAR_SKINS.map((skin) => {
                      const isOem = skin.id === 'default';
                      const primaryHex = isOem
                        ? `#${activeSpec.primaryColor.toString(16).padStart(6, '0')}`
                        : `#${skin.primaryColor.toString(16).padStart(6, '0')}`;
                      const secondaryHex = isOem
                        ? `#${activeSpec.secondaryColor.toString(16).padStart(6, '0')}`
                        : `#${skin.secondaryColor.toString(16).padStart(6, '0')}`;
                      const rimHex = isOem
                        ? `#${activeSpec.rimColor.toString(16).padStart(6, '0')}`
                        : `#${skin.rimColor.toString(16).padStart(6, '0')}`;
                      const stripeHex =
                        skin.stripeColor !== undefined
                          ? `#${skin.stripeColor.toString(16).padStart(6, '0')}`
                          : null;
                      const equipped =
                        !activeLiverySpec && telemetry.carSkinId === skin.id;

                      return (
                        <button
                          key={skin.id}
                          type="button"
                          onClick={() => onSelectCarSkin(skin.id)}
                          className={`flex flex-col justify-between gap-2 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                            equipped
                              ? 'border-sky-400 bg-sky-500/15'
                              : 'border-white/12 bg-slate-900/80 hover:border-white/30 hover:bg-slate-800'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="flex h-7 w-7 shrink-0 overflow-hidden rounded-md border border-white/25">
                                <span
                                  className="h-full w-2/5"
                                  style={{ backgroundColor: primaryHex }}
                                />
                                <span
                                  className="h-full w-1/5"
                                  style={{ backgroundColor: stripeHex ?? secondaryHex }}
                                />
                                <span
                                  className="h-full w-2/5"
                                  style={{ backgroundColor: rimHex }}
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="font-display text-xs font-bold text-slate-100 truncate">
                                  {skin.name}
                                </div>
                                <div className="text-[10px] text-sky-300">{skin.jpName}</div>
                              </div>
                            </div>
                            {equipped && (
                              <span className="rounded bg-sky-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 shrink-0">
                                Dipakai
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400">{skin.description}</p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Unlocked Daily Challenge Bonus Liveries */}
                  {telemetry.dailyChallenge.unlockedLiveries.length > 0 && (
                    <div className="flex flex-col gap-2 pt-1">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Livery Bonus Cabaran Harian (Terbuka)</span>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {CUSTOM_LIVERIES.filter((l) =>
                          telemetry.dailyChallenge.unlockedLiveries.includes(l.id),
                        ).map((liv) => {
                          const equipped = telemetry.dailyChallenge.equippedLivery === liv.id;
                          const primaryHex = `#${liv.primaryColor.toString(16).padStart(6, '0')}`;
                          const secondaryHex = `#${liv.secondaryColor.toString(16).padStart(6, '0')}`;
                          const rimHex = `#${liv.rimColor.toString(16).padStart(6, '0')}`;
                          return (
                            <button
                              key={liv.id}
                              type="button"
                              onClick={() => onEquipLivery(liv.id)}
                              className={`flex flex-col justify-between gap-2 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                                equipped
                                  ? 'border-amber-400 bg-amber-500/15'
                                  : 'border-white/12 bg-slate-900/80 hover:bg-slate-800'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <div className="flex h-7 w-7 shrink-0 overflow-hidden rounded-md border border-white/25">
                                    <span className="h-full w-1/3" style={{ backgroundColor: primaryHex }} />
                                    <span className="h-full w-1/3" style={{ backgroundColor: secondaryHex }} />
                                    <span className="h-full w-1/3" style={{ backgroundColor: rimHex }} />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-display text-xs font-bold text-slate-100 truncate">
                                      {liv.name}
                                    </div>
                                    <div className="text-[10px] text-amber-300">{liv.jpName}</div>
                                  </div>
                                </div>
                                {equipped && (
                                  <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 shrink-0">
                                    Dipakai
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-400">{liv.description}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {skinTab === 'player' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {PLAYER_SKINS.map((skin) => {
                    const equipped = telemetry.playerSkinId === skin.id;
                    const hairCss = `#${skin.hairHex.toString(16).padStart(6, '0')}`;
                    const styleLabel =
                      skin.style === 'hoodie'
                        ? 'Hoodie'
                        : skin.style === 'tee'
                          ? 'T-Shirt'
                          : skin.style === 'jacket'
                            ? 'Jaket'
                            : 'Sut Lumba';
                    return (
                      <button
                        key={skin.id}
                        type="button"
                        onClick={() => onSelectPlayerSkin(skin.id)}
                        className={`flex flex-col justify-between gap-2 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                          equipped
                            ? 'border-amber-400 bg-amber-500/15'
                            : 'border-white/12 bg-slate-900/80 hover:border-white/30 hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {/* Mini Character Palette Badge (Hair / Top / Pants) */}
                            <div className="flex h-9 w-7 shrink-0 flex-col overflow-hidden rounded-md border border-white/25">
                              <span
                                className="h-[24%] w-full"
                                style={{ backgroundColor: hairCss }}
                              />
                              <span
                                className="h-[44%] w-full border-y border-black/25"
                                style={{
                                  background: `linear-gradient(90deg, ${skin.hoodieMainCss} 68%, ${skin.accentCss} 68%)`,
                                }}
                              />
                              <span
                                className="h-[32%] w-full"
                                style={{ backgroundColor: skin.pantsMidCss }}
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="font-display text-xs font-bold text-slate-100 truncate">
                                {skin.name}
                              </div>
                              <div className="flex items-center gap-1.5 text-[10px]">
                                <span className="text-amber-300">{skin.jpName}</span>
                                <span className="rounded bg-white/10 px-1.5 py-[1px] text-slate-300">
                                  {styleLabel}
                                </span>
                              </div>
                            </div>
                          </div>
                          {equipped && (
                            <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 shrink-0">
                              Dipakai
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400">{skin.description}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Daily Challenge & Unlockable Rewards Modal Overlay */}
      {!editingLayout && !isReplay && !isPhoto && dailyOpen && !settingsOpen && !careerOpen && !atmosphereOpen && !skinOpen && !albumOpen && (() => {
        const dc = telemetry.dailyChallenge;
        const ch = dc.challenge;
        const pct = Math.min(100, Math.round((dc.progress / Math.max(1, ch.target)) * 100));
        const rewardInfo = getRewardLabel(ch.reward);
        const reqMapSpec = ch.requiredMap
          ? TRACK_MAPS.find((m) => m.id === ch.requiredMap)
          : null;
        const reqCarSpec = ch.requiredCar
          ? JAPANESE_CARS.find((c) => c.id === ch.requiredCar)
          : null;
        const reqWeatherSpec = ch.requiredWeather
          ? WEATHER_SPECS[ch.requiredWeather]
          : null;
        const mapMatches = !ch.requiredMap || selectedMap === ch.requiredMap;
        const carMatches = !ch.requiredCar || selectedCar === ch.requiredCar;
        const weatherMatches = !ch.requiredWeather || weather === ch.requiredWeather;
        const modeMatches = ch.metric !== 'race_wins' || gameMode === 'race';
        const allSetupMatches = mapMatches && carMatches && weatherMatches && modeMatches;
        const rewardUnlocked =
          ch.reward.type === 'livery'
            ? dc.unlockedLiveries.includes(ch.reward.liveryId)
            : dc.unlockedTitles.includes(ch.reward.titleId);

        return (
          <div
            onClick={() => setDailyOpen(false)}
            className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-1.5 sm:p-4 hud-safe-area"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="modal-card-bounds flex w-[min(760px,100%)] flex-col overflow-hidden rounded-xl border border-amber-400/40 bg-[#0a0d14]/97 text-xs text-slate-200 shadow-2xl"
            >
              {/* Header with Back Button + 24h Timer + Streak */}
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => setDailyOpen(false)}
                    className="flex items-center gap-1 rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1 font-display text-xs font-bold text-slate-100 hover:border-amber-400/50 hover:bg-slate-800 cursor-pointer shrink-0"
                    aria-label="Kembali"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 text-amber-400" />
                    <span>Kembali</span>
                  </button>
                  <Flame className="h-4 w-4 text-amber-400 shrink-0" />
                  <span className="font-display text-sm font-bold text-slate-100 truncate">
                    Cabaran Harian · 24 Jam
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="flex items-center gap-1 rounded-md border border-sky-400/30 bg-sky-500/10 px-2 py-1 font-mono-tabular text-[11px] font-semibold text-sky-200">
                    <Clock className="h-3 w-3 text-sky-400" />
                    <span>Reset {formatResetCountdown(dc.msUntilReset)}</span>
                  </span>
                  <span className="flex items-center gap-1 rounded-md border border-amber-400/35 bg-amber-500/12 px-2 py-1 font-mono-tabular text-[11px] font-bold text-amber-300">
                    <Flame className="h-3 w-3" />
                    <span>{dc.streakDays} Hari</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setDailyOpen(false)}
                    className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                    aria-label="Tutup Cabaran Harian"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Sub-navigation Tabs */}
              <div className="shrink-0 touch-scroll-x no-scrollbar flex items-center gap-1 border-b border-white/10 bg-slate-950/60 px-3.5 py-2">
                <button
                  type="button"
                  onClick={() => setDailyTab('challenge')}
                  className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg px-3 py-1.5 font-display text-xs font-bold cursor-pointer ${
                    dailyTab === 'challenge'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5" />
                  <span>Misi Hari Ini</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDailyTab('liveries')}
                  className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg px-3 py-1.5 font-display text-xs font-bold cursor-pointer ${
                    dailyTab === 'liveries'
                      ? 'bg-sky-400 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Palette className="h-3.5 w-3.5" />
                  <span>
                    Livery Kereta ({dc.unlockedLiveries.length}/{CUSTOM_LIVERIES.length})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setDailyTab('titles')}
                  className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg px-3 py-1.5 font-display text-xs font-bold cursor-pointer ${
                    dailyTab === 'titles'
                      ? 'bg-emerald-400 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Crown className="h-3.5 w-3.5" />
                  <span>
                    Gelaran ({dc.unlockedTitles.length}/{PLAYER_TITLES.length})
                  </span>
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="min-h-0 flex-1 touch-scroll-y p-3 pb-4 sm:p-4">
                {dailyTab === 'challenge' && (
                  <div className="flex flex-col gap-3">
                    {/* Active 24h Challenge Card */}
                    <div
                      className={`rounded-xl border p-3.5 ${
                        dc.completed
                          ? 'border-emerald-400/50 bg-emerald-500/10'
                          : 'border-amber-400/35 bg-slate-900/80'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded px-2 py-0.5 font-display text-[10px] font-black uppercase tracking-wider ${
                                dc.completed
                                  ? 'bg-emerald-400 text-slate-950'
                                  : 'bg-amber-400 text-slate-950'
                              }`}
                            >
                              {dc.completed ? 'SELESAI HARI INI' : 'MISI AKTIF · 24 JAM'}
                            </span>
                            <span className="font-mono-tabular text-[11px] text-slate-400">
                              {dc.dayKey}
                            </span>
                          </div>
                          <h3 className="mt-1.5 font-display text-base sm:text-lg font-bold text-slate-100">
                            {ch.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-300">{ch.description}</p>
                        </div>

                        {!dc.completed && !allSetupMatches && (
                          <button
                            type="button"
                            onClick={onApplyDailySetup}
                            className="flex items-center gap-1.5 rounded-lg bg-sky-400 px-3 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-sky-300 cursor-pointer shrink-0"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>Pasang Tetapan Cabaran</span>
                          </button>
                        )}
                      </div>

                      {/* Constraint Badges */}
                      {(reqMapSpec || reqCarSpec || reqWeatherSpec || ch.minSlipAngleDeg || ch.metric === 'race_wins') && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          {reqMapSpec && (
                            <span
                              className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                                mapMatches
                                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                                  : 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                              }`}
                            >
                              Litar: {reqMapSpec.shortLabel} {mapMatches ? '✓' : ''}
                            </span>
                          )}
                          {reqCarSpec && (
                            <span
                              className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                                carMatches
                                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                                  : 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                              }`}
                            >
                              Kereta: {reqCarSpec.name} {carMatches ? '✓' : ''}
                            </span>
                          )}
                          {reqWeatherSpec && (
                            <span
                              className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                                weatherMatches
                                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                                  : 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                              }`}
                            >
                              Cuaca: {reqWeatherSpec.shortLabel} {weatherMatches ? '✓' : ''}
                            </span>
                          )}
                          {ch.metric === 'race_wins' && (
                            <span
                              className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                                modeMatches
                                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                                  : 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                              }`}
                            >
                              Mod: Lumba vs Bot {modeMatches ? '✓' : ''}
                            </span>
                          )}
                          {ch.minSlipAngleDeg !== undefined && (
                            <span className="rounded-md border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-200">
                              Sudut Drift ≥ {ch.minSlipAngleDeg}°
                            </span>
                          )}
                        </div>
                      )}

                      {/* Progress Bar */}
                      <div className="mt-3">
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-300">Kemajuan Misi</span>
                          <span className="font-mono-tabular font-bold text-amber-300">
                            {Math.floor(dc.progress).toLocaleString()} / {ch.target.toLocaleString()}{' '}
                            {ch.unitLabel} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-950 border border-white/10">
                          <div
                            className={`h-full transition-[width] duration-200 ${
                              dc.completed ? 'bg-emerald-400' : 'bg-amber-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Today's Reward Card */}
                    <div className="rounded-xl border border-white/12 bg-slate-900/75 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          {rewardInfo.livery ? (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/20 overflow-hidden">
                              <div
                                className="h-full w-1/2"
                                style={{
                                  backgroundColor: `#${rewardInfo.livery.primaryColor
                                    .toString(16)
                                    .padStart(6, '0')}`,
                                }}
                              />
                              <div
                                className="h-full w-1/2"
                                style={{
                                  backgroundColor: `#${rewardInfo.livery.rimColor
                                    .toString(16)
                                    .padStart(6, '0')}`,
                                }}
                              />
                            </div>
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-amber-400/40 bg-amber-500/15">
                              <Crown className="h-5 w-5 text-amber-300" />
                            </div>
                          )}
                          <div>
                            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              Ganjaran Hari Ini · {rewardInfo.kindLabel}
                            </div>
                            <div className="mt-0.5 flex items-center gap-2">
                              <span className="font-display text-sm font-bold text-slate-100">
                                {rewardInfo.name}
                              </span>
                              <span className="text-[11px] font-semibold text-amber-300">
                                {rewardInfo.jpName}
                              </span>
                            </div>
                          </div>
                        </div>

                        {rewardUnlocked ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (ch.reward.type === 'livery') {
                                onEquipLivery(ch.reward.liveryId);
                              } else {
                                onEquipTitle(ch.reward.titleId);
                              }
                            }}
                            className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>
                              {(ch.reward.type === 'livery' &&
                                dc.equippedLivery === ch.reward.liveryId) ||
                              (ch.reward.type === 'title' &&
                                dc.equippedTitle === ch.reward.titleId)
                                ? 'Sedang Dipakai'
                                : 'Pakai Ganjaran'}
                            </span>
                          </button>
                        ) : (
                          <span className="flex items-center gap-1 rounded-lg border border-white/10 bg-slate-950 px-3 py-1.5 text-[11px] font-semibold text-slate-400">
                            <Lock className="h-3.5 w-3.5" />
                            <span>Tamat Misi Untuk Buka</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Active Equipped Status Summary */}
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <div className="rounded-lg border border-white/10 bg-slate-900/60 px-3 py-2">
                        <div className="text-[10px] text-slate-400">Livery Aktif</div>
                        <div className="mt-0.5 font-display text-xs font-bold text-sky-300">
                          {activeLiverySpec ? activeLiverySpec.name : 'Asal Kilang (Default)'}
                        </div>
                      </div>
                      <div className="rounded-lg border border-white/10 bg-slate-900/60 px-3 py-2">
                        <div className="text-[10px] text-slate-400">Gelaran Aktif</div>
                        <div className="mt-0.5 font-display text-xs font-bold text-amber-300">
                          {activeTitleSpec ? `${activeTitleSpec.name} · ${activeTitleSpec.jpName}` : 'Tiada Gelaran'}
                        </div>
                      </div>
                      <div className="rounded-lg border border-white/10 bg-slate-900/60 px-3 py-2">
                        <div className="text-[10px] text-slate-400">Jumlah Misi Selesai</div>
                        <div className="mt-0.5 font-mono-tabular text-xs font-bold text-emerald-300">
                          {dc.totalCompleted} Cabaran
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {dailyTab === 'liveries' && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {/* Factory Default Livery */}
                    <button
                      type="button"
                      onClick={() => onEquipLivery('default')}
                      className={`flex flex-col justify-between gap-2 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                        dc.equippedLivery === 'default'
                          ? 'border-sky-400 bg-sky-500/15'
                          : 'border-white/10 bg-slate-900/80 hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-bold text-slate-100">
                          Asal Kilang (Default)
                        </span>
                        {dc.equippedLivery === 'default' && (
                          <span className="rounded bg-sky-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                            Dipakai
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Warna ikonik asal setiap model kereta JDM.
                      </p>
                    </button>

                    {CUSTOM_LIVERIES.map((liv) => {
                      const unlocked = dc.unlockedLiveries.includes(liv.id);
                      const equipped = dc.equippedLivery === liv.id;
                      const primaryHex = `#${liv.primaryColor.toString(16).padStart(6, '0')}`;
                      const secondaryHex = `#${liv.secondaryColor.toString(16).padStart(6, '0')}`;
                      const rimHex = `#${liv.rimColor.toString(16).padStart(6, '0')}`;
                      return (
                        <button
                          key={liv.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => unlocked && onEquipLivery(liv.id)}
                          className={`flex flex-col justify-between gap-2 rounded-xl border p-3 text-left transition-colors ${
                            equipped
                              ? 'border-amber-400 bg-amber-500/15 cursor-pointer'
                              : unlocked
                                ? 'border-white/15 bg-slate-900/85 hover:bg-slate-800 cursor-pointer'
                                : 'border-white/8 bg-slate-950/70 opacity-65 cursor-not-allowed'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="flex h-6 w-6 shrink-0 overflow-hidden rounded border border-white/25">
                                <span className="h-full w-1/3" style={{ backgroundColor: primaryHex }} />
                                <span className="h-full w-1/3" style={{ backgroundColor: secondaryHex }} />
                                <span className="h-full w-1/3" style={{ backgroundColor: rimHex }} />
                              </div>
                              <div className="min-w-0">
                                <div className="font-display text-xs font-bold text-slate-100 truncate">
                                  {liv.name}
                                </div>
                                <div className="text-[10px] text-amber-300">{liv.jpName}</div>
                              </div>
                            </div>
                            {equipped ? (
                              <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 shrink-0">
                                Dipakai
                              </span>
                            ) : unlocked ? (
                              <span className="rounded border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300 shrink-0">
                                Terbuka
                              </span>
                            ) : (
                              <Lock className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400">{liv.description}</p>
                        </button>
                      );
                    })}
                  </div>
                )}

                {dailyTab === 'titles' && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => onEquipTitle(null)}
                      className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                        dc.equippedTitle === null
                          ? 'border-sky-400 bg-sky-500/15'
                          : 'border-white/10 bg-slate-900/80 hover:bg-slate-800'
                      }`}
                    >
                      <div>
                        <div className="font-display text-xs font-bold text-slate-100">
                          Tiada Gelaran
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          Sembunyikan lencana gelaran pada paparan HUD.
                        </div>
                      </div>
                      {dc.equippedTitle === null && (
                        <span className="rounded bg-sky-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 shrink-0">
                          Aktif
                        </span>
                      )}
                    </button>

                    {PLAYER_TITLES.map((title) => {
                      const unlocked = dc.unlockedTitles.includes(title.id);
                      const equipped = dc.equippedTitle === title.id;
                      return (
                        <button
                          key={title.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => unlocked && onEquipTitle(title.id)}
                          className={`flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition-colors ${
                            equipped
                              ? 'border-emerald-400 bg-emerald-500/15 cursor-pointer'
                              : unlocked
                                ? 'border-white/15 bg-slate-900/85 hover:bg-slate-800 cursor-pointer'
                                : 'border-white/8 bg-slate-950/70 opacity-65 cursor-not-allowed'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <Crown
                                className="h-3.5 w-3.5 shrink-0"
                                style={{ color: title.accentHex }}
                              />
                              <span className="font-display text-xs font-bold text-slate-100">
                                {title.name}
                              </span>
                              <span className="text-[10px] font-semibold text-amber-300">
                                {title.jpName}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] text-slate-400">{title.description}</p>
                          </div>
                          {equipped ? (
                            <span className="rounded bg-emerald-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 shrink-0">
                              Dipakai
                            </span>
                          ) : unlocked ? (
                            <span className="rounded border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300 shrink-0">
                              Terbuka
                            </span>
                          ) : (
                            <Lock className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Ready-to-Save Video Action Banner (works on fresh user tap for mobile Share Sheet & Downloads) */}
      {readyReplayVideo && !replayExportState.active && (
        <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-3 hud-safe-area">
          <div className="pointer-events-auto flex max-w-[min(560px,95vw)] flex-wrap items-center justify-between gap-2.5 rounded-xl border-2 border-emerald-400/65 bg-[#080d18]/98 px-3.5 py-2.5 text-xs shadow-2xl">
            <div className="flex items-center gap-2.5 min-w-0">
              <Video className="h-5 w-5 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <div className="font-display text-xs font-bold text-emerald-300">
                  Video Replay Sedia Disimpan ke Telefon!
                </div>
                <div className="text-[11px] text-slate-300 truncate">
                  {readyReplayVideo.fileName} · {(readyReplayVideo.blob.size / (1024 * 1024)).toFixed(2)} MB
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onSaveReadyReplayVideo(true)}
                className="flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Simpan / Kongsi Galeri</span>
              </button>
              <button
                type="button"
                onClick={() => onSaveReadyReplayVideo(false)}
                className="flex items-center gap-1 rounded-lg border border-sky-400/50 bg-sky-500/15 px-2.5 py-1.5 font-display text-xs font-bold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Muat Turun</span>
              </button>
              <button
                type="button"
                onClick={onDismissReadyReplayVideo}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                aria-label="Tutup Notis Video"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Photo & Replay Album Modal Overlay: Album zer0 Tokyo */}
      {!editingLayout && !isReplay && albumOpen && (
        <div
          onClick={() => setAlbumOpen(false)}
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-1.5 sm:p-4 hud-safe-area"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="modal-card-bounds flex w-[min(880px,100%)] flex-col overflow-hidden rounded-xl border border-sky-400/40 bg-[#0a0d14]/98 text-xs text-slate-200 shadow-2xl"
          >
            <input
              ref={importReplayInputRef}
              type="file"
              accept=".json,.z0replay.json,application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  onImportReplayFile(f);
                }
                e.target.value = '';
              }}
            />

            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    if (selectedAlbumPhoto) {
                      setSelectedAlbumPhoto(null);
                    } else if (selectedAlbumReplay) {
                      setSelectedAlbumReplay(null);
                    } else {
                      setAlbumOpen(false);
                    }
                  }}
                  className="flex items-center gap-1 rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1 font-display text-xs font-bold text-slate-100 hover:border-sky-400/50 hover:bg-slate-800 cursor-pointer shrink-0"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-sky-400" />
                  <span>
                    {selectedAlbumPhoto || selectedAlbumReplay ? 'Semua Item' : 'Kembali'}
                  </span>
                </button>
                <Images className="h-4 w-4 text-sky-400 shrink-0" />
                <span className="font-display text-sm font-bold text-slate-100 truncate">
                  Album zer0 Tokyo ({totalAlbumCount})
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => importReplayInputRef.current?.click()}
                  className="flex items-center gap-1 rounded-md border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                  title="Import Fail Klip Replay (.z0replay.json)"
                >
                  <Upload className="h-3 w-3" />
                  <span>Import Klip</span>
                </button>

                {totalAlbumCount > 0 && !selectedAlbumPhoto && !selectedAlbumReplay && (
                  confirmClearAlbum ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onClearPhotoAlbum();
                          onClearReplayAlbum();
                          setConfirmClearAlbum(false);
                        }}
                        className="rounded-md bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-500 cursor-pointer"
                      >
                        Sahkan Padam Semua
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearAlbum(false)}
                        className="rounded-md border border-white/15 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800 cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearAlbum(true)}
                      className="flex items-center gap-1 rounded-md border border-white/10 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-800 hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Kosongkan Album</span>
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setAlbumOpen(false)}
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                  aria-label="Tutup Album"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {!selectedAlbumPhoto && !selectedAlbumReplay && (
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-950/60 px-3.5 py-2">
                <div className="touch-scroll-x no-scrollbar flex max-w-full items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setAlbumTab('all')}
                    className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 font-display text-xs font-bold cursor-pointer ${
                      albumTab === 'all'
                        ? 'bg-sky-400 text-slate-950'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    Semua ({totalAlbumCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAlbumTab('replays')}
                    className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg px-3 py-1.5 font-display text-xs font-bold cursor-pointer ${
                      albumTab === 'replays'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Film className="h-3.5 w-3.5" />
                    <span>Replay ({replayAlbum.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAlbumTab('photos')}
                    className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg px-3 py-1.5 font-display text-xs font-bold cursor-pointer ${
                      albumTab === 'photos'
                        ? 'bg-sky-400 text-slate-950'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Aperture className="h-3.5 w-3.5" />
                    <span>Foto ({photoAlbum.length})</span>
                  </button>
                </div>

                {(telemetry.replay.hasBestDrift || telemetry.replay.hasRecentRun) && (
                  <button
                    type="button"
                    onClick={() => {
                      const saved = onSaveReplayToAlbum();
                      if (saved) {
                        setAlbumTab('replays');
                      }
                    }}
                    className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 font-display text-xs font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5 text-amber-300" />
                    <span>Simpan Replay Terkini ke Album</span>
                  </button>
                )}
              </div>
            )}

            <div className="min-h-0 flex-1 touch-scroll-y p-3 pb-4 sm:p-4">
              {storagePermission !== 'granted' && (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/45 bg-amber-500/12 px-3.5 py-2.5 text-xs text-amber-200">
                  <div className="flex items-center gap-2 min-w-0">
                    <Lock className="h-4 w-4 text-amber-400 shrink-0" />
                    <span>
                      Benarkan akses storan galeri supaya foto & video replay boleh disimpan ke telefon <strong>zer0 Tokyo</strong>.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onRequestStoragePermission}
                    className="rounded-lg bg-amber-400 px-3 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer shrink-0"
                  >
                    Benarkan Akses Storan
                  </button>
                </div>
              )}

              {gallerySaveFeedback && (
                <div
                  className={`mb-3 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                    gallerySaveFeedback.status === 'denied' || gallerySaveFeedback.status === 'error'
                      ? 'border-red-400/45 bg-red-500/15 text-red-200'
                      : 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                  }`}
                >
                  {gallerySaveFeedback.message}
                </div>
              )}

              {selectedAlbumReplay ? (
                <div className="flex flex-col gap-3">
                  <div className="relative overflow-hidden rounded-xl border border-amber-400/35 bg-black">
                    {selectedAlbumReplay.thumbnailDataUrl ? (
                      <img
                        src={selectedAlbumReplay.thumbnailDataUrl}
                        alt={`Replay ${selectedAlbumReplay.clip.carName}`}
                        className="max-h-[48dvh] w-full object-contain"
                      />
                    ) : (
                      <div className="flex h-52 items-center justify-center bg-slate-950 text-slate-400">
                        <Film className="h-12 w-12 text-amber-400" />
                      </div>
                    )}
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      <span className="rounded bg-amber-400 px-2 py-0.5 font-display text-[11px] font-black text-slate-950">
                        REPLAY 3D
                      </span>
                      <span className="rounded bg-black/80 px-2 py-0.5 font-mono-tabular text-[11px] font-bold text-slate-100">
                        {formatLapTime(selectedAlbumReplay.clip.duration)}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/80 px-3.5 py-2.5">
                    <div>
                      <div className="font-display text-sm font-bold text-slate-100">
                        {selectedAlbumReplay.clip.carName} · {selectedAlbumReplay.mapName}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        Skor Puncak:{' '}
                        <strong className="text-amber-300">
                          {selectedAlbumReplay.clip.points.toLocaleString()}
                        </strong>{' '}
                        · Sudut:{' '}
                        <strong className="text-sky-300">
                          {selectedAlbumReplay.clip.peakAngle}°
                        </strong>{' '}
                        · {new Date(selectedAlbumReplay.createdAt).toLocaleString('ms-MY')}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAlbumOpen(false);
                          setSelectedAlbumReplay(null);
                          onPlaySavedReplay(selectedAlbumReplay);
                        }}
                        className="flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 font-display text-xs font-black text-slate-950 hover:bg-amber-300 cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>Tonton Replay</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAlbumOpen(false);
                          onExportReplayVideo(selectedAlbumReplay);
                        }}
                        className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 font-display text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                      >
                        <Smartphone className="h-3.5 w-3.5" />
                        <span>Simpan Video ke Telefon</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onExportReplayJson(selectedAlbumReplay, false)}
                        className="flex items-center gap-1.5 rounded-lg border border-sky-400/45 bg-sky-500/15 px-3 py-2 font-display text-xs font-bold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                        title="Muat turun fail klip 3D ringan (.z0replay.json)"
                      >
                        <FileJson className="h-3.5 w-3.5" />
                        <span>Fail Klip (.json)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteAlbumReplay(selectedAlbumReplay.id);
                          setSelectedAlbumReplay(null);
                        }}
                        className="flex items-center gap-1 rounded-lg border border-red-400/40 bg-red-500/15 px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/25 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Padam</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : selectedAlbumPhoto ? (
                <div className="flex flex-col gap-3">
                  <div className="overflow-hidden rounded-xl border border-white/15 bg-black">
                    <img
                      src={selectedAlbumPhoto.dataUrl}
                      alt={`${selectedAlbumPhoto.carName} di ${selectedAlbumPhoto.mapName}`}
                      className="max-h-[50dvh] w-full object-contain"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/80 px-3.5 py-2.5">
                    <div>
                      <div className="font-display text-sm font-bold text-slate-100">
                        {selectedAlbumPhoto.carName} · {selectedAlbumPhoto.mapName}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        Album: <strong className="text-sky-300">zer0 Tokyo</strong> · Penapis:{' '}
                        {selectedAlbumPhoto.filterLabel} ·{' '}
                        {new Date(selectedAlbumPhoto.createdAt).toLocaleString('ms-MY')}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSavePhotoToGallery(selectedAlbumPhoto, true)}
                        className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 font-display text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        <span>Simpan ke Galeri Telefon</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSavePhotoToGallery(selectedAlbumPhoto, false)}
                        className="flex items-center gap-1.5 rounded-lg bg-sky-400 px-3 py-2 font-display text-xs font-bold text-slate-950 hover:bg-sky-300 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Muat Turun PNG</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteAlbumPhoto(selectedAlbumPhoto.id);
                          setSelectedAlbumPhoto(null);
                        }}
                        className="flex items-center gap-1 rounded-lg border border-red-400/40 bg-red-500/15 px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/25 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Padam</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (() => {
                const showReplays = albumTab === 'all' || albumTab === 'replays';
                const showPhotos = albumTab === 'all' || albumTab === 'photos';
                const visibleReplays = showReplays ? replayAlbum : [];
                const visiblePhotos = showPhotos ? photoAlbum : [];

                if (visibleReplays.length === 0 && visiblePhotos.length === 0) {
                  return (
                    <div className="flex flex-col items-center justify-center gap-2.5 rounded-xl border border-white/10 bg-slate-900/60 px-6 py-10 text-center">
                      {albumTab === 'replays' ? (
                        <Film className="h-8 w-8 text-amber-400" />
                      ) : (
                        <Aperture className="h-8 w-8 text-sky-400" />
                      )}
                      <div className="font-display text-sm font-bold text-slate-100">
                        {albumTab === 'replays'
                          ? 'Tiada Replay Disimpan Lagi'
                          : albumTab === 'photos'
                            ? 'Tiada Foto Disimpan Lagi'
                            : 'Album zer0 Tokyo Masih Kosong'}
                      </div>
                      <p className="max-w-md text-xs text-slate-400">
                        {albumTab === 'replays'
                          ? 'Pandu dan buat drift, kemudian buka Replay dan tekan "Simpan Album" atau "Save di Telefon" untuk menyimpan klip drift anda.'
                          : 'Buka Mod Foto (O) untuk tangkap gambar kereta anda, atau simpan Replay drift ke Album zer0 Tokyo dan telefon anda.'}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                        {!isPhoto && albumTab !== 'replays' && (
                          <button
                            type="button"
                            onClick={() => {
                              setAlbumOpen(false);
                              onEnterPhotoMode();
                            }}
                            className="flex items-center gap-1.5 rounded-lg bg-sky-400 px-4 py-2 font-display text-xs font-bold text-slate-950 hover:bg-sky-300 cursor-pointer"
                          >
                            <Aperture className="h-3.5 w-3.5" />
                            <span>Buka Mod Foto</span>
                          </button>
                        )}
                        {(telemetry.replay.hasBestDrift || telemetry.replay.hasRecentRun) && (
                          <button
                            type="button"
                            onClick={() => {
                              const saved = onSaveReplayToAlbum();
                              if (saved) setAlbumTab('replays');
                            }}
                            className="flex items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 font-display text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                          >
                            <BookmarkPlus className="h-3.5 w-3.5" />
                            <span>Simpan Replay Sekarang</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="flex flex-col gap-4">
                    {visibleReplays.length > 0 && (
                      <div className="flex flex-col gap-2">
                        {albumTab === 'all' && (
                          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                            <Film className="h-3.5 w-3.5" />
                            <span>Replay Tersimpan ({visibleReplays.length})</span>
                          </div>
                        )}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          {visibleReplays.map((entry) => (
                            <div
                              key={entry.id}
                              className="flex flex-col overflow-hidden rounded-xl border border-amber-400/30 bg-slate-900/90"
                            >
                              <button
                                type="button"
                                onClick={() => setSelectedAlbumReplay(entry)}
                                className="relative aspect-video w-full overflow-hidden bg-black cursor-pointer group"
                              >
                                {entry.thumbnailDataUrl ? (
                                  <img
                                    src={entry.thumbnailDataUrl}
                                    alt={`Replay ${entry.clip.carName}`}
                                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center bg-slate-950">
                                    <Film className="h-8 w-8 text-amber-400" />
                                  </div>
                                )}
                                <span className="absolute top-1.5 left-1.5 flex items-center gap-1 rounded bg-amber-400 px-1.5 py-0.5 font-display text-[10px] font-black text-slate-950">
                                  <Film className="h-2.5 w-2.5" />
                                  <span>REPLAY</span>
                                </span>
                                <span className="absolute top-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold text-slate-100">
                                  {formatLapTime(entry.clip.duration)}
                                </span>
                                <span className="absolute bottom-1.5 left-1.5 rounded bg-black/80 px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold text-amber-300">
                                  {entry.clip.points.toLocaleString()} mata · {entry.clip.peakAngle}°
                                </span>
                              </button>
                              <div className="flex flex-col gap-2 p-2.5">
                                <div className="min-w-0">
                                  <div className="font-display text-xs font-bold text-slate-100 truncate">
                                    {entry.clip.carName} · {entry.mapName}
                                  </div>
                                  <div className="text-[10px] text-slate-400 truncate">
                                    {new Date(entry.createdAt).toLocaleDateString('ms-MY', {
                                      day: '2-digit',
                                      month: 'short',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAlbumOpen(false);
                                      onPlaySavedReplay(entry);
                                    }}
                                    className="flex flex-1 items-center justify-center gap-1 rounded-md bg-amber-400 px-2 py-1.5 font-display text-[11px] font-black text-slate-950 hover:bg-amber-300 cursor-pointer"
                                    title="Tonton Replay dalam 3D"
                                  >
                                    <Play className="h-3 w-3 fill-current" />
                                    <span>Tonton</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAlbumOpen(false);
                                      onExportReplayVideo(entry);
                                    }}
                                    className="flex flex-1 items-center justify-center gap-1 rounded-md bg-emerald-500 px-2 py-1.5 font-display text-[11px] font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                                    title="Rekod & Simpan Video ke Telefon"
                                  >
                                    <Smartphone className="h-3 w-3" />
                                    <span>Telefon</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onExportReplayJson(entry, false)}
                                    className="flex items-center justify-center rounded-md border border-sky-400/40 bg-sky-500/15 p-1.5 text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                                    title="Muat Turun Fail Klip (.z0replay.json)"
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteAlbumReplay(entry.id)}
                                    className="flex items-center justify-center rounded-md border border-white/10 bg-slate-950 p-1.5 text-slate-400 hover:text-red-300 cursor-pointer"
                                    title="Padam Replay"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {visiblePhotos.length > 0 && (
                      <div className="flex flex-col gap-2">
                        {albumTab === 'all' && (
                          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-300">
                            <Aperture className="h-3.5 w-3.5" />
                            <span>Foto Tersimpan ({visiblePhotos.length})</span>
                          </div>
                        )}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          {visiblePhotos.map((entry) => (
                            <div
                              key={entry.id}
                              className="flex flex-col overflow-hidden rounded-xl border border-white/12 bg-slate-900/85"
                            >
                              <button
                                type="button"
                                onClick={() => setSelectedAlbumPhoto(entry)}
                                className="relative aspect-video w-full overflow-hidden bg-black cursor-pointer group"
                              >
                                <img
                                  src={entry.dataUrl}
                                  alt={`${entry.carName} · ${entry.mapName}`}
                                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                                />
                                <span className="absolute top-1.5 left-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                                  zer0 Tokyo
                                </span>
                              </button>
                              <div className="flex flex-col gap-2 p-2.5">
                                <div className="min-w-0">
                                  <div className="font-display text-xs font-bold text-slate-100 truncate">
                                    {entry.carName} · {entry.mapName}
                                  </div>
                                  <div className="text-[10px] text-slate-400 truncate">
                                    {entry.filterLabel} ·{' '}
                                    {new Date(entry.createdAt).toLocaleDateString('ms-MY', {
                                      day: '2-digit',
                                      month: 'short',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => onSavePhotoToGallery(entry, true)}
                                    className="flex flex-1 items-center justify-center gap-1 rounded-md bg-emerald-500 px-2 py-1.5 font-display text-[11px] font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                                    title="Simpan ke Galeri Telefon"
                                  >
                                    <Share2 className="h-3 w-3" />
                                    <span>Galeri</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onSavePhotoToGallery(entry, false)}
                                    className="flex items-center justify-center rounded-md border border-sky-400/40 bg-sky-500/15 p-1.5 text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                                    title="Muat Turun PNG"
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteAlbumPhoto(entry.id)}
                                    className="flex items-center justify-center rounded-md border border-white/10 bg-slate-950 p-1.5 text-slate-400 hover:text-red-300 cursor-pointer"
                                    title="Padam Foto"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      {!editingLayout && !isReplay && !isPhoto && !isTributeCinematic && (
        <div className="pointer-events-none relative z-20 shrink-0 flex flex-col items-center pt-0.5 sm:pb-1.5 hud-safe-bottom">
          <div className="pointer-events-auto flex max-w-full flex-col items-center">
            {/* Collapse/Expand Drawer Handle */}
            <button
              type="button"
              onClick={onToggleDock}
              className="flex items-center gap-1 rounded-t-lg border border-b-0 border-white/12 bg-[#0a0d14]/92 px-2.5 sm:px-3.5 py-0.5 text-[9px] sm:text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  <span>Papar Kawalan (H)</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  <span>Sembunyi Kawalan (H)</span>
                </>
              )}
            </button>

            {/* Main Dock Bar (expanded layout shows all maps including Jalan Besar & all cars clearly) */}
            {!dockCollapsed && (
              <div className="touch-scroll-y flex max-h-[42vh] max-h-[42dvh] w-[min(1260px,calc(100%-0.5rem))] flex-wrap items-center justify-center gap-1 sm:gap-1.5 rounded-xl border border-white/12 bg-[#0a0d14]/94 px-1.5 py-1 pb-2 sm:px-2.5 sm:py-1.5">
              {/* Mode & Bot Difficulty Switcher */}
              <div className="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-lg bg-slate-900/90 p-1">
                <button
                  type="button"
                  onClick={() => onSelectGameMode('solo')}
                  className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    gameMode === 'solo'
                      ? 'bg-emerald-400 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                  title="Mod Drift Solo"
                >
                  Solo
                </button>
                <button
                  type="button"
                  onClick={() => onSelectGameMode('race')}
                  className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    gameMode === 'race'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                  title="Mod Lumba vs Bot"
                >
                  <Swords className="h-3.5 w-3.5" />
                  <span>{gameMode === 'race' ? `Bot Lv.${botLevel}` : 'Bot'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectGameMode('tribute')}
                  className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    gameMode === 'tribute'
                      ? 'bg-sky-300 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                  title="Mod Sinematik 1-Hala → 2-Hala (Sokong MP3 Sendiri)"
                >
                  <GitFork className="h-3.5 w-3.5" />
                  <span>1→2 Hala</span>
                </button>
                {gameMode === 'race' && (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectBotLevel(((botLevel % 5) + 1) as BotLevel)
                    }
                    className="rounded-md border border-amber-400/40 bg-slate-950/80 px-2 py-1 text-[11px] font-bold text-amber-300 hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                    title="Tukar Tahap Kesukaran Bot (Lv.1 - Lv.5)"
                  >
                    {telemetry.race.difficultyLabel} ↻
                  </button>
                )}
              </div>

              <div className="hidden h-5 w-px bg-white/10 sm:block" />

              {/* Map Selection Segmented Buttons */}
              <div className="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-lg bg-slate-900/90 p-1">
                {TRACK_MAPS.map((m) => {
                  const active = m.id === selectedMap;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSelectMap(m.id)}
                      className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-sky-400 text-slate-950'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      {m.id === 'mountain' ? (
                        <Mountain className="h-3.5 w-3.5" />
                      ) : m.id === 'city' ? (
                        <Building2 className="h-3.5 w-3.5" />
                      ) : m.id === 'f1' ? (
                        <Flag className="h-3.5 w-3.5" />
                      ) : m.id === 'practice' ? (
                        <Gauge className="h-3.5 w-3.5" />
                      ) : m.id === 'highway' ? (
                        <CarFront className="h-3.5 w-3.5" />
                      ) : m.id === 'crossroads' ? (
                        <GitFork className="h-3.5 w-3.5" />
                      ) : (
                        <Route className="h-3.5 w-3.5" />
                      )}
                      <span>{m.shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              <div className="hidden h-5 w-px bg-white/10 sm:block" />

              {/* Car Selection Segmented Buttons */}
              <div className="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-lg bg-slate-900/90 p-1">
                {JAPANESE_CARS.map((car) => {
                  const active = car.id === selectedCar;
                  return (
                    <button
                      key={car.id}
                      type="button"
                      onClick={() => onSelectCar(car.id)}
                      className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-slate-100 text-slate-950'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <span>{car.shortLabel}</span>
                      <span
                        className={`rounded px-1 text-[9px] font-black ${
                          car.transmission === 'manual'
                            ? active
                              ? 'bg-cyan-600 text-white'
                              : 'bg-cyan-500/20 text-cyan-300'
                            : active
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {car.transmission === 'manual' ? 'M' : 'A'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="hidden h-5 w-px bg-white/10 sm:block" />

              {/* Camera Preset Selector (Chase, Drift, Hood, Cockpit, Dashboard) */}
              <div className="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-lg bg-slate-900/90 p-1">
                <Camera className="ml-1 mr-0.5 h-3.5 w-3.5 text-slate-400 shrink-0" />
                {(
                  [
                    { id: 'chase', label: 'Kejar' },
                    { id: 'drift', label: 'Drift' },
                    { id: 'hood', label: 'Bonet' },
                    { id: 'cockpit', label: 'Kokpit' },
                    { id: 'dashboard', label: 'Dash' },
                  ] as const
                ).map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => onSelectCamera(cam.id)}
                    className={`rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      cameraMode === cam.id
                        ? 'bg-amber-400 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {cam.label}
                  </button>
                ))}
              </div>

              <div className="hidden h-5 w-px bg-white/10 sm:block" />

              {/* Atmosphere & Weather, Settings, Audio, Touch, Fullscreen & Reset */}
              <div className="flex max-w-full flex-wrap items-center justify-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (settingsOpen) onToggleSettings();
                    setCareerOpen(false);
                    setDailyOpen(false);
                    setSkinOpen(false);
                    setAtmosphereOpen((v) => !v);
                  }}
                  onDoubleClick={onToggleAtmosphere}
                  className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    atmosphereOpen || weather !== 'clear'
                      ? 'border-sky-400/60 bg-sky-500/15 text-sky-200'
                      : 'border-white/10 bg-slate-900 text-slate-200 hover:bg-slate-800'
                  }`}
                  title="Tukar Suasana (Malam/Sakura) & Cuaca (Cerah/Hujan/Kabus/Salji)"
                >
                  {atmosphere === 'night' ? (
                    <Moon className="h-3.5 w-3.5 text-indigo-300" />
                  ) : (
                    <Sun className="h-3.5 w-3.5 text-pink-300" />
                  )}
                  {weather === 'rain' && <CloudRain className="h-3.5 w-3.5 text-sky-300" />}
                  {weather === 'fog' && <CloudFog className="h-3.5 w-3.5 text-slate-300" />}
                  {weather === 'snow' && <Snowflake className="h-3.5 w-3.5 text-cyan-200" />}
                  <span>
                    {atmosphere === 'night' ? 'Malam' : 'Sakura'}
                    {weather !== 'clear' ? ` · ${activeWeather.shortLabel}` : ''}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (settingsOpen) onToggleSettings();
                    setAtmosphereOpen(false);
                    setCareerOpen(false);
                    setDailyOpen(false);
                    setSkinOpen((v) => !v);
                  }}
                  className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    skinOpen
                      ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                      : 'border-white/10 bg-slate-900 text-slate-200 hover:bg-slate-800'
                  }`}
                  title="Tukar Skin Kereta & Skin Pemain"
                >
                  <Palette className="h-3.5 w-3.5 text-sky-300" />
                  <span>Skin</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAtmosphereOpen(false);
                    setCareerOpen(false);
                    setDailyOpen(false);
                    setSkinOpen(false);
                    onToggleSettings();
                  }}
                  className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    settingsOpen
                      ? 'border-amber-400/60 bg-amber-400/15 text-amber-300'
                      : 'border-white/10 bg-slate-900 text-slate-200 hover:bg-slate-800'
                  }`}
                  title="Tetapan Stereng, Cuaca, Tombol Skrin, Grafik & FPS"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Tetapan</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (settingsOpen) onToggleSettings();
                    setAtmosphereOpen(false);
                    setCareerOpen(false);
                    setSkinOpen(false);
                    setDailyTab('challenge');
                    setDailyOpen((v) => !v);
                  }}
                  className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    dailyOpen || telemetry.dailyChallenge.completed
                      ? 'border-rose-400/60 bg-rose-500/15 text-rose-200'
                      : 'border-white/10 bg-slate-900 text-slate-200 hover:bg-slate-800'
                  }`}
                  title="Cabaran Harian (24 Jam), Livery Unik & Gelaran Pemain"
                >
                  <Flame className="h-3.5 w-3.5 text-amber-400" />
                  <span>
                    {telemetry.dailyChallenge.completed ? 'Cabaran ✓' : 'Cabaran'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (settingsOpen) onToggleSettings();
                    setAtmosphereOpen(false);
                    setDailyOpen(false);
                    setSkinOpen(false);
                    setCareerOpen((v) => !v);
                  }}
                  className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    careerOpen
                      ? 'border-amber-400/60 bg-amber-400/15 text-amber-300'
                      : 'border-white/10 bg-slate-900 text-slate-200 hover:bg-slate-800'
                  }`}
                  title="Papan Rekod Kerjaya (Career Records)"
                >
                  <Award className="h-3.5 w-3.5 text-amber-400" />
                  <span>
                    Rekod
                    {telemetry.career.sessions.length > 0
                      ? ` (${telemetry.career.sessions.length})`
                      : ''}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleMute}
                  className="flex items-center justify-center rounded-lg border border-white/10 bg-slate-900 p-1.5 text-slate-200 hover:bg-slate-800 cursor-pointer"
                  aria-label={muted ? 'Buka Bunyi' : 'Bisukan Bunyi'}
                  title={muted ? 'Buka Bunyi' : 'Bisukan Bunyi'}
                >
                  {muted ? (
                    <VolumeX className="h-4 w-4 text-slate-400" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-emerald-400" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const nextEnabled = !settings.tireSmokeEnabled;
                    onUpdateSettings({
                      ...settings,
                      tireSmokeEnabled: nextEnabled,
                      tireSmokeIntensity:
                        nextEnabled && settings.tireSmokeIntensity <= 0
                          ? 1.0
                          : settings.tireSmokeIntensity,
                    });
                  }}
                  className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    settings.tireSmokeEnabled && settings.tireSmokeIntensity > 0
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                      : 'border-white/10 bg-slate-900 text-slate-400 hover:bg-slate-800'
                  }`}
                  aria-label="Hidup atau Matikan Asap Tayar Drift"
                  title="Hidup / Matikan Asap Tayar Drift"
                >
                  <Wind className="h-3.5 w-3.5" />
                  <span>
                    {settings.tireSmokeEnabled && settings.tireSmokeIntensity > 0
                      ? settings.tireSmokeIntensity < 0.99
                        ? `Asap ${Math.round(settings.tireSmokeIntensity * 100)}%`
                        : 'Asap ON'
                      : 'Asap OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleTouch}
                  className={`flex items-center justify-center rounded-lg border p-1.5 cursor-pointer ${
                    showTouchControls
                      ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                      : 'border-white/10 bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                  aria-label="Kawalan Sentuh"
                  title="Kawalan Sentuh"
                >
                  <Gamepad2 className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={onEnterPhotoMode}
                  className="flex items-center gap-1 rounded-lg border border-sky-400/50 bg-sky-500/15 px-2 py-1 text-xs font-medium text-sky-200 hover:bg-sky-500/25 whitespace-nowrap shrink-0 cursor-pointer"
                  title="Mod Foto — Beku Adegan & Tangkap Gambar (O)"
                >
                  <Aperture className="h-3.5 w-3.5" />
                  <span>Foto</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (settingsOpen) onToggleSettings();
                    setAtmosphereOpen(false);
                    setCareerOpen(false);
                    setDailyOpen(false);
                    setSkinOpen(false);
                    setAlbumOpen((v) => !v);
                  }}
                  className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    albumOpen
                      ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                      : 'border-white/10 bg-slate-900 text-slate-200 hover:bg-slate-800'
                  }`}
                  title="Album Gambar zer0 Tokyo"
                >
                  <Images className="h-3.5 w-3.5 text-sky-300" />
                  <span>
                    Album{totalAlbumCount > 0 ? ` (${totalAlbumCount})` : ''}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onStartReplay(telemetry.replay.hasBestDrift ? 'best' : 'recent')
                  }
                  disabled={!telemetry.replay.hasBestDrift && !telemetry.replay.hasRecentRun}
                  className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                    telemetry.replay.hasBestDrift || telemetry.replay.hasRecentRun
                      ? 'border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 cursor-pointer'
                      : 'border-white/10 bg-slate-900/60 text-slate-500 cursor-not-allowed'
                  }`}
                  title="Tonton Replay Drift Sinematik"
                >
                  <Film className="h-3.5 w-3.5" />
                  <span>
                    {telemetry.replay.hasBestDrift
                      ? `Replay (${telemetry.replay.bestDriftPoints.toLocaleString()})`
                      : 'Replay'}
                  </span>
                </button>

                {canFullscreen && (
                  <button
                    type="button"
                    onClick={onToggleFullscreen}
                    className={`flex items-center justify-center rounded-lg border p-1.5 cursor-pointer ${
                      isFullscreen
                        ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                        : 'border-white/10 bg-slate-900 text-slate-200 hover:bg-slate-800'
                    }`}
                    aria-label={isFullscreen ? 'Keluar Skrin Penuh' : 'Skrin Penuh'}
                    title={isFullscreen ? 'Keluar Skrin Penuh' : 'Skrin Penuh'}
                  >
                    {isFullscreen ? (
                      <Minimize2 className="h-4 w-4" />
                    ) : (
                      <Maximize2 className="h-4 w-4" />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onResetCar}
                  className="flex items-center gap-1 rounded-lg border border-white/10 bg-slate-900 px-2 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                  title="Reset Kereta (R)"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const GameHud = React.memo(GameHudComponent);
