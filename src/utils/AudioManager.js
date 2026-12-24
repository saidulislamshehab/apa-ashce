import { getSetting, setSetting } from './storage';

const MUSIC_TRACKS = Object.freeze({
  menu: 'assets/audio/music/menu-theme.wav',
  suspense: 'assets/audio/music/suspense-loop.wav',
});

const AMBIENT_TRACKS = Object.freeze({
  rural: 'assets/audio/ambient/rural-morning.wav',
});

const SFX_FILES = Object.freeze({
  'rickshaw-bell': 'assets/audio/sfx/rickshaw-bell.wav',
  slip: 'assets/audio/sfx/slip.wav',
  'paper-flip': 'assets/audio/sfx/paper-flip.wav',
  stomp: 'assets/audio/sfx/stomp.wav',
  'engine-putt': 'assets/audio/sfx/engine-putt.wav',
  turnaround: 'assets/audio/sfx/turnaround.wav',
  'mechanical-clunk': 'assets/audio/sfx/mechanical-clunk.wav',
  footstep: 'assets/audio/sfx/footstep.wav',
  'victory-fanfare': 'assets/audio/music/victory-fanfare.wav',
  // Comedic meme-style reaction clips (public/assets/audio/memes/)
  'meme-apa-dun': 'assets/audio/memes/apa-dramatic-dun.wav',
  'meme-news-bd': 'assets/audio/memes/breaking-news-bd.wav',
  'meme-lane-a': 'assets/audio/memes/lane-whoosh-a.wav',
  'meme-lane-b': 'assets/audio/memes/lane-whoosh-b.wav',
  'meme-hit-bonk': 'assets/audio/memes/hit-boing-bonk.wav',
  'meme-hit-twang': 'assets/audio/memes/hit-ouch-twang.wav',
  'meme-sad-shehnai': 'assets/audio/memes/lose-sad-shehnai.wav',
  'meme-fail-waah': 'assets/audio/memes/fail-meme-waah.wav',
  'meme-win-dhol': 'assets/audio/memes/mission-win-dhol.wav',
  'meme-depart-zip': 'assets/audio/memes/departure-zip.wav',
  'meme-victory-dhol': 'assets/audio/memes/victory-bhangra-dhol.wav',
});

const MEME_GROUPS = Object.freeze({
  dramatic: ['meme-apa-dun'],
  news: ['meme-news-bd'],
  lane: ['meme-lane-a', 'meme-lane-b'],
  hit: ['meme-hit-bonk', 'meme-hit-twang'],
  fail: ['meme-sad-shehnai', 'meme-fail-waah'],
  win: ['meme-win-dhol'],
  depart: ['meme-depart-zip'],
  victory: ['meme-victory-dhol'],
});

/**
 * Centralized AudioManager for APA ASHCE!
 * Manages background music, rural ambience, preloaded WAV SFX,
 * Bengali voice dialogue (Web Speech API fallback), volume channels,
 * autoplay unlocking for iOS/Android, tab-pause, and overlap prevention.
 */
class GameAudioManager {
  constructor() {
    this.initialized = false;
    this.unlocked = false;
    this.pausedByVisibility = false;

    this.musicEl = null;
    this.currentMusicKey = null;
    this.ambientEl = null;
    this.currentAmbientKey = null;

    this.sfxCache = new Map();
    this.lastPlayedAt = new Map();
    this.lastMemeChoice = new Map();
    this.lastVoiceAt = 0;

    this.volumes = {
      music: Number(getSetting('musicVolume', 0.24)),
      ambient: Number(getSetting('ambientVolume', 0.16)),
      sfx: Number(getSetting('sfxVolume', 0.72)),
      voice: Number(getSetting('voiceVolume', 0.9)),
    };
  }

  isMuted() {
    return Boolean(getSetting('muted', false));
  }

  setMuted(muted) {
    const next = Boolean(muted);
    setSetting('muted', next);
    if (this.musicEl) {
      this.musicEl.muted = next;
      if (next) this.musicEl.pause();
      else if (this.unlocked && !this.pausedByVisibility && this.currentMusicKey) {
        this.musicEl.play().catch(() => {});
      }
    }
    if (this.ambientEl) {
      this.ambientEl.muted = next;
      if (next) this.ambientEl.pause();
      else if (this.unlocked && !this.pausedByVisibility && this.currentAmbientKey) {
        this.ambientEl.play().catch(() => {});
      }
    }
    if (next) this.stopSpeech();
    return next;
  }

  setVolume(channel, value) {
    if (!Object.prototype.hasOwnProperty.call(this.volumes, channel)) return;
    const clamped = Math.max(0, Math.min(1, Number(value)));
    this.volumes[channel] = clamped;
    setSetting(`${channel}Volume`, clamped);

    if (channel === 'music' && this.musicEl) this.musicEl.volume = clamped;
    if (channel === 'ambient' && this.ambientEl) this.ambientEl.volume = clamped;
  }

  init() {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    // Preload lightweight WAV SFX
    Object.entries(SFX_FILES).forEach(([key, src]) => {
      try {
        const audio = new Audio(src);
        audio.preload = 'auto';
        audio.volume = this.volumes.sfx;
        this.sfxCache.set(key, audio);
      } catch {
        // Ignore gracefully on restricted environments
      }
    });

    // Unlock audio cleanly on first gesture (required by Chrome/Safari mobile)
    const onFirstGesture = () => {
      this.unlock();
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
      window.removeEventListener('touchstart', onFirstGesture);
    };
    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    window.addEventListener('keydown', onFirstGesture, { passive: true });
    window.addEventListener('touchstart', onFirstGesture, { passive: true });
  }

