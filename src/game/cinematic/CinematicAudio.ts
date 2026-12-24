import { Howl } from 'howler';
import { AUDIO_MANIFEST } from '../../data/audioManifest';
import type { SettingsState } from '../../types/game';

/**
 * Synchronized cinematic audio controller.
 * Loads authorized Howler clips when enabled in AUDIO_MANIFEST and automatically
 * falls back to expressive procedural Web Audio API SFX (morning birds, goat bleat,
 * footsteps, binocular focus servo, car doors, ignition, funny horn, tire screech,
 * shock sting, countdown beeps, rural breeze) so every cue plays cleanly out of the box.
 */
export class CinematicAudio {
  private ctx: AudioContext | null = null;
  private howls = new Map<string, Howl>();
  private firedCues = new Set<string>();
  private settings: SettingsState;
  private ambientGain: GainNode | null = null;
  private ambientNode: AudioBufferSourceNode | null = null;
  private birdTimer: number | null = null;
  private disposed = false;

  constructor(settings: SettingsState) {
    this.settings = { ...settings };
    this.preloadManifest();
  }

  private preloadManifest(): void {
    const keys = [
      'intro_birds',
      'intro_goat',
      'intro_footsteps',
      'intro_binoculars',
      'intro_door',
      'intro_ignition',
      'intro_horn_funny',
      'intro_screech',
      'intro_apa_look',
      'intro_player_whoa',
      'intro_apa_drive',
      'intro_bg_voice',
    ];
    for (const key of keys) {
      const entry = AUDIO_MANIFEST[key];
      if (!entry?.enabled) continue;
      this.howls.set(
        key,
        new Howl({
          src: [entry.url],
          volume: entry.volume ?? 0.7,
          loop: Boolean(entry.loop),
          preload: true,
        })
      );
    }
  }

  unlock(): void {
    if (this.disposed) return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.startAmbience();
  }

  private startAmbience(): void {
    if (!this.ctx || this.ambientNode || this.disposed) return;
    const manifestBirds = this.howls.get('intro_birds');
    if (manifestBirds && !this.settings.muted) {
      manifestBirds.volume(this.settings.sfxVolume * 0.35);
      manifestBirds.play();
    }

    // Gentle misty rural morning breeze
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    const gain = this.ctx.createGain();
    gain.gain.value = this.settings.muted ? 0 : 0.04 * this.settings.sfxVolume;
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start();
    this.ambientNode = src;
    this.ambientGain = gain;

    // Periodic morning bird chirps
    this.birdTimer = window.setInterval(() => {
      if (this.disposed || this.settings.muted || !this.ctx || this.ctx.state !== 'running') return;
      this.playBirdChirp();
    }, 1650);
    this.playBirdChirp();
  }

  private playManifestOr(key: string, fallback: () => void, category: 'sfx' | 'voice' = 'sfx'): void {
    if (this.settings.muted) return;
    const vol = category === 'voice' ? this.settings.voiceVolume : this.settings.sfxVolume;
    if (vol <= 0.02) return;
    const howl = this.howls.get(key);
    if (howl) {
      howl.volume(vol);
      howl.play();
      return;
    }
    this.unlock();
    fallback();
  }

