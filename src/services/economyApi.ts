const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || 'http://localhost:4000';

export interface MissionCoinRewardBreakdown {
  base: number;
  firstTime: number;
  noDecoy: number;
  accuracy: number;
  notDisabled: number;
  roadCoins: number;
  total: number;
}

export interface CoinTransactionRecord {
  transactionId: string;
  type: 'mission_reward' | 'daily_reward' | 'vehicle_purchase' | 'cosmetic_purchase';
  amount: number;
  balanceAfter: number;
  description: string;
  createdAt: string;
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    const res = await fetch(url, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function apiGetEconomy(username: string) {
  return fetchJson<{
    coinBalance: number;
    totalCoinsEarned: number;
    totalCoinsSpent: number;
    unlockedVehicles: string[];
    purchasedCosmetics: string[];
    dailyRewardStreak: number;
    lastDailyRewardDate: string | null;
    completedMissionRewards: string[];
    totalVictories: number;
    bestMissionTime: number | null;
  }>(`${API_BASE}/api/economy/${encodeURIComponent(username)}`);
}

export async function apiClaimMissionReward(payload: {
  username: string;
  transactionId: string;
  missionId: string;
  difficulty: 'hard' | 'extreme' | 'nightmare';
  won: boolean;
  timeSec: number;
  targetHits: number;
  decoyHits: number;
  civilianHits: number;
  remainingHpPct: number;
  roadCoinsCollected: number;
}) {
  return fetchJson<{
    ok: boolean;
    duplicate?: boolean;
    previousBalance?: number;
    coinBalance: number;
    totalCoinsEarned?: number;
    reward: MissionCoinRewardBreakdown;
  }>(`${API_BASE}/api/economy/claim-mission`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiClaimDailyReward(username: string) {
  return fetchJson<{
    ok: boolean;
    amount?: number;
    streakDay?: number;
    coinBalance?: number;
    lastDailyRewardDate?: string;
    error?: string;
  }>(`${API_BASE}/api/economy/claim-daily`, {
    method: 'POST',
    body: JSON.stringify({ username }),
  });
}

export async function apiPurchaseVehicle(username: string, transactionId: string, itemId: string) {
  return fetchJson<{
    ok: boolean;
    coinBalance?: number;
    totalCoinsSpent?: number;
    unlockedVehicles?: string[];
    error?: string;
  }>(`${API_BASE}/api/economy/purchase-vehicle`, {
    method: 'POST',
    body: JSON.stringify({ username, transactionId, itemId }),
  });
}

export async function apiPurchaseCosmetic(username: string, transactionId: string, itemId: string) {
  return fetchJson<{
    ok: boolean;
    coinBalance?: number;
    totalCoinsSpent?: number;
    purchasedCosmetics?: string[];
    error?: string;
  }>(`${API_BASE}/api/economy/purchase-cosmetic`, {
    method: 'POST',
    body: JSON.stringify({ username, transactionId, itemId }),
  });
}
