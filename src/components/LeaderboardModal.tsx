import { useEffect, useState } from 'react';
import { ArrowLeft, Trophy, Wifi, WifiOff, Share2 } from 'lucide-react';
import { fetchLeaderboard } from '../services/api';
import { useGameStore } from '../store/useGameStore';
import { LOCALES } from '../data/locales';
import { CAMPAIGN_MISSIONS } from '../data/missions';
import type { LeaderboardEntry, LeaderboardPeriod } from '../types/game';

export function LeaderboardModal() {
  const { settings, setScreen, localLeaderboard } = useGameStore();
  const t = LOCALES[settings.language];
  const [period, setPeriod] = useState<LeaderboardPeriod>('all_time');
  const [missionFilter, setMissionFilter] = useState<string>('');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [source, setSource] = useState<'online' | 'offline'>('offline');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchLeaderboard({
      period,
      missionId: missionFilter || undefined,
    }).then((res) => {
      if (!active) return;
      setSource(res.source);
      if (res.source === 'online' && res.entries.length > 0) {
        setEntries(res.entries);
      } else {
        const filtered = localLeaderboard
          .filter((e) => !missionFilter || e.missionId === missionFilter)
          .slice(0, 25)
          .map((e, i) => ({
            ...e,
            rank: i + 1,
            verified: false,
          }));
        setEntries(filtered);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [period, missionFilter, localLeaderboard]);

  const handleShare = () => {
    const top = entries[0];
    const msg = top
      ? `APA ASHCE? Top Score: ${top.score.toLocaleString()} by ${top.username} (${top.difficulty.toUpperCase()})!`
      : 'Play APA ASHCE? — The Great Escape!';
    navigator.clipboard?.writeText(msg).catch(() => {});
  };

  return (
    <div className="overlay-screen">
      <div
        className="glass-panel"
        style={{ width: '100%', maxWidth: 880, maxHeight: '88vh', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
          <button className="btn" onClick={() => setScreen('menu')}>
            <ArrowLeft size={16} />
            {t.back}
          </button>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.55rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Trophy size={22} color="#facc15" /> {t.leaderboard}
          </h2>
          <span className={`badge ${source === 'online' ? 'badge-green' : 'badge-gold'}`}>
            {source === 'online' ? <Wifi size={12} /> : <WifiOff size={12} />}
            {source === 'online' ? 'Global Online' : 'Local Records'}
          </span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.6rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '0.45rem' }}>
            {(['daily', 'weekly', 'all_time'] as LeaderboardPeriod[]).map((p) => (
              <button
                key={p}
                className={`btn ${period === p ? 'btn-primary' : ''}`}
                style={{ padding: '0.42rem 0.85rem', fontSize: '0.84rem' }}
                onClick={() => setPeriod(p)}
              >
                {p === 'daily' ? t.daily : p === 'weekly' ? t.weekly : t.allTime}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <select
              value={missionFilter}
              onChange={(e) => setMissionFilter(e.target.value)}
              style={{
                background: 'rgba(15,23,42,0.8)',
                color: 'white',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: 10,
                padding: '0.4rem 0.7rem',
              }}
            >
              <option value="">All Missions & Modes</option>
              <option value="endless">Endless Mode</option>
              {CAMPAIGN_MISSIONS.map((m) => (
                <option key={m.id} value={m.id}>
                  M{String(m.number).padStart(2, '0')}: {m.titleEn}
                </option>
              ))}
            </select>
            <button className="btn" style={{ padding: '0.42rem 0.75rem' }} onClick={handleShare} title={t.share}>
              <Share2 size={15} />
            </button>
          </div>
        </div>

        <div className="scroll-y" style={{ flex: 1, minHeight: 220 }}>
          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>Loading rankings...</div>
          ) : entries.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>
              No scores yet — finish a chase to claim #1!
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ color: '#94a3b8', borderBottom: '1px solid rgba(255,255,255,0.12)', textAlign: 'left' }}>
                  <th style={{ padding: '0.55rem' }}>#</th>
                  <th style={{ padding: '0.55rem' }}>Driver</th>
                  <th style={{ padding: '0.55rem' }}>Mission</th>
                  <th style={{ padding: '0.55rem' }}>Diff</th>
                  <th style={{ padding: '0.55rem', textAlign: 'right' }}>Time</th>
                  <th style={{ padding: '0.55rem', textAlign: 'right' }}>Score</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <td style={{ padding: '0.58rem', fontWeight: 800, color: e.rank <= 3 ? '#facc15' : '#94a3b8' }}>
                      {e.rank}
                    </td>
                    <td style={{ padding: '0.58rem', fontWeight: 700 }}>{e.username}</td>
                    <td style={{ padding: '0.58rem', color: '#cbd5e1' }}>{e.missionId}</td>
                    <td style={{ padding: '0.58rem' }}>
                      <span className={`badge ${e.difficulty === 'nightmare' ? 'badge-red' : e.difficulty === 'extreme' ? 'badge-gold' : 'badge-green'}`}>
                        {e.difficulty}
                      </span>
                    </td>
                    <td style={{ padding: '0.58rem', textAlign: 'right', color: '#94a3b8' }}>{e.timeSec.toFixed(1)}s</td>
                    <td style={{ padding: '0.58rem', textAlign: 'right', fontWeight: 800, color: '#86efac' }}>
                      {e.score.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
