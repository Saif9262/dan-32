import type { GameSettings, RoomEnvironmentId } from '../types/game.ts';

export interface MusicTrack {
  id: string;
  titleEn: string;
  titleBn: string;
  type: 'builtin' | 'custom';
  scale?: number[];
  tempoMs?: number;
  url?: string;
}

const BUILTIN_TRACKS: MusicTrack[] = [
  {
    id: 'bhairavi_breeze',
    titleEn: 'Evening Veranda (Procedural)',
    titleBn: 'সন্ধ্যার বারান্দা (সুর)',
    type: 'builtin',
    scale: [220, 246.94, 277.18, 329.63, 369.99, 440, 493.88],
    tempoMs: 680,
  },
  {
    id: 'river_moon',
    titleEn: 'Padma Boat Calm (Procedural)',
    titleBn: 'নদীর শান্ত ঢেউ (সুর)',
    type: 'builtin',
    scale: [196, 220, 261.63, 293.66, 329.63, 392, 440],
    tempoMs: 780,
  },
  {
    id: 'monsoon_tea',
    titleEn: 'Monsoon Tea Hum (Procedural)',
    titleBn: 'বর্ষা ও চায়ের আসর (সুর)',
    type: 'builtin',
    scale: [174.61, 196, 220, 261.63, 293.66, 349.23],
    tempoMs: 620,
  },
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private musicGain: GainNode | null = null;

  private ambientTimer: number | null = null;
  private ambientNoiseNode: AudioBufferSourceNode | null = null;
  private currentEnv: RoomEnvironmentId = 'traditional_village';

  private tracks: MusicTrack[] = [...BUILTIN_TRACKS];
  private trackIndex = 0;
  private musicPlaying = false;
  private musicTimer: number | null = null;
  private customAudioEl: HTMLAudioElement | null = null;
  private customAudioSource: MediaElementAudioSourceNode | null = null;
  private noteStep = 0;

  private settings: Pick<
    GameSettings,
    'cardSoundVolume' | 'ambientSoundVolume' | 'musicVolume' | 'voiceVolume' | 'reduceAmbientOnMusic' | 'vibration'
  > = {
    cardSoundVolume: 0.8,
    ambientSoundVolume: 0.45,
    musicVolume: 0.35,
    voiceVolume: 0.85,
    reduceAmbientOnMusic: true,
    vibration: true,
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.sfxGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();

      this.sfxGain.connect(this.ctx.destination);
      this.ambientGain.connect(this.ctx.destination);
      this.musicGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public updateSettings(s: Partial<GameSettings>): void {
    if (typeof s.cardSoundVolume === 'number') this.settings.cardSoundVolume = s.cardSoundVolume;
    if (typeof s.ambientSoundVolume === 'number') this.settings.ambientSoundVolume = s.ambientSoundVolume;
    if (typeof s.musicVolume === 'number') this.settings.musicVolume = s.musicVolume;
    if (typeof s.voiceVolume === 'number') this.settings.voiceVolume = s.voiceVolume;
    if (typeof s.reduceAmbientOnMusic === 'boolean') this.settings.reduceAmbientOnMusic = s.reduceAmbientOnMusic;
    if (typeof s.vibration === 'boolean') this.settings.vibration = s.vibration;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.sfxGain || !this.ambientGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    this.sfxGain.gain.setTargetAtTime(this.settings.cardSoundVolume, now, 0.05);
    const ambientDuck =
      this.musicPlaying && this.settings.reduceAmbientOnMusic ? 0.25 : 1.0;
    this.ambientGain.gain.setTargetAtTime(
      this.settings.ambientSoundVolume * ambientDuck,
      now,
      0.2,
    );
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume, now, 0.08);
  }

  public vibrate(ms = 12): void {
    if (!this.settings.vibration) return;
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(ms);
      } catch {
        // ignore
      }
    }
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public playClick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(240, ctx.currentTime + 0.045);
    g.gain.setValueAtTime(0.14, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start();
    osc.stop(ctx.currentTime + 0.055);
  }

  public playCardPickup(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, 0.08);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900, ctx.currentTime);
    filter.Q.value = 2.0;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.18, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.075);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start();
    this.vibrate(8);
  }

  public playCardPlace(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    // Crisp paper snap + soft mat thud
    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, 0.09);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, ctx.currentTime);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.28, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.085);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start();

    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(65, ctx.currentTime + 0.06);
    og.gain.setValueAtTime(0.2, ctx.currentTime);
    og.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.065);
    osc.connect(og);
    og.connect(this.sfxGain);
    osc.start();
    osc.stop(ctx.currentTime + 0.07);
    this.vibrate(14);
  }

  public playShuffle(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    for (let i = 0; i < 8; i++) {
      const t = ctx.currentTime + i * 0.055;
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 0.04);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200 + (i % 3) * 350, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.038);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain);
      src.start(t);
    }
  }

  public playTrickWin(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const notes = [440, 554.37, 659.25];
    notes.forEach((freq, idx) => {
      const t = ctx.currentTime + idx * 0.07;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playTeaClink(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    [2250, 3410].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.02);
      g.gain.setValueAtTime(0.09, ctx.currentTime + i * 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(ctx.currentTime + i * 0.02);
      osc.stop(ctx.currentTime + 0.3);
    });
  }

  public playTeaSip(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // 1. Primary hot-liquid sip/slurp air-liquid draw
    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, 0.68);
    const formant1 = ctx.createBiquadFilter();
    formant1.type = 'bandpass';
    formant1.frequency.setValueAtTime(680, now);
    formant1.frequency.exponentialRampToValueAtTime(2100, now + 0.24);
    formant1.frequency.exponentialRampToValueAtTime(1180, now + 0.62);
    formant1.Q.value = 2.1;

    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.005, now);
    g1.gain.linearRampToValueAtTime(0.32, now + 0.14);
    g1.gain.setValueAtTime(0.28, now + 0.36);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.66);

    src.connect(formant1);
    formant1.connect(g1);
    g1.connect(this.sfxGain);
    src.start(now);

    // 2. High-frequency lip-air shimmer during sip
    const airSrc = ctx.createBufferSource();
    airSrc.buffer = this.createNoiseBuffer(ctx, 0.55);
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'highpass';
    airFilter.frequency.setValueAtTime(2600, now);
    const gAir = ctx.createGain();
    gAir.gain.setValueAtTime(0.001, now);
    gAir.gain.linearRampToValueAtTime(0.12, now + 0.12);
    gAir.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    airSrc.connect(airFilter);
    airFilter.connect(gAir);
    gAir.connect(this.sfxGain);
    airSrc.start(now);

    // 3. Subtle liquid micro-sip ripples + gentle swallow at the end
    [0.14, 0.27, 0.4].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const bg = ctx.createGain();
      osc.type = 'sine';
      const f = 460 + idx * 110;
      osc.frequency.setValueAtTime(f, now + offset);
      osc.frequency.exponentialRampToValueAtTime(f * 1.45, now + offset + 0.045);
      bg.gain.setValueAtTime(0.001, now + offset);
      bg.gain.linearRampToValueAtTime(0.06, now + offset + 0.012);
      bg.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.055);
      osc.connect(bg);
      bg.connect(this.sfxGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.06);
    });

    const swallowOsc = ctx.createOscillator();
    const swallowG = ctx.createGain();
    swallowOsc.type = 'sine';
    swallowOsc.frequency.setValueAtTime(215, now + 0.56);
    swallowOsc.frequency.exponentialRampToValueAtTime(115, now + 0.72);
    swallowG.gain.setValueAtTime(0.001, now + 0.56);
    swallowG.gain.linearRampToValueAtTime(0.095, now + 0.6);
    swallowG.gain.exponentialRampToValueAtTime(0.001, now + 0.74);
    swallowOsc.connect(swallowG);
    swallowG.connect(this.sfxGain);
    swallowOsc.start(now + 0.56);
    swallowOsc.stop(now + 0.75);
  }

  public playSnackCrunch(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    // Multi-burst crispy crunch sound
    [0, 0.045, 0.09].forEach((offset, idx) => {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 0.05 + idx * 0.02);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400 - idx * 200, ctx.currentTime + offset);
      filter.Q.value = 4.0;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.12 - idx * 0.03, ctx.currentTime + offset);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.06);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain!);
      src.start(ctx.currentTime + offset);
    });
  }

  public playTrayServe(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playFootsteps(3);
    window.setTimeout(() => this.playTeaClink(), 450);
  }

  public playFootsteps(steps = 4): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    for (let i = 0; i < steps; i++) {
      const t = ctx.currentTime + i * 0.34;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + 0.08);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.1);
    }
  }

  public playSoftLaugh(pitchOffset = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const syllables = [0, 0.13, 0.26, 0.39];
    syllables.forEach((offset, idx) => {
      const t = ctx.currentTime + offset;
      const base = Math.max(150, 290 + pitchOffset - idx * 18);

      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(base * 1.12, t);
      osc.frequency.exponentialRampToValueAtTime(base * 0.84, t + 0.09);

      const formant = ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(920 + pitchOffset * 1.5, t);
      formant.Q.value = 2.4;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11 - idx * 0.015, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

      osc.connect(formant);
      formant.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.11);
    });
  }

  public playBengaliChatter(
    pitchOffset = 0,
    mood: 'talk' | 'laugh' | 'smile' | 'sigh' | 'angry' = 'talk',
  ): void {
    if (this.settings.voiceVolume <= 0.02) return;
    if (mood === 'laugh') {
      this.playSoftLaugh(pitchOffset);
      return;
    }
    if (mood === 'angry') {
      this.playAngry(pitchOffset);
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const vol = Math.min(1, this.settings.voiceVolume);
    const syllables = mood === 'sigh' ? [0, 0.16] : [0, 0.12, 0.25, 0.39, 0.52];
    const baseFreq = Math.max(125, (mood === 'sigh' ? 185 : 215) + pitchOffset);

    syllables.forEach((offset, idx) => {
      const t = ctx.currentTime + offset;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const inflection =
        mood === 'smile'
          ? 1 + idx * 0.04
          : mood === 'sigh'
            ? 1 - idx * 0.12
            : 1 + Math.sin(idx * 1.7) * 0.08;
      const f = baseFreq * inflection;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * (mood === 'sigh' ? 0.82 : 0.96), t + 0.095);

      const formant = ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(680 + (idx % 3) * 220 + pitchOffset, t);
      formant.Q.value = 3.1;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.065 * vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.105);

      osc.connect(formant);
      formant.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.115);
    });
  }

  public playSmileChime(pitchOffset = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    [523.25 + pitchOffset * 0.6, 659.25 + pitchOffset * 0.6].forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.06;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.075, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  public playAngry(pitchOffset = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    [0, 0.16].forEach((offset, idx) => {
      const t = ctx.currentTime + offset;
      const base = Math.max(95, 178 + pitchOffset * 0.5 - idx * 20);
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 0.62, t + 0.13);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, t);
      filter.frequency.exponentialRampToValueAtTime(210, t + 0.13);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

      osc.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playCry(pitchOffset = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    [0, 0.28].forEach((offset, idx) => {
      const t = ctx.currentTime + offset;
      const base = Math.max(180, 355 + pitchOffset * 0.9 - idx * 25);
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.linearRampToValueAtTime(base * 0.92, t + 0.1);
      osc.frequency.exponentialRampToValueAtTime(base * 0.68, t + 0.25);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.105, t + 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);

      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.27);
    });
  }

  public startAmbient(env: RoomEnvironmentId): void {
    this.currentEnv = env;
    this.stopAmbient();
    const ctx = this.ensureContext();
    if (!ctx || !this.ambientGain) return;

    // Gentle breeze / room air bed
    const buffer = this.createNoiseBuffer(ctx, 4.0);
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value =
      env === 'nighttime_baithak' ? 280 : env === 'modern_living' || env === 'luxury_living' ? 220 : 420;

    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.055;
    noise.connect(filter);
    filter.connect(bedGain);
    bedGain.connect(this.ambientGain);
    noise.start();
    this.ambientNoiseNode = noise;

    // Periodic subtle nature cues (birds by day, crickets at night)
    this.ambientTimer = window.setInterval(() => {
      if (!this.ctx || !this.ambientGain || this.ctx.state !== 'running') return;
      if (this.currentEnv === 'modern_living' || this.currentEnv === 'luxury_living') return;

      const t = this.ctx.currentTime;
      if (this.currentEnv === 'nighttime_baithak') {
        // Soft cricket chirp
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(4100 + Math.random() * 200, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.025, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(g);
        g.connect(this.ambientGain);
        osc.start(t);
        osc.stop(t + 0.15);
      } else {
        // Gentle bird call
        const base = 1750 + Math.random() * 650;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base, t);
        osc.frequency.exponentialRampToValueAtTime(base * 1.28, t + 0.08);
        osc.frequency.exponentialRampToValueAtTime(base * 0.92, t + 0.16);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.035, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(g);
        g.connect(this.ambientGain);
        osc.start(t);
        osc.stop(t + 0.2);
      }
    }, 3400);
  }

  public playBirdChirp(): void {
    const ctx = this.ctx;
    if (!ctx || !this.ambientGain || ctx.state !== 'running') return;
    if (this.settings.ambientSoundVolume <= 0.02) return;
    const t = ctx.currentTime;
    const base = 2100 + Math.random() * 550;
    for (let i = 0; i < 2; i++) {
      const start = t + i * 0.14;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, start);
      osc.frequency.exponentialRampToValueAtTime(base * 1.36, start + 0.045);
      osc.frequency.exponentialRampToValueAtTime(base * 0.94, start + 0.1);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.045, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.11);
      osc.connect(g);
      g.connect(this.ambientGain);
      osc.start(start);
      osc.stop(start + 0.12);
    }
  }

  public playCatMeow(): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain || ctx.state !== 'running') return;
    if (this.settings.cardSoundVolume <= 0.02) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'triangle';
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(980, t);
    filter.frequency.exponentialRampToValueAtTime(1450, t + 0.16);
    filter.frequency.exponentialRampToValueAtTime(760, t + 0.44);
    filter.Q.value = 2.4;

    osc.frequency.setValueAtTime(430, t);
    osc.frequency.exponentialRampToValueAtTime(640, t + 0.15);
    osc.frequency.exponentialRampToValueAtTime(380, t + 0.46);

    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.5);
  }

  public stopAmbient(): void {
    if (this.ambientTimer !== null) {
      window.clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
    if (this.ambientNoiseNode) {
      try {
        this.ambientNoiseNode.stop();
        this.ambientNoiseNode.disconnect();
      } catch {
        // ignore
      }
      this.ambientNoiseNode = null;
    }
  }

  public getTracks(): MusicTrack[] {
    return this.tracks;
  }

  public getCurrentTrack(): MusicTrack {
    return this.tracks[this.trackIndex] ?? this.tracks[0];
  }

  public isMusicPlaying(): boolean {
    return this.musicPlaying;
  }

  public addCustomTrack(file: File): MusicTrack {
    const url = URL.createObjectURL(file);
    const track: MusicTrack = {
      id: 'custom_' + Date.now(),
      titleEn: file.name,
      titleBn: file.name,
      type: 'custom',
      url,
    };
    this.tracks.push(track);
    this.trackIndex = this.tracks.length - 1;
    if (this.musicPlaying) {
      this.playMusic();
    }
    return track;
  }

  public playMusic(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return;
    this.stopMusicTimersOnly();
    this.musicPlaying = true;
    this.applyVolumes();

    const track = this.getCurrentTrack();
    if (track.type === 'custom' && track.url) {
      if (!this.customAudioEl) {
        this.customAudioEl = new Audio();
        this.customAudioEl.loop = true;
        this.customAudioSource = ctx.createMediaElementSource(this.customAudioEl);
        this.customAudioSource.connect(this.musicGain);
      }
      this.customAudioEl.src = track.url;
      this.customAudioEl.play().catch(() => {});
      return;
    }

    const scale = track.scale ?? BUILTIN_TRACKS[0].scale!;
    const tempo = track.tempoMs ?? 700;
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || !this.musicPlaying) return;
      const t = this.ctx.currentTime;
      const idx = (this.noteStep * 3 + Math.floor(this.noteStep / 4)) % scale.length;
      const freq = scale[idx];
      this.noteStep += 1;

      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + tempo / 1000 * 1.4);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + tempo / 1000 * 1.45);
    }, tempo);
  }

  private stopMusicTimersOnly(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.customAudioEl) {
      this.customAudioEl.pause();
    }
  }

  public pauseMusic(): void {
    this.musicPlaying = false;
    this.stopMusicTimersOnly();
    this.applyVolumes();
  }

  public nextTrack(): MusicTrack {
    this.trackIndex = (this.trackIndex + 1) % this.tracks.length;
    if (this.musicPlaying) this.playMusic();
    return this.getCurrentTrack();
  }

  public prevTrack(): MusicTrack {
    this.trackIndex = (this.trackIndex - 1 + this.tracks.length) % this.tracks.length;
    if (this.musicPlaying) this.playMusic();
    return this.getCurrentTrack();
  }
}

export const soundEngine = new SoundEngine();
