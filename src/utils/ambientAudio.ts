/**
 * Subtle, ethereal Web Audio API ambience generator.
 * Initially muted until the user toggles sound on.
 * Zero external audio URLs so it never breaks offline or in sandboxes.
 */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private padOscs: OscillatorNode[] = [];
  private isPlaying = false;
  private chimeTimeout: number | null = null;

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);
    }
    return true;
  }

  public start(): boolean {
    if (!this.ensureContext() || !this.ctx || !this.masterGain) return false;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (this.isPlaying) return true;
    this.isPlaying = true;

    const now = this.ctx.currentTime;
    // Soft lowpass filter for dreamy music-box / celestial pad warmth
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 460;
    filter.Q.value = 0.8;
    filter.connect(this.masterGain);

    // Dmaj9 ethereal ambient drone frequencies
    const freqs = [146.83, 220.0, 277.18, 369.99];
    this.padOscs = freqs.map((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1.5) * 4.5;
      g.gain.value = 0.055 / (idx * 0.4 + 1);
      osc.connect(g);
      g.connect(filter);
      osc.start(now);
      return osc;
    });

    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(0.0001, now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.28, now + 1.8);

    this.scheduleStarlightChime();
    return true;
  }

  public stop(): void {
    if (!this.ctx || !this.masterGain || !this.isPlaying) return;
    this.isPlaying = false;

    if (this.chimeTimeout !== null) {
      window.clearTimeout(this.chimeTimeout);
      this.chimeTimeout = null;
    }

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);

    const oscsToStop = [...this.padOscs];
    this.padOscs = [];
    window.setTimeout(() => {
      oscsToStop.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // ignore if already stopped
        }
      });
    }, 780);
  }

  public playBloomChime(): void {
    if (!this.isPlaying || !this.ctx || !this.masterGain) return;
    const notes = [587.33, 659.25, 739.99, 880.0, 1174.66];
    const freq = notes[Math.floor(Math.random() * notes.length)];
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.06, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 2.5);
  }

  private scheduleStarlightChime(): void {
    if (!this.isPlaying) return;
    const delay = 2800 + Math.random() * 3400;
    this.chimeTimeout = window.setTimeout(() => {
      if (!this.isPlaying) return;
      this.playBloomChime();
      this.scheduleStarlightChime();
    }, delay);
  }
}

export const ambientAudio = new AmbientAudioEngine();
