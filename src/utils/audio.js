import { getSetting, setSetting } from './storage';
import { AudioManager } from './AudioManager';

export { AudioManager };

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') {
    return null;
  }
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      return null;
    }
    try {
      audioCtx = new AudioContextClass();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isMuted() {
  return Boolean(getSetting('muted', false));
}

export function setMuted(muted) {
  const next = AudioManager.setMuted(muted);
  setSetting('muted', next);
  return next;
}

export function toggleMuted() {
  const next = setMuted(!isMuted());
  if (!next) {
    playToggle(true);
  }
  return next;
}

function playTone({
  frequency = 440,
  endFrequency = frequency,
  duration = 0.12,
  type = 'triangle',
  volume = 0.12,
  delay = 0,
}) {
  if (isMuted()) {
    return;
  }
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (endFrequency !== frequency) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFrequency), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore audio errors on restricted devices cleanly.
  }
}

export function playClick() {
  playTone({ frequency: 520, endFrequency: 720, duration: 0.08, type: 'triangle', volume: 0.11 });
}

export function playToggle(enabled = true) {
  if (!enabled) {
    return;
  }
  playTone({ frequency: 440, endFrequency: 660, duration: 0.08, type: 'sine', volume: 0.1 });
  playTone({ frequency: 660, endFrequency: 880, duration: 0.1, type: 'sine', volume: 0.1, delay: 0.06 });
}

export function playStart() {
  const notes = [392, 523.25, 659.25, 783.99];
  notes.forEach((freq, idx) => {
    playTone({
      frequency: freq,
      endFrequency: freq * 1.02,
      duration: 0.14,
      type: 'square',
      volume: 0.075,
      delay: idx * 0.075,
    });
  });
}

export function playWhistle() {
  playTone({ frequency: 1450, endFrequency: 2100, duration: 0.12, type: 'sine', volume: 0.06 });
  playTone({ frequency: 2100, endFrequency: 1750, duration: 0.14, type: 'sine', volume: 0.055, delay: 0.11 });
}

export function playBoing() {
  playTone({ frequency: 220, endFrequency: 560, duration: 0.16, type: 'triangle', volume: 0.11 });
  playTone({ frequency: 560, endFrequency: 310, duration: 0.14, type: 'triangle', volume: 0.09, delay: 0.1 });
}

export function playHorn() {
  // Comical two-tone VIP cartoon car horn ("pee-peep!")
  playTone({ frequency: 349.23, endFrequency: 345, duration: 0.14, type: 'sawtooth', volume: 0.065 });
  playTone({ frequency: 440, endFrequency: 432, duration: 0.22, type: 'sawtooth', volume: 0.065, delay: 0.17 });
}

export function playNewsAlert() {
  // Funny retro TV breaking news jingle
  playTone({ frequency: 587.33, endFrequency: 587.33, duration: 0.11, type: 'square', volume: 0.055 });
  playTone({ frequency: 587.33, endFrequency: 587.33, duration: 0.11, type: 'square', volume: 0.055, delay: 0.12 });
  playTone({ frequency: 880, endFrequency: 860, duration: 0.32, type: 'square', volume: 0.065, delay: 0.24 });
}

export function playPop() {
  playTone({ frequency: 420, endFrequency: 980, duration: 0.09, type: 'sine', volume: 0.09 });
}

export function playCelebrate() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    playTone({
      frequency: freq,
      endFrequency: freq,
      duration: 0.15,
      type: 'triangle',
      volume: 0.09,
      delay: idx * 0.07,
    });
  });
}

export function playFail() {
  // Comical sad descending trombone-like tones
  playTone({ frequency: 330, endFrequency: 280, duration: 0.18, type: 'sawtooth', volume: 0.065 });
  playTone({ frequency: 270, endFrequency: 210, duration: 0.28, type: 'sawtooth', volume: 0.065, delay: 0.18 });
}

export function playJump() {
  // Snappy buoyant cartoon upward whoop
  playTone({ frequency: 260, endFrequency: 620, duration: 0.14, type: 'triangle', volume: 0.11 });
}

export function playWrong() {
  // Playful comedic "bonk-buzz" for wrong card or unlit button
  playTone({ frequency: 210, endFrequency: 145, duration: 0.12, type: 'sawtooth', volume: 0.065 });
  playTone({ frequency: 165, endFrequency: 110, duration: 0.16, type: 'square', volume: 0.05, delay: 0.1 });
}

export function playCountdownTick(urgent = false) {
  // Crisp playful arcade countdown beep when time <= 3s
  playTone({
    frequency: urgent ? 1046.5 : 783.99,
    endFrequency: urgent ? 980 : 740,
    duration: urgent ? 0.1 : 0.075,
    type: 'triangle',
    volume: urgent ? 0.1 : 0.075,
  });
}

export function playVictoryFanfare() {
  // Upbeat celebratory retro arcade victory fanfare
  const melody = [
    { f: 523.25, d: 0.12, t: 0 },
    { f: 659.25, d: 0.12, t: 0.12 },
    { f: 783.99, d: 0.12, t: 0.24 },
    { f: 1046.5, d: 0.3, t: 0.36 },
    { f: 783.99, d: 0.14, t: 0.68 },
    { f: 1046.5, d: 0.42, t: 0.82 },
  ];
  melody.forEach((n) => {
    playTone({
      frequency: n.f,
      endFrequency: n.f,
      duration: n.d,
      type: 'triangle',
      volume: 0.1,
      delay: n.t,
    });
  });
}
