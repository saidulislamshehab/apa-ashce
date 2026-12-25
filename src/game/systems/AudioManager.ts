import { takeAudio } from '../engine/audioGesture';
import { Howl } from 'howler';
import { AUDIO_MANIFEST } from '../../data/audioManifest';
import { DIALOGUE_LINES } from '../../data/dialogue';
import type { ActiveDialogue, DialogueLine, SettingsState, VehicleId } from '../../types/game';

interface MotorVoice { idle: number; range: number; cutoff: number; wave: OscillatorType; horn: number[] }
const motors: Record<VehicleId, MotorVoice> = {
  old_sedan: { idle: 52, range: 130, cutoff: 290, wave: 'sawtooth', horn: [370,466] },
  microbus: { idle: 44, range: 104, cutoff: 240, wave: 'square', horn: [294,392] },
  mini_pickup: { idle: 48, range: 118, cutoff: 270, wave: 'sawtooth', horn: [330,415] },
  patrol_car: { idle: 49, range: 155, cutoff: 350, wave: 'triangle', horn: [630] },
  sports_car: { idle: 77, range: 244, cutoff: 610, wave: 'sawtooth', horn: [480,604] },
  local_truck: { idle: 34, range: 79, cutoff: 210, wave: 'sawtooth', horn: [163,205] },
  cng: { idle: 83, range: 152, cutoff: 460, wave: 'square', horn: [680,910] },
  rickshaw: { idle: 32, range: 92, cutoff: 170, wave: 'triangle', horn: [1654,2639,4197] },
};

const GAMEPLAY_VOICE_KEYS = [
  'voice_apar_power_chai',
  'voice_aur_ek_namrud',
  'voice_ei_mobile_phone',
  'voice_haranor_betha',
  'voice_iska_matlab',
  'voice_ki_oporadh',
  'voice_misti_kumra',
  'voice_podda_nodite',
  'voice_pyeaj_charao',
];

