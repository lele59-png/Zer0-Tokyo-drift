import { WeatherMode } from '../types/game';

export class DriftAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  private screechGain: GainNode | null = null;
  private screechFilter: BiquadFilterNode | null = null;

  // Tribute music bus (plays ONLY user-uploaded MP3 / audio file)
  private musicBus: GainNode | null = null;
  private tributeRunning = false;
  private tributeEmphasis: 'idle' | 'cruise' | 'cinematic' = 'idle';

  // Optional custom local MP3 / audio file loaded by user
  private customAudioEl: HTMLAudioElement | null = null;
  private customAudioUrl: string | null = null;
  private customAudioName: string | null = null;
  private customSourceNode: MediaElementAudioSourceNode | null = null;
  private customMusicGain: GainNode | null = null;

  private muted = false;
  private backgrounded = typeof document !== 'undefined' ? document.hidden : false;
  private engineActive = false;
  private initialized = false;
  private prevThrottle = false;
  private streamDest: MediaStreamAudioDestinationNode | null = null;

  public unlock(): void {
    if (this.backgrounded) return;

    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (
        this.tributeRunning &&
        this.customAudioEl &&
        this.customAudioEl.paused &&
        !this.muted
      ) {
        void this.customAudioEl.play().catch(() => {
          // Ignore autoplay restriction until interaction
        });
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = this.muted || this.backgrounded ? 0 : 0.35;
    master.connect(ctx.destination);
    try {
      if (typeof ctx.createMediaStreamDestination === 'function') {
        const dest = ctx.createMediaStreamDestination();
        master.connect(dest);
        this.streamDest = dest;
      }
    } catch {
      this.streamDest = null;
    }
    this.masterGain = master;

    // Music bus for user-uploaded MP3 / audio file
    const musicBus = ctx.createGain();
    musicBus.gain.value = 0.78;
    musicBus.connect(master);
    this.musicBus = musicBus;

    const customGain = ctx.createGain();
    customGain.gain.value = 0.92;
    customGain.connect(musicBus);
    this.customMusicGain = customGain;

    // Engine harmonic pair (silent until engineActive is enabled during active play)
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    filter.Q.value = 2.5;

    const engGain = ctx.createGain();
    engGain.gain.value = 0;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 55;

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 110;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(engGain);
    engGain.connect(master);

    osc1.start();
    osc2.start();

    this.engineOsc1 = osc1;
    this.engineOsc2 = osc2;
    this.engineFilter = filter;
    this.engineGain = engGain;

    // Tire screech white-noise loop
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const screechFilter = ctx.createBiquadFilter();
    screechFilter.type = 'bandpass';
    screechFilter.frequency.value = 1350;
    screechFilter.Q.value = 5.5;

    const screechGain = ctx.createGain();
    screechGain.gain.value = 0;

    noise.connect(screechFilter);
    screechFilter.connect(screechGain);
    screechGain.connect(master);
    noise.start();

    this.screechFilter = screechFilter;
    this.screechGain = screechGain;
    this.initialized = true;

    if (this.customAudioEl && !this.customSourceNode) {
      this.attachCustomAudioElementToGraph(this.customAudioEl);
    }
    if (this.tributeRunning && this.customAudioEl && this.customAudioEl.paused && !this.muted) {
      void this.customAudioEl.play().catch(() => {
        // Ignore autoplay restriction until interaction
      });
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      const target = muted || this.backgrounded ? 0 : 0.35;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
    }
    if (muted && this.customAudioEl && !this.customAudioEl.paused) {
      this.customAudioEl.pause();
    } else if (
      !muted &&
      !this.backgrounded &&
      this.tributeRunning &&
      this.customAudioEl &&
      this.customAudioEl.paused
    ) {
      void this.customAudioEl.play().catch(() => {
        // Ignore autoplay restriction
      });
    }
  }

  public setBackgrounded(hidden: boolean): void {
    if (this.backgrounded === hidden) return;
    this.backgrounded = hidden;

    if (hidden) {
      this.prevThrottle = false;
      if (this.customAudioEl && !this.customAudioEl.paused) {
        this.customAudioEl.pause();
      }
      if (this.ctx) {
        const now = this.ctx.currentTime;
        if (this.engineGain) {
          this.engineGain.gain.cancelScheduledValues(now);
          this.engineGain.gain.setValueAtTime(0, now);
        }
        if (this.screechGain) {
          this.screechGain.gain.cancelScheduledValues(now);
          this.screechGain.gain.setValueAtTime(0, now);
        }
        if (this.masterGain) {
          this.masterGain.gain.cancelScheduledValues(now);
          this.masterGain.gain.setValueAtTime(0, now);
        }
        if (this.ctx.state === 'running') {
          void this.ctx.suspend();
        }
      }
    } else {
      if (this.ctx) {
        const now = this.ctx.currentTime;
        if (this.masterGain) {
          this.masterGain.gain.cancelScheduledValues(now);
          this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.35, now);
        }
        if (!this.engineActive) {
          if (this.engineGain) this.engineGain.gain.setValueAtTime(0, now);
          if (this.screechGain) this.screechGain.gain.setValueAtTime(0, now);
        }
        if (
          this.ctx.state === 'suspended' &&
          !this.muted &&
          (this.engineActive || (this.tributeRunning && Boolean(this.customAudioEl)))
        ) {
          void this.ctx.resume();
        }
      }
      if (
        this.tributeRunning &&
        this.engineActive &&
        this.customAudioEl &&
        this.customAudioEl.paused &&
        !this.muted
      ) {
        void this.customAudioEl.play().catch(() => {
          // Ignore autoplay restriction until interaction
        });
      }
    }
  }

  public setEngineActive(active: boolean): void {
    this.engineActive = active;
    if (!active) {
      this.prevThrottle = false;
      if (this.ctx && this.initialized) {
        const now = this.ctx.currentTime;
        if (this.engineGain) {
          this.engineGain.gain.setTargetAtTime(0, now, 0.02);
        }
        if (this.screechGain) {
          this.screechGain.gain.setTargetAtTime(0, now, 0.02);
        }
      }
    }
  }

  public setTributeMusicEmphasis(level: 'idle' | 'cruise' | 'cinematic'): void {
    this.tributeEmphasis = level;
    if (this.musicBus && this.ctx) {
      const target = level === 'cinematic' ? 0.96 : level === 'cruise' ? 0.68 : 0.45;
      this.musicBus.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
    }
  }

  public isTributeMusicPlaying(): boolean {
    return Boolean(
      this.tributeRunning &&
        this.customAudioEl &&
        !this.customAudioEl.paused &&
        !this.backgrounded &&
        !this.muted,
    );
  }

  public getCustomAudioName(): string | null {
    return this.customAudioName;
  }

  private attachCustomAudioElementToGraph(el: HTMLAudioElement): void {
    if (!this.ctx || !this.customMusicGain) return;
    try {
      this.customSourceNode?.disconnect();
      this.customSourceNode = this.ctx.createMediaElementSource(el);
      this.customSourceNode.connect(this.customMusicGain);
    } catch {
      // Fallback: leave element connected directly if already bound
    }
  }

  public setCustomTributeAudioFile(file: File | null): string | null {
    if (this.customAudioEl) {
      this.customAudioEl.pause();
      this.customAudioEl.src = '';
    }
    if (this.customSourceNode) {
      try {
        this.customSourceNode.disconnect();
      } catch {
        // ignore disconnect errors
      }
      this.customSourceNode = null;
    }
    if (this.customAudioUrl) {
      URL.revokeObjectURL(this.customAudioUrl);
      this.customAudioUrl = null;
    }

    if (!file) {
      this.customAudioEl = null;
      this.customAudioName = null;
      this.tributeRunning = false;
      return null;
    }

    const url = URL.createObjectURL(file);
    const audioEl = new Audio(url);
    audioEl.loop = true;
    audioEl.preload = 'auto';
    audioEl.crossOrigin = 'anonymous';
    this.customAudioEl = audioEl;
    this.customAudioUrl = url;
    this.customAudioName = file.name;

    if (this.initialized) {
      this.attachCustomAudioElementToGraph(audioEl);
    }
    if (this.tributeRunning && !this.backgrounded && !this.muted) {
      void audioEl.play().catch(() => {
        // Autoplay might wait for user click
      });
    }
    return file.name;
  }

  public startTributeMusic(restart = false): void {
    if (!this.customAudioEl) {
      this.tributeRunning = false;
      return;
    }
    if (restart) {
      this.customAudioEl.currentTime = 0;
    }
    this.tributeRunning = true;
    if (this.backgrounded || this.muted) return;

    this.unlock();
    void this.customAudioEl.play().catch(() => {
      // Autoplay might wait for user click
    });
  }

  public stopTributeMusic(): void {
    this.tributeRunning = false;
    if (this.customAudioEl && !this.customAudioEl.paused) {
      this.customAudioEl.pause();
    }
  }

  public update(
    rpmRatio: number,
    throttle: boolean | number,
    slipIntensity: number,
    weather: WeatherMode = 'clear',
    engineRunning = true,
    previewIdle = false,
  ): void {
    if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const throttleAmt =
      typeof throttle === 'number'
        ? Math.min(1, Math.max(0, throttle))
        : throttle
          ? 1
          : 0;
    const throttleActive = throttleAmt > 0.04;

    if (this.backgrounded || (!this.engineActive && !previewIdle) || this.muted) {
      if (this.engineGain) {
        this.engineGain.gain.setTargetAtTime(0, now, 0.02);
      }
      if (this.screechGain) {
        this.screechGain.gain.setTargetAtTime(0, now, 0.02);
      }
      this.prevThrottle = false;
      return;
    }

    const engDuck =
      previewIdle
        ? 0.48
        : this.tributeEmphasis === 'cinematic'
          ? 0.42
          : this.tributeEmphasis === 'cruise'
            ? 0.72
            : 1.0;

    if (this.engineOsc1 && this.engineOsc2 && this.engineFilter && this.engineGain) {
      if (!engineRunning) {
        this.engineGain.gain.setTargetAtTime(0, now, 0.03);
      } else {
        const clampedRpm = Math.min(1.08, Math.max(0.05, rpmRatio));
        const baseFreq = 38 + Math.pow(clampedRpm, 1.08) * 205;
        this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.018);
        this.engineOsc2.frequency.setTargetAtTime(baseFreq * 2.02, now, 0.018);
        this.engineFilter.frequency.setTargetAtTime(
          220 + clampedRpm * 1850 + throttleAmt * 620,
          now,
          0.025,
        );
        this.engineGain.gain.setTargetAtTime(
          (0.11 + clampedRpm * 0.06 + throttleAmt * 0.13) * engDuck,
          now,
          0.03,
        );
      }
    }

    // Turbo blow-off flutter on lift-off at high RPM (only while engine running)
    if (engineRunning && this.prevThrottle && !throttleActive && rpmRatio > 0.62) {
      this.playBlowOff();
    }
    this.prevThrottle = engineRunning ? throttleActive : false;

    if (this.screechGain && this.screechFilter) {
      const screechScale = (weather === 'snow' ? 0.16 : weather === 'rain' ? 0.21 : 0.28) * engDuck;
      const baseFreq = weather === 'snow' ? 680 : weather === 'rain' ? 820 : 1150;
      const targetScreech = previewIdle ? 0 : Math.min(screechScale, slipIntensity * screechScale);
      this.screechGain.gain.setTargetAtTime(targetScreech, now, 0.04);
      this.screechFilter.frequency.setTargetAtTime(
        baseFreq + slipIntensity * 650,
        now,
        0.06,
      );
    }
  }

  public playImpact(): void {
    if (!this.initialized || !this.ctx || !this.masterGain || this.muted || this.backgrounded || !this.engineActive) {
      return;
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.18);
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playRaceTone(isGo: boolean): void {
    if (!this.initialized || !this.ctx || !this.masterGain || this.muted || this.backgrounded) {
      return;
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isGo ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isGo ? 880 : 520, now);
    gain.gain.setValueAtTime(isGo ? 0.24 : 0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.34 : 0.16));
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + (isGo ? 0.35 : 0.17));
  }

  private playBlowOff(): void {
    if (!this.ctx || !this.masterGain || this.muted || this.backgrounded || !this.engineActive) {
      return;
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1850, now);
    osc.frequency.exponentialRampToValueAtTime(750, now + 0.16);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playStarterStart(): void {
    if (!this.initialized || !this.ctx || !this.masterGain || this.muted || this.backgrounded) {
      return;
    }
    const now = this.ctx.currentTime;
    // Starter crank pulses
    for (let i = 0; i < 2; i++) {
      const t0 = now + i * 0.11;
      const crankOsc = this.ctx.createOscillator();
      const crankGain = this.ctx.createGain();
      crankOsc.type = 'sawtooth';
      crankOsc.frequency.setValueAtTime(92, t0);
      crankOsc.frequency.linearRampToValueAtTime(128, t0 + 0.09);
      crankGain.gain.setValueAtTime(0.14, t0);
      crankGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.095);
      crankOsc.connect(crankGain);
      crankGain.connect(this.masterGain);
      crankOsc.start(t0);
      crankOsc.stop(t0 + 0.1);
    }

    // Engine fire-up bark
    const tFire = now + 0.21;
    const fireOsc = this.ctx.createOscillator();
    const fireFilter = this.ctx.createBiquadFilter();
    const fireGain = this.ctx.createGain();
    fireOsc.type = 'sawtooth';
    fireOsc.frequency.setValueAtTime(64, tFire);
    fireOsc.frequency.exponentialRampToValueAtTime(165, tFire + 0.14);
    fireOsc.frequency.exponentialRampToValueAtTime(66, tFire + 0.44);
    fireFilter.type = 'lowpass';
    fireFilter.frequency.setValueAtTime(950, tFire);
    fireGain.gain.setValueAtTime(0.01, tFire);
    fireGain.gain.linearRampToValueAtTime(0.28, tFire + 0.08);
    fireGain.gain.exponentialRampToValueAtTime(0.001, tFire + 0.46);
    fireOsc.connect(fireFilter);
    fireFilter.connect(fireGain);
    fireGain.connect(this.masterGain);
    fireOsc.start(tFire);
    fireOsc.stop(tFire + 0.48);
  }

  public playIgnitionFail(): void {
    if (!this.initialized || !this.ctx || !this.masterGain || this.muted || this.backgrounded) {
      return;
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.setValueAtTime(160, now + 0.06);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playEngineStall(): void {
    if (!this.initialized || !this.ctx || !this.masterGain || this.muted || this.backgrounded) {
      return;
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(76, now);
    osc.frequency.exponentialRampToValueAtTime(26, now + 0.28);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, now);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playGearShift(isManual: boolean): void {
    if (!this.initialized || !this.ctx || !this.masterGain || this.muted || this.backgrounded) {
      return;
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isManual ? 240 : 175, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.065);
    gain.gain.setValueAtTime(isManual ? 0.16 : 0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playGearGrind(): void {
    if (!this.initialized || !this.ctx || !this.masterGain || this.muted || this.backgrounded) {
      return;
    }
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(310, now);
    osc1.frequency.linearRampToValueAtTime(195, now + 0.26);

    osc2.type = 'square';
    osc2.frequency.setValueAtTime(485, now);
    osc2.frequency.linearRampToValueAtTime(260, now + 0.26);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(920, now);
    filter.Q.setValueAtTime(3.2, now);

    gain.gain.setValueAtTime(0.26, now);
    gain.gain.setValueAtTime(0.22, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.29);
    osc2.stop(now + 0.29);
  }

  public playRevLimiter(): void {
    if (!this.initialized || !this.ctx || !this.masterGain || this.muted || this.backgrounded || !this.engineActive) {
      return;
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public getAudioStreamTrack(): MediaStreamTrack | null {
    if (!this.initialized || !this.streamDest || this.muted || this.backgrounded) return null;
    const tracks = this.streamDest.stream.getAudioTracks();
    return tracks.length > 0 ? tracks[0] : null;
  }

  public dispose(): void {
    this.stopTributeMusic();
    if (this.customAudioEl) {
      this.customAudioEl.pause();
      this.customAudioEl.src = '';
      this.customAudioEl = null;
    }
    if (this.customAudioUrl) {
      URL.revokeObjectURL(this.customAudioUrl);
      this.customAudioUrl = null;
    }
    this.streamDest = null;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.initialized = false;
  }
}
