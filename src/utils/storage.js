const STORAGE_KEY = 'apa_ashce_save_v1';
const SCHEMA_VERSION = 1;

const DEFAULT_STATE = Object.freeze({
  version: SCHEMA_VERSION,
  highScore: 0,
  lastScore: 0,
  unlockedMissions: 1,
  completedMissions: [],
  debugTaps: 0,
  settings: {
    muted: false,
  },
  updatedAt: null,
});

function cloneDefaultState() {
  return {
    ...DEFAULT_STATE,
    completedMissions: [],
    settings: { ...DEFAULT_STATE.settings },
  };
}

function isLocalStorageAvailable() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    const testKey = '__apa_ashce_storage_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

function normalizeState(raw) {
  const base = cloneDefaultState();
  if (!raw || typeof raw !== 'object') {
    return base;
  }

  return {
    version: SCHEMA_VERSION,
    highScore: Number.isFinite(raw.highScore) ? Math.max(0, raw.highScore) : 0,
    lastScore: Number.isFinite(raw.lastScore) ? Math.max(0, raw.lastScore) : 0,
    unlockedMissions:
      Number.isInteger(raw.unlockedMissions) && raw.unlockedMissions > 0
        ? raw.unlockedMissions
        : 1,
    completedMissions: Array.isArray(raw.completedMissions)
      ? raw.completedMissions.filter((id) => typeof id === 'string')
      : [],
    debugTaps: Number.isFinite(raw.debugTaps) ? Math.max(0, raw.debugTaps) : 0,
    settings: {
      muted: Boolean(raw.settings?.muted),
    },
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : null,
  };
}

export function loadGameState() {
  if (!isLocalStorageAvailable()) {
    return cloneDefaultState();
  }

  try {
    const serialized = window.localStorage.getItem(STORAGE_KEY);
    if (!serialized) {
      return cloneDefaultState();
    }
    const parsed = JSON.parse(serialized);
    return normalizeState(parsed);
  } catch {
    return cloneDefaultState();
  }
}

export function saveGameState(partialState = {}) {
  const current = loadGameState();
  const next = normalizeState({
    ...current,
    ...partialState,
    settings: {
      ...current.settings,
      ...(partialState.settings || {}),
    },
    updatedAt: new Date().toISOString(),
  });

  if (!isLocalStorageAvailable()) {
    return next;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota or privacy mode write errors cleanly.
  }

  return next;
}

export function updateHighScore(score) {
  const safeScore = Number.isFinite(score) ? Math.max(0, Math.floor(score)) : 0;
  const current = loadGameState();
  return saveGameState({
    lastScore: safeScore,
    highScore: Math.max(current.highScore, safeScore),
  });
}

export function recordMissionComplete(missionId, score = 0) {
  if (typeof missionId !== 'string' || !missionId) {
    return loadGameState();
  }

  const current = loadGameState();
  const completedSet = new Set(current.completedMissions);
  completedSet.add(missionId);
  const safeScore = Number.isFinite(score) ? Math.max(0, Math.floor(score)) : 0;

  return saveGameState({
    completedMissions: Array.from(completedSet),
    unlockedMissions: Math.max(current.unlockedMissions, completedSet.size + 1),
    lastScore: safeScore,
    highScore: Math.max(current.highScore, safeScore),
  });
}

export function getSetting(key, fallback = null) {
  const state = loadGameState();
  return Object.prototype.hasOwnProperty.call(state.settings, key)
    ? state.settings[key]
    : fallback;
}

export function setSetting(key, value) {
  const state = loadGameState();
  return saveGameState({
    settings: {
      ...state.settings,
      [key]: value,
    },
  });
}

export function resetGameState() {
  if (isLocalStorageAvailable()) {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage removal errors cleanly.
    }
  }
  return cloneDefaultState();
}
