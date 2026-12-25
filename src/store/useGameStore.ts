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
import { VEHICLE_MAP } from '../data/vehicles';
import { submitScore } from '../services/api';
import {
  COSMETIC_MAP,
  ECONOMY_CONFIG,
  getDailyRewardForStreak,
  getUtcDateKey,
  type CosmeticCategory,
} from '../game/config/economyConfig';
import {
  apiClaimDailyReward,
  apiClaimMissionReward,
  apiPurchaseCosmetic,
  apiPurchaseVehicle,
  type CoinTransactionRecord,
} from '../services/economyApi';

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

  // Coin Economy (persisted)
  coinBalance: number;
  totalCoinsEarned: number;
  totalCoinsSpent: number;
  purchasedCosmetics: string[];
  equippedCosmetics: Partial<Record<CosmeticCategory, string>>;
  dailyRewardStreak: number;
  lastDailyRewardDate: string | null;
  completedMissionRewards: string[];
  coinTransactions: CoinTransactionRecord[];
  claimedTransactionIds: string[];
  totalVictories: number;
  bestMissionTime: number | null;
  dailyModalOpen: boolean;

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
  hasSeenHowToPlay: boolean;
  markHowToPlaySeen: () => void;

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
  setDailyModalOpen: (open: boolean) => void;
  canClaimDailyReward: () => boolean;
  claimDailyReward: () => { ok: boolean; amount: number; streakDay: number };
  purchaseVehicle: (id: VehicleId) => { ok: boolean; error?: 'insufficient' | 'owned' };
  purchaseCosmetic: (id: string) => { ok: boolean; error?: 'insufficient' | 'owned' | 'invalid' };
  equipCosmetic: (category: CosmeticCategory, id: string | null) => void;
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
  cameraView: 'close',
};

