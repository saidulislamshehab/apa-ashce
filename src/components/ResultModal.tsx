import { useState } from 'react';
import { Trophy, Home, RotateCcw, ArrowRight, Send, Award } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { VEHICLE_MAP } from '../data/vehicles';
import { CAMPAIGN_MISSIONS, getMissionById } from '../data/missions';
import { EASTER_EGGS } from '../data/easterEggs';
import { submitScore } from '../services/api';
import { useLanguage, Stars, CopyScore } from './UI';

export function ResultModal() {
  const { lastResult: r, username, setUsername, restartGame, startGame, setScreen } = useGameStore();
  const { bn, t } = useLanguage();
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  if (!r) return null;
  const mission = getMissionById(r.missionId);
  const next = r.won && r.mode === 'campaign' ? CAMPAIGN_MISSIONS[mission.number] : undefined;
  const b = r.breakdown;
  const reasons = {
    timeout: bn ? 'সময় শেষ' : 'Time up',
    escaped: t.defeat,
    fuel_out: bn ? 'জ্বালানি শেষ' : 'Out of fuel',
    wrecked: bn ? 'গাড়ি বিকল' : 'Car wrecked',
    takedown: t.victory,
    aborted: t.defeat,
  };
  const labels = bn
    ? [
        'মিশন ও সময়',
        'গাড়ির হেলথ',
        'আঘাত',
        'নিয়ার মিস',
        'ড্রিফট',
        'নির্ভুলতা ও জয়ের ধারা',
        'চেকপয়েন্ট',
        'সংঘর্ষ',
        'কঠিনতা',
      ]
    : [
        'Completion & time',
        'Durability',
        'Target hits',
        'Near misses',
        'Drift',
        'Precision & streak',
        'Checkpoints',
        'Collisions',
        'Difficulty',
      ];
  const values = [
    b.baseCompletion + b.timeBonus,
    b.durabilityBonus,
    b.targetHitBonus,
    b.avoidedTrafficBonus,
    b.driftBonus,
    b.precisionBonus + b.streakBonus,
    b.checkpointBonus,
    -b.collisionPenalty || 0,
    '×' + b.difficultyMultiplier,
  ];
  const rewards = [
    ...r.newlyUnlockedVehicles.map((id) => (bn ? VEHICLE_MAP[id].nameBn : VEHICLE_MAP[id].nameEn)),
    ...EASTER_EGGS.filter((e) => r.newlyUnlockedAchievements.includes(e.id)).map((e) =>
      bn ? e.titleBn : e.titleEn,
    ),
  ];
  return (
    <div className="overlay">
      <section className={'panel result ' + (r.won ? 'win' : 'loss')}>
        <div className="panel-body">
          <div className="summary">
            <small>
              {bn ? mission.titleBn : mission.titleEn} · {t[r.difficulty]}{' '}
              {r.mode === 'endless' && ' · W' + r.endlessWave}
            </small>
            <h2>{reasons[r.reason]}</h2>
            {r.won && <Stars count={r.stars} />}
            <strong>
              {r.score.toLocaleString()} <small>{bn ? 'পয়েন্ট' : 'PTS'}</small>
            </strong>
            <p>
              {r.timeSec.toFixed(2)}s · {r.distanceM.toLocaleString()} m
              {r.targetsTotal !== undefined &&
                ` · ${bn ? 'থামানো গাড়ি' : 'Disabled'}: ${r.targetsDisabled ?? 0}/${r.targetsTotal}`}
            </p>
            {r.isPersonalBest && <b>{bn ? 'নতুন রেকর্ড' : 'New personal best'}</b>}
            <small>
              {bn ? 'আগের সেরা' : 'Previous best'} · {r.previousBest?.toLocaleString() ?? '—'}
            </small>
            {rewards.length > 0 && (
              <p>
                <Award /> {rewards.join(' · ')}
              </p>
            )}
          </div>
          <div className="breakdown">
            {values.map((v, i) => (
              <div className="pair" key={i}>
                <span>{labels[i]}</span>
                <b>{v.toLocaleString()}</b>
              </div>
            ))}
          </div>
          <div className="submit">
            <input
              type="text"
              aria-label={t.usernamePlaceholder}
              placeholder={t.usernamePlaceholder}
              maxLength={20}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            <button
              className="btn"
              disabled={sending || sent || username.trim().length < 2}
              onClick={async () => {
                setSending(true);
                const response = await submitScore(username.trim(), r);
                setSending(false);
                setSent(response.ok);
                setMessage(
                  response.ok
                    ? (bn ? 'স্কোর পাঠানো হয়েছে' : 'Submitted') +
                        (response.verified && response.rank ? ' · #' + response.rank : '')
                    : response.message || 'Offline',
                );
              }}
            >
              <Send />
              {sending ? '…' : t.submitScore}
            </button>
            <CopyScore
              text={
                'APA ASHCE? · ' +
                reasons[r.reason] +
                ' · ' +
                r.score.toLocaleString() +
                ' · ' +
                r.difficulty +
                ' · ' +
                r.timeSec +
                's'
              }
            />
            {message && <p role="status">{message}</p>}
          </div>
        </div>
        <div className="actions">
          <button className="btn primary" onClick={restartGame}>
            <RotateCcw />
            {bn ? 'আবার খেলুন' : 'Retry'}
          </button>
          {next && (
            <button className="btn" onClick={() => startGame('campaign', next.id)}>
              {bn ? 'পরবর্তী মিশন' : 'Next mission'}
              <ArrowRight />
            </button>
          )}
          <button className="btn" onClick={() => setScreen('leaderboard')}>
            <Trophy />
            {t.leaderboard}
          </button>
          <button className="btn" onClick={() => setScreen('menu')}>
            <Home />
            {t.mainMenu}
          </button>
        </div>
      </section>
    </div>
  );
}
