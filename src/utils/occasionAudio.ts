// Lightweight Web Audio API Seasonal Soundscape Synthesizer
// Zero external MP3 dependencies, crisp festive chimes / lotus tones, instant mute.

type MoodType = 'none' | 'winter_bells' | 'festive_chimes' | 'lotus_calm' | 'royal_drums' | 'romantic_strings';

class OccasionAudioEngine {
  private ctx: AudioContext | null = null;
  private timerId: number | null = null;
  private step = 0;
  private activeMood: MoodType = 'none';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      this.ctx = new AudioCtor();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType, volume: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  public start(mood: MoodType) {
    if (mood === 'none') {
      this.stop();
      return;
    }
    if (this.activeMood === mood && this.timerId !== null) return;
    this.stop();
    this.activeMood = mood;
    this.step = 0;

    const scales: Record<Exclude<MoodType, 'none'>, { notes: number[]; intervalMs: number; wave: OscillatorType; vol: number }> = {
      winter_bells: {
        notes: [659.25, 659.25, 659.25, 523.25, 783.99, 659.25],
        intervalMs: 750,
        wave: 'sine',
        vol: 0.045,
      },
      festive_chimes: {
        notes: [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25],
        intervalMs: 680,
        wave: 'triangle',
        vol: 0.04,
      },
      lotus_calm: {
        notes: [261.63, 293.66, 329.63, 392.0, 440.0, 392.0],
        intervalMs: 1350,
        wave: 'sine',
        vol: 0.04,
      },
      royal_drums: {
        notes: [130.81, 196.0, 146.83, 196.0, 164.81, 220.0],
        intervalMs: 620,
        wave: 'triangle',
        vol: 0.045,
      },
      romantic_strings: {
        notes: [329.63, 392.0, 493.88, 523.25, 493.88, 392.0],
        intervalMs: 1100,
        wave: 'sine',
        vol: 0.038,
      },
    };

    const config = scales[mood];
    this.playTone(config.notes[0], config.intervalMs / 1000 + 0.3, config.wave, config.vol);
    this.step = 1;

    this.timerId = window.setInterval(() => {
      const note = config.notes[this.step % config.notes.length];
      this.playTone(note, config.intervalMs / 1000 + 0.35, config.wave, config.vol);
      this.step += 1;
    }, config.intervalMs);
  }

  public stop() {
    if (this.timerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.activeMood = 'none';
  }
}

export const occasionAudio = new OccasionAudioEngine();