const missionVehicles: ReadonlyArray<readonly [string, VehicleId]> = [
  ['mission_02', 'microbus'], ['mission_04', 'mini_pickup'], ['mission_06', 'patrol_car'],
  ['mission_08', 'sports_car'], ['mission_10', 'local_truck'],
];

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
      username: 'ঢাকা ড্রিফটার',
      settings: DEFAULT_SETTINGS,

      completedMissions: {},
      unlockedVehicles: ['old_sedan'],
      unlockedAchievements: [],
      nightmareUnlocked: true,
      secretMissionUnlocked: true,
      discoveredTeaStalls: 0,
      discoveredShortcuts: 0,
      endlessBestScore: 0,
      endlessBestWave: 0,
      winStreak: 0,
      ghosts: {},
      coinBalance: 0,
      totalCoinsEarned: 0,
      totalCoinsSpent: 0,
      purchasedCosmetics: [],
      equippedCosmetics: {},
      dailyRewardStreak: 0,
      lastDailyRewardDate: null,
      completedMissionRewards: [],
      coinTransactions: [],
      claimedTransactionIds: [],
      totalVictories: 0,
      bestMissionTime: null,
      dailyModalOpen: false,
      localLeaderboard: [],

      lastResult: null,
      watched: [],
      markWatched: (id) => {
        if (!get().watched.includes(id)) set({ watched: [...get().watched, id] });
      },
      cinematicCountdown: false,
      introReplayOnly: false,
      hasSeenIntro: false,
      hasSeenHowToPlay: false,
      markHowToPlaySeen: () => set({ hasSeenHowToPlay: true }),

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
        } else if (mode === 'campaign') {
          const idx = CAMPAIGN_MISSIONS.findIndex((m) => m.id === chosenMission);
          if (idx > 0) {
            const prevId = CAMPAIGN_MISSIONS[idx - 1].id;
            if ((state.completedMissions[prevId]?.stars ?? 0) < 1) {
              return; // Require at least 1 star on the previous mission first
            }
          }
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
        const nextWatched = s.watched.includes(s.selectedMissionId)
          ? s.watched
          : [...s.watched, s.selectedMissionId];
        set({
          hasSeenIntro: true,
          watched: nextWatched,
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
        let secretMissionUnlocked = s.secretMissionUnlocked;
        if (id === 'december_mystery') secretMissionUnlocked = true;
        set({
          unlockedAchievements: nextAchievements,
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
          for (const [mission, vehicle] of missionVehicles) if (completed[mission]) addVeh(vehicle);
          if (completed.mission_10) nightmareUnlocked = true;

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

        // ---- COIN ECONOMY REWARD (ONLY on real APA target victory) ----
        let coinBalance = s.coinBalance;
        let totalCoinsEarned = s.totalCoinsEarned;
        let totalVictories = s.totalVictories;
        let bestMissionTime = s.bestMissionTime;
        const completedMissionRewards = [...s.completedMissionRewards];
        const claimedTransactionIds = [...s.claimedTransactionIds];
        const coinTransactions = [...s.coinTransactions];
        const txId = `mission_${result.missionId}_${result.seed}_${s.runNonce}`;

        let coinReward: MissionResult['coinReward'] = {
          base: 0,
          firstTime: 0,
          noDecoy: 0,
          accuracy: 0,
          notDisabled: 0,
          roadCoins: 0,
          total: 0,
          previousBalance: s.coinBalance,
          newBalance: s.coinBalance,
        };

        if (result.won && !claimedTransactionIds.includes(txId)) {
          const base = ECONOMY_CONFIG.baseMissionRewards[result.difficulty] ?? 100;
          const isFirst = !completedMissionRewards.includes(result.missionId);
          const firstTime = isFirst ? ECONOMY_CONFIG.bonuses.firstTimeMission : 0;
          const noDecoy = result.decoyHits === 0 ? ECONOMY_CONFIG.bonuses.noDecoyHit : 0;
          const accuracy =
            result.civilianHits <= 1 && result.targetHits >= 1
              ? ECONOMY_CONFIG.bonuses.excellentAccuracy
              : 0;
          const notDisabled =
            result.remainingHpPct >= 70 ? ECONOMY_CONFIG.bonuses.carNotDisabled : 0;
          const roadCoinsCount = Math.max(0, Math.min(50, result.roadCoinsCollected ?? 0));
          const roadCoins = roadCoinsCount * ECONOMY_CONFIG.bonuses.roadCoinValue;
          const total = base + firstTime + noDecoy + accuracy + notDisabled + roadCoins;

          const prevBal = coinBalance;
          coinBalance += total;
          totalCoinsEarned += total;
          totalVictories += 1;
          if (bestMissionTime === null || result.timeSec < bestMissionTime) {
            bestMissionTime = result.timeSec;
          }
          if (isFirst) completedMissionRewards.push(result.missionId);
          claimedTransactionIds.push(txId);
          coinTransactions.unshift({
            transactionId: txId,
            type: 'mission_reward',
            amount: total,
            balanceAfter: coinBalance,
            description: `Mission ${result.missionId} (${result.difficulty})`,
            createdAt: new Date().toISOString(),
          });

          coinReward = {
            base,
            firstTime,
            noDecoy,
            accuracy,
            notDisabled,
            roadCoins,
            total,
            previousBalance: prevBal,
            newBalance: coinBalance,
          };

          // Sync with backend Express/MongoDB API (non-blocking)
          void apiClaimMissionReward({
            username: s.username || 'DhakaDrifter',
            transactionId: txId,
            missionId: result.missionId,
            difficulty: result.difficulty,
            won: true,
            timeSec: result.timeSec,
            targetHits: result.targetHits,
            decoyHits: result.decoyHits,
            civilianHits: result.civilianHits,
            remainingHpPct: result.remainingHpPct,
            roadCoinsCollected: roadCoinsCount,
          });
        }

        const enrichedResult: MissionResult = {
          ...result,
          coinReward,
          previousBest:
            result.mode === 'endless' ? s.endlessBestScore : s.completedMissions[result.missionId]?.bestScore,
          newlyUnlockedAchievements: Array.from(new Set([...result.newlyUnlockedAchievements, ...newAch])),
          newlyUnlockedVehicles: newVeh,
          isPersonalBest,
        };

        // Auto-save high scores directly to Firebase Firestore for everyone
        if (enrichedResult.score > 0) {
          void submitScore(s.username || 'ঢাকা ড্রিফটার', enrichedResult);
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
          coinBalance,
          totalCoinsEarned,
          totalVictories,
          bestMissionTime,
          completedMissionRewards,
          claimedTransactionIds: claimedTransactionIds.slice(-120),
          coinTransactions: coinTransactions.slice(0, 100),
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

      setDailyModalOpen: (open) => set({ dailyModalOpen: open }),

      canClaimDailyReward: () => {
        const s = get();
        return s.lastDailyRewardDate !== getUtcDateKey();
      },

      claimDailyReward: () => {
        const s = get();
        const today = getUtcDateKey();
        if (s.lastDailyRewardDate === today) {
          return { ok: false, amount: 0, streakDay: s.dailyRewardStreak };
        }
        const yesterday = getUtcDateKey(new Date(Date.now() - 86400000));
        const nextStreak =
          s.lastDailyRewardDate === yesterday ? (s.dailyRewardStreak % 7) + 1 : 1;
        const amount = getDailyRewardForStreak(nextStreak);
        const txId = `daily_${s.username || 'DhakaDrifter'}_${today}`;
        const nextBalance = s.coinBalance + amount;

        set({
          coinBalance: nextBalance,
          totalCoinsEarned: s.totalCoinsEarned + amount,
          dailyRewardStreak: nextStreak,
          lastDailyRewardDate: today,
          claimedTransactionIds: [...s.claimedTransactionIds, txId].slice(-120),
          coinTransactions: [
            {
              transactionId: txId,
              type: 'daily_reward' as const,
              amount,
              balanceAfter: nextBalance,
              description: `Daily login reward (Day ${nextStreak})`,
              createdAt: new Date().toISOString(),
            },
            ...s.coinTransactions,
          ].slice(0, 100),
        });

        void apiClaimDailyReward(s.username || 'DhakaDrifter');
        return { ok: true, amount, streakDay: nextStreak };
      },

      purchaseVehicle: (id) => {
        const s = get();
        if (s.unlockedVehicles.includes(id)) return { ok: false, error: 'owned' };
        const price = ECONOMY_CONFIG.vehiclePrices[id] ?? 0;
        if (s.coinBalance < price) return { ok: false, error: 'insufficient' };
        const txId = `veh_${id}_${Date.now()}`;
        const nextBalance = Math.max(0, s.coinBalance - price);
        set({
          coinBalance: nextBalance,
          totalCoinsSpent: s.totalCoinsSpent + price,
          unlockedVehicles: [...s.unlockedVehicles, id],
          selectedVehicleId: id,
          coinTransactions: [
            {
              transactionId: txId,
              type: 'vehicle_purchase' as const,
              amount: -price,
              balanceAfter: nextBalance,
              description: `Purchased vehicle: ${id}`,
              createdAt: new Date().toISOString(),
            },
            ...s.coinTransactions,
          ].slice(0, 100),
        });
        void apiPurchaseVehicle(s.username || 'DhakaDrifter', txId, id);
        return { ok: true };
      },

      purchaseCosmetic: (id) => {
        const s = get();
        const def = COSMETIC_MAP[id];
        if (!def) return { ok: false, error: 'invalid' };
        if (s.purchasedCosmetics.includes(id)) return { ok: false, error: 'owned' };
        if (s.coinBalance < def.price) return { ok: false, error: 'insufficient' };
        const txId = `cos_${id}_${Date.now()}`;
        const nextBalance = Math.max(0, s.coinBalance - def.price);
        set({
          coinBalance: nextBalance,
          totalCoinsSpent: s.totalCoinsSpent + def.price,
          purchasedCosmetics: [...s.purchasedCosmetics, id],
          equippedCosmetics: { ...s.equippedCosmetics, [def.category]: id },
          coinTransactions: [
            {
              transactionId: txId,
              type: 'cosmetic_purchase' as const,
              amount: -def.price,
              balanceAfter: nextBalance,
              description: `Purchased cosmetic: ${def.nameEn}`,
              createdAt: new Date().toISOString(),
            },
            ...s.coinTransactions,
          ].slice(0, 100),
        });
        void apiPurchaseCosmetic(s.username || 'DhakaDrifter', txId, id);
        return { ok: true };
      },

      equipCosmetic: (category, id) => {
        const s = get();
        if (id !== null && !s.purchasedCosmetics.includes(id)) return;
        const next = { ...s.equippedCosmetics };
        if (id === null) delete next[category];
        else next[category] = id;
        set({ equippedCosmetics: next });
      },

      resetProgress: () =>
        set({
          hasSeenIntro: false,
          watched: [],
          selectedDifficulty: 'hard',
          completedMissions: {},
          unlockedVehicles: ['old_sedan'],
          unlockedAchievements: [],
          nightmareUnlocked: true,
          secretMissionUnlocked: true,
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
        const owned = new Set<VehicleId>(['old_sedan', ...(data?.unlockedVehicles ?? []).filter(id => Object.hasOwn(VEHICLE_MAP, id))]);
        for (const [mission, vehicle] of missionVehicles) if (data?.completedMissions?.[mission]) owned.add(vehicle);
        if (data?.unlockedAchievements?.includes('cng_legend')) owned.add('cng');
        if (data?.unlockedAchievements?.includes('rickshaw_mode')) owned.add('rickshaw');
        const selected = data?.selectedVehicleId;
        return { ...current, ...data, unlockedVehicles: [...owned],
          nightmareUnlocked: true,
          secretMissionUnlocked: true,
          selectedVehicleId: selected && owned.has(selected) ? selected : 'old_sedan',
          settings: { ...DEFAULT_SETTINGS, ...data?.settings } };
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
        coinBalance: s.coinBalance,
        totalCoinsEarned: s.totalCoinsEarned,
        totalCoinsSpent: s.totalCoinsSpent,
        purchasedCosmetics: s.purchasedCosmetics,
        equippedCosmetics: s.equippedCosmetics,
        dailyRewardStreak: s.dailyRewardStreak,
        lastDailyRewardDate: s.lastDailyRewardDate,
        completedMissionRewards: s.completedMissionRewards,
        coinTransactions: s.coinTransactions,
        claimedTransactionIds: s.claimedTransactionIds,
        totalVictories: s.totalVictories,
        bestMissionTime: s.bestMissionTime,
        localLeaderboard: s.localLeaderboard,
        hasSeenIntro: s.hasSeenIntro,
        hasSeenHowToPlay: s.hasSeenHowToPlay,
      }),
    },
  ),
);
