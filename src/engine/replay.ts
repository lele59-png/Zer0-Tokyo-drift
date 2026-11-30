import { AtmosphereMode, CarId, TrackMapId } from '../types/game';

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

interface PendingBestCapture {
  points: number;
  peakAngle: number;
  startTime: number;
  endTime: number;
  carId: CarId;
  carName: string;
  atmosphere: AtmosphereMode;
  mapId: TrackMapId;
}

const SAMPLE_INTERVAL = 1 / 30; // 30 Hz recording
const MAX_RECENT_FRAMES = 1500; // ~50 seconds rolling buffer

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export class ReplayRecorder {
  private elapsed = 0;
  private sampleAccum = 0;
  private recentBuffer: ReplayFrame[] = [];
  private bestClip: ReplayClip | null = null;

  private activeDriftStartTime: number | null = null;
  private activeDriftPeakAngle = 0;
  private pendingCapture: PendingBestCapture | null = null;

  public recordStep(
    dt: number,
    frameData: Omit<ReplayFrame, 'time'>,
    carId: CarId,
    carName: string,
    atmosphere: AtmosphereMode,
    mapId: TrackMapId,
  ): void {
    this.elapsed += dt;
    this.sampleAccum += dt;

    if (frameData.isDrifting) {
      if (this.activeDriftStartTime === null) {
        this.activeDriftStartTime = Math.max(0, this.elapsed - 2.2);
        this.activeDriftPeakAngle = frameData.slipAngleDeg;
      } else if (frameData.slipAngleDeg > this.activeDriftPeakAngle) {
        this.activeDriftPeakAngle = frameData.slipAngleDeg;
      }
    }

    if (this.sampleAccum >= SAMPLE_INTERVAL || this.recentBuffer.length === 0) {
      this.sampleAccum = 0;
      this.recentBuffer.push({
        time: this.elapsed,
        ...frameData,
      });
      if (this.recentBuffer.length > MAX_RECENT_FRAMES) {
        this.recentBuffer.shift();
      }
    }

    if (this.pendingCapture && this.elapsed >= this.pendingCapture.endTime) {
      this.commitPendingCapture();
    }

    // Keep track of car/map updates for pending capture
    if (
      this.pendingCapture &&
      (this.pendingCapture.carId !== carId || this.pendingCapture.mapId !== mapId)
    ) {
      this.commitPendingCapture();
    }
    void carName;
    void atmosphere;
  }

  public notifyDriftEnded(
    bankedPoints: number,
    carId: CarId,
    carName: string,
    atmosphere: AtmosphereMode,
    mapId: TrackMapId,
  ): void {
    const startTime =
      this.activeDriftStartTime ?? Math.max(0, this.elapsed - 6.0);
    const peakAngle = this.activeDriftPeakAngle;
    this.activeDriftStartTime = null;
    this.activeDriftPeakAngle = 0;

    if (bankedPoints < 120) return;

    const currentBest = Math.max(
      this.bestClip?.points ?? 0,
      this.pendingCapture?.points ?? 0,
    );

    if (bankedPoints > currentBest) {
      this.pendingCapture = {
        points: bankedPoints,
        peakAngle: Math.round(peakAngle),
        startTime: Math.max(0, startTime),
        endTime: this.elapsed + 1.4,
        carId,
        carName,
        atmosphere,
        mapId,
      };
    }
  }

  public commitPendingCapture(): void {
    if (!this.pendingCapture) return;
    const cap = this.pendingCapture;
    this.pendingCapture = null;

    const sliced = this.recentBuffer.filter(
      (f) => f.time >= cap.startTime && f.time <= cap.endTime,
    );
    if (sliced.length < 15) return;

    const baseTime = sliced[0].time;
    const normalized: ReplayFrame[] = sliced.map((f) => ({
      ...f,
      time: f.time - baseTime,
    }));
    const duration = normalized[normalized.length - 1].time;

    this.bestClip = {
      carId: cap.carId,
      carName: cap.carName,
      atmosphere: cap.atmosphere,
      mapId: cap.mapId,
      points: cap.points,
      peakAngle: cap.peakAngle,
      duration,
      frames: normalized,
    };
  }

  public peekBestPoints(): number {
    return Math.max(
      this.bestClip?.points ?? 0,
      this.pendingCapture?.points ?? 0,
    );
  }

  public getBestClip(): ReplayClip | null {
    if (this.pendingCapture) {
      this.commitPendingCapture();
    }
    return this.bestClip;
  }

  public getRecentClip(
    carId: CarId,
    carName: string,
    atmosphere: AtmosphereMode,
    mapId: TrackMapId,
  ): ReplayClip | null {
    if (this.recentBuffer.length < 30) return null;
    const tail = this.recentBuffer.slice(-750); // last ~25 seconds
    const baseTime = tail[0].time;
    const normalized = tail.map((f) => ({ ...f, time: f.time - baseTime }));
    const duration = normalized[normalized.length - 1].time;
    if (duration < 1.5) return null;

    let maxPts = 0;
    let maxAng = 0;
    for (const f of normalized) {
      if (f.activeDriftPoints > maxPts) maxPts = f.activeDriftPoints;
      if (f.slipAngleDeg > maxAng) maxAng = f.slipAngleDeg;
    }

    return {
      carId,
      carName,
      atmosphere,
      mapId,
      points: maxPts,
      peakAngle: Math.round(maxAng),
      duration,
      frames: normalized,
    };
  }

  public getRecentDuration(): number {
    if (this.recentBuffer.length < 2) return 0;
    return Math.min(
      25,
      this.recentBuffer[this.recentBuffer.length - 1].time -
        this.recentBuffer[0].time,
    );
  }

  public reset(): void {
    this.elapsed = 0;
    this.sampleAccum = 0;
    this.recentBuffer = [];
    this.activeDriftStartTime = null;
    this.activeDriftPeakAngle = 0;
    this.pendingCapture = null;
  }
}

