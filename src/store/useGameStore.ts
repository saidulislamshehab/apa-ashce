import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Difficulty,
  GameMode,
  GhostSample,
  HudSnapshot,
  MissionResult,
  Screen,
  SettingsState,
  VehicleId,
} from '../types/game';
import { CAMPAIGN_MISSIONS, getDailyChallengeMission } from '../data/missions';
import { submitScore } from '../services/api';

// High-frequency snapshots must never enter the persisted store.
export const useHud = create<{ snapshot: HudSnapshot | null }>(() => ({ snapshot: null }));

interface GameStoreState {
  screen: Screen;
  selectedMissionId: string;
  selectedDifficulty: Difficulty;
  selectedVehicleId: VehicleId;
  activeMode: GameMode;
  activeSeed: number;
  runNonce: number;
  username: string;
  settings: SettingsState;

  // Progress (persisted)
  completedMissions: Record<
    string,
    { stars: number; bestScore: number; bestTime: number; difficulties: Difficulty[] }
  >;
  unlockedVehicles: VehicleId[];
  unlockedAchievements: string[];
  nightmareUnlocked: boolean;
  secretMissionUnlocked: boolean;
  discoveredTeaStalls: number;
  discoveredShortcuts: number;
  endlessBestScore: number;
  endlessBestWave: number;
  winStreak: number;
  ghosts: Record<string, GhostSample[]>;
  localLeaderboard: Array<{
    id: string;
    username: string;
    score: number;
    difficulty: Difficulty;
    missionId: string;
    mode: GameMode;
    timeSec: number;
    vehicleId: VehicleId;
    createdAt: string;
  }>;

  // Ephemeral gameplay state
  lastResult: MissionResult | null;
  watched: string[];
  markWatched: (id: string) => void;
  cinematicCountdown: boolean;
  introReplayOnly: boolean;
  hasSeenIntro: boolean;

  // Actions
  setScreen: (screen: Screen) => void;
  setSelectedMission: (id: string) => void;
  setSelectedDifficulty: (difficulty: Difficulty) => void;
  setSelectedVehicle: (id: VehicleId) => void;
  setUsername: (name: string) => void;
  updateSettings: (partial: Partial<SettingsState>) => void;
  startGame: (mode: GameMode, missionId?: string, difficulty?: Difficulty, skipIntro?: boolean) => void;
  startIntroReplay: () => void;
  finishIntro: (startMission?: boolean) => void;
  restartGame: () => void;

  recordResult: (
    result: MissionResult,
    ghostData?: GhostSample[],
  ) => {
    newlyUnlockedAchievements: string[];
    newlyUnlockedVehicles: VehicleId[];
    isPersonalBest: boolean;
  };
  unlockAchievement: (id: string) => boolean;
  registerTeaStallDiscovery: () => boolean;
  registerShortcutDiscovery: () => boolean;
  resetProgress: () => void;
}

const DEFAULT_SETTINGS: SettingsState = {
  language: 'bn',
  graphics: 'medium',
  masterVolume: 1,
  resolution: 1,
  effects: true,
  shadows: true,
  cameraShake: true,
  skipIntros: true,
  musicVolume: 0.45,
  sfxVolume: 0.72,
  voiceVolume: 0.85,
  muted: false,
  tiltSteering: false,
  steeringMode: 'touch',
  tiltSensitivity: 'medium',
  showFps: false,
};

function getDailySeed(): number {
  const now = new Date();
  return now.getUTCFullYear() * 10000 + (now.getUTCMonth() + 1) * 100 + now.getUTCDate();
}