const COLLISION_VOICE_KEYS = [
  'voice_ki_oporadh',
  'voice_iska_matlab',
  'voice_podda_nodite',
  'voice_aur_ek_namrud',
  'voice_ei_mobile_phone',
  'voice_haranor_betha',
  'voice_apar_power_chai',
];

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

  // Non-overlapping voice clip scheduler & smooth ducking
  private voicePlaying = false;
  private activeVoiceHowl: Howl | null = null;
  private nextVoiceAllowedAtSec = 1.5;
  private nextAmbientVoiceAtSec = 3.0;
  private voiceQueue: string[] = [];
  private duckFactor = 1.0;
  private pendingVoiceTimer: number | null = null;
  private lastVoiceKey = '';
  private lastCollisionVoiceAtSec = -999;

  constructor(settings: SettingsState, onDialogue?: (d: ActiveDialogue) => void, private vehicle: VehicleId = 'old_sedan') {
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
      if (this.pendingVoiceTimer !== null) {
        clearTimeout(this.pendingVoiceTimer);
        this.pendingVoiceTimer = null;
      }
      this.ctx?.suspend().catch(() => {});
      this.pausedClips = Array.from(this.howls.values()).filter((h) => h.playing());
      this.pausedClips.forEach((h) => h.pause());
    } else {
      if (this.ctx && this.ctx.state !== 'running') {
        this.ctx.resume().catch(() => {});
        const retryResume = () => {
          if (!this.paused && this.ctx && this.ctx.state !== 'running') {
            this.ctx.resume().catch(() => {});
          }
          window.removeEventListener('pointerdown', retryResume);
          window.removeEventListener('keydown', retryResume);
        };
        window.addEventListener('pointerdown', retryResume, { once: true });
        window.addEventListener('keydown', retryResume, { once: true });
      }
      if (!this.settings.muted) {
        this.pausedClips.forEach((h) => {
          if (!h.playing()) h.play();
        });
      }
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
      const vol = this.settings.muted ? 0 : 0.055 * this.settings.sfxVolume * this.duckFactor;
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
      if (this.ctx && this.ctx.state !== 'running' && navigator.userActivation?.isActive !== false) this.ctx.resume().catch(() => {});
      return;
    }
    this.ctx = takeAudio();
    if (!this.ctx) return;
    if(this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
    this.started = true;

    // Continuous engine hum
    const osc = this.ctx.createOscillator();
    osc.type = motors[this.vehicle].wave;
    osc.frequency.value = motors[this.vehicle].idle;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = motors[this.vehicle].cutoff;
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
      gain.gain.setValueAtTime(0.03 * this.settings.musicVolume * this.duckFactor, now);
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
    const baseFreq = motors[this.vehicle].idle + speedRatio * motors[this.vehicle].range + (boosting ? 55 : 0);
    this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.06);
    const targetGain = this.settings.muted
      ? 0
      : (0.028 + speedRatio * 0.045) * this.settings.sfxVolume * this.duckFactor;
    this.engineGain.gain.setTargetAtTime(targetGain, now, 0.08);

    // Mid-game shuffled queue: play each voice clip at least once with a 3s gap & no overlap
    if (!this.paused && speedRatio > 0.1) {
      const nowSec = performance.now() / 1000;
      if (!this.voicePlaying && nowSec >= this.nextAmbientVoiceAtSec && nowSec >= this.nextVoiceAllowedAtSec) {
        this.playRandomVoiceClip('ambient');
      }
    }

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

  playHorn(style: VehicleId | 'car' | 'bus' = this.vehicle): void {
    const manifestHowl = this.howls.get('sfx_horn_bus');
    if (style === 'bus' && manifestHowl && !this.settings.muted) {
      manifestHowl.volume(this.settings.sfxVolume * 0.65);
      manifestHowl.play();
      return;
    }
    if (!this.ctx || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const freqs = style === 'bus' ? [185, 232] : style === 'car' ? motors.old_sedan.horn : motors[style].horn;
    const duration = style === 'rickshaw' ? .65 : style === 'patrol_car' ? .78 : style === 'bus' || style === 'local_truck' ? .36 : .18;
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = style === 'rickshaw' ? 'sine' : style === 'bus' || style === 'local_truck' ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(f, now);
      if (style === 'patrol_car') {
        osc.frequency.exponentialRampToValueAtTime(1120, now + .32);
        osc.frequency.exponentialRampToValueAtTime(570, now + duration);
      }
      gain.gain.setValueAtTime(0.055 * this.settings.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + .02);
    }
  }

  playCollision(intensity = 0.7): void {
    const howl = this.howls.get('sfx_collision');
    if (howl && !this.settings.muted) {
      howl.volume(Math.min(1, intensity) * this.settings.sfxVolume * 0.8);
      howl.play();
    } else if (this.ctx && !this.settings.muted) {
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

    // Play a collision voice clip only if not spamming (strict lock + 6s collision cooldown)
    const nowSec = performance.now() / 1000;
    if (
      intensity >= 0.4 &&
      !this.voicePlaying &&
      this.pendingVoiceTimer === null &&
      nowSec >= this.nextVoiceAllowedAtSec &&
      nowSec - this.lastCollisionVoiceAtSec >= 6.0
    ) {
      this.lastCollisionVoiceAtSec = nowSec;
      this.pendingVoiceTimer = window.setTimeout(() => {
        this.pendingVoiceTimer = null;
        if (!this.paused) this.playRandomVoiceClip('collision');
      }, 130);
    }
  }

  private refillVoiceQueue(): void {
    const bag = [...GAMEPLAY_VOICE_KEYS];
    // Fisher-Yates shuffle so every clip plays exactly once per cycle
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    // Avoid repeating the exact same clip back-to-back across cycle boundaries
    if (bag.length > 1 && bag[0] === this.lastVoiceKey) {
      [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
    }
    this.voiceQueue = bag;
  }

  private pickNextVoiceKey(reason: 'collision' | 'ambient'): string {
    if (this.voiceQueue.length === 0) {
      this.refillVoiceQueue();
    }

    let idx = 0;
    if (reason === 'collision') {
      // Prefer a collision-fitting clip still remaining in the current cycle
      const match = this.voiceQueue.findIndex((k) => COLLISION_VOICE_KEYS.includes(k));
      if (match !== -1) idx = match;
    }

    const [chosen] = this.voiceQueue.splice(idx, 1);
    this.lastVoiceKey = chosen;
    return chosen;
  }

  playRandomVoiceClip(reason: 'collision' | 'ambient' = 'ambient'): void {
    if (this.paused || this.settings.muted || this.settings.voiceVolume <= 0.05) return;
    const nowSec = performance.now() / 1000;
    if (this.voicePlaying || nowSec < this.nextVoiceAllowedAtSec) return;

    const key = this.pickNextVoiceKey(reason);
    const howl = this.howls.get(key);
    if (!howl) return;

    this.voicePlaying = true;
    this.activeVoiceHowl = howl;
    // Smoothly duck engine & chase music while voice plays
    this.duckFactor = 0.34;

    const targetVol = Math.min(1, this.settings.voiceVolume * 0.95);
    howl.volume(0.05);

    const finish = () => {
      if (this.activeVoiceHowl === howl) {
        this.activeVoiceHowl = null;
      }
      this.voicePlaying = false;
      this.duckFactor = 1.0;
      const doneSec = performance.now() / 1000;
      // 3-second smooth gap after each clip finishes before the next one starts
      this.nextVoiceAllowedAtSec = doneSec + 3.0;
      this.nextAmbientVoiceAtSec = doneSec + 3.0;
    };

    howl.off('end');
    howl.off('loaderror');
    howl.off('playerror');
    howl.once('end', finish);
    howl.once('loaderror', finish);
    howl.once('playerror', finish);

    const id = howl.play();
    howl.fade(0.05, targetVol, 160, id);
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
    if (howl && !this.settings.muted && this.settings.voiceVolume > 0.05 && !this.voicePlaying) {
      this.voicePlaying = true;
      this.activeVoiceHowl = howl;
      this.duckFactor = 0.34;
      howl.off('end');
      howl.once('end', () => {
        this.voicePlaying = false;
        this.activeVoiceHowl = null;
        this.duckFactor = 1.0;
        this.nextVoiceAllowedAtSec = performance.now() / 1000 + 5.0;
      });
      howl.volume(this.settings.voiceVolume);
      howl.play();
    } else if (this.ctx && !this.settings.muted && this.settings.voiceVolume > 0.05 && !this.voicePlaying) {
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
    if (this.pendingVoiceTimer !== null) {
      clearTimeout(this.pendingVoiceTimer);
      this.pendingVoiceTimer = null;
    }
    this.activeVoiceHowl?.stop();
    this.activeVoiceHowl = null;
    this.voicePlaying = false;
    this.duckFactor = 1.0;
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
