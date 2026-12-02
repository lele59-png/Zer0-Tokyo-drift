import { WeatherMode } from '../types/game';

const TRIBUTE_BPM = 80;
const SIXTEENTH_SEC = 60 / TRIBUTE_BPM / 4; // 0.1875s per 16th note (3.0s per 4/4 bar)

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface TributeBarSpec {
  bassMidi: number;
  padMidis: number[];
  arpMidis: number[];
  melodyNotes: Array<{ step: number; midi: number; dur: number; vel: number }>;
}

// 4-bar emotional Bb-major / G-minor tribute progression (Gm7 -> Bb -> EbMaj7 -> Bb/F)
// Inspired by the iconic "See You Again" piano riff & vocal hook contour
const TRIBUTE_BARS: TributeBarSpec[] = [
  {
    // Bar 1: Gm7 (G3, Bb3, D4, F4)
    bassMidi: 43, // G2
    padMidis: [55, 58, 62, 65],
    arpMidis: [55, 62, 65, 62, 58, 62, 65, 62],
    melodyNotes: [
      { step: 2, midi: 67, dur: 0.48, vel: 0.85 }, // G4
      { step: 4, midi: 70, dur: 0.46, vel: 0.9 },  // Bb4
      { step: 6, midi: 72, dur: 0.56, vel: 0.94 }, // C5
      { step: 9, midi: 74, dur: 0.72, vel: 0.98 }, // D5
      { step: 12, midi: 70, dur: 0.44, vel: 0.82 }, // Bb4
      { step: 14, midi: 67, dur: 0.52, vel: 0.78 }, // G4
    ],
  },
  {
    // Bar 2: Bb (Bb2, F3, Bb3, D4)
    bassMidi: 46, // Bb2
    padMidis: [58, 62, 65, 70],
    arpMidis: [58, 65, 70, 65, 62, 65, 70, 65],
    melodyNotes: [
      { step: 0, midi: 65, dur: 0.78, vel: 0.88 }, // F4
      { step: 4, midi: 67, dur: 0.42, vel: 0.82 }, // G4
      { step: 6, midi: 70, dur: 0.48, vel: 0.88 }, // Bb4
      { step: 8, midi: 74, dur: 0.82, vel: 0.95 }, // D5
      { step: 12, midi: 72, dur: 0.5, vel: 0.86 }, // C5
      { step: 14, midi: 70, dur: 0.55, vel: 0.84 }, // Bb4
    ],
  },
  {
    // Bar 3: EbMaj7 (Eb3, G3, Bb3, D4)
    bassMidi: 39, // Eb2
    padMidis: [51, 58, 62, 67],
    arpMidis: [51, 58, 62, 67, 62, 58, 62, 67],
    melodyNotes: [
      { step: 0, midi: 75, dur: 0.68, vel: 0.95 }, // Eb5 ("Ooh...")
      { step: 4, midi: 74, dur: 0.48, vel: 0.9 },  // D5
      { step: 6, midi: 72, dur: 0.54, vel: 0.88 }, // C5
      { step: 8, midi: 70, dur: 0.82, vel: 0.92 }, // Bb4
      { step: 12, midi: 67, dur: 0.45, vel: 0.82 }, // G4
      { step: 14, midi: 70, dur: 0.48, vel: 0.85 }, // Bb4
    ],
  },
  {
    // Bar 4: Bb/F -> Fsus4 resolution
    bassMidi: 41, // F2
    padMidis: [53, 58, 62, 65],
    arpMidis: [53, 60, 65, 62, 58, 62, 65, 69],
    melodyNotes: [
      { step: 0, midi: 74, dur: 0.72, vel: 0.94 }, // D5
      { step: 4, midi: 72, dur: 0.5, vel: 0.88 },  // C5
      { step: 6, midi: 70, dur: 0.55, vel: 0.86 }, // Bb4
      { step: 9, midi: 69, dur: 0.65, vel: 0.84 }, // A4
      { step: 12, midi: 70, dur: 0.95, vel: 0.92 }, // Bb4
    ],
  },
];

