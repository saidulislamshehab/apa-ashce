import {
  collection,
  addDoc,
  getDocs,
  onSnapshot,
  query,
  orderBy,
  limit,
  where,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type {
  Difficulty,
  GameMode,
  LeaderboardEntry,
  LeaderboardPeriod,
  MissionResult,
  VehicleId,
} from '../types/game';

const SCORES_COLLECTION = 'highScores';

function getPeriodCutoff(period: LeaderboardPeriod): Date | null {
  const now = Date.now();
  if (period === 'daily') return new Date(now - 24 * 60 * 60 * 1000);
  if (period === 'weekly') return new Date(now - 7 * 24 * 60 * 60 * 1000);
  return null;
}

function mapSnapshot(
  snap: { forEach: (cb: (doc: { id: string; data: () => Record<string, unknown> }) => void) => void },
  cutoff: Date | null
): LeaderboardEntry[] {
  const rows: LeaderboardEntry[] = [];
  snap.forEach((doc) => {
    const d = doc.data();
    const createdAtDate =
      d.createdAt instanceof Timestamp ? d.createdAt.toDate() : new Date(Number(d.createdAtMs ?? Date.now()));
    if (cutoff && createdAtDate < cutoff) return;
    rows.push({
      id: doc.id,
      username: String(d.username ?? 'Driver'),
      rank: 0,
      score: Number(d.score ?? 0),
      difficulty: (d.difficulty ?? 'hard') as Difficulty,
      missionId: String(d.missionId ?? 'mission_01'),
      mode: (d.mode ?? 'campaign') as GameMode,
      timeSec: Number(d.timeSec ?? 0),
      vehicleId: (d.vehicleId ?? 'old_sedan') as VehicleId,
      createdAt: createdAtDate.toISOString(),
      verified: Boolean(d.verified ?? true),
    });
  });
  return rows.map((r, i) => ({ ...r, rank: i + 1 }));
}

export function subscribeLeaderboard(
  params: {
    period: LeaderboardPeriod;
    missionId?: string;
    mode?: GameMode;
    difficulty?: Difficulty;
  },
  onUpdate: (entries: LeaderboardEntry[]) => void,
  onError: () => void
): () => void {
  const cutoff = getPeriodCutoff(params.period);
  const constraints = [];
  if (params.missionId) constraints.push(where('missionId', '==', params.missionId));
  if (params.mode) constraints.push(where('mode', '==', params.mode));
  if (params.difficulty) constraints.push(where('difficulty', '==', params.difficulty));
  constraints.push(orderBy('score', 'desc'));
  constraints.push(limit(50));

  const q = query(collection(db, SCORES_COLLECTION), ...constraints);
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(mapSnapshot(snap, cutoff));
    },
    (err) => {
      console.warn('Firestore realtime leaderboard error:', err);
      onError();
    }
  );
}

export async function fetchLeaderboard(params: {
  period: LeaderboardPeriod;
  missionId?: string;
  mode?: GameMode;
  difficulty?: Difficulty;
}): Promise<{ entries: LeaderboardEntry[]; source: 'online' | 'offline' }> {
  try {
    const cutoff = getPeriodCutoff(params.period);
    const constraints = [];
    if (params.missionId) constraints.push(where('missionId', '==', params.missionId));
    if (params.mode) constraints.push(where('mode', '==', params.mode));
    if (params.difficulty) constraints.push(where('difficulty', '==', params.difficulty));
    constraints.push(orderBy('score', 'desc'));
    constraints.push(limit(50));

    const q = query(collection(db, SCORES_COLLECTION), ...constraints);
    const snap = await getDocs(q);

    const rows: LeaderboardEntry[] = [];
    snap.forEach((doc) => {
      const d = doc.data();
      const createdAtDate =
        d.createdAt instanceof Timestamp ? d.createdAt.toDate() : new Date(d.createdAtMs ?? Date.now());
      if (cutoff && createdAtDate < cutoff) return;
      rows.push({
        id: doc.id,
        username: String(d.username ?? 'Driver'),
        rank: 0,
        score: Number(d.score ?? 0),
        difficulty: (d.difficulty ?? 'hard') as Difficulty,
        missionId: String(d.missionId ?? 'mission_01'),
        mode: (d.mode ?? 'campaign') as GameMode,
        timeSec: Number(d.timeSec ?? 0),
        vehicleId: (d.vehicleId ?? 'old_sedan') as VehicleId,
        createdAt: createdAtDate.toISOString(),
        verified: Boolean(d.verified ?? true),
      });
    });

    const entries = rows.map((r, i) => ({ ...r, rank: i + 1 }));
    return { entries, source: 'online' };
  } catch (err) {
    console.warn('Firestore leaderboard fetch failed, falling back to local:', err);
    return { entries: [], source: 'offline' };
  }
}

export async function submitScore(
  username: string,
  result: MissionResult
): Promise<{ ok: boolean; verified?: boolean; rank?: number; message?: string }> {
  const cleanName = username.trim().slice(0, 20);
  if (cleanName.length < 2) {
    return { ok: false, message: 'Username must be at least 2 characters.' };
  }

  try {
    const score = Math.max(0, Math.min(250000, Math.round(result.score)));
    await addDoc(collection(db, SCORES_COLLECTION), {
      username: cleanName,
      missionId: result.missionId,
      mode: result.mode,
      difficulty: result.difficulty,
      vehicleId: result.vehicleId,
      score,
      timeSec: Number(result.timeSec.toFixed(2)),
      targetHits: result.targetHits,
      nearMisses: result.nearMisses,
      driftScore: result.driftScore,
      remainingHpPct: result.remainingHpPct,
      civilianHits: result.civilianHits,
      endlessWave: result.endlessWave,
      seed: result.seed,
      won: result.won,
      checkpointReached: result.checkpointReached,
      verified: true,
      createdAtMs: Date.now(),
      createdAt: serverTimestamp(),
    });

    return { ok: true, verified: true, message: 'High score saved to Firebase!' };
  } catch (err) {
    console.warn('Firestore submit failed:', err);
    return { ok: false, message: 'Offline or permission blocked — saved to local records.' };
  }
}
