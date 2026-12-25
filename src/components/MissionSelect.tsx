import { useState } from 'react';
import { Play, CheckCircle2, Timer, X } from 'lucide-react';
import { CAMPAIGN_MISSIONS, SECRET_MISSION } from '../data/missions';
import { DIFFICULTY_MULTIPLIERS } from '../game/systems/ScoringSystem';
import { DIFFICULTY_CONFIG } from '../game/config/difficultyConfig';
import { toBnDigits } from '../data/locales';
import { useGameStore } from '../store/useGameStore';
import type { Difficulty } from '../types/game';
import { Panel, Stars, useLanguage } from './UI';

const DIFFICULTY_OPTIONS: Array<{ id: Difficulty; label: string; desc: string }> = [
  { id: 'hard', label: DIFFICULTY_CONFIG.hard.labelBn, desc: DIFFICULTY_CONFIG.hard.descBn },
  { id: 'extreme', label: DIFFICULTY_CONFIG.extreme.labelBn, desc: DIFFICULTY_CONFIG.extreme.descBn },
  { id: 'nightmare', label: DIFFICULTY_CONFIG.nightmare.labelBn, desc: DIFFICULTY_CONFIG.nightmare.descBn },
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
            return (
              <button
                key={d}
                className="btn"
                aria-pressed={level === d}
                title={t.selectDifficulty}
                onClick={() => s.setSelectedDifficulty(d)}
              >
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
            background: 'rgba(8, 7, 6, 0.58)',
            WebkitBackdropFilter: 'blur(14px) saturate(135%)',
            backdropFilter: 'blur(14px) saturate(135%)',
          }}
        >
          <div
            style={{
              width: 'min(92vw, 460px)',
              background: 'linear-gradient(160deg, rgba(30, 28, 26, 0.82) 0%, rgba(14, 13, 12, 0.88) 100%)',
              WebkitBackdropFilter: 'blur(26px) saturate(170%)',
              backdropFilter: 'blur(26px) saturate(170%)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderTop: '3px solid var(--gold)',
              borderRadius: '0',
              padding: '1.35rem',
              boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 24px 64px rgba(0, 0, 0, 0.6)',
              color: '#f8faf9',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid rgba(255, 255, 255, 0.14)' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.35rem', color: '#f8faf9', letterSpacing: '0.02em' }}>
                  {bn ? 'কঠিনতা বেছে নিন' : 'Select Difficulty'}
                </h3>
                <small style={{ color: 'var(--muted)' }}>
                  {bn ? `মিশন ${toBnDigits(current.number)}: ${current.titleBn}` : `Mission ${current.number}: ${current.titleEn}`}
                </small>
              </div>
              <button
                type="button"
                className="btn"
                aria-label={bn ? 'বন্ধ করুন' : 'Close'}
                onClick={() => setShowDifficultyPopup(false)}
                style={{ minWidth: 40, minHeight: 40, padding: 0, borderRadius: '3px' }}
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'grid', gap: '0.6rem' }}>
              {DIFFICULTY_OPTIONS.map((opt) => {
                const selected = level === opt.id;
                const coinReward = opt.id === 'hard' ? 100 : opt.id === 'extreme' ? 200 : 350;
                const accent =
                  opt.id === 'hard'
                    ? '#52e2ae'
                    : opt.id === 'extreme'
                      ? '#ffc029'
                      : '#ff6960';
                return (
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
                      display: 'grid',
                      gridTemplateColumns: '1fr auto',
                      alignItems: 'center',
                      gap: '0.75rem',
                      width: '100%',
                      padding: '0.85rem 1rem',
                      border: selected
                        ? '1px solid rgba(255, 255, 255, 0.45)'
                        : '1px solid rgba(255, 255, 255, 0.16)',
                      borderLeft: `3px solid ${accent}`,
                      background: selected
                        ? 'rgba(255, 255, 255, 0.14)'
                        : 'rgba(255, 255, 255, 0.05)',
                      borderRadius: '3px',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ display: 'grid', gap: 2 }}>
                      <span style={{ fontSize: '1.12rem', fontWeight: 700, color: selected ? '#fff' : '#f1f1f1' }}>
                        {opt.label}
                      </span>
                      <span style={{ fontSize: '0.82rem', color: 'var(--muted)', fontWeight: 500 }}>
                        {opt.desc}
                      </span>
                    </div>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        color: '#ffe285',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <span className="coin-icon" aria-hidden="true" style={{ width: '1.25em', height: '1.25em' }}>৳</span>
                      +{bn ? toBnDigits(coinReward) : coinReward}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}