export const useGameStore = create<GameStoreState>()(
  persist(
    (set, get) => ({
      screen: 'menu',
      selectedMissionId: CAMPAIGN_MISSIONS[0].id,
      selectedDifficulty: 'hard',
      selectedVehicleId: 'old_sedan',
      activeMode: 'campaign',
      activeSeed: 20261225,
      runNonce: 0,
      username: 'DhakaDrifter',
      settings: DEFAULT_SETTINGS,

      completedMissions: {},
      unlockedVehicles: ['old_sedan'],
      unlockedAchievements: [],
      nightmareUnlocked: false,
      secretMissionUnlocked: false,
      discoveredTeaStalls: 0,
      discoveredShortcuts: 0,
      endlessBestScore: 0,
      endlessBestWave: 0,
      winStreak: 0,
      ghosts: {},
      localLeaderboard: [],

      lastResult: null,
      watched: [],
      markWatched: (id) => {
        if (!get().watched.includes(id)) set({ watched: [...get().watched, id] });
      },
      cinematicCountdown: false,
      introReplayOnly: false,
      hasSeenIntro: false,

      setScreen: (screen) => set({ screen }),
      setSelectedMission: (id) => set({ selectedMissionId: id }),
      setSelectedDifficulty: (difficulty) => set({ selectedDifficulty: difficulty }),
      setSelectedVehicle: (id) => {
        if (get().unlockedVehicles.includes(id)) {
          set({ selectedVehicleId: id });
        }
      },
      setUsername: (name) => set({ username: name.slice(0, 20) }),
      updateSettings: (partial) =>
        set((s) => {
          const next = { ...s.settings, ...partial };
          if (partial.steeringMode !== undefined) {
            next.tiltSteering = partial.steeringMode === 'tilt';
          } else if (partial.tiltSteering !== undefined) {
            next.steeringMode = partial.tiltSteering ? 'tilt' : 'touch';
          }
          return { settings: next };
        }),

      startGame: (mode, missionId, difficulty, skipIntro = false) => {
        const state = get();
        const chosenDiff = difficulty ?? state.selectedDifficulty;
        let chosenMission = missionId ?? state.selectedMissionId;
        let seed = Math.floor(Math.random() * 900000) + 100000;
        if (mode === 'daily') {
          const daily = getDailyChallengeMission();
          chosenMission = daily.id;
          seed = getDailySeed();
        } else if (mode === 'endless') {
          chosenMission = 'endless';
        }
        const shouldShowIntro = !skipIntro;
        set({
          cinematicCountdown: false,
          activeMode: mode,
          selectedMissionId: chosenMission,
          selectedDifficulty: chosenDiff,
          activeSeed: seed,
          runNonce: state.runNonce + 1,
          lastResult: null,
          introReplayOnly: false,
          screen: shouldShowIntro ? 'intro' : 'playing',
        });
      },

      startIntroReplay: () => {
        set({
          introReplayOnly: true,
          screen: 'intro',
        });
      },

      finishIntro: (startMission = true) => {
        const s = get();
        if (s.introReplayOnly || !startMission) {
          set({
            hasSeenIntro: true,
            introReplayOnly: false,
            screen: 'menu',
          });
          return;
        }
        set({
          hasSeenIntro: true,
          introReplayOnly: false,
          screen: 'playing',
        });
      },

      restartGame: () => {
        const s = get();
        set({
          cinematicCountdown: false,
          runNonce: s.runNonce + 1,
          activeSeed: s.activeMode === 'daily' ? getDailySeed() : Math.floor(Math.random() * 900000) + 100000,
          lastResult: null,
          introReplayOnly: false,
          screen: 'playing',
        });
      },

      unlockAchievement: (id) => {
        const s = get();
        if (s.unlockedAchievements.includes(id)) return false;
        const nextAchievements = [...s.unlockedAchievements, id];
        const nextVehicles = [...s.unlockedVehicles];
        let secretMissionUnlocked = s.secretMissionUnlocked;
        if (id === 'cng_legend' && !nextVehicles.includes('cng')) nextVehicles.push('cng');
        if (id === 'rickshaw_mode' && !nextVehicles.includes('rickshaw')) nextVehicles.push('rickshaw');
        if (id === 'december_mystery') secretMissionUnlocked = true;
        set({
          unlockedAchievements: nextAchievements,
          unlockedVehicles: nextVehicles,
          secretMissionUnlocked,
        });
        return true;
      },

      registerTeaStallDiscovery: () => {
        const s = get();
        const nextCount = s.discoveredTeaStalls + 1;
        set({ discoveredTeaStalls: nextCount });
        const newly = s.unlockAchievement('cha_biroti');
        if (nextCount >= 2 || s.discoveredShortcuts >= 1) {
          s.unlockAchievement('december_mystery');
        }
        return newly;
      },

      registerShortcutDiscovery: () => {
        const s = get();
        const nextCount = s.discoveredShortcuts + 1;
        set({ discoveredShortcuts: nextCount });
        const newly = s.unlockAchievement('bhai_rasta_koi');
        if (s.discoveredTeaStalls >= 1) {
          s.unlockAchievement('december_mystery');
        }
        return newly;
      },

      recordResult: (result, ghostData) => {
        const s = get();
        const newAch: string[] = [];
        const newVeh: VehicleId[] = [];
        const unlockedAch = [...s.unlockedAchievements];
        const unlockedVeh = [...s.unlockedVehicles];
        const completed = { ...s.completedMissions };
        const ghosts = { ...s.ghosts };
        let nightmareUnlocked = s.nightmareUnlocked;
        let secretMissionUnlocked = s.secretMissionUnlocked;
        let isPersonalBest = false;
        let endlessBestScore = s.endlessBestScore;
        let endlessBestWave = s.endlessBestWave;
        let winStreak = s.winStreak;

        const addAch = (id: string) => {
          if (!unlockedAch.includes(id)) {
            unlockedAch.push(id);
            newAch.push(id);
          }
          if (id === 'cng_legend' && !unlockedVeh.includes('cng')) {
            unlockedVeh.push('cng');
            newVeh.push('cng');
          }
          if (id === 'rickshaw_mode' && !unlockedVeh.includes('rickshaw')) {
            unlockedVeh.push('rickshaw');
            newVeh.push('rickshaw');
          }
          if (id === 'december_mystery') secretMissionUnlocked = true;
        };

        const addVeh = (v: VehicleId) => {
          if (!unlockedVeh.includes(v)) {
            unlockedVeh.push(v);
            newVeh.push(v);
          }
        };

        if (result.won) {
          winStreak += 1;
          const prev = completed[result.missionId];
          const diffs = new Set<Difficulty>(prev?.difficulties ?? []);
          diffs.add(result.difficulty);

          if (!prev || result.score > prev.bestScore) {
            isPersonalBest = true;
            if (ghostData && ghostData.length > 5) {
              ghosts[result.missionId] = ghostData.slice(0, 600);
            }
          }

          completed[result.missionId] = {
            stars: Math.max(prev?.stars ?? 0, result.stars),
            bestScore: Math.max(prev?.bestScore ?? 0, result.score),
            bestTime: prev ? Math.min(prev.bestTime, result.timeSec) : result.timeSec,
            difficulties: Array.from(diffs),
          };

          // Progressive vehicle unlocks
          if (completed['mission_02']) addVeh('microbus');
          if (completed['mission_04']) addVeh('mini_pickup');
          if (completed['mission_06']) addVeh('patrol_car');
          if (completed['mission_08']) addVeh('sports_car');
          if (completed['mission_10']) {
            addVeh('local_truck');
            nightmareUnlocked = true;
          }

          // Achievements
          if (result.remainingHpPct >= 99.5) addAch('dhakar_asol_driver');
          if (
            result.decoyHits === 0 &&
            ['mission_01', 'mission_08', 'mission_10', 'mission_secret'].includes(result.missionId)
          ) {
            addAch('gujob_specialist');
          }
          if (result.difficulty === 'extreme' || result.difficulty === 'nightmare') {
            addAch('rickshaw_mode');
          }
          if (result.nearMisses >= 12) addAch('cng_legend');
          if (result.targetHits >= 3) addAch('mama_side_den');
          if (result.missionId === 'mission_06' || (s.discoveredTeaStalls > 0 && s.discoveredShortcuts > 0)) {
            addAch('december_mystery');
          }

          const allNightmare = CAMPAIGN_MISSIONS.every((m) =>
            completed[m.id]?.difficulties.includes('nightmare'),
          );
          if (allNightmare) addAch('banglar_boss');
        } else {
          winStreak = 0;
          if (result.nearMisses >= 12) addAch('cng_legend');
        }

        if (result.mode === 'endless') {
          if (result.score > endlessBestScore) {
            endlessBestScore = result.score;
            isPersonalBest = true;
          }
          if (result.endlessWave > endlessBestWave) {
            endlessBestWave = result.endlessWave;
          }
        }

        const localEntry = {
          id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          username: s.username || 'DhakaDrifter',
          score: result.score,
          difficulty: result.difficulty,
          missionId: result.missionId,
          mode: result.mode,
          timeSec: result.timeSec,
          vehicleId: result.vehicleId,
          createdAt: new Date().toISOString(),
        };

        const enrichedResult: MissionResult = {
          ...result,
          previousBest:
            result.mode === 'endless' ? s.endlessBestScore : s.completedMissions[result.missionId]?.bestScore,
          newlyUnlockedAchievements: Array.from(new Set([...result.newlyUnlockedAchievements, ...newAch])),
          newlyUnlockedVehicles: Array.from(new Set([...result.newlyUnlockedVehicles, ...newVeh])),
          isPersonalBest,
        };

        // Auto-save high scores directly to Firebase Firestore for everyone
        if (enrichedResult.score > 0) {
          void submitScore(s.username || 'DhakaDrifter', enrichedResult);
        }

        set({
          completedMissions: completed,
          unlockedVehicles: unlockedVeh,
          unlockedAchievements: unlockedAch,
          nightmareUnlocked,
          secretMissionUnlocked,
          endlessBestScore,
          endlessBestWave,
          winStreak,
          ghosts,
          localLeaderboard: [localEntry, ...s.localLeaderboard]
            .sort((a, b) => b.score - a.score)
            .slice(0, 60),
          lastResult: enrichedResult,
          screen: 'result',
        });

        return {
          newlyUnlockedAchievements: enrichedResult.newlyUnlockedAchievements,
          newlyUnlockedVehicles: enrichedResult.newlyUnlockedVehicles,
          isPersonalBest,
        };
      },

      resetProgress: () =>
        set({
          hasSeenIntro: false,
          watched: [],
          selectedDifficulty: 'hard',
          completedMissions: {},
          unlockedVehicles: ['old_sedan'],
          unlockedAchievements: [],
          nightmareUnlocked: false,
          secretMissionUnlocked: false,
          discoveredTeaStalls: 0,
          discoveredShortcuts: 0,
          endlessBestScore: 0,
          endlessBestWave: 0,
          winStreak: 0,
          ghosts: {},
          selectedVehicleId: 'old_sedan',
        }),
    }),
    {
      name: 'apa-ashce-3d-save-v1',
      merge: (saved, current) => {
        const data = saved as Partial<GameStoreState> | undefined;
        return { ...current, ...data, settings: { ...DEFAULT_SETTINGS, ...data?.settings } };
      },
      partialize: (s) => ({
        watched: s.watched,
        username: s.username,
        selectedMissionId: s.selectedMissionId,
        selectedDifficulty: s.selectedDifficulty,
        selectedVehicleId: s.selectedVehicleId,
        settings: s.settings,
        completedMissions: s.completedMissions,
        unlockedVehicles: s.unlockedVehicles,
        unlockedAchievements: s.unlockedAchievements,
        nightmareUnlocked: s.nightmareUnlocked,
        secretMissionUnlocked: s.secretMissionUnlocked,
        discoveredTeaStalls: s.discoveredTeaStalls,
        discoveredShortcuts: s.discoveredShortcuts,
        endlessBestScore: s.endlessBestScore,
        endlessBestWave: s.endlessBestWave,
        winStreak: s.winStreak,
        ghosts: s.ghosts,
        localLeaderboard: s.localLeaderboard,
        hasSeenIntro: s.hasSeenIntro,
      }),
    },
  ),
);
