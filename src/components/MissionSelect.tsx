import { Lock, Play, CheckCircle2, Timer } from 'lucide-react';
import { CAMPAIGN_MISSIONS, SECRET_MISSION } from '../data/missions';
import { DIFFICULTY_MULTIPLIERS } from '../game/systems/ScoringSystem';
import { useGameStore } from '../store/useGameStore';
import { Panel, Stars, useLanguage } from './UI';

export function MissionSelect() {
  const s = useGameStore();
  const { bn, t } = useLanguage();
  const missions = s.secretMissionUnlocked ? [...CAMPAIGN_MISSIONS, SECRET_MISSION] : CAMPAIGN_MISSIONS;
  const current = missions.find((m) => m.id === s.selectedMissionId) ?? missions[0];
  const level = s.selectedDifficulty;
  return (
    <Panel
      kind="campaign"
      title={bn ? 'ক্যাম্পেইন' : 'Campaign'}
      action={
        <div className="tabs">
          {(['hard', 'extreme', 'nightmare'] as const).map((d) => {
            const locked = d === 'nightmare' && !s.nightmareUnlocked;
            return (
              <button
                key={d}
                className="btn"
                aria-pressed={level === d}
                disabled={locked}
                title={locked ? t.nightmareLocked : t.selectDifficulty}
                onClick={() => s.setSelectedDifficulty(d)}
              >
                {locked && <Lock />}
                {t[d]} <small>×{DIFFICULTY_MULTIPLIERS[d]}</small>
              </button>
            );
          })}
        </div>
      }
    >
      <div className="routes">
        {missions.map((m, i) => {
          const best = s.completedMissions[m.id];
          return (
            <button
              className="route"
              key={m.id}
              aria-pressed={current === m}
              ref={(el) => {
                if (el && current === m && !el.parentElement?.scrollTop && i > 2)
                  el.scrollIntoView({ block: 'nearest' });
              }}
              onClick={() => s.setSelectedMission(m.id)}
            >
              <span
                className="preview"
                style={{ backgroundPosition: (i % 3) * 50 + '% ' + (Math.floor(i / 3) * 100) / 3 + '%' }}
              >
                <b>{String(m.number).padStart(2, '0')}</b>
                <Stars count={best?.stars ?? 0} />
              </span>
              <strong>{bn ? m.titleBn : m.titleEn}</strong>
              <small>{bn ? m.locationBn : m.locationEn}</small>
              <span className="route-state">
                {best ? (
                  <>
                    <CheckCircle2 />
                    {best.bestScore.toLocaleString()} · {best.bestTime.toFixed(1)}s
                  </>
                ) : bn ? (
                  'উন্মুক্ত'
                ) : (
                  'Open'
                )}
                <em>{t[level]}</em>
              </span>
            </button>
          );
        })}
      </div>
      <div className="launch">
        <div>
          <h3>
            {bn ? current.titleBn : current.titleEn}{' '}
            <small>
              <Timer />
              {current.timeLimitSec}s
            </small>
          </h3>
          <p>{bn ? current.objectiveBn : current.objectiveEn}</p>
          <small>
            {current.decoyCount} {bn ? 'ভুয়া গাড়ি' : 'decoys'}
            {current.hasMud && (bn ? ' · কাদা' : ' · Mud')}
            {current.hasFlyoverSplits && (bn ? ' · ফ্লাইওভার' : ' · Flyover splits')}
            {current.fuelEnabled && (bn ? ' · জ্বালানি' : ' · Fuel')}
            {current.fogDensity > 0.015 && (bn ? ' · কুয়াশা' : ' · Dense fog')}
          </small>
        </div>
        <button className="btn primary" onClick={() => s.startGame('campaign', current.id, level)}>
          <Play />
          {t.startChase}
        </button>
      </div>
    </Panel>
  );
}
