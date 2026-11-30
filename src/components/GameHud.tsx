import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Aperture,
  Award,
  Building2,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  CloudFog,
  CloudRain,
  Download,
  Eye,
  EyeOff,
  Film,
  Flag,
  Gamepad2,
  Maximize2,
  Minimize2,
  Moon,
  Mountain,
  Move,
  ParkingSquare,
  Pause,
  Play,
  RotateCcw,
  Route,
  SlidersHorizontal,
  Smartphone,
  Snowflake,
  Sun,
  Swords,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  AtmosphereMode,
  BOT_TIERS,
  BotLevel,
  CameraMode,
  CarId,
  ControlInputs,
  FpsLimit,
  GameMode,
  GameSettings,
  GraphicsQuality,
  HudTelemetry,
  JAPANESE_CARS,
  PHOTO_FILTERS,
  PhotoModeState,
  ReplayCameraMode,
  ReplayClipSource,
  TOUCH_LAYOUT_PRESETS,
  TRACK_MAPS,
  TouchButtonId,
  TouchLayoutMap,
  TrackMapId,
  WEATHER_MODES,
  WEATHER_SPECS,
  WeatherMode,
} from '../types/game';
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
  isFullscreen: boolean;
  isLandscapeRotated: boolean;
  showPortraitPrompt: boolean;
  contextLost: boolean;
  settings: GameSettings;
  touchLayout: TouchLayoutMap;
  telemetry: HudTelemetry;
  photoHudHidden: boolean;
  lastPhotoUrl: string | null;
  onStartGame: () => void;
  onSelectGameMode: (mode: GameMode) => void;
  onSelectBotLevel: (level: BotLevel) => void;
  onRestartRace: () => void;
  onChallengeNextBot: () => void;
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
  onToggleFullscreen: () => void;
  onDismissPortraitPrompt: () => void;
  onEnterLayoutEditor: () => void;
  onExitLayoutEditor: () => void;
  onResetCar: () => void;
  onUpdateSettings: (next: GameSettings) => void;
  onUpdateTouchLayout: (next: TouchLayoutMap) => void;
  onTouchInput: (inputs: Partial<ControlInputs>) => void;
  onToggleParkBrake: () => void;
  onStartReplay: (source: ReplayClipSource) => void;
  onStopReplay: () => void;
  onToggleReplayPause: () => void;
  onSelectReplaySpeed: (speed: 0.5 | 1 | 1.5) => void;
  onSeekReplay: (timeSec: number) => void;
  onSelectReplayCamera: (mode: ReplayCameraMode) => void;
  onEnterPhotoMode: () => void;
  onExitPhotoMode: () => void;
  onTogglePhotoHud: () => void;
  onUpdatePhotoSettings: (patch: Partial<Omit<PhotoModeState, 'active'>>) => void;
  onResetPhotoCamera: () => void;
  onCapturePhoto: () => void;
  onClearCareerRecords: () => void;
}

const TOUCH_BUTTON_META: Record<
  TouchButtonId,
  { label: string; widthClass: string; colorClass: string }
> = {
  steering: {
    label: 'Stereng',
    widthClass: 'h-36 w-36 sm:h-44 sm:w-44 md:h-48 md:w-48 rounded-full',
    colorClass: 'border-white/20 bg-[#0a0d14]/85 text-slate-100',
  },
  brake: {
    label: 'Brek',
    widthClass: 'h-16 w-16 rounded-xl',
    colorClass: 'border-red-400/50 bg-[#1a0a0d]/92 text-red-300 active:bg-red-900/60',
  },
  handbrake: {
    label: 'Drift / Park',
    widthClass: 'h-16 px-4 rounded-xl',
    colorClass: 'border-amber-400/50 bg-[#191408]/92 text-amber-300 active:bg-amber-900/60',
  },
  throttle: {
    label: 'Gas',
    widthClass: 'h-20 w-16 rounded-xl',
    colorClass: 'border-emerald-400/50 bg-[#091912]/92 text-emerald-300 active:bg-emerald-900/60',
  },
};

function formatLapTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds % 1) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export const GameHud: React.FC<GameHudProps> = ({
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
  isFullscreen,
  isLandscapeRotated,
  showPortraitPrompt,
  contextLost,
  settings,
  touchLayout,
  telemetry,
  photoHudHidden,
  lastPhotoUrl,
  onStartGame,
  onSelectGameMode,
  onSelectBotLevel,
  onRestartRace,
  onChallengeNextBot,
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
  onToggleFullscreen,
  onDismissPortraitPrompt,
  onEnterLayoutEditor,
  onExitLayoutEditor,
  onResetCar,
  onUpdateSettings,
  onUpdateTouchLayout,
  onTouchInput,
  onToggleParkBrake,
  onStartReplay,
  onStopReplay,
  onToggleReplayPause,
  onSelectReplaySpeed,
  onSeekReplay,
  onSelectReplayCamera,
  onEnterPhotoMode,
  onExitPhotoMode,
  onTogglePhotoHud,
  onUpdatePhotoSettings,
  onResetPhotoCamera,
  onCapturePhoto,
  onClearCareerRecords,
}) => {
  const [linkSteering, setLinkSteering] = useState(true);
  const [atmosphereOpen, setAtmosphereOpen] = useState(false);
  const [careerOpen, setCareerOpen] = useState(false);
  const [confirmClearCareer, setConfirmClearCareer] = useState(false);
  const [selectedEditButton, setSelectedEditButton] = useState<TouchButtonId>('steering');
  const [activeGas, setActiveGas] = useState(false);
  const [activeBrake, setActiveBrake] = useState(false);
  const [activeDrift, setActiveDrift] = useState(false);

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
  const pedalPointerRef = useRef<{
    throttle: number | null;
    brake: number | null;
    handbrake: number | null;
  }>({ throttle: null, brake: null, handbrake: null });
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
  const canShowParkButton = telemetry.speedKmh <= 6 || telemetry.isParked;

  useEffect(() => {
    if (settingsOpen || dockCollapsed || editingLayout || isReplay || isPhoto) {
      setAtmosphereOpen(false);
      setCareerOpen(false);
      setConfirmClearCareer(false);
    }
  }, [settingsOpen, dockCollapsed, editingLayout, isReplay, isPhoto]);

  useEffect(() => {
    if (!careerOpen) {
      setConfirmClearCareer(false);
    }
  }, [careerOpen]);

  useEffect(() => {
    if (canShowParkButton && activeDrift) {
      pedalPointerRef.current.handbrake = null;
      setActiveDrift(false);
      onTouchInput({ handbrake: false });
    }
  }, [canShowParkButton, activeDrift, onTouchInput]);

  useEffect(() => {
    if (!isPlaying || !showTouchControls || editingLayout || isReplay || isPhoto) {
      pedalPointerRef.current = { throttle: null, brake: null, handbrake: null };
      setActiveGas(false);
      setActiveBrake(false);
      setActiveDrift(false);
      onTouchInput({ throttle: false, brake: false, handbrake: false, steerAnalog: undefined });
    }
  }, [isPlaying, showTouchControls, editingLayout, isReplay, isPhoto, onTouchInput]);

  const speedLinesOpacity =
    !editingLayout && !isPhoto && !telemetry.isParked && (isPlaying || isReplay)
      ? telemetry.isDrifting
        ? Math.min(0.52, 0.24 + (telemetry.slipAngleDeg / 55) * 0.28)
        : telemetry.speedKmh > 95
          ? Math.min(0.42, ((telemetry.speedKmh - 95) / 110) * 0.42)
          : 0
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
    const rawX = isLandscapeRotated
      ? (e.clientY / window.innerHeight) * 100
      : (e.clientX / window.innerWidth) * 100;
    const rawY = isLandscapeRotated
      ? ((window.innerWidth - e.clientX) / window.innerWidth) * 100
      : (e.clientY / window.innerHeight) * 100;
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

  const releasePedal = (
    pedal: 'throttle' | 'brake' | 'handbrake',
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
      setActiveGas(false);
      onTouchInput({ throttle: false });
    } else if (pedal === 'brake') {
      setActiveBrake(false);
      onTouchInput({ brake: false });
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
      className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between"
    >
      <OfflineIndicator />
      {/* Anime Radial Manga Speed-Lines Overlay at high speed or active drift */}
      {speedLinesOpacity > 0.01 && (
        <svg
          aria-hidden="true"
          viewBox="0 0 1000 600"
          preserveAspectRatio="none"
          style={{ opacity: speedLinesOpacity }}
          className="pointer-events-none fixed inset-0 z-0 h-full w-full transition-opacity duration-150"
        >
          {Array.from({ length: 36 }).map((_, i) => {
            const angle = (i / 36) * Math.PI * 2;
            const innerR = i % 2 === 0 ? 310 : 355;
            const outerR = 720;
            const x1 = 500 + Math.cos(angle) * innerR;
            const y1 = 300 + Math.sin(angle) * (innerR * 0.68);
            const x2 = 500 + Math.cos(angle) * outerR;
            const y2 = 300 + Math.sin(angle) * (outerR * 0.68);
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={telemetry.isDrifting && i % 3 === 0 ? '#fbbf24' : '#e0f2fe'}
                strokeWidth={i % 2 === 0 ? 2.6 : 1.4}
                strokeLinecap="round"
              />
            );
          })}
        </svg>
      )}

      {/* On-Screen Layout Editor Mode Overlay */}
      {editingLayout && (
        <div className="pointer-events-none fixed inset-0 z-30">
          {/* Top Editor Toolbar */}
          <div className="pointer-events-auto mx-auto mt-3 flex max-w-[min(860px,95vw)] flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/40 bg-[#0a0d14]/95 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              <Move className="h-4 w-4 text-amber-400 shrink-0" />
              <span className="font-display font-bold text-slate-100">
                Susun Atur Tombol ({TOUCH_BUTTON_META[selectedEditButton].label})
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-slate-300">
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
                  className="h-1.5 w-24 cursor-pointer accent-amber-400"
                />
                <span className="font-mono-tabular w-10 text-right text-slate-100">
                  {touchLayout[selectedEditButton].scale.toFixed(2)}x
                </span>
              </label>

              <button
                type="button"
                onClick={() =>
                  onUpdateTouchLayout(structuredClone(TOUCH_LAYOUT_PRESETS.classic))
                }
                className="rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                Klasik
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateTouchLayout(structuredClone(TOUCH_LAYOUT_PRESETS.ergonomic))
                }
                className="rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                Ergonomik
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateTouchLayout(structuredClone(TOUCH_LAYOUT_PRESETS.lefthanded))
                }
                className="rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                Tukar Tangan
              </button>
              <button
                type="button"
                onClick={onExitLayoutEditor}
                className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3.5 py-1.5 font-display font-bold text-white hover:bg-emerald-500 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Siap</span>
              </button>
            </div>
          </div>

          {/* Draggable Touch Controls (Stereng, Gas, Brek & Handbrake Park) */}
          {(Object.keys(TOUCH_BUTTON_META) as TouchButtonId[]).map((btnId) => {
            const pos = touchLayout[btnId];
            const meta = TOUCH_BUTTON_META[btnId];
            const selected = selectedEditButton === btnId;
            return (
              <div
                key={btnId}
                role="button"
                tabIndex={0}
                onPointerDown={(e) => handleEditPointerDown(btnId, e)}
                onPointerMove={(e) => handleEditPointerMove(btnId, e)}
                onPointerUp={(e) => handleEditPointerUp(btnId, e)}
                onPointerCancel={(e) => handleEditPointerUp(btnId, e)}
                style={{
                  left: `${pos.x}%`,
                  top: `${pos.y}%`,
                  transform: `translate(-50%, -50%) scale(${pos.scale})`,
                }}
                className={`pointer-events-auto fixed touch-none flex items-center justify-center font-display text-xs font-bold cursor-grab active:cursor-grabbing ${
                  btnId === 'steering'
                    ? 'rounded-full p-1'
                    : `border-2 ${meta.widthClass} ${meta.colorClass}`
                } ${
                  selected
                    ? 'ring-2 ring-amber-400 border-dashed border-amber-300'
                    : 'border-dashed'
                }`}
              >
                {btnId === 'steering' ? (
                  <SteeringWheelControl
                    disabled
                    isLandscapeRotated={isLandscapeRotated}
                    onSteerChange={() => {}}
                  />
                ) : (
                  meta.label
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Non-blocking Portrait Landscape Recommendation Bar */}
      {showPortraitPrompt && !editingLayout && !isPhoto && (
        <div className="pointer-events-auto fixed top-3 left-1/2 z-30 flex w-[min(420px,94vw)] -translate-x-1/2 items-center justify-between gap-2 rounded-xl border border-amber-400/40 bg-[#0a0d14]/95 px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-slate-200">
            <Smartphone className="h-4 w-4 rotate-90 text-amber-400 shrink-0" />
            <span>Putar ke landskap atau guna skrin penuh untuk kawalan terbaik.</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="rounded-lg bg-amber-400 px-2.5 py-1 font-semibold text-slate-950 cursor-pointer"
            >
              Landskap
            </button>
            <button
              type="button"
              onClick={onDismissPortraitPrompt}
              className="rounded-lg border border-white/15 px-2 py-1 text-slate-400 hover:text-white cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Photo Mode Studio Overlay (HUD stripped, scene frozen, orbit + camera sliders + filters + screenshot) */}
      {!editingLayout && isPhoto && (
        <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-3 sm:p-4">
          {!photoHudHidden && (
            <>
              {/* Subtle Viewfinder Corner Frame */}
              <div className="pointer-events-none fixed inset-5 border border-white/10" aria-hidden="true">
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

                  {lastPhotoUrl && (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-[#080d18]/95 p-1.5 text-xs text-emerald-200 shadow-lg">
                      <img
                        src={lastPhotoUrl}
                        alt="Pratonton tangkapan skrin"
                        className="h-10 w-16 rounded border border-white/15 object-cover"
                      />
                      <div className="pr-1.5">
                        <div className="font-display text-[11px] font-bold text-emerald-300">
                          Foto Disimpan!
                        </div>
                        <div className="text-[10px] text-slate-400">Fail PNG dimuat turun</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Photo Mode Bottom Camera Controls */}
              <div className="relative z-10 mx-auto w-[min(900px,96vw)] pointer-events-auto rounded-xl border border-sky-400/35 bg-[#080d18]/94 p-3 text-xs text-slate-200 shadow-2xl">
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
                {lastPhotoUrl && (
                  <div className="pointer-events-auto flex items-center gap-2 rounded-lg border border-emerald-400/50 bg-[#080d18]/90 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300">
                    <span>Foto PNG disimpan!</span>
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
        <div className="relative z-20 flex flex-wrap items-start justify-between gap-3 p-3 sm:p-4">
          <div className="pointer-events-auto rounded-xl border border-amber-400/40 bg-[#0a0d14]/92 px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Film className="h-4 w-4 text-amber-400 shrink-0" />
              <span className="font-display text-sm sm:text-base font-bold text-slate-100">
                REPLAY SINEMATIK
              </span>
              <span className="rounded bg-amber-400/20 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                {telemetry.replay.clipSource === 'best'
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

          {/* Recorded Input & Speed Monitor */}
          <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-white/10 bg-[#0a0d14]/92 px-3.5 py-2">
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
            </div>

            <div className="h-6 w-px bg-white/10" />

            <div className="text-right">
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono-tabular text-xl font-bold leading-none text-slate-100">
                  {telemetry.speedKmh}
                </span>
                <span className="text-[10px] font-semibold text-slate-400">KM/J</span>
                <span className="ml-0.5 inline-flex h-5 w-5 items-center justify-center rounded border border-white/15 bg-slate-900 font-display text-xs font-bold text-amber-400">
                  {telemetry.gear}
                </span>
              </div>
              <div className="mt-0.5 font-mono-tabular text-[11px] text-amber-300">
                Sudut {telemetry.slipAngleDeg}°
              </div>
            </div>
          </div>
        </div>
      )}

      {!editingLayout && !isReplay && !isPhoto && (
        <div className="relative z-20 flex items-start justify-between gap-3 p-3 sm:p-4">
          {/* Top-Left: Clean Title, Tabular Telemetry & Race Minimap */}
          <div className="pointer-events-none flex flex-col items-start gap-2">
            <div className="pointer-events-auto rounded-xl border-2 border-sky-400/30 bg-[#080d18]/92 px-3.5 py-2.5 shadow-[3px_3px_0_rgba(2,6,23,0.9)]">
              <div className="flex items-baseline gap-2">
                <h1 className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap">
                  {activeMap.name}
                </h1>
                <span className="text-xs font-bold text-amber-400 whitespace-nowrap">
                  {activeSpec.jpName} · 頭文字
                </span>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-400">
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
                    setCareerOpen((v) => !v);
                  }}
                  className="rounded px-1 -mx-1 hover:bg-white/10 transition-colors cursor-pointer"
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
                      Ketinggian{' '}
                      <strong className="font-mono-tabular text-sky-300">
                        {telemetry.altitudeMeters}m
                      </strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Puncak{' '}
                      <strong className="font-mono-tabular text-slate-100">
                        {Math.round(telemetry.progressNorm * 100)}%
                      </strong>
                    </span>
                  </>
                ) : (
                  <span>
                    Pusingan{' '}
                    <strong className="font-mono-tabular text-slate-100">
                      {telemetry.lapCount}
                    </strong>
                  </span>
                )}
                <span aria-hidden="true">·</span>
                <span>
                  Masa{' '}
                  <strong className="font-mono-tabular text-slate-100">
                    {formatLapTime(telemetry.currentLapTime)}
                  </strong>
                </span>
                {telemetry.bestLapTime !== null && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      Terbaik{' '}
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
                        {Math.round(activeWeather.gripMultiplier * 100)}% Grip
                      </strong>
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Compact Live Minimap in Lumba vs Bot showing Player & Bot positions */}
            {isPlaying && gameMode === 'race' && minimapPath && (
              <div
                className="pointer-events-auto rounded-xl border-2 border-amber-400/35 bg-[#080d18]/92 p-2 shadow-[3px_3px_0_rgba(2,6,23,0.9)]"
                aria-label="Peta Kecil Kedudukan Lumba"
              >
                <div className="mb-1 flex items-center justify-between gap-2 text-[10px] font-semibold">
                  <span className="font-display text-slate-200">{activeMap.shortLabel}</span>
                  <span className="font-mono-tabular text-amber-300">
                    {telemetry.race.gapMeters >= 0
                      ? `+${telemetry.race.gapMeters}m`
                      : `${telemetry.race.gapMeters}m`}
                  </span>
                </div>
                <svg
                  viewBox="0 0 100 100"
                  className="h-[88px] w-[96px] sm:h-[116px] sm:w-[126px] rounded-lg bg-slate-950/75"
                >
                  <path
                    d={minimapPath}
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth={7.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={minimapPath}
                    fill="none"
                    stroke="#475569"
                    strokeWidth={4.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={minimapPath}
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth={1.1}
                    strokeDasharray="2 2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Start / Finish Marker */}
                  <circle
                    cx={telemetry.race.minimap.finishPos.x}
                    cy={telemetry.race.minimap.finishPos.y}
                    r={2.8}
                    fill="#f8fafc"
                    stroke="#0f172a"
                    strokeWidth={1}
                  />

                  {/* Bot Position Marker */}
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
                <div className="mt-1 flex items-center justify-between gap-2 text-[10px]">
                  <span className="flex items-center gap-1 font-semibold text-sky-300">
                    <span className="inline-block h-2 w-2 rounded-xs bg-sky-400" />
                    Anda
                  </span>
                  <span className="flex items-center gap-1 truncate font-semibold text-slate-300">
                    <span
                      className="inline-block h-2 w-2 rounded-xs shrink-0"
                      style={{ backgroundColor: telemetry.race.botAccentHex }}
                    />
                    <span className="truncate">{telemetry.race.botName}</span>
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Top-Center: Live Race Standings Bar + Drift Points / Event Notification */}
          <div className="flex flex-col items-center gap-2">
            {isPlaying && gameMode === 'race' && (
              <div className="pointer-events-auto flex flex-col gap-1.5 rounded-xl border-2 border-amber-400/45 bg-[#080d18]/94 px-3.5 py-2 shadow-[3px_3px_0_rgba(2,6,23,0.9)]">
                <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs">
                  <span
                    className={`rounded px-2 py-0.5 font-display font-black tracking-wide ${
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
                  <span className="text-slate-400">·</span>
                  <span className="font-semibold text-amber-300">
                    vs {telemetry.race.botName} (Lv.{telemetry.race.botLevel} · {telemetry.race.difficultyLabel})
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="font-mono-tabular text-sky-300">
                    {selectedMap === 'mountain'
                      ? `${Math.round(telemetry.race.playerRaceProgress * 100)}% Puncak`
                      : `Pusingan ${telemetry.race.playerLap}/${telemetry.race.totalLapsRequired}`}
                  </span>
                  {telemetry.race.phase === 'racing' && (
                    <button
                      type="button"
                      onClick={onRestartRace}
                      className="flex items-center gap-1 rounded-md border border-white/15 bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                      title="Mula Semula Perlumbaan (3-2-1)"
                    >
                      <RotateCcw className="h-3 w-3 text-amber-400" />
                      <span>Ulang</span>
                    </button>
                  )}
                </div>
                <div className="relative h-2 w-56 sm:w-64 rounded-full bg-slate-800">
                  <div
                    className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-amber-400"
                    style={{
                      left: `${Math.min(100, Math.max(0, telemetry.race.botRaceProgress * 100))}%`,
                    }}
                    title={telemetry.race.botName}
                  />
                  <div
                    className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-sky-400"
                    style={{
                      left: `${Math.min(100, Math.max(0, telemetry.race.playerRaceProgress * 100))}%`,
                    }}
                    title="Anda"
                  />
                </div>
              </div>
            )}

            {telemetry.activeDriftPoints > 0 && (
              <div className="rounded-xl border-2 border-amber-400/70 bg-[#080d18]/94 px-4 py-2 text-center shadow-[3px_3px_0_rgba(2,6,23,0.9)]">
                <div className="flex items-baseline justify-center gap-2.5">
                  <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-black tracking-wider text-white">
                    ドリフト!!
                  </span>
                  <span className="font-mono-tabular text-xl sm:text-2xl font-bold text-amber-400">
                    +{telemetry.activeDriftPoints.toLocaleString()}
                  </span>
                  <span className="font-display text-xs sm:text-sm font-bold text-slate-100">
                    {telemetry.comboMultiplier}x Kombo
                  </span>
                  <span className="font-mono-tabular text-xs text-sky-300">
                    {telemetry.slipAngleDeg}°
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-40 sm:w-48 overflow-hidden rounded-full bg-slate-800">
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
                className={`rounded-lg border px-3 py-1 text-xs font-semibold tracking-wide ${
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
          </div>

          {/* Top-Right: Car Spec (Idle) or Speedometer (Driving) */}
          {!isPlaying ? (
            <div className="pointer-events-auto hidden md:block rounded-xl border-2 border-sky-400/30 bg-[#080d18]/92 px-4 py-3 text-right shadow-[3px_3px_0_rgba(2,6,23,0.9)]">
              <div className="font-display text-sm font-bold text-slate-100">
                {activeSpec.name}
              </div>
              <div className="mt-0.5 text-xs text-slate-300">
                {activeSpec.chassis} · {activeSpec.powerLabel} · {activeSpec.weightLabel}
              </div>
              <div className="mt-1 text-[11px] font-semibold text-sky-300">
                Pemandu: Baju Putih · Gaya Anime Cel-Shaded
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                WASD / Anak Panah Pandu · Space/Shift Drift · P Park · V Replay · C Kamera
              </div>
            </div>
          ) : (
            <div className="pointer-events-auto flex flex-col items-end gap-1.5">
              <div className="rounded-xl border-2 border-sky-400/30 bg-[#080d18]/92 px-3.5 py-2 text-right shadow-[3px_3px_0_rgba(2,6,23,0.9)]">
                <div className="flex items-baseline justify-end gap-2">
                  <span className="font-mono-tabular text-2xl sm:text-3xl font-bold leading-none text-slate-100">
                    {telemetry.speedKmh}
                  </span>
                  <span className="font-display text-xs font-semibold text-slate-400">
                    KM/J
                  </span>
                  <span
                    className={`ml-1 inline-flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-md border font-display text-xs sm:text-sm font-bold ${
                      telemetry.isParked
                        ? 'border-amber-400/70 bg-amber-500/20 text-amber-300'
                        : 'border-white/15 bg-slate-900 text-amber-400'
                    }`}
                  >
                    {telemetry.gear}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-end gap-0.5">
                  {Array.from({ length: rpmSegments }).map((_, idx) => {
                    const lit = idx < activeSegments;
                    const isRedline = idx >= rpmSegments - 3;
                    return (
                      <span
                        key={idx}
                        className={`h-1.5 w-1.5 rounded-[1px] ${
                          lit
                            ? isRedline
                              ? 'bg-red-500'
                              : 'bg-amber-400'
                            : 'bg-slate-800'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {canShowParkButton && (
                <>
                  <button
                    type="button"
                    onClick={onToggleParkBrake}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                      telemetry.isParked
                        ? 'border-amber-400/70 bg-amber-500/25 text-amber-200'
                        : 'border-white/15 bg-[#0a0d14]/90 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <ParkingSquare className="h-3.5 w-3.5 text-amber-400" />
                    <span>{telemetry.isParked ? 'Park Aktif (P)' : 'Handbrake Park (P)'}</span>
                  </button>
                  {telemetry.isParked && (
                    <div className="rounded-lg border border-amber-400/40 bg-[#0a0d14]/90 px-2.5 py-1 text-[10px] font-medium text-amber-200">
                      Seret skrin gerak kamera · Tatal/Cubit untuk zum
                    </div>
                  )}
                </>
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
              className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center p-4"
            >
              <div
                className={`flex min-w-[260px] sm:min-w-[330px] flex-col items-center rounded-2xl border-2 ${frameBorder} bg-[#080d18]/94 px-7 py-5 text-center shadow-[0_14px_38px_rgba(2,6,23,0.85)]`}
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
          <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center p-4">
            <div className="pointer-events-auto flex w-[min(460px,92vw)] flex-col items-center gap-3 rounded-2xl border-2 border-amber-400/60 bg-[#080d18]/96 px-6 py-5 text-center shadow-[6px_6px_0_rgba(2,6,23,0.95)]">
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

      {/* Center Start Prompt Banner */}
      {!isPlaying && !editingLayout && !isReplay && !isPhoto && (
        <div className="pointer-events-none relative z-20 flex flex-col items-center justify-end pb-2">
          <div className="pointer-events-auto flex max-w-[min(640px,95vw)] flex-col items-center gap-2 rounded-xl border-2 border-sky-400/30 bg-[#080d18]/94 px-4 py-3 text-center shadow-[4px_4px_0_rgba(2,6,23,0.9)]">
            {/* Mode + Map Selector Row */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <div className="flex items-center gap-1 rounded-lg bg-slate-900/90 p-1">
                <button
                  type="button"
                  onClick={() => onSelectGameMode('solo')}
                  className={`rounded-md px-3 py-1 font-display text-xs font-bold transition-colors cursor-pointer ${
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
                  className={`flex items-center gap-1 rounded-md px-3 py-1 font-display text-xs font-bold transition-colors cursor-pointer ${
                    gameMode === 'race'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Swords className="h-3.5 w-3.5" />
                  <span>Lumba vs Bot</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-1 rounded-lg bg-slate-900/90 p-1">
                {TRACK_MAPS.map((m) => {
                  const active = m.id === selectedMap;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSelectMap(m.id)}
                      className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-display text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
                      ) : (
                        <Route className="h-3.5 w-3.5" />
                      )}
                      <span>{m.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bot Level Difficulty Picker (Lv 1 to Lv 5 Boss) when Race mode active */}
            {gameMode === 'race' ? (
              <div className="flex w-full flex-col items-center gap-1.5 rounded-lg border border-amber-400/25 bg-slate-900/80 px-3 py-2">
                <div className="flex flex-wrap items-center justify-center gap-1">
                  {BOT_TIERS.map((tier) => {
                    const active = tier.level === botLevel;
                    const beaten = telemetry.race.highestBotBeaten >= tier.level;
                    return (
                      <button
                        key={tier.level}
                        type="button"
                        onClick={() => onSelectBotLevel(tier.level)}
                        className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-display text-[11px] font-bold transition-colors cursor-pointer ${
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
                <div className="text-[11px] text-slate-300">
                  Lawan:{' '}
                  <strong className="text-amber-300">
                    {telemetry.race.botName} ({telemetry.race.botTitle})
                  </strong>{' '}
                  · {telemetry.race.botCarName} ·{' '}
                  {(BOT_TIERS.find((b) => b.level === botLevel) ?? BOT_TIERS[0]).description}
                </div>
              </div>
            ) : (
              <p className="text-xs font-medium text-slate-300">
                {activeMap.description} · {activeMap.jpName}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={onStartGame}
                className="rounded-lg bg-red-600 px-6 py-2 font-display text-sm font-bold tracking-wide text-white transition-colors hover:bg-red-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {gameMode === 'race'
                  ? `Mula Lumba vs Bot Lv.${botLevel}`
                  : 'Mula Memandu'}
              </button>
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-slate-900 px-4 py-2 font-display text-xs font-semibold text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="sr-only">{isFullscreen ? 'Keluar Skrin Penuh' : 'Skrin Penuh'}</span>
                {isFullscreen ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5" />
                    <span>Keluar Skrin Penuh</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span>Skrin Penuh Landskap</span>
                  </>
                )}
              </button>
              <PWAInstallButton />
              <button
                type="button"
                onClick={() => {
                  if (settingsOpen) onToggleSettings();
                  setAtmosphereOpen(false);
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
          </div>
        </div>
      )}

      {/* Customizable Positioned On-Screen Controls: Steering Wheel, Gas, Brake + Drift / Park */}
      {isPlaying && showTouchControls && !editingLayout && !isReplay && !isPhoto && (
        <div className="pointer-events-none fixed inset-0 z-10">
          {/* Steering Wheel */}
          <div
            style={{
              left: `${touchLayout.steering.x}%`,
              top: `${touchLayout.steering.y}%`,
              transform: `translate(-50%, -50%) scale(${touchLayout.steering.scale})`,
            }}
            className="pointer-events-auto fixed"
          >
            <SteeringWheelControl
              isLandscapeRotated={isLandscapeRotated}
              onSteerChange={(analog) =>
                onTouchInput({
                  steerAnalog: analog,
                  left: false,
                  right: false,
                })
              }
            />
          </div>

          {/* Gas Pedal */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              pedalPointerRef.current.throttle = e.pointerId;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore capture failure
              }
              setActiveGas(true);
              onTouchInput({ throttle: true });
            }}
            onPointerUp={(e) => releasePedal('throttle', e)}
            onPointerCancel={(e) => releasePedal('throttle', e)}
            onLostPointerCapture={(e) => releasePedal('throttle', e)}
            style={{
              left: `${touchLayout.throttle.x}%`,
              top: `${touchLayout.throttle.y}%`,
              transform: `translate(-50%, -50%) scale(${touchLayout.throttle.scale})`,
            }}
            className={`pointer-events-auto fixed touch-none flex flex-col items-center justify-between rounded-xl border-2 py-2.5 px-3 font-display text-xs font-bold h-24 w-16 shadow-lg cursor-pointer transition-colors ${
              activeGas
                ? 'border-emerald-300 bg-emerald-600/55 text-white ring-2 ring-emerald-400/70'
                : 'border-emerald-400/55 bg-[#091912]/92 text-emerald-200'
            }`}
          >
            <div className="flex w-full flex-col gap-1 opacity-65">
              <span className="h-0.5 w-full rounded bg-emerald-300" />
              <span className="h-0.5 w-full rounded bg-emerald-300" />
              <span className="h-0.5 w-full rounded bg-emerald-300" />
            </div>
            <span className="tracking-wider">GAS</span>
          </button>

          {/* Brake Pedal */}
          <button
            type="button"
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
            style={{
              left: `${touchLayout.brake.x}%`,
              top: `${touchLayout.brake.y}%`,
              transform: `translate(-50%, -50%) scale(${touchLayout.brake.scale})`,
            }}
            className={`pointer-events-auto fixed touch-none flex flex-col items-center justify-between rounded-xl border-2 py-2.5 px-3 font-display text-xs font-bold h-18 w-16 shadow-lg cursor-pointer transition-colors ${
              activeBrake
                ? 'border-red-300 bg-red-600/55 text-white ring-2 ring-red-400/70'
                : 'border-red-400/55 bg-[#1a0a0d]/92 text-red-200'
            }`}
          >
            <div className="flex w-full flex-col gap-1 opacity-65">
              <span className="h-0.5 w-full rounded bg-red-300" />
              <span className="h-0.5 w-full rounded bg-red-300" />
            </div>
            <span className="tracking-wider">BREK</span>
          </button>

          {/* Dual-Mode Drift E-Brake (while moving) / Handbrake Park (when stopped) */}
          {canShowParkButton ? (
            <button
              type="button"
              onClick={() => {
                setActiveDrift(false);
                onTouchInput({ handbrake: false });
                onToggleParkBrake();
              }}
              style={{
                left: `${touchLayout.handbrake.x}%`,
                top: `${touchLayout.handbrake.y}%`,
                transform: `translate(-50%, -50%) scale(${touchLayout.handbrake.scale})`,
              }}
              className={`pointer-events-auto fixed touch-none flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-3.5 py-2 font-display shadow-lg cursor-pointer transition-colors ${
                telemetry.isParked
                  ? 'border-amber-300 bg-amber-500/40 text-white ring-2 ring-amber-400/60'
                  : 'border-amber-400/60 bg-[#191408]/92 text-amber-300 active:bg-amber-900/60'
              }`}
            >
              <div className="flex items-center gap-1 text-xs font-bold">
                <ParkingSquare className="h-4 w-4" />
                <span>{telemetry.isParked ? 'PARK (P)' : 'HANDBRAKE'}</span>
              </div>
              <span className="text-[9px] font-medium tracking-wide opacity-85">
                {telemetry.isParked ? 'TEKAN LEPAS' : 'TEKAN PARK'}
              </span>
            </button>
          ) : (
            <button
              type="button"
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
              style={{
                left: `${touchLayout.handbrake.x}%`,
                top: `${touchLayout.handbrake.y}%`,
                transform: `translate(-50%, -50%) scale(${touchLayout.handbrake.scale})`,
              }}
              className={`pointer-events-auto fixed touch-none flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-4 py-2 font-display shadow-lg cursor-pointer transition-colors ${
                activeDrift
                  ? 'border-amber-200 bg-amber-500/60 text-white ring-2 ring-amber-300/80'
                  : 'border-amber-400/70 bg-[#1a1306]/92 text-amber-300'
              }`}
            >
              <div className="flex items-center gap-1 text-xs font-black tracking-wide">
                <Zap className="h-4 w-4" />
                <span>DRIFT</span>
              </div>
              <span className="text-[9px] font-semibold tracking-wider opacity-85">
                TAHAN E-BRAKE
              </span>
            </button>
          )}
        </div>
      )}

      {/* Cinematic Replay Playback Control Dock */}
      {!editingLayout && isReplay && !isPhoto && (
        <div className="pointer-events-none relative z-20 flex flex-col items-center pb-3 px-3">
          <div className="pointer-events-auto flex w-[min(920px,96vw)] flex-col gap-2.5 rounded-xl border border-amber-400/35 bg-[#0a0d14]/94 p-3 text-xs">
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

            {/* Camera Angles + Exit Row */}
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

              <div className="flex items-center gap-1.5">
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
        </div>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      {!editingLayout && !isReplay && !isPhoto && (
        <div className="pointer-events-none relative z-20 flex flex-col items-center pb-3 px-3">
          <div
            className={`pointer-events-auto flex flex-col items-center transition-transform duration-200 ease-out ${
              dockCollapsed ? 'translate-y-[calc(100%-30px)]' : 'translate-y-0'
            }`}
          >
            {/* Career Records Leaderboard Popover anchored above bottom dock */}
            {careerOpen && !atmosphereOpen && !settingsOpen && !dockCollapsed && (
              <div className="mb-2 max-h-[66dvh] w-[min(720px,95vw)] overflow-y-auto rounded-xl border border-amber-400/35 bg-[#0a0d14]/96 p-3.5 text-xs text-slate-200 shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-amber-400" />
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

                {/* Career Summary Stats */}
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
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
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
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
            )}

            {/* Atmosphere & Weather Popover anchored above bottom dock */}
            {atmosphereOpen && !settingsOpen && !careerOpen && !dockCollapsed && (
              <div className="mb-2 w-[min(540px,95vw)] rounded-xl border border-sky-400/35 bg-[#0a0d14]/96 p-3.5 text-xs text-slate-200 shadow-2xl">
                <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                  <div className="flex items-center gap-2">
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

                <div className="mt-2.5 flex flex-col gap-2.5">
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
            )}

            {/* Settings Drawer directly anchored above bottom dock */}
            {settingsOpen && !dockCollapsed && (
              <div className="mb-2 max-h-[65dvh] w-[min(680px,95vw)] overflow-y-auto rounded-xl border border-white/12 bg-[#0a0d14]/95 p-4 text-xs text-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                  <span className="font-display text-sm font-bold text-slate-100">
                    Tetapan Stereng, Tombol Skrin, Grafik & FPS
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-tabular text-slate-400">
                      Semasa:{' '}
                      <strong className="text-emerald-400">{telemetry.fps} FPS</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateSettings({
                          steerSensitivityLeft: 1.0,
                          steerSensitivityRight: 1.0,
                          graphicsQuality: 'medium',
                          fpsLimit: 60,
                          tireSmokeEnabled: true,
                        });
                        onUpdateTouchLayout(structuredClone(TOUCH_LAYOUT_PRESETS.classic));
                      }}
                      className="rounded-md border border-white/10 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                    >
                      Set Semula Semua
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* Column 1: Steering Left & Right Sensitivity + Touch Layout Customizer */}
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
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
                      </div>
                    </div>
                  </div>

                  {/* Column 2: Graphics Quality, FPS Limit & Fullscreen Landscape */}
                  <div className="flex flex-col gap-3">
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="font-semibold text-slate-200">Kualiti Grafik</span>
                        <span className="text-[11px] text-slate-400">
                          {settings.graphicsQuality === 'low'
                            ? 'Tiada bayang · Resolusi ringan'
                            : settings.graphicsQuality === 'medium'
                              ? 'Bayang 1024p · Seimbang'
                              : 'Bayang 2048p · Penuh'}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-900 p-1">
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
                              onUpdateSettings({ ...settings, graphicsQuality: g.id })
                            }
                            className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                              settings.graphicsQuality === g.id
                                ? 'bg-slate-100 font-semibold text-slate-950'
                                : 'text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            {g.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="font-semibold text-slate-200">Had FPS</span>
                        <span className="text-[11px] text-slate-400">
                          Elak tersekat & haba GPU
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

                    <div className="flex items-center justify-between rounded-lg border border-white/10 bg-slate-900/75 px-2.5 py-2">
                      <div className="flex items-center gap-2">
                        <Wind className="h-3.5 w-3.5 text-sky-300" />
                        <span className="font-semibold text-slate-200">Asap Tayar Drift</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            ...settings,
                            tireSmokeEnabled: !settings.tireSmokeEnabled,
                          })
                        }
                        className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                          settings.tireSmokeEnabled
                            ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50'
                            : 'border border-white/15 bg-slate-900 text-slate-400'
                        }`}
                      >
                        {settings.tireSmokeEnabled ? 'ON · Aktif' : 'OFF · Mati'}
                      </button>
                    </div>

                    <div className="border-t border-white/10 pt-2.5 flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={onToggleFullscreen}
                        className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-slate-900 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-800 cursor-pointer"
                      >
                        {isFullscreen ? (
                          <>
                            <Minimize2 className="h-3.5 w-3.5 text-amber-400" />
                            <span>Keluar Mod Skrin Penuh</span>
                          </>
                        ) : (
                          <>
                            <Maximize2 className="h-3.5 w-3.5 text-amber-400" />
                            <span>Aktifkan Skrin Penuh Landskap (F)</span>
                          </>
                        )}
                      </button>
                      <div className="border-t border-white/10 pt-2.5">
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
                        <span>Mod Landskap: Sentiasa Aktif</span>
                        <PWAInstallButton />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Collapse/Expand Drawer Handle */}
            <button
              type="button"
              onClick={onToggleDock}
              className="flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/12 bg-[#0a0d14]/92 px-3.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  <span>Papar Kawalan (H)</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  <span>Sembunyi Kawalan (H)</span>
                </>
              )}
            </button>

            {/* Main Dock Bar */}
            <div className="flex max-w-[min(1180px,97vw)] flex-wrap items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-white/12 bg-[#0a0d14]/92 px-2.5 py-2">
              {/* Mode & Bot Difficulty Switcher */}
              <div className="flex items-center gap-1 rounded-lg bg-slate-900/90 p-1">
                <button
                  type="button"
                  onClick={() => onSelectGameMode(gameMode === 'race' ? 'solo' : 'race')}
                  className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    gameMode === 'race'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                  }`}
                  title="Tukar antara Drift Solo & Lumba vs Bot"
                >
                  <Swords className="h-3.5 w-3.5" />
                  <span>{gameMode === 'race' ? `Bot Lv.${botLevel}` : 'Solo'}</span>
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
              <div className="flex items-center gap-1 rounded-lg bg-slate-900/90 p-1">
                {TRACK_MAPS.map((m) => {
                  const active = m.id === selectedMap;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSelectMap(m.id)}
                      className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
              <div className="flex items-center gap-1 rounded-lg bg-slate-900/90 p-1">
                {JAPANESE_CARS.map((car) => {
                  const active = car.id === selectedCar;
                  return (
                    <button
                      key={car.id}
                      type="button"
                      onClick={() => onSelectCar(car.id)}
                      className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-slate-100 text-slate-950'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      {car.id === 'ae86'
                        ? 'AE86'
                        : car.id === 's15'
                          ? 'Silvia S15'
                          : car.id === 'fd3s'
                            ? 'RX-7'
                            : 'GT-R R34'}
                    </button>
                  );
                })}
              </div>

              <div className="hidden h-5 w-px bg-white/10 sm:block" />

              {/* Camera Preset Selector */}
              <div className="flex items-center gap-1 rounded-lg bg-slate-900/90 p-1">
                <Camera className="ml-1 mr-0.5 h-3.5 w-3.5 text-slate-400 shrink-0" />
                {(
                  [
                    { id: 'chase', label: 'Kejar' },
                    { id: 'drift', label: 'Drift' },
                    { id: 'hood', label: 'Bonet' },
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
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (settingsOpen) onToggleSettings();
                    setCareerOpen(false);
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
                    setAtmosphereOpen(false);
                    setCareerOpen(false);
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
                  onClick={onToggleFullscreen}
                  className={`flex items-center justify-center rounded-lg border p-1.5 cursor-pointer ${
                    isFullscreen
                      ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                      : 'border-white/10 bg-slate-900 text-slate-200 hover:bg-slate-800'
                  }`}
                  aria-label="Skrin Penuh Landskap"
                  title="Skrin Penuh Landskap (F)"
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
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
                  onClick={() =>
                    onUpdateSettings({
                      ...settings,
                      tireSmokeEnabled: !settings.tireSmokeEnabled,
                    })
                  }
                  className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    settings.tireSmokeEnabled
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                      : 'border-white/10 bg-slate-900 text-slate-400 hover:bg-slate-800'
                  }`}
                  aria-label="Hidup atau Matikan Asap Tayar Drift"
                  title="Hidup / Matikan Asap Tayar Drift"
                >
                  <Wind className="h-3.5 w-3.5" />
                  <span>{settings.tireSmokeEnabled ? 'Asap ON' : 'Asap OFF'}</span>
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
          </div>
        </div>
      )}
    </div>
  );
};
