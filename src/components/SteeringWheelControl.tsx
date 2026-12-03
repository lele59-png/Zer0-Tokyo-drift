import React, { useEffect, useRef, useState } from 'react';

interface SteeringWheelControlProps {
  onSteerChange: (steerAnalog: number) => void;
  disabled?: boolean;
  externalAngleDeg?: number;
}

const FULL_LOCK_DEG = 165;

export const SteeringWheelControl: React.FC<SteeringWheelControlProps> = React.memo(({
  onSteerChange,
  disabled = false,
  externalAngleDeg,
}) => {
  const [steerVal, setSteerVal] = useState(0); // -1 (right) .. +1 (left)
  const [visualAngleDeg, setVisualAngleDeg] = useState(0); // unbounded rotation degrees
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{
    pointerId: number;
    lastAngleDeg: number;
    totalRotationDeg: number;
  } | null>(null);

  const applySteerFromAngle = (rotDeg: number) => {
    // Clockwise (+rotDeg) steers right (-1); counter-clockwise (-rotDeg) steers left (+1)
    const clamped = Math.max(-1, Math.min(1, -rotDeg / FULL_LOCK_DEG));
    setSteerVal(clamped);
    onSteerChange(clamped);
  };

  useEffect(() => {
    const resetSteer = () => {
      if (!dragRef.current) return;
      dragRef.current = null;
      setIsDragging(false);
      setVisualAngleDeg(0);
      setSteerVal(0);
      onSteerChange(0);
    };

    if (disabled) {
      dragRef.current = null;
      setIsDragging(false);
      setVisualAngleDeg(0);
      setSteerVal(0);
      onSteerChange(0);
    }

    const onVisibilityChange = () => {
      if (document.hidden) resetSteer();
    };

    window.addEventListener('blur', resetSteer);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('blur', resetSteer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [disabled, onSteerChange]);

  const getPointerAngleFromCenter = (
    e: React.PointerEvent<HTMLDivElement>,
  ): { angleDeg: number; dist: number } => {
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const dx = e.clientX - centerX;
    const dy = e.clientY - centerY;
    const dist = Math.hypot(dx, dy);
    // 0° at 12-o'clock (top), +90° at 3-o'clock (right), ±180° at 6-o'clock, -90° at 9-o'clock
    const angleDeg = Math.atan2(dx, -dy) * (180 / Math.PI);
    return { angleDeg, dist };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();

    const { angleDeg, dist } = getPointerAngleFromCenter(e);
    // Rotate the red 12-o'clock marker straight to the touching finger's angle
    const startRotationDeg = dist >= 8 ? angleDeg : 0;

    dragRef.current = {
      pointerId: e.pointerId,
      lastAngleDeg: angleDeg,
      totalRotationDeg: startRotationDeg,
    };
    setIsDragging(true);
    setVisualAngleDeg(startRotationDeg);

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture is unavailable
    }
    applySteerFromAngle(startRotationDeg);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    e.preventDefault();

    const { angleDeg, dist } = getPointerAngleFromCenter(e);
    if (dist < 6) return;

    // Shortest signed angular step across the ±180° boundary so rotation is unlimited
    let delta = angleDeg - drag.lastAngleDeg;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;

    drag.totalRotationDeg += delta;
    drag.lastAngleDeg = angleDeg;

    setVisualAngleDeg(drag.totalRotationDeg);
    applySteerFromAngle(drag.totalRotationDeg);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setIsDragging(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore release failure
    }
    setVisualAngleDeg(0);
    applySteerFromAngle(0);
  };

  const displayRotationDeg =
    externalAngleDeg !== undefined ? externalAngleDeg : visualAngleDeg;

  return (
    <div
      role="slider"
      aria-label="Stereng Kereta"
      aria-valuemin={-100}
      aria-valuemax={100}
      aria-valuenow={Math.round(-steerVal * 100)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onLostPointerCapture={handlePointerUp}
      onContextMenu={(e) => e.preventDefault()}
      className="relative flex h-22 w-22 sm:h-26 sm:w-26 lg:h-32 lg:w-32 touch-none select-none items-center justify-center rounded-full cursor-grab active:cursor-grabbing"
    >
      {/* Extended invisible outer touch ring so thumb grabs outside rim still rotate smoothly */}
      <div className="absolute -inset-3.5 rounded-full" />

      {/* Dark backing ring for crisp contrast; parent layout opacity controls transparency */}
      <div
        className={`pointer-events-none absolute inset-1 rounded-full transition-colors ${
          isDragging || Math.abs(steerVal) > 0.08
            ? 'bg-[#070a10]/96 border-2 border-red-500/85'
            : 'bg-[#070a10]/94 border border-white/25'
        }`}
      />

      {/* Rotating JDM 3-Spoke Deep-Dish Steering Wheel SVG */}
      <svg
        viewBox="0 0 120 120"
        className={`pointer-events-none relative h-full w-full drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)] ${
          isDragging ? '' : 'transition-transform duration-150 ease-out'
        }`}
        style={{ transform: `rotate(${displayRotationDeg}deg)` }}
      >
        <defs>
          <linearGradient id="rimLeather" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2c313b" />
            <stop offset="50%" stopColor="#141820" />
            <stop offset="100%" stopColor="#090b10" />
          </linearGradient>
          <linearGradient id="spokeMetal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#94a3b8" />
            <stop offset="50%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
        </defs>

        {/* Left & Right Spoke */}
        <path
          d="M16 54 L46 56 L46 66 L16 66 Z"
          fill="url(#spokeMetal)"
          stroke="#0f172a"
          strokeWidth="1.2"
        />
        <path
          d="M104 54 L74 56 L74 66 L104 66 Z"
          fill="url(#spokeMetal)"
          stroke="#0f172a"
          strokeWidth="1.2"
        />
        {/* Bottom Spoke with Drift Cutout */}
        <path
          d="M52 72 L68 72 L65 104 L55 104 Z"
          fill="url(#spokeMetal)"
          stroke="#0f172a"
          strokeWidth="1.2"
        />
        <circle cx="60" cy="88" r="3" fill="#0b0e14" />

        {/* Outer Leather/Suede Rim */}
        <circle
          cx="60"
          cy="60"
          r="48"
          fill="none"
          stroke="url(#rimLeather)"
          strokeWidth="12"
        />
        {/* Rim Inner Highlight */}
        <circle
          cx="60"
          cy="60"
          r="42.5"
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1"
        />

        {/* Red 12-o'clock JDM Centering Stripe (follows finger) */}
        <rect
          x="55"
          y="4.5"
          width="10"
          height="15"
          rx="2.2"
          fill="#ef4444"
          stroke="#fee2e2"
          strokeWidth="1"
        />

        {/* Center Horn Pad */}
        <circle
          cx="60"
          cy="60"
          r="15"
          fill="#11151d"
          stroke="#475569"
          strokeWidth="1.8"
        />
        <circle
          cx="60"
          cy="60"
          r="9"
          fill="#1b202b"
          stroke="#f59e0b"
          strokeWidth="1.2"
        />
        <circle cx="60" cy="60" r="2.6" fill="#f59e0b" />
      </svg>

      {/* Directional label beneath */}
      <span className="pointer-events-none absolute -bottom-2 rounded bg-[#0a0d14]/90 px-1.5 py-[1px] font-display text-[8px] sm:text-[9px] font-bold tracking-wider text-slate-300 border border-white/10">
        STERENG
      </span>
    </div>
  );
});