export class DriftAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  private screechGain: GainNode | null = null;
  private screechFilter: BiquadFilterNode | null = null;

  // Tribute music bus & reverb delay
  private musicBus: GainNode | null = null;
  private musicDryGain: GainNode | null = null;
  private musicReverbInput: GainNode | null = null;
  private tributeRunning = false;
  private tributeEmphasis: 'idle' | 'cruise' | 'cinematic' = 'idle';
  private tributeTimerId: number | null = null;
  private tributeStep = 0;
  private tributeNextNoteTime = 0;

  // Optional custom local MP3 / audio file loaded by user
  private customAudioEl: HTMLAudioElement | null = null;
  private customAudioUrl: string | null = null;
  private customAudioName: string | null = null;
  private customSourceNode: MediaElementAudioSourceNode | null = null;
  private customMusicGain: GainNode | null = null;

  private muted = false;
  private initialized = false;
  private prevThrottle = false;
  private streamDest: MediaStreamAudioDestinationNode | null = null;

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (this.tributeRunning && this.customAudioEl && this.customAudioEl.paused) {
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
    master.gain.value = this.muted ? 0 : 0.35;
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

    // Music bus + warm stereo-style tape delay reverb
    const musicBus = ctx.createGain();
    musicBus.gain.value = 0.72;
    musicBus.connect(master);
    this.musicBus = musicBus;

    const musicDry = ctx.createGain();
    musicDry.gain.value = 0.85;
    musicDry.connect(musicBus);
    this.musicDryGain = musicDry;

    const reverbIn = ctx.createGain();
    reverbIn.gain.value = 0.42;
    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.34;
    const dampFilter = ctx.createBiquadFilter();
    dampFilter.type = 'lowpass';
    dampFilter.frequency.value = 2200;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.34;
    reverbIn.connect(delay);
    delay.connect(dampFilter);
    dampFilter.connect(feedback);
    feedback.connect(delay);
    dampFilter.connect(musicBus);
    this.musicReverbInput = reverbIn;

    const customGain = ctx.createGain();
    customGain.gain.value = 0.92;
    customGain.connect(musicBus);
    this.customMusicGain = customGain;

    // Engine harmonic pair
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    filter.Q.value = 2.5;

    const engGain = ctx.createGain();
    engGain.gain.value = 0.16;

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
    if (this.tributeRunning) {
      this.beginTributeLoopIfNeeded();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.35, this.ctx.currentTime, 0.04);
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
    return this.tributeRunning;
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
      if (this.tributeRunning) {
        this.beginTributeLoopIfNeeded();
      }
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
    if (this.tributeRunning) {
      void audioEl.play().catch(() => {
        // Autoplay might wait for user click
      });
    }
    return file.name;
  }

  public startTributeMusic(restart = false): void {
    this.unlock();
    if (restart) {
      this.tributeStep = 0;
      if (this.ctx) {
        this.tributeNextNoteTime = this.ctx.currentTime + 0.05;
      }
      if (this.customAudioEl) {
        this.customAudioEl.currentTime = 0;
      }
    }
    this.tributeRunning = true;

    if (this.customAudioEl) {
      void this.customAudioEl.play().catch(() => {
        // Fallback if blocked
      });
    } else {
      this.beginTributeLoopIfNeeded();
    }
  }

  public stopTributeMusic(): void {
    this.tributeRunning = false;
    if (this.tributeTimerId !== null) {
      window.clearInterval(this.tributeTimerId);
      this.tributeTimerId = null;
    }
    if (this.customAudioEl && !this.customAudioEl.paused) {
      this.customAudioEl.pause();
    }
  }

  private beginTributeLoopIfNeeded(): void {
    if (!this.tributeRunning || this.customAudioEl) return;
    if (!this.ctx || !this.musicDryGain) return;
    if (this.tributeTimerId !== null) return;

    this.tributeNextNoteTime = Math.max(this.tributeNextNoteTime, this.ctx.currentTime + 0.04);
    this.tributeTimerId = window.setInterval(() => {
      this.scheduleTributeNotes();
    }, 35);
  }

  private scheduleTributeNotes(): void {
    if (!this.tributeRunning || this.customAudioEl) return;
    if (!this.ctx || this.ctx.state !== 'running') return;

    const lookAhead = 0.16;
    while (this.tributeNextNoteTime < this.ctx.currentTime + lookAhead) {
      const stepInCycle = this.tributeStep % 64;
      const barIdx = Math.floor(stepInCycle / 16);
      const stepInBar = stepInCycle % 16;
      const bar = TRIBUTE_BARS[barIdx];
      const when = this.tributeNextNoteTime;

      // Felt-piano arpeggio every eighth note (steps 0,2,4,6,8,10,12,14)
      if (stepInBar % 2 === 0) {
        const arpMidi = bar.arpMidis[stepInBar / 2];
        this.playFeltPianoNote(when, midiToFreq(arpMidi), 0.72, 0.19);
      }

      // Warm string pad & deep sub-bass at bar downbeat
      if (stepInBar === 0) {
        this.playSubBassNote(when, midiToFreq(bar.bassMidi), 2.85, 0.24);
        this.playWarmPadChord(when, bar.padMidis, 2.95, 0.12);
      }

      // Expressive vocal-hook piano melody
      for (const note of bar.melodyNotes) {
        if (note.step === stepInBar) {
          this.playFeltPianoNote(when, midiToFreq(note.midi), note.dur, 0.26 * note.vel);
        }
      }

      // Soft cinematic pulse kick on beats 1 & 3, warm finger snap on beat 2 & 4
      if (stepInBar === 0 || stepInBar === 8) {
        this.playSoftKick(when, 0.17);
      } else if (stepInBar === 4 || stepInBar === 12) {
        this.playSoftRimSnap(when, 0.08);
      }

      this.tributeStep++;
      this.tributeNextNoteTime += SIXTEENTH_SEC;
    }
  }

  private playFeltPianoNote(when: number, freq: number, dur: number, peakGain: number): void {
    if (!this.ctx || !this.musicDryGain || !this.musicReverbInput) return;

    const oscMain = this.ctx.createOscillator();
    const oscOvertone = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    oscMain.type = 'triangle';
    oscMain.frequency.setValueAtTime(freq, when);

    oscOvertone.type = 'sine';
    oscOvertone.frequency.setValueAtTime(freq * 2, when);

    const overGain = this.ctx.createGain();
    overGain.gain.setValueAtTime(0.24, when);
    overGain.gain.exponentialRampToValueAtTime(0.03, when + Math.min(0.4, dur));

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, when);
    lp.frequency.exponentialRampToValueAtTime(750, when + dur);

    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(peakGain, when + 0.015);
    env.gain.exponentialRampToValueAtTime(peakGain * 0.42, when + dur * 0.45);
    env.gain.exponentialRampToValueAtTime(0.0008, when + dur + 0.28);

    oscMain.connect(lp);
    oscOvertone.connect(overGain);
    overGain.connect(lp);
    lp.connect(env);
    env.connect(this.musicDryGain);
    env.connect(this.musicReverbInput);

    oscMain.start(when);
    oscOvertone.start(when);
    oscMain.stop(when + dur + 0.32);
    oscOvertone.stop(when + dur + 0.32);
  }

  private playWarmPadChord(when: number, midis: number[], dur: number, totalGain: number): void {
    if (!this.ctx || !this.musicDryGain || !this.musicReverbInput) return;
    const perVoiceGain = totalGain / Math.max(1, midis.length);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(980, when);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(1.0, when + 0.55);
    env.gain.setValueAtTime(0.92, when + dur - 0.65);
    env.gain.exponentialRampToValueAtTime(0.001, when + dur + 0.25);

    lp.connect(env);
    env.connect(this.musicDryGain);
    env.connect(this.musicReverbInput);

    for (let i = 0; i < midis.length; i++) {
      const osc = this.ctx.createOscillator();
      const voiceGain = this.ctx.createGain();
      osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(midis[i]), when);
      osc.detune.setValueAtTime(i % 2 === 0 ? -5 : 5, when);
      voiceGain.gain.value = perVoiceGain;
      osc.connect(voiceGain);
      voiceGain.connect(lp);
      osc.start(when);
      osc.stop(when + dur + 0.3);
    }
  }

  private playSubBassNote(when: number, freq: number, dur: number, peakGain: number): void {
    if (!this.ctx || !this.musicDryGain) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, when);
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(peakGain, when + 0.06);
    env.gain.exponentialRampToValueAtTime(0.001, when + dur);
    osc.connect(env);
    env.connect(this.musicDryGain);
    osc.start(when);
    osc.stop(when + dur + 0.05);
  }

  private playSoftKick(when: number, peakGain: number): void {
    if (!this.ctx || !this.musicDryGain) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(98, when);
    osc.frequency.exponentialRampToValueAtTime(42, when + 0.14);
    env.gain.setValueAtTime(peakGain, when);
    env.gain.exponentialRampToValueAtTime(0.001, when + 0.18);
    osc.connect(env);
    env.connect(this.musicDryGain);
    osc.start(when);
    osc.stop(when + 0.2);
  }

  private playSoftRimSnap(when: number, peakGain: number): void {
    if (!this.ctx || !this.musicDryGain || !this.musicReverbInput) return;
    const osc = this.ctx.createOscillator();
    const bp = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1180, when);
    osc.frequency.exponentialRampToValueAtTime(420, when + 0.045);
    bp.type = 'bandpass';
    bp.frequency.value = 1450;
    bp.Q.value = 2.0;
    env.gain.setValueAtTime(peakGain, when);
    env.gain.exponentialRampToValueAtTime(0.001, when + 0.08);
    osc.connect(bp);
    bp.connect(env);
    env.connect(this.musicDryGain);
    env.connect(this.musicReverbInput);
    osc.start(when);
    osc.stop(when + 0.09);
  }

  public update(
    rpmRatio: number,
    throttle: boolean,
    slipIntensity: number,
    weather: WeatherMode = 'clear',
  ): void {
    if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const engDuck =
      this.tributeEmphasis === 'cinematic'
        ? 0.42
        : this.tributeEmphasis === 'cruise'
          ? 0.72
          : 1.0;

    if (this.engineOsc1 && this.engineOsc2 && this.engineFilter && this.engineGain) {
      const baseFreq = 46 + rpmRatio * 145;
      this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.04);
      this.engineOsc2.frequency.setTargetAtTime(baseFreq * 2.02, now, 0.04);
      this.engineFilter.frequency.setTargetAtTime(
        260 + rpmRatio * 1400 + (throttle ? 420 : 0),
        now,
        0.05,
      );
      this.engineGain.gain.setTargetAtTime((throttle ? 0.24 : 0.14) * engDuck, now, 0.06);
    }

    // Turbo blow-off flutter on lift-off at high RPM
    if (this.prevThrottle && !throttle && rpmRatio > 0.62) {
      this.playBlowOff();
    }
    this.prevThrottle = throttle;

    if (this.screechGain && this.screechFilter) {
      const screechScale = (weather === 'snow' ? 0.16 : weather === 'rain' ? 0.21 : 0.28) * engDuck;
      const baseFreq = weather === 'snow' ? 680 : weather === 'rain' ? 820 : 1150;
      const targetScreech = Math.min(screechScale, slipIntensity * screechScale);
      this.screechGain.gain.setTargetAtTime(targetScreech, now, 0.04);
      this.screechFilter.frequency.setTargetAtTime(
        baseFreq + slipIntensity * 650,
        now,
        0.06,
      );
    }
  }

  public playImpact(): void {
    if (!this.initialized || !this.ctx || !this.masterGain || this.muted) return;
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
    if (!this.initialized || !this.ctx || !this.masterGain || this.muted) return;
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
    if (!this.ctx || !this.masterGain || this.muted) return;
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

  public getAudioStreamTrack(): MediaStreamTrack | null {
    if (!this.initialized || !this.streamDest || this.muted) return null;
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
