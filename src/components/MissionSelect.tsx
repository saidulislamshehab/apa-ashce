import { useState } from 'react';
import { Lock, Play, CheckCircle2, Timer, X } from 'lucide-react';
import { CAMPAIGN_MISSIONS, SECRET_MISSION } from '../data/missions';
import { DIFFICULTY_MULTIPLIERS } from '../game/systems/ScoringSystem';
import { toBnDigits } from '../data/locales';
import { useGameStore } from '../store/useGameStore';
import type { Difficulty } from '../types/game';
import { Panel, Stars, useLanguage } from './UI';

const DIFFICULTY_OPTIONS: Array<{ id: Difficulty; label: string; desc: string }> = [
  { id: 'hard', label: 'সহজ', desc: 'সর্বোচ্চ ১টি বাধা গাড়ি' },
  { id: 'extreme', label: 'মোটামুটি', desc: 'সর্বোচ্চ ২টি বাধা গাড়ি' },
  { id: 'nightmare', label: 'কঠিন', desc: 'সর্বোচ্চ ৩টি বাধা গাড়ি' },
];

export function MissionSelect() {
  const s = useGameStore();
  const { bn, t } = useLanguage();
  const [showDifficultyPopup, setShowDifficultyPopup] = useState(false);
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
        <button className="btn primary" onClick={() => setShowDifficultyPopup(true)}>
          <Play />
          {t.startChase}
        </button>
      </div>
      {showDifficultyPopup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="কঠিনতা নির্বাচন"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            display: 'grid',
            placeItems: 'center',
            padding: '1rem',
            background: 'rgba(4, 10, 8, 0.78)',
            backdropFilter: 'blur(4px)',
          }}
        >
          <div
            style={{
              width: 'min(92vw, 420px)',
              background: 'linear-gradient(180deg, #0d1d16 0%, #07100c 100%)',
              border: '2px solid #ffc235',
              borderRadius: '12px',
              padding: '1.25rem',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.7)',
              color: '#f8fafc',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.9rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#ffc235' }}>কঠিনতা বেছে নিন</h3>
              <button
                type="button"
                className="btn"
                aria-label="মূল মেনুতে ফিরুন"
                onClick={() => {
                  setShowDifficultyPopup(false);
                  s.setScreen('menu');
                }}
                style={{ padding: '0.35rem 0.55rem' }}
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'grid', gap: '0.65rem' }}>
              {DIFFICULTY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className="btn"
                  onClick={() => {
                    s.setSelectedDifficulty(opt.id);
                    setShowDifficultyPopup(false);
                    s.startGame('campaign', current.id, opt.id);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    padding: '0.85rem 1rem',
                    border: level === opt.id ? '2px solid #ffc235' : '1px solid rgba(255, 194, 53, 0.35)',
                    background: level === opt.id ? 'rgba(255, 194, 53, 0.16)' : 'rgba(15, 32, 24, 0.85)',
                    borderRadius: '8px',
                    textAlign: 'left',
                  }}
                >
                  <span style={{ fontSize: '1.08rem', fontWeight: 700, color: '#ffc235' }}>{opt.label}</span>
                  <span style={{ fontSize: '0.86rem', color: '#cbd5e1' }}>{opt.desc}</span>
                </button>
              ))}
            </div>
            <div style={{ marginTop: '0.9rem', fontSize: '0.8rem', color: '#94a3b8', textAlign: 'center' }}>
              মিশন {toBnDigits(current.number)}: {current.titleBn}
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}
