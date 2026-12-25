import { useState, useEffect } from 'react';
import { Trophy, RefreshCw } from 'lucide-react';
import { CAMPAIGN_MISSIONS } from '../data/missions';
import { useGameStore } from '../store/useGameStore';
import { subscribeLeaderboard } from '../services/api';
import type { LeaderboardEntry, LeaderboardPeriod } from '../types/game';
import { Panel, CopyScore, useLanguage } from './UI';
export function LeaderboardModal() {
  const { localLeaderboard, username } = useGameStore();
  const { bn, t } = useLanguage();
  const [period, changePeriod] = useState<LeaderboardPeriod>('all_time');
  const [mission, changeMission] = useState('');
  const [attempt, retry] = useState(0);
  const [source, setSource] = useState<'online' | 'memory' | 'offline' | 'loading'>('loading');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  useEffect(() => {
    setSource('loading');
    const cutoff = period === 'all_time' ? 0 : Date.now() - (period === 'weekly' ? 7 : 1) * 86400000;
    const unsubscribe = subscribeLeaderboard(
      { period, missionId: mission || undefined },
      (liveEntries) => {
        setSource('online');
        setEntries(liveEntries);
      },
      () => {
        setSource('offline');
        setEntries(
          localLeaderboard
            .filter((e) => (!mission || e.missionId === mission) && Date.parse(e.createdAt) >= cutoff)
            .sort((a, b) => b.score - a.score || a.timeSec - b.timeSec)
            .map((e, i) => ({ ...e, rank: i + 1, verified: false })),
        );
      },
    );
    return () => {
      unsubscribe();
    };
  }, [period, mission, attempt, localLeaderboard]);
  const top = entries[0];
  const mine = (e: LeaderboardEntry) => e.username === username.trim();
  const me = entries.find(mine);
  return (
    <Panel
      kind="board"
      title={t.leaderboard}
      action={
        source !== 'loading' && top ? (
          <CopyScore
            text={
              'APA ASHCE? · ' + top.username + ' · ' + top.score.toLocaleString() + ' · ' + top.difficulty
            }
          />
        ) : null
      }
    >
      <div className="filters">
        <div className="tabs">
          {(['daily', 'weekly', 'all_time'] as const).map((p) => (
            <button className="btn" key={p} aria-pressed={period === p} onClick={() => changePeriod(p)}>
              {p === 'daily' ? t.daily : p === 'weekly' ? t.weekly : t.allTime}
            </button>
          ))}
        </div>
        <select
          aria-label={bn ? 'মিশন' : 'Mission'}
          value={mission}
          onChange={(e) => changeMission(e.target.value)}
        >
          <option value="">{bn ? 'সব মিশন ও মোড' : 'All missions & modes'}</option>
          <option value="endless">{t.endlessMode}</option>
          {CAMPAIGN_MISSIONS.map((m) => (
            <option value={m.id} key={m.id}>
              {m.number} · {bn ? m.titleBn : m.titleEn}
            </option>
          ))}
        </select>
      </div>
      {source === 'loading' ? (
        <div className="skeleton" role="status">
          {bn ? 'স্কোর লোড হচ্ছে' : 'Loading rankings…'}
        </div>
      ) : (
        <>
          <div className="board-status" role="status">
            {source === 'memory' ? (
              bn ? (
                'অস্থায়ী সার্ভার রেকর্ড'
              ) : (
                'Server rankings · Temporary storage'
              )
            ) : source === 'online' ? (
              bn ? (
                'বিশ্ব র‍্যাঙ্কিং'
              ) : (
                'Global rankings'
              )
            ) : (
              <>
                {bn ? 'অফলাইন · স্থানীয় রেকর্ড' : 'Offline · Local records only'}{' '}
                <button className="btn" onClick={() => retry(attempt + 1)}>
                  <RefreshCw />
                  {bn ? 'আবার চেষ্টা' : 'Retry'}
                </button>
              </>
            )}
            {me && (
              <b>
                {bn ? 'আপনার র‍্যাঙ্ক' : 'Your rank'} #{me.rank}
              </b>
            )}
          </div>
          {!top ? (
            <p className="empty">{bn ? 'এখানে কোনো স্কোর নেই।' : 'No scores for this selection yet.'}</p>
          ) : (
            <>
              <div className="podium">
                {entries.slice(0, 3).map((e) => (
                  <div className={'place p' + e.rank + (mine(e) ? ' mine' : '')} key={e.id}>
                    <Trophy />
                    <strong>#{e.rank}</strong>
                    <span>{e.username}</span>
                    <b>{e.score.toLocaleString()}</b>
                  </div>
                ))}
              </div>
              <ol>
                {entries.map((e) => (
                  <li key={e.id} className={mine(e) ? 'mine' : ''}>
                    <span>#{e.rank}</span>
                    <strong>{e.username}</strong>
                    <small>
                      {e.mode === 'endless'
                        ? t.endlessMode
                        : e.mode === 'daily'
                          ? t.daily
                          : 'M' + e.missionId.split('_')[1]}
                    </small>
                    <small>{t[e.difficulty]}</small>
                    <small>{e.timeSec.toFixed(1)}s</small>
                    <b>{e.score.toLocaleString()}</b>
                  </li>
                ))}
              </ol>
            </>
          )}
        </>
      )}
    </Panel>
  );
}