export function sampleReplayClip(
  clip: ReplayClip,
  timeSec: number,
  out: ReplayFrame,
): void {
  const frames = clip.frames;
  if (frames.length === 0) return;
  if (timeSec <= 0 || frames.length === 1) {
    Object.assign(out, frames[0]);
    return;
  }
  const last = frames[frames.length - 1];
  if (timeSec >= last.time) {
    Object.assign(out, last);
    return;
  }

  // Binary search for bracketing frames
  let lo = 0;
  let hi = frames.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].time <= timeSec) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const a = frames[lo];
  const b = frames[hi];
  const span = b.time - a.time;
  const alpha = span > 1e-5 ? (timeSec - a.time) / span : 0;

  out.time = timeSec;
  out.posX = lerp(a.posX, b.posX, alpha);
  out.posY = lerp(a.posY, b.posY, alpha);
  out.posZ = lerp(a.posZ, b.posZ, alpha);
  out.yaw = lerpAngle(a.yaw, b.yaw, alpha);
  out.steerAngle = lerp(a.steerAngle, b.steerAngle, alpha);
  out.bodyRoll = lerp(a.bodyRoll, b.bodyRoll, alpha);
  out.bodyPitch = lerp(a.bodyPitch, b.bodyPitch, alpha);
  out.wheelSpin = lerp(a.wheelSpin, b.wheelSpin, alpha);
  out.speedKmh = Math.round(lerp(a.speedKmh, b.speedKmh, alpha));
  out.rpmRatio = lerp(a.rpmRatio, b.rpmRatio, alpha);
  out.gear = alpha < 0.5 ? a.gear : b.gear;
  out.slipAngleDeg = Math.round(lerp(a.slipAngleDeg, b.slipAngleDeg, alpha));
  out.isDrifting = alpha < 0.5 ? a.isDrifting : b.isDrifting;
  out.activeDriftPoints = Math.round(
    lerp(a.activeDriftPoints, b.activeDriftPoints, alpha),
  );
  out.comboMultiplier = alpha < 0.5 ? a.comboMultiplier : b.comboMultiplier;
  out.exhaustFlame = a.exhaustFlame || b.exhaustFlame;
  out.throttle = alpha < 0.5 ? a.throttle : b.throttle;
  out.brake = alpha < 0.5 ? a.brake : b.brake;
  out.handbrake = alpha < 0.5 ? a.handbrake : b.handbrake;
  out.steerAnalog = lerp(a.steerAnalog, b.steerAnalog, alpha);
}
