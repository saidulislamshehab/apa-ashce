import { useState } from 'react';
import { RotateCcw, Home, Star, Send, Share2, Award, ArrowRight } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { LOCALES } from '../data/locales';
import { CAMPAIGN_MISSIONS } from '../data/missions';
import { submitScore } from '../services/api';

export function ResultModal() {
  const { settings, lastResult, username, setUsername, restartGame, startGame, setScreen } = useGameStore();
  const t = LOCALES[settings.language];
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<string | null>(null);
  const [shared, setShared] = useState(false);

  if (!lastResult) return null;

  const currentIdx = CAMPAIGN_MISSIONS.findIndex((m) => m.id === lastResult.missionId);
  const nextMission = currentIdx >= 0 && currentIdx < CAMPAIGN_MISSIONS.length - 1 ? CAMPAIGN_MISSIONS[currentIdx + 1] : null;

  const handleSubmit = async () => {
    if (!username.trim()) return;
    setSubmitting(true);
    const res = await submitScore(username.trim(), lastResult);
    setSubmitting(false);
    setSubmitMsg(res.ok ? `Submitted! Rank #${res.rank ?? '?'} (${res.verified ? 'Verified' : 'Recorded'})` : res.message || 'Saved locally');
  };

  const handleShare = () => {
    const text = `APA ASHCE? — ${lastResult.won ? 'TARGET STOPPED!' : 'Almost caught!'} Score: ${lastResult.score.toLocaleString()} | ${lastResult.difficulty.toUpperCase()} | ${lastResult.timeSec}s`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setShared(true);
    setTimeout(() => setShared(false), 2000);
  };

  return (
    <div className="overlay-screen">
      <div
        className="glass-panel scroll-y"
        style={{ width: '100%', maxWidth: 580, maxHeight: '90vh', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
      >
        <div style={{ textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginBottom: 6 }}>
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                size={28}
                fill={lastResult.stars >= s ? '#facc15' : 'none'}
                color={lastResult.stars >= s ? '#facc15' : '#475569'}
              />
            ))}
          </div>
          <h2
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '2.1rem',
              fontWeight: 800,
              color: lastResult.won ? '#86efac' : '#fda4af',
            }}
          >
            {lastResult.won ? t.victory : t.defeat}
          </h2>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#fde047' }}>
            {lastResult.score.toLocaleString()} PTS
            {lastResult.isPersonalBest && <span className="badge badge-gold" style={{ marginLeft: 8 }}>NEW PB!</span>}
          </div>
        </div>

        {/* Score Breakdown */}
        <div className="hud-card" style={{ padding: '0.85rem', display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.3rem 1rem', fontSize: '0.84rem' }}>
          <span>Completion & Time Bonus</span>
          <span style={{ color: '#86efac' }}>+{(lastResult.breakdown.baseCompletion + lastResult.breakdown.timeBonus).toLocaleString()}</span>
          <span>Durability ({lastResult.remainingHpPct}%)</span>
          <span>+{lastResult.breakdown.durabilityBonus}</span>
          <span>Target Hits ({lastResult.targetHits})</span>
          <span>+{lastResult.breakdown.targetHitBonus}</span>
          <span>Near Misses ({lastResult.nearMisses})</span>
          <span>+{lastResult.breakdown.avoidedTrafficBonus}</span>
          <span>Drift Bonus</span>
          <span>+{lastResult.breakdown.driftBonus}</span>
          <span>Precision & Streak</span>
          <span>+{lastResult.breakdown.precisionBonus + lastResult.breakdown.streakBonus}</span>
          <span>Collision Penalties ({lastResult.civilianHits} civ, {lastResult.decoyHits} decoy)</span>
          <span style={{ color: '#fb7185' }}>-{lastResult.breakdown.collisionPenalty}</span>
          <span style={{ fontWeight: 700, borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 4 }}>Difficulty Multiplier</span>
          <span style={{ fontWeight: 700, color: '#fde047', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 4 }}>
            x{lastResult.breakdown.difficultyMultiplier}
          </span>
        </div>

        {(lastResult.newlyUnlockedAchievements.length > 0 || lastResult.newlyUnlockedVehicles.length > 0) && (
          <div className="hud-card" style={{ padding: '0.7rem', borderColor: 'rgba(250,204,21,0.5)', fontSize: '0.82rem' }}>
            <div style={{ fontWeight: 800, color: '#facc15', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Award size={16} /> New Unlocks!
            </div>
            {lastResult.newlyUnlockedVehicles.length > 0 && (
              <div>Vehicles: {lastResult.newlyUnlockedVehicles.join(', ')}</div>
            )}
            {lastResult.newlyUnlockedAchievements.length > 0 && (
              <div>Achievements: {lastResult.newlyUnlockedAchievements.join(', ')}</div>
            )}
          </div>
        )}

        {/* Submit Online Score */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder={t.usernamePlaceholder}
            maxLength={20}
            style={{
              flex: 1,
              minWidth: 160,
              padding: '0.6rem 0.8rem',
              borderRadius: 10,
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(0,0,0,0.35)',
              color: 'white',
            }}
          />
          <button className="btn btn-green" disabled={submitting} onClick={handleSubmit}>
            <Send size={15} /> {submitting ? 'Sending...' : t.submitScore}
          </button>
          <button className="btn" onClick={handleShare}>
            <Share2 size={15} /> {shared ? 'Copied!' : t.share}
          </button>
        </div>
        {submitMsg && <div style={{ fontSize: '0.8rem', color: '#86efac', textAlign: 'center' }}>{submitMsg}</div>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.55rem' }}>
          <button className="btn btn-primary" onClick={restartGame}>
            <RotateCcw size={16} /> {t.restart}
          </button>
          {lastResult.won && nextMission && (
            <button className="btn btn-green" onClick={() => startGame('campaign', nextMission.id)}>
              Next M{nextMission.number} <ArrowRight size={16} />
            </button>
          )}
          <button className="btn" onClick={() => setScreen('menu')}>
            <Home size={16} /> {t.mainMenu}
          </button>
        </div>
      </div>
    </div>
  );
}