  unlock() {
    this.unlocked = true;
    if (!this.isMuted() && !this.pausedByVisibility) {
      if (this.currentMusicKey && this.musicEl && this.musicEl.paused) {
        this.musicEl.play().catch(() => {});
      }
      if (this.currentAmbientKey && this.ambientEl && this.ambientEl.paused) {
        this.ambientEl.play().catch(() => {});
      }
    }
  }

  playMusic(key) {
    this.init();
    if (!MUSIC_TRACKS[key]) return;
    if (this.currentMusicKey === key && this.musicEl) {
      if (!this.isMuted() && this.unlocked && !this.pausedByVisibility && this.musicEl.paused) {
        this.musicEl.play().catch(() => {});
      }
      return;
    }

    // Stop previous track cleanly so two music loops never overlap
    this.stopMusic();
    this.currentMusicKey = key;

    try {
      const el = new Audio(MUSIC_TRACKS[key]);
      el.loop = true;
      el.preload = 'auto';
      el.volume = this.volumes.music;
      el.muted = this.isMuted();
      this.musicEl = el;
      if (!this.isMuted() && this.unlocked && !this.pausedByVisibility) {
        el.play().catch(() => {});
      }
    } catch {
      // Ignore safely
    }
  }

  stopMusic() {
    if (this.musicEl) {
      try {
        this.musicEl.pause();
        this.musicEl.currentTime = 0;
      } catch {
        // Ignore
      }
      this.musicEl = null;
    }
    this.currentMusicKey = null;
  }

  playAmbient(key = 'rural') {
    this.init();
    if (!AMBIENT_TRACKS[key]) return;
    if (this.currentAmbientKey === key && this.ambientEl) return;

    this.stopAmbient();
    this.currentAmbientKey = key;

    try {
      const el = new Audio(AMBIENT_TRACKS[key]);
      el.loop = true;
      el.preload = 'auto';
      el.volume = this.volumes.ambient;
      el.muted = this.isMuted();
      this.ambientEl = el;
      if (!this.isMuted() && this.unlocked && !this.pausedByVisibility) {
        el.play().catch(() => {});
      }
    } catch {
      // Ignore safely
    }
  }

  stopAmbient() {
    if (this.ambientEl) {
      try {
        this.ambientEl.pause();
        this.ambientEl.currentTime = 0;
      } catch {
        // Ignore
      }
      this.ambientEl = null;
    }
    this.currentAmbientKey = null;
  }

  playSfx(key, { volume = 1, cooldownMs = 60 } = {}) {
    this.init();
    if (this.isMuted() || typeof window === 'undefined') return;
    const base = this.sfxCache.get(key);
    if (!base) return;

    // Prevent excessive overlapping sound spam
    const now = performance.now();
    const last = this.lastPlayedAt.get(key) || 0;
    if (now - last < cooldownMs) return;
    this.lastPlayedAt.set(key, now);

    try {
      const instance = base.cloneNode(true);
      instance.volume = Math.max(0, Math.min(1, this.volumes.sfx * volume));
      instance.play().catch(() => {});
    } catch {
      // Ignore safely
    }
  }

  playMeme(group, { volume = 0.9, cooldownMs = 180 } = {}) {
    const keys = MEME_GROUPS[group];
    if (!keys || keys.length === 0) return;
    let chosen = keys[0];
    if (keys.length > 1) {
      const prev = this.lastMemeChoice.get(group);
      const pool = keys.filter((k) => k !== prev);
      chosen = pool[Math.floor(Math.random() * pool.length)] || keys[0];
      this.lastMemeChoice.set(group, chosen);
    }
    this.playSfx(chosen, { volume, cooldownMs });
  }

  speak(text, { cooldownMs = 1200, pitch = 1.08, rate = 1.05 } = {}) {
    if (this.isMuted() || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    const now = performance.now();
    if (now - this.lastVoiceAt < cooldownMs) return;
    this.lastVoiceAt = now;

    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'bn-BD';
      utter.volume = this.volumes.voice;
      utter.pitch = pitch;
      utter.rate = rate;

      const voices = synth.getVoices();
      const bnVoice =
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('bn-bd')) ||
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('bn'));
      if (bnVoice) {
        utter.voice = bnVoice;
      } else {
        // Skip silently if browser lacks a Bengali voice pack (never mispronounce with wrong accent).
        return;
      }
      synth.speak(utter);
    } catch {
      // Ignore safely
    }
  }

  stopSpeech() {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore
    }
  }

  pauseAll() {
    this.pausedByVisibility = true;
    if (this.musicEl) this.musicEl.pause();
    if (this.ambientEl) this.ambientEl.pause();
    this.stopSpeech();
  }

  resumeAll() {
    this.pausedByVisibility = false;
    if (!this.isMuted() && this.unlocked) {
      if (this.musicEl && this.currentMusicKey) this.musicEl.play().catch(() => {});
      if (this.ambientEl && this.currentAmbientKey) this.ambientEl.play().catch(() => {});
    }
  }
}

export const AudioManager = new GameAudioManager();
