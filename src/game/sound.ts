/**
 * Procedural Web Audio synthesizer for tactile tabletop sound effects
 * AND a gentle, cozy ambient background music loop.
 * Zero external audio files required; gracefully no-ops when muted or unsupported.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private musicEnabled = true;
  private musicRunning = false;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicGain: GainNode | null = null;

  public setEnabled(next: boolean): void {
    this.enabled = next;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setMusicEnabled(next: boolean): void {
    this.musicEnabled = next;
    if (!next) {
      this.stopMusicLoop();
    } else if (this.musicRunning) {
      this.startMusicLoop();
    }
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    if (this.musicEnabled && this.musicRunning && this.musicTimer === null) {
      this.startMusicLoop();
    }
  }

  public startMusic(): void {
    this.musicRunning = true;
    if (this.musicEnabled) {
      this.startMusicLoop();
    }
  }

  public stopMusic(): void {
    this.musicRunning = false;
    this.stopMusicLoop();
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  private ensureMusicBus(): GainNode | null {
    const ctx = this.ensureContext();
    if (!ctx) return null;
    if (!this.musicGain) {
      const bus = ctx.createGain();
      bus.gain.setValueAtTime(0.038, ctx.currentTime);
      bus.connect(ctx.destination);
      this.musicGain = bus;
    }
    return this.musicGain;
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null) return;
    if (typeof window === 'undefined') return;

    // Gentle warm tabletop chemistry progression (Fmaj7 -> Dm7 -> Bbmaj7 -> C6)
    const chords: number[][] = [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [233.08, 293.66, 349.23, 440.0], // Bbmaj7
      [196.0, 261.63, 329.63, 392.0], // C6/G
    ];
    const melody: Array<number | null> = [
      523.25, null, 659.25, 587.33,
      523.25, null, 440.0, null,
      440.0, null, 523.25, 587.33,
      659.25, null, 523.25, null,
      587.33, null, 698.46, 659.25,
      587.33, null, 523.25, 440.0,
      523.25, null, 392.0, null,
      440.0, 523.25, null, null,
    ];

    const stepMs = 360; // Cozy ~83 BPM eighth-note pulse

    const tick = () => {
      if (!this.musicEnabled || !this.musicRunning) return;
      const ctx = this.ensureContext();
      const bus = this.ensureMusicBus();
      if (!ctx || !bus || ctx.state !== 'running') return;

      const now = ctx.currentTime;
      const step = this.musicStep % melody.length;
      const bar = Math.floor(step / 8);

      // Soft warm pad chord at the start of each bar
      if (step % 8 === 0) {
        const chord = chords[bar % chords.length];
        chord.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = idx === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(idx === 0 ? 0.42 : 0.16, now + 0.25);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.85);
          osc.connect(gain);
          gain.connect(bus);
          osc.start(now);
          osc.stop(now + 2.9);
        });
      }

      // Gentle marimba-like plucked melody
      const note = melody[step];
      if (note !== null) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(note, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.32, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(now);
        osc.stop(now + 0.6);
      }

      this.musicStep = (this.musicStep + 1) % melody.length;
    };

    tick();
    this.musicTimer = window.setInterval(tick, stepMs);
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private tone(
    freq: number,
    duration: number,
    options: {
      type?: OscillatorType;
      volume?: number;
      delay?: number;
      endFreq?: number;
      attack?: number;
    } = {}
  ): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime + (options.delay ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const vol = options.volume ?? 0.12;
    const attack = options.attack ?? 0.01;

    osc.type = options.type ?? 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    if (options.endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, options.endFreq),
        now + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick(): void {
    const jitter = 0.96 + Math.random() * 0.08;
    this.tone(420 * jitter, 0.06, {
      type: 'sine',
      volume: 0.06,
      endFreq: 260 * jitter,
    });
  }

  public playDiceRoll(): void {
    const clicks = [0, 0.055, 0.115, 0.18, 0.255, 0.34];
    clicks.forEach((delay, idx) => {
      const base = 260 + idx * 18 + Math.random() * 65;
      this.tone(base, 0.045, {
        type: 'triangle',
        volume: 0.08 - idx * 0.006,
        delay,
        endFreq: base * 0.65,
        attack: 0.004,
      });
    });
  }

  public playHop(stepIndex: number): void {
    const scale = [330, 370, 415, 494, 554, 659];
    const freq = scale[stepIndex % scale.length] * (0.97 + Math.random() * 0.06);
    this.tone(freq, 0.09, {
      type: 'sine',
      volume: 0.08,
      endFreq: freq * 1.18,
      attack: 0.006,
    });
  }

  public playCorrect(streak = 1): void {
    const semitoneBoost = Math.min(4, Math.max(0, streak - 1));
    const factor = Math.pow(2, semitoneBoost / 12);
    this.tone(523.25 * factor, 0.22, { type: 'sine', volume: 0.11, delay: 0 });
    this.tone(659.25 * factor, 0.26, { type: 'sine', volume: 0.11, delay: 0.07 });
    this.tone(783.99 * factor, 0.36, { type: 'triangle', volume: 0.1, delay: 0.14 });
  }

  public playShieldEarn(): void {
    this.tone(587.33, 0.16, { type: 'sine', volume: 0.09, delay: 0 });
    this.tone(880.0, 0.28, { type: 'triangle', volume: 0.1, delay: 0.08 });
    this.tone(1174.66, 0.32, { type: 'sine', volume: 0.08, delay: 0.16 });
  }

  public playShieldSave(): void {
    this.tone(440, 0.2, { type: 'triangle', volume: 0.11, endFreq: 660, delay: 0 });
    this.tone(660, 0.3, { type: 'sine', volume: 0.11, endFreq: 880, delay: 0.12 });
  }

  public playBonusRoll(): void {
    this.tone(523.25, 0.14, { type: 'triangle', volume: 0.09, delay: 0 });
    this.tone(659.25, 0.14, { type: 'triangle', volume: 0.09, delay: 0.08 });
    this.tone(1046.5, 0.28, { type: 'sine', volume: 0.1, delay: 0.16 });
  }

  public playWrong(): void {
    this.tone(240, 0.18, {
      type: 'triangle',
      volume: 0.12,
      endFreq: 185,
      delay: 0,
    });
    this.tone(185, 0.28, {
      type: 'sawtooth',
      volume: 0.055,
      endFreq: 135,
      delay: 0.12,
    });
  }

  public playTimeout(): void {
    this.tone(440, 0.16, { type: 'sine', volume: 0.09, delay: 0 });
    this.tone(330, 0.28, { type: 'sine', volume: 0.09, delay: 0.16 });
  }

  public playOvershoot(): void {
    this.tone(340, 0.12, { type: 'triangle', volume: 0.08, endFreq: 300 });
    this.tone(290, 0.16, { type: 'triangle', volume: 0.07, delay: 0.11, endFreq: 250 });
  }

  public playLadder(): void {
    const notes = [392, 440, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.tone(f, 0.18, {
        type: 'triangle',
        volume: 0.095,
        delay: i * 0.075,
        attack: 0.008,
      });
    });
  }

  public playSnake(): void {
    this.tone(660, 0.52, {
      type: 'sine',
      volume: 0.1,
      endFreq: 170,
      delay: 0,
    });
    this.tone(540, 0.42, {
      type: 'triangle',
      volume: 0.06,
      endFreq: 130,
      delay: 0.12,
    });
  }

  public playTickUrgent(): void {
    this.tone(880, 0.04, { type: 'sine', volume: 0.045, endFreq: 760 });
  }

  public playVictory(): void {
    const melody = [
      { f: 523.25, d: 0.0, dur: 0.18 },
      { f: 659.25, d: 0.12, dur: 0.18 },
      { f: 783.99, d: 0.24, dur: 0.2 },
      { f: 1046.5, d: 0.38, dur: 0.45 },
      { f: 783.99, d: 0.58, dur: 0.16 },
      { f: 1046.5, d: 0.72, dur: 0.6 },
    ];
    melody.forEach((n) => {
      this.tone(n.f, n.dur, {
        type: 'triangle',
        volume: 0.11,
        delay: n.d,
      });
    });
    this.tone(523.25, 0.75, { type: 'sine', volume: 0.06, delay: 0.72 });
    this.tone(659.25, 0.75, { type: 'sine', volume: 0.06, delay: 0.72 });
  }
}

export const soundEngine = new SoundEngine();
