import { Howl } from 'howler';
import { AUDIO_MANIFEST } from '../../data/audioManifest';
import { DIALOGUE_LINES } from '../../data/dialogue';
import type { ActiveDialogue, DialogueLine, SettingsState } from '../../types/game';

/**
 * Event-driven audio engine combining Howler.js (for authorized drop-in clips
 * defined in audioManifest.ts) with a rich Web Audio API synthesizer fallback
 * so engine hum, tire screech, BD air horns, collisions, rain, nitro, and cues
 * work cleanly out-of-the-box with zero external copyright assets.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private rainNode: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private howls = new Map<string, Howl>();
  private cooldowns = new Map<string, number>();
  private settings!: SettingsState;
  private onDialogue?: (d: ActiveDialogue) => void;
  private started = false;
  private screechCooldown = 0;

  constructor(settings: SettingsState, onDialogue?: (d: ActiveDialogue) => void) {
    this.updateSettings(settings);
    this.onDialogue = onDialogue;
    this.preloadManifest();
  }

  private paused = false;
  private pausedClips: Howl[] = [];
  setPaused(paused: boolean) {
    if (this.paused === paused) return;
    this.paused = paused;
    if (paused) {
      this.ctx?.suspend().catch(() => {});
      this.pausedClips = Array.from(this.howls.values()).filter((h) => h.playing());
      this.pausedClips.forEach((h) => h.pause());
    } else {
      this.ctx?.resume().catch(() => {});
      if (!this.settings.muted) this.pausedClips.forEach((h) => h.play());
      this.pausedClips = [];
    }
  }

  private preloadManifest(): void {
    for (const [key, entry] of Object.entries(AUDIO_MANIFEST)) {
      if (!entry.enabled) continue;
      this.howls.set(
        key,
        new Howl({
          src: [entry.url],
          volume: entry.volume ?? 0.7,
          loop: Boolean(entry.loop),
          preload: true,
        }),
      );
    }
  }

  updateSettings(settings: SettingsState): void {
    this.settings = {
      ...settings,
      muted: settings.muted || settings.masterVolume === 0,
      voiceVolume: settings.voiceVolume * settings.masterVolume,
      musicVolume: settings.musicVolume * settings.masterVolume,
      sfxVolume: settings.sfxVolume * settings.masterVolume,
    };
    if (this.engineGain && this.ctx) {
      const vol = this.settings.muted ? 0 : 0.055 * this.settings.sfxVolume;
      this.engineGain.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.08);
    }
    if (this.rainGain && this.ctx) {
      this.rainGain.gain.setTargetAtTime(
        this.settings.muted ? 0 : 0.05 * this.settings.sfxVolume,
        this.ctx.currentTime,
        0.1,
      );
    }
  }

  unlock(): void {
    if (this.paused) return;
    if (this.started) {
      if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.started = true;

    // Continuous engine hum
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 62;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    osc.connect(filter).connect(gain).connect(this.ctx.destination);
    osc.start();
    this.engineOsc = osc;
    this.engineGain = gain;

    // Start subtle rhythmic chase pulse
    this.startMusicLoop();
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null) return;
    const notes = [110, 110, 130.8, 110, 146.8, 130.8, 98, 110];
    this.musicTimer = window.setInterval(() => {
      if (
        this.paused ||
        !this.ctx ||
        this.ctx.state !== 'running' ||
        this.settings.muted ||
        this.settings.musicVolume <= 0.02
      ) {
        return;
      }
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const freq = notes[this.musicStep % notes.length];
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.03 * this.settings.musicVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.21);
      this.musicStep++;
    }, 240);
  }

  updateEngine(speedRatio: number, boosting: boolean, drifting: boolean, rainIntensity: number): void {
    if (!this.ctx || !this.engineOsc || !this.engineGain) return;
    const now = this.ctx.currentTime;
    const baseFreq = 54 + speedRatio * 140 + (boosting ? 55 : 0);
    this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.06);
    const targetGain = this.settings.muted ? 0 : (0.028 + speedRatio * 0.045) * this.settings.sfxVolume;
    this.engineGain.gain.setTargetAtTime(targetGain, now, 0.08);

    if (drifting) {
      this.screechCooldown -= 0.016;
      if (this.screechCooldown <= 0) {
        this.screechCooldown = 0.14;
        this.playNoiseBurst(0.11, 1400, 0.06);
      }
    }

    if (rainIntensity > 0.1 && !this.rainNode) {
      this.startRain();
    } else if (this.rainGain) {
      const rVol = this.settings.muted ? 0 : rainIntensity * 0.055 * this.settings.sfxVolume;
      this.rainGain.gain.setTargetAtTime(rVol, now, 0.12);
    }
  }

  private startRain(): void {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start();
    this.rainNode = src;
    this.rainGain = gain;
  }

  private playNoiseBurst(duration: number, freq: number, vol: number): void {
    if (!this.ctx || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.value = vol * this.settings.sfxVolume;
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(now);
  }

  playHorn(style: 'car' | 'bus' | 'cng' = 'car'): void {
    const manifestHowl = this.howls.get('sfx_horn_bus');
    if (style === 'bus' && manifestHowl && !this.settings.muted) {
      manifestHowl.volume(this.settings.sfxVolume * 0.65);
      manifestHowl.play();
      return;
    }
    if (!this.ctx || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const freqs = style === 'bus' ? [185, 232] : style === 'cng' ? [680, 910] : [370, 466];
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = style === 'bus' ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.055 * this.settings.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (style === 'bus' ? 0.36 : 0.16));
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.38);
    }
  }

  playCollision(intensity = 0.7): void {
    const howl = this.howls.get('sfx_collision');
    if (howl && !this.settings.muted) {
      howl.volume(Math.min(1, intensity) * this.settings.sfxVolume * 0.8);
      howl.play();
      return;
    }
    if (!this.ctx || this.settings.muted) return;
    this.playNoiseBurst(0.18, 220, 0.25 * Math.min(1.2, intensity));
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.19);
    gain.gain.setValueAtTime(0.2 * Math.min(1, intensity) * this.settings.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  playNitro(): void {
    const howl = this.howls.get('sfx_nitro');
    if (howl && !this.settings.muted) {
      howl.volume(this.settings.sfxVolume * 0.55);
      howl.play();
      return;
    }
    this.playNoiseBurst(0.24, 920, 0.08);
  }

  playPowerUp(): void {
    if (!this.ctx || this.settings.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);
      gain.gain.setValueAtTime(0.09 * this.settings.sfxVolume, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.18);
      osc.connect(gain).connect(this.ctx!.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.2);
    });
  }

  playResult(won: boolean): void {
    if (!this.ctx || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const seq = won ? [523, 659, 784, 1046] : [330, 294, 247, 196];
    seq.forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.11);
      gain.gain.setValueAtTime(0.11 * this.settings.sfxVolume, now + i * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.28);
      osc.connect(gain).connect(this.ctx!.destination);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 0.3);
    });
  }

  triggerDialogue(trigger: DialogueLine['trigger'], force = false): void {
    const nowSec = performance.now() / 1000;
    const candidates = DIALOGUE_LINES.filter((l) => l.trigger === trigger);
    if (candidates.length === 0) return;
    const line = candidates[Math.floor(Math.random() * candidates.length)];
    const last = this.cooldowns.get(line.id) ?? -999;
    if (!force && nowSec - last < line.cooldownSec) return;
    this.cooldowns.set(line.id, nowSec);

    this.onDialogue?.({
      speaker: line.speaker,
      textBn: line.textBn,
      textEn: line.textEn,
      timestamp: Date.now(),
    });

    const howl = this.howls.get(line.audioKey);
    if (howl && !this.settings.muted && this.settings.voiceVolume > 0.05) {
      howl.volume(this.settings.voiceVolume);
      howl.play();
    } else if (this.ctx && !this.settings.muted && this.settings.voiceVolume > 0.05) {
      // Subtle expressive radio chirp cue
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(line.speaker === 'apa' ? 560 : 420, t);
      osc.frequency.exponentialRampToValueAtTime(line.speaker === 'apa' ? 740 : 510, t + 0.07);
      gain.gain.setValueAtTime(0.032 * this.settings.voiceVolume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.1);
    }
  }

  silenceEngine(): void {
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  dispose(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    try {
      this.engineOsc?.stop();
      this.rainNode?.stop();
      this.ctx?.close();
    } catch {
      // Ignore already stopped audio nodes
    }
    for (const h of this.howls.values()) h.unload();
    this.howls.clear();
  }
}
