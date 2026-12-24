import type {
  Difficulty,
  GameMode,
  LeaderboardEntry,
  LeaderboardPeriod,
  MissionResult,
  VehicleId,
} from '../types/game';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) || '/api';

export interface SubmitScorePayload {
  username: string;
  missionId: string;
  mode: GameMode;
  difficulty: Difficulty;
  vehicleId: VehicleId;
  score: number;
  timeSec: number;
  targetHits: number;
  nearMisses: number;
  driftScore: number;
  remainingHpPct: number;
  civilianHits: number;
  endlessWave: number;
  seed: number;
  won: boolean;
  checkpointReached: number;
  submissionKey: string;
}

// Older Safari versions support AbortController but lack AbortSignal.timeout.
async function request(url:string, timeout:number, init?:RequestInit) {
  const controller = new AbortController();
  const stop = setTimeout(()=>controller.abort(),timeout);
  try {
    return await fetch(url,{...init,signal:controller.signal});
  } finally {
    clearTimeout(stop);
  }
}

export async function fetchLeaderboard(params: {
  period: LeaderboardPeriod;
  missionId?: string;
  mode?: GameMode;
  difficulty?: Difficulty;
}): Promise<{ entries: LeaderboardEntry[]; source: 'online' | 'memory' | 'offline' }> {
  const qs = new URLSearchParams({ period: params.period });
  if (params.missionId) qs.set('missionId', params.missionId);
  if (params.mode) qs.set('mode', params.mode);
  if (params.difficulty) qs.set('difficulty', params.difficulty);

  try {
    const res = await request(`${API_BASE}/leaderboard?${qs.toString()}`,4500);
    if (!res.ok) throw new Error('Leaderboard fetch failed');
    const data = await res.json();
    if (
      !Array.isArray(data.entries) ||
      !data.entries.every(
        (row: LeaderboardEntry) =>
          typeof row?.username === 'string' &&
          typeof row.missionId === 'string' &&
          Number.isFinite(row.score) &&
          Number.isFinite(row.rank) &&
          Number.isFinite(row.timeSec),
      )
    )
      throw Error('Invalid leaderboard response');
    return { entries: data.entries, source: data.dbMode === 'memory' ? 'memory' : 'online' };
  } catch {
    return { entries: [], source: 'offline' };
  }
}

export async function submitScore(
  username: string,
  result: MissionResult,
): Promise<{ ok: boolean; verified?: boolean; rank?: number; message?: string }> {
  const submissionKey = `${username}_${result.missionId}_${result.seed}_${result.score}_${Math.round(result.timeSec * 10)}`;
  const payload: SubmitScorePayload = {
    username,
    missionId: result.missionId,
    mode: result.mode,
    difficulty: result.difficulty,
    vehicleId: result.vehicleId,
    score: result.score,
    timeSec: result.timeSec,
    targetHits: result.targetHits,
    nearMisses: result.nearMisses,
    driftScore: result.driftScore,
    remainingHpPct: result.remainingHpPct,
    civilianHits: result.civilianHits,
    endlessWave: result.endlessWave,
    seed: result.seed,
    won: result.won,
    checkpointReached: result.checkpointReached,
    submissionKey,
  };

  try {
    const res = await request(`${API_BASE}/leaderboard/submit`, 5000, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, message: data.error || 'Score rejected by server validation' };
    }
    if (data.ok !== true) return { ok: false, message: 'Server offline — saved to local records.' };
    return { ok: true, verified: data.verified, rank: data.rank, message: data.message };
  } catch {
    return { ok: false, message: 'Server offline — saved to local records!' };
  }
}
