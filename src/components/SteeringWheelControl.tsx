import React, { useEffect, useRef, useState } from 'react';

interface SteeringWheelControlProps {
  onSteerChange: (steerAnalog: number) => void;
  disabled?: boolean;
  externalAngleDeg?: number;
  isLandscapeRotated?: boolean;
}

export const SteeringWheelControl: React.FC<SteeringWheelControlProps> = ({
  onSteerChange,
  disabled = false,
  externalAngleDeg,
  isLandscapeRotated = false,
}) => {
  const [steerVal, setSteerVal] = useState(0); // -1 (right) .. +1 (left)
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    baseSteer: number;
    centerX: number;
    radius: number;
  } | null>(null);

  const applySteer = (next: number) => {
    const clamped = Math.max(-1, Math.min(1, next));
    setSteerVal(clamped);
    onSteerChange(clamped);
  };

  useEffect(() => {
    if (disabled) {
      dragRef.current = null;
      setIsDragging(false);
      setSteerVal(0);
      onSteerChange(0);
    }
  }, [disabled, onSteerChange]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();

    const rect = e.currentTarget.getBoundingClientRect();
    const pointerCoord = isLandscapeRotated ? e.clientY : e.clientX;
    const centerX = isLandscapeRotated
      ? rect.top + rect.height / 2
      : rect.left + rect.width / 2;
    const radius = Math.max(
      40,
      (isLandscapeRotated ? rect.height : rect.width) / 2,
    );
    const dxFromCenter = pointerCoord - centerX;

    // Gentle tap-zone bias if user taps left/right rim directly, while preserving smooth drag
    let baseSteer = 0;
    if (Math.abs(dxFromCenter) > radius * 0.25) {
      baseSteer = Math.max(-0.72, Math.min(0.72, (-dxFromCenter / radius) * 0.78));
    }

    dragRef.current = {
      pointerId: e.pointerId,
      startX: pointerCoord,
      baseSteer,
      centerX,
      radius,
    };
    setIsDragging(true);

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture is unavailable
    }
    applySteer(baseSteer);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    e.preventDefault();

    const pointerCoord = isLandscapeRotated ? e.clientY : e.clientX;
    const deltaX = pointerCoord - drag.startX;
    // Left drag (negative deltaX) => positive steer (+1 left)
    const nextSteer = drag.baseSteer + -deltaX / (drag.radius * 0.88);
    applySteer(nextSteer);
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
    applySteer(0);
  };

  const visualRotationDeg =
    externalAngleDeg !== undefined ? externalAngleDeg : -steerVal * 115;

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
      className="relative flex h-28 w-28 sm:h-32 sm:w-32 touch-none select-none items-center justify-center rounded-full cursor-grab active:cursor-grabbing"
    >
      {/* Subtle dark backing ring for crisp contrast over asphalt */}
      <div
        className={`pointer-events-none absolute inset-1 rounded-full transition-colors ${
          isDragging || Math.abs(steerVal) > 0.08
            ? 'bg-[#070a10]/80 border-2 border-amber-400/70'
            : 'bg-[#070a10]/65 border border-white/15'
        }`}
      />

      {/* Rotating JDM 3-Spoke Deep-Dish Steering Wheel SVG */}
      <svg
        viewBox="0 0 120 120"
        className="pointer-events-none relative h-full w-full drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)] transition-transform duration-75 ease-out"
        style={{ transform: `rotate(${visualRotationDeg}deg)` }}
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

        {/* Red 12-o'clock JDM Centering Stripe */}
        <rect
          x="56.5"
          y="6"
          width="7"
          height="12"
          rx="1.5"
          fill="#ef4444"
          stroke="#fee2e2"
          strokeWidth="0.6"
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
      <span className="pointer-events-none absolute -bottom-3 rounded bg-[#0a0d14]/90 px-2 py-0.5 font-display text-[10px] font-bold tracking-wider text-slate-300 border border-white/10">
        STERENG
      </span>
    </div>
  );
};