  private playBirdChirp(): void {
    if (!this.ctx || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const base = 2100 + Math.random() * 900;
    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.14;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 1.48, t + 0.06);
      osc.frequency.exponentialRampToValueAtTime(base * 1.15, t + 0.11);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.024 * this.settings.sfxVolume, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.13);
    }
  }

  private playNoise(duration: number, freq: number, vol: number, q = 1.2): void {
    if (!this.ctx || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const size = Math.floor(this.ctx.sampleRate * duration);
    const buf = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < size; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / size, 1.3);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.value = vol * this.settings.sfxVolume;
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(now);
  }

  private playVoiceChirp(pitchStart: number, pitchEnd: number, duration = 0.22): void {
    if (!this.ctx || this.settings.muted || this.settings.voiceVolume <= 0.02) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitchStart, now);
    osc.frequency.exponentialRampToValueAtTime(pitchEnd, now + duration * 0.55);
    osc.frequency.exponentialRampToValueAtTime(pitchStart * 0.94, now + duration);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045 * this.settings.voiceVolume, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /**
   * Fires each synchronized cinematic audio cue once as timeline `t` passes it.
   */
  syncTimeline(t: number): void {
    const fire = (id: string, at: number, fn: () => void) => {
      if (t >= at && !this.firedCues.has(id)) {
        this.firedCues.add(id);
        fn();
      }
    };

    // Scene 01 (0–3.2s): Play custom intro voice (lower volume for first 1s, then normal)
    fire('s1_bg_voice', 0.05, () => {
      if (this.settings.muted || this.settings.voiceVolume <= 0.02) return;
      const howl = this.howls.get('intro_bg_voice');
      if (!howl) return;
      const normalVol = Math.min(1, this.settings.voiceVolume * 0.95);
      const lowVol = normalVol * 0.22;
      howl.volume(lowVol);
      const id = howl.play();
      // Hold lower volume for the first 1 second, then smoothly ramp to normal volume
      window.setTimeout(() => {
        if (!this.disposed && howl.playing(id)) {
          howl.fade(lowVol, normalVol, 350, id);
        }
      }, 1000);
    });

    // Scene 01 (0–3.2s): Morning bird flock cue & subtle cigarette lighter flick
    fire('s1_birds', 0.4, () => {
      this.playBirdChirp();
    });
    fire('s1_lighter', 0.85, () => {
      this.playNoise(0.06, 3200, 0.07, 4.5);
      this.playNoise(0.28, 900, 0.03, 1.5);
    });

    // Scene 02 (3–6s): Footsteps, Apa dialogue, comical goat bleat!
    fire('s2_step1', 3.25, () => this.playManifestOr('intro_footsteps', () => this.playNoise(0.07, 480, 0.06)));
    fire('s2_step2', 3.6, () => this.playNoise(0.07, 520, 0.06));
    fire('s2_voice', 3.7, () => this.playManifestOr('intro_apa_look', () => this.playVoiceChirp(580, 740, 0.28), 'voice'));
    fire('s2_goat', 4.35, () =>
      this.playManifestOr('intro_goat', () => {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(325, now);
        osc.frequency.linearRampToValueAtTime(280, now + 0.55);
        lfo.frequency.value = 18;
        lfoGain.gain.value = 38;
        lfo.connect(lfoGain).connect(osc.frequency);
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.value = 950;
        filt.Q.value = 2.0;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.11 * this.settings.sfxVolume, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
        osc.connect(filt).connect(gain).connect(this.ctx.destination);
        osc.start(now);
        lfo.start(now);
        osc.stop(now + 0.6);
        lfo.stop(now + 0.6);
      })
    );
    fire('s2_walk', 5.2, () => this.playNoise(0.07, 510, 0.07));
    fire('s2_walk2', 5.55, () => this.playNoise(0.07, 490, 0.07));

    // Shot 03 (5.8–9.0s): Binocular lift & focus servo
    fire('s3_bino', 5.95, () =>
      this.playManifestOr('intro_binoculars', () => {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(620, now + 0.16);
        gain.gain.setValueAtTime(0.05 * this.settings.sfxVolume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.24);
      })
    );
    fire('s3_focus', 6.85, () => this.playNoise(0.14, 1500, 0.04, 3.0));

    // Shot 04 (9.0–11.75s): Recognition shock reaction ("আরে মামা! এইটা তো আপা!"), car door/rev/horn/screech, cig extinguish
    fire('s3_voice', 9.05, () => {
      this.playManifestOr('intro_player_whoa', () => this.playVoiceChirp(340, 560, 0.3), 'voice');
      if (!this.ctx) return;
      // Comedic cartoon surprise sting synced with Mama's recoil & "!" pop
      const now = this.ctx.currentTime;
      [392.0, 523.25, 783.99].forEach((f, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + idx * 0.025);
        osc.frequency.exponentialRampToValueAtTime(f * 1.12, now + 0.18 + idx * 0.025);
        gain.gain.setValueAtTime(0.001, now + idx * 0.025);
        gain.gain.linearRampToValueAtTime(0.055 * this.settings.sfxVolume, now + 0.02 + idx * 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28 + idx * 0.025);
        osc.connect(gain).connect(this.ctx!.destination);
        osc.start(now + idx * 0.025);
        osc.stop(now + 0.32 + idx * 0.025);
      });
    });
    fire('s4_door', 9.25, () =>
      this.playManifestOr('intro_door', () => {
        this.playNoise(0.12, 180, 0.18, 0.8);
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(115, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
        gain.gain.setValueAtTime(0.16 * this.settings.sfxVolume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.16);
      })
    );
    fire('s4_ignition', 9.45, () =>
      this.playManifestOr('intro_ignition', () => {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(55, now);
        osc.frequency.linearRampToValueAtTime(125, now + 0.38);
        osc.frequency.linearRampToValueAtTime(78, now + 0.65);
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.value = 280;
        gain.gain.setValueAtTime(0.09 * this.settings.sfxVolume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
        osc.connect(filt).connect(gain).connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.72);
      })
    );
    fire('s4_horn', 9.85, () =>
      this.playManifestOr('intro_horn_funny', () => {
        if (!this.ctx) return;
        // Funny double cartoon horn: HONK-HONK!
        [0, 0.2].forEach((offset, idx) => {
          const t0 = this.ctx!.currentTime + offset;
          const osc = this.ctx!.createOscillator();
          const gain = this.ctx!.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(idx === 0 ? 415 : 523, t0);
          osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 370 : 620, t0 + 0.14);
          gain.gain.setValueAtTime(0.065 * this.settings.sfxVolume, t0);
          gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.15);
          osc.connect(gain).connect(this.ctx!.destination);
          osc.start(t0);
          osc.stop(t0 + 0.16);
        });
      })
    );
    fire('s4_screech', 10.65, () =>
      this.playManifestOr('intro_screech', () => this.playNoise(0.55, 1950, 0.11, 3.8))
    );
    fire('s4_cig_out', 10.75, () => this.playNoise(0.12, 2600, 0.045, 2.2));
    fire('s4_shock', 11.5, () =>
      this.playManifestOr('intro_apa_drive', () => {
        this.playVoiceChirp(620, 890, 0.32);
      }, 'voice')
    );
    fire('s4_player_door', 11.95, () => this.playNoise(0.11, 195, 0.17, 0.9));

    // Scene 05 (12–15s): Player ignition + countdown 3, 2, 1, GO!
    fire('s5_ignition', 12.15, () => {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(60, now);
      osc.frequency.exponentialRampToValueAtTime(165, now + 0.42);
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 340;
      gain.gain.setValueAtTime(0.1 * this.settings.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc.connect(filt).connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.68);
    });

    const beep = (freq: number, dur: number, vol = 0.09) => {
      if (!this.ctx || this.settings.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol * this.settings.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    };
    fire('s5_c3', 12.75, () => beep(440, 0.18));
    fire('s5_c2', 13.35, () => beep(523.25, 0.18));
    fire('s5_c1', 13.95, () => beep(659.25, 0.2));
    fire('s5_go', 14.5, () => {
      beep(880, 0.36, 0.13);
      beep(1046.5, 0.36, 0.1);
    });
  }

  dispose(): void {
    this.disposed = true;
    if (this.birdTimer !== null) {
      clearInterval(this.birdTimer);
      this.birdTimer = null;
    }
    try {
      this.ambientNode?.stop();
      this.ambientNode = null;
      this.ambientGain = null;
      this.ctx?.close();
      this.ctx = null;
    } catch {
      // Ignore already stopped audio nodes
    }
    for (const h of this.howls.values()) h.unload();
    this.howls.clear();
  }
}
