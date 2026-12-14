import { SoundscapeTrack } from '../types/bedroom';

class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sourceNode: AudioBufferSourceNode | null = null;
  private lfoNode: OscillatorNode | null = null;
  private currentTrack: SoundscapeTrack['id'] | null = null;
  private isPlaying = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds = 6): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const output = buffer.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  public start(track: SoundscapeTrack['id'], volumePercent: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.isPlaying && this.currentTrack === track) {
      this.setVolume(volumePercent);
      return;
    }

    this.stopImmediate();

    const noiseBuffer = this.createNoiseBuffer(ctx, 6);
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    const targetGain = Math.max(0.001, (volumePercent / 100) * 0.35);

    if (track === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1150;
      filter.Q.value = 0.55;
      lfo.frequency.value = 0.16;
      lfoGain.gain.value = 180;
    } else if (track === 'forest') {
      filter.type = 'lowpass';
      filter.frequency.value = 540;
      filter.Q.value = 1.4;
      lfo.frequency.value = 0.09;
      lfoGain.gain.value = 260;
    } else {
      // ocean waves
      filter.type = 'lowpass';
      filter.frequency.value = 390;
      filter.Q.value = 0.7;
      lfo.frequency.value = 0.13;
      lfoGain.gain.value = 220;
    }

    lfo.type = 'sine';
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(targetGain, ctx.currentTime + 0.65);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    source.start();
    lfo.start();

    this.sourceNode = source;
    this.lfoNode = lfo;
    this.masterGain = gain;
    this.currentTrack = track;
    this.isPlaying = true;
  }

  public setVolume(volumePercent: number): void {
    if (!this.ctx || !this.masterGain || !this.isPlaying) return;
    const targetGain = Math.max(0.001, (volumePercent / 100) * 0.35);
    this.masterGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.08);
  }

  public stop(): void {
    if (!this.ctx || !this.masterGain || !this.isPlaying) {
      this.stopImmediate();
      return;
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.0001, now, 0.12);
    const oldSource = this.sourceNode;
    const oldLfo = this.lfoNode;
    this.sourceNode = null;
    this.lfoNode = null;
    this.masterGain = null;
    this.isPlaying = false;
    this.currentTrack = null;

    window.setTimeout(() => {
      try {
        oldSource?.stop();
        oldLfo?.stop();
      } catch {
        // already stopped
      }
    }, 350);
  }

  private stopImmediate(): void {
    try {
      this.sourceNode?.stop();
      this.lfoNode?.stop();
    } catch {
      // already stopped
    }
    this.sourceNode = null;
    this.lfoNode = null;
    this.masterGain = null;
    this.isPlaying = false;
    this.currentTrack = null;
  }
}

export const ambientAudio = new AmbientSoundEngine();
