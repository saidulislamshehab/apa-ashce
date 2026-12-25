import { useState } from 'react';
import { Play, CheckCircle2, Timer, X, Lock } from 'lucide-react';
import { CAMPAIGN_MISSIONS, SECRET_MISSION } from '../data/missions';
import { DIFFICULTY_MULTIPLIERS } from '../game/systems/ScoringSystem';
import { DIFFICULTY_CONFIG, getDifficultyConfig } from '../game/config/difficultyConfig';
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
  const diffCfg = getDifficultyConfig(level);
  const effectiveTimeSec = current.timeLimitSec + diffCfg.timeBonusSec;
  const coinReward = diffCfg.id === 'hard' ? 100 : diffCfg.id === 'extreme' ? 200 : 350;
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
          const prevMission = i > 0 ? missions[i - 1] : null;
          const isUnlocked = !prevMission || (s.completedMissions[prevMission.id]?.stars ?? 0) >= 1;
          return (
            <button
              className="route"
              key={m.id}
              disabled={!isUnlocked}
              aria-pressed={current === m}
              style={!isUnlocked ? { opacity: 0.55, cursor: 'not-allowed' } : undefined}
              ref={(el) => {
                if (el && current === m && !el.parentElement?.scrollTop && i > 2)
                  el.scrollIntoView({ block: 'nearest' });
              }}
              onClick={() => {
                if (isUnlocked) s.setSelectedMission(m.id);
              }}
            >
              <span
                className="preview"
                style={{
                  backgroundPosition: (i % 3) * 50 + '% ' + (Math.floor(i / 3) * 100) / 3 + '%',
                  filter: !isUnlocked ? 'grayscale(0.85) brightness(0.65)' : undefined,
                }}
              >
                <b>{String(m.number).padStart(2, '0')}</b>
                {isUnlocked ? (
                  <Stars count={best?.stars ?? 0} />
                ) : (
                  <span className="stars" style={{ color: '#ffe07d' }}>
                    <Lock size={15} />
                  </span>
                )}
              </span>
              <strong style={{ fontFamily: "'Hind Siliguri', sans-serif", fontSize: '1.15rem', textTransform: 'none', letterSpacing: 0 }}>
                {bn ? m.titleBn : m.titleEn}
              </strong>
              <small style={{ fontFamily: "'Hind Siliguri', sans-serif", color: '#cfccc8' }}>
                {!isUnlocked
                  ? bn
                    ? `মিশন ${toBnDigits(prevMission.number)}-এ অন্তত ১★ প্রয়োজন`
                    : `Earn 1★ in Mission ${prevMission.number}`
                  : bn
                    ? m.locationBn
                    : m.locationEn}
              </small>
              <span className="route-state" style={{ fontFamily: "'Hind Siliguri', sans-serif" }}>
                {!isUnlocked ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#cfccc8' }}>
                    <Lock size={14} /> {bn ? 'লকড' : 'Locked'}
                  </span>
                ) : best ? (
                  <>
                    <CheckCircle2 />
                    {toBnDigits(best.bestScore.toLocaleString())} · {toBnDigits(best.bestTime.toFixed(1))}সে.
                  </>
                ) : bn ? (
                  'উন্মুক্ত'
                ) : (
                  'Open'
                )}
                <em style={{ color: '#ffe07d' }}>
                  {bn ? `${diffCfg.labelBn} · ${toBnDigits(diffCfg.decoyCount)} ডিকয়` : `${diffCfg.labelEn} · ${diffCfg.decoyCount} decoys`}
                </em>
              </span>
            </button>
          );
        })}
      </div>
      <div className="launch" style={{ fontFamily: "'Hind Siliguri', sans-serif" }}>
        <div style={{ display: 'grid', gap: 4 }}>
          <h3 style={{ fontFamily: "'Hind Siliguri', sans-serif", textTransform: 'none', letterSpacing: 0, fontSize: '1.25rem' }}>
            {bn ? current.titleBn : current.titleEn}{' '}
            <small>
              <Timer />
              {bn ? `${toBnDigits(effectiveTimeSec)} সে.` : `${effectiveTimeSec}s`}
            </small>
          </h3>
          <p style={{ color: '#e5e2dc', fontSize: '0.96rem', margin: 0 }}>
            {bn ? current.objectiveBn : current.objectiveEn}
          </p>
          <small style={{ color: '#ffe07d', fontWeight: 600, fontSize: '0.84rem' }}>
            {bn
              ? `${diffCfg.labelBn} · ১টি আসল আপা (${toBnDigits(diffCfg.targetHP)} HP) · ${toBnDigits(diffCfg.decoyCount)}টি ডিকয় · +${toBnDigits(coinReward)} কয়েন`
              : `${diffCfg.labelEn} · 1 Real APA (${diffCfg.targetHP} HP) · ${diffCfg.decoyCount} Decoys · +${coinReward} Coins`}
            {current.hasMud && (bn ? ' · কাদা' : ' · Mud')}
            {current.hasFlyoverSplits && (bn ? ' · ফ্লাইওভার' : ' · Flyover')}
            {current.fuelEnabled && (bn ? ' · জ্বালানি' : ' · Fuel')}
            {current.fogDensity > 0.015 && (bn ? ' · কুয়াশা' : ' · Fog')}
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
            background: 'rgba(6, 5, 4, 0.76)',
            WebkitBackdropFilter: 'blur(8px)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div
            style={{
              width: 'min(92vw, 480px)',
              background: 'linear-gradient(180deg, rgba(24, 22, 20, 0.97) 0%, rgba(15, 14, 13, 0.98) 100%)',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              borderTop: '3px solid var(--gold)',
              borderRadius: '0',
              padding: '1.4rem',
              boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 28px 72px rgba(0, 0, 0, 0.72)',
              color: '#f8faf9',
              fontFamily: "'Hind Siliguri', 'Segoe UI', sans-serif",
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.1rem', paddingBottom: '0.8rem', borderBottom: '1px solid rgba(255, 255, 255, 0.12)' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 700, color: '#ffffff', lineHeight: 1.25 }}>
                  {bn ? 'কঠিনতা বেছে নিন' : 'Select Difficulty'}
                </h3>
                <small style={{ color: '#cfccc8', fontSize: '0.96rem', fontFamily: "'Hind Siliguri', 'Segoe UI', sans-serif", fontWeight: 500, letterSpacing: 0, lineHeight: 1.4 }}>
                  {bn ? `মিশন ${toBnDigits(current.number)}: ${current.titleBn}` : `Mission ${current.number}: ${current.titleEn}`}
                </small>
              </div>
              <button
                type="button"
                className="btn"
                aria-label={bn ? 'বন্ধ করুন' : 'Close'}
                onClick={() => setShowDifficultyPopup(false)}
                style={{ minWidth: 42, minHeight: 42, padding: 0, borderRadius: '3px' }}
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'grid', gap: '0.7rem' }}>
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
                      gap: '1rem',
                      width: '100%',
                      padding: '0.95rem 1.15rem',
                      border: selected
                        ? '1px solid rgba(255, 255, 255, 0.42)'
                        : '1px solid rgba(255, 255, 255, 0.14)',
                      borderLeft: `4px solid ${accent}`,
                      background: selected
                        ? 'rgba(255, 255, 255, 0.12)'
                        : 'rgba(255, 255, 255, 0.04)',
                      borderRadius: '3px',
                      textAlign: 'left',
                      letterSpacing: 0,
                      textTransform: 'none',
                      textShadow: 'none',
                      fontFamily: "'Segoe UI', Arial, 'Hind Siliguri', sans-serif",
                    }}
                  >
                    <div style={{ display: 'grid', gap: 3 }}>
                      <span style={{ fontSize: '1.22rem', fontWeight: 700, color: '#ffffff', lineHeight: 1.25 }}>
                        {opt.label}
                      </span>
                      <span style={{ fontSize: '0.94rem', color: '#d8d5d0', fontWeight: 500, lineHeight: 1.35 }}>
                        {opt.desc}
                      </span>
                    </div>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: '1rem',
                        fontWeight: 700,
                        color: '#ffe07d',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <span
                        className="coin-icon"
                        aria-hidden="true"
                        style={{ animation: 'none', width: 20, height: 20, fontSize: 12 }}
                      >
                        ৳
                      </span>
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
