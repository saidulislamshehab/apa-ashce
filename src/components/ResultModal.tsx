import { VehicleReward } from './VehicleReward';
import { useState } from 'react';
import { Trophy, Home, RotateCcw, ArrowRight, Send, Award } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { toBnDigits } from '../data/locales';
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
  const [rewardIndex, setRewardIndex] = useState(0);
  if (!r) return null;
  const reward = r.won ? r.newlyUnlockedVehicles[rewardIndex] : undefined;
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
      {reward && <VehicleReward key={reward} id={reward} dismiss={() => setRewardIndex(i => i + 1)} />}
      <section className={'panel result ' + (r.won ? 'win' : 'loss')}>
        <div className="panel-body">
          <div className="summary">
            <small>
              {bn ? mission.titleBn : mission.titleEn} · {t[r.difficulty]}{' '}
              {r.mode === 'endless' && ' · তরঙ্গ ' + toBnDigits(r.endlessWave)}
            </small>
            <h2>{reasons[r.reason]}</h2>
            {r.won && <Stars count={r.stars} />}
            <strong>
              {toBnDigits(r.score.toLocaleString())} <small>পয়েন্ট</small>
            </strong>
            <p>
              {toBnDigits(r.timeSec.toFixed(2))} সে. · {toBnDigits(r.distanceM.toLocaleString())} মি.
              {r.targetsTotal !== undefined
                ? ` · থামানো গাড়ি: ${toBnDigits(r.targetsDisabled ?? 0)}/${toBnDigits(r.targetsTotal)}`
                : ` · আঘাত: ${toBnDigits(r.targetHits)} · ডিকয়: ${toBnDigits(r.decoyHits)}`}
            </p>
            {r.coinReward && r.won && (
              <div className="coin-breakdown" style={{ width: '100%', textAlign: 'left' }}>
                <div className="pair">
                  <span>বেস পুরস্কার</span>
                  <b>+{toBnDigits(r.coinReward.base)}</b>
                </div>
                {r.coinReward.firstTime > 0 && (
                  <div className="pair">
                    <span>প্রথমবার সম্পন্ন বোনাস</span>
                    <b>+{toBnDigits(r.coinReward.firstTime)}</b>
                  </div>
                )}
                {r.coinReward.noDecoy > 0 && (
                  <div className="pair">
                    <span>ডিকয় না মারার বোনাস</span>
                    <b>+{toBnDigits(r.coinReward.noDecoy)}</b>
                  </div>
                )}
                {r.coinReward.accuracy > 0 && (
                  <div className="pair">
                    <span>নির্ভুল ড্রাইভিং বোনাস</span>
                    <b>+{toBnDigits(r.coinReward.accuracy)}</b>
                  </div>
                )}
                {r.coinReward.notDisabled > 0 && (
                  <div className="pair">
                    <span>গাড়ি অক্ষত বোনাস</span>
                    <b>+{toBnDigits(r.coinReward.notDisabled)}</b>
                  </div>
                )}
                {r.coinReward.roadCoins > 0 && (
                  <div className="pair">
                    <span>রাস্তার কয়েন</span>
                    <b>+{toBnDigits(r.coinReward.roadCoins)}</b>
                  </div>
                )}
                <div className="pair coin-total">
                  <span>
                    <span className="coin-icon" aria-hidden="true" style={{ marginRight: 6 }}>৳</span>
                    মোট অর্জন
                  </span>
                  <b>+{toBnDigits(r.coinReward.total)} কয়েন</b>
                </div>
                <div className="pair" style={{ fontSize: 12, opacity: 0.8 }}>
                  <span>আগের ব্যালেন্স: {toBnDigits(r.coinReward.previousBalance.toLocaleString())}</span>
                  <span>নতুন ব্যালেন্স: <b>{toBnDigits(r.coinReward.newBalance.toLocaleString())}</b></span>
                </div>
              </div>
            )}
            {r.isPersonalBest && <b>নতুন রেকর্ড</b>}
            <small>
              আগের সেরা · {r.previousBest !== undefined ? toBnDigits(r.previousBest.toLocaleString()) : '—'}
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
                <b>{toBnDigits(v.toLocaleString())}</b>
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
                    ? 'স্কোর পাঠানো হয়েছে' +
                        (response.verified && response.rank ? ' · #' + toBnDigits(response.rank) : '')
                    : response.message || 'অফলাইন',
                );
              }}
            >
              <Send />
              {sending ? '…' : t.submitScore}
            </button>
            <CopyScore
              text={
                'আপা আসছে? · ' +
                reasons[r.reason] +
                ' · ' +
                toBnDigits(r.score.toLocaleString()) +
                ' · ' +
                t[r.difficulty] +
                ' · ' +
                toBnDigits(r.timeSec) +
                ' সে.'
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
