import { ArrowLeft, Lock, Play, Star, Sparkles } from 'lucide-react';
import { CAMPAIGN_MISSIONS, SECRET_MISSION } from '../data/missions';
import { LOCALES } from '../data/locales';
import { useGameStore } from '../store/useGameStore';
import type { Difficulty } from '../types/game';

export function MissionSelect() {
  const {
    settings,
    setScreen,
    selectedMissionId,
    setSelectedMission,
    selectedDifficulty,
    setSelectedDifficulty,
    completedMissions,
    nightmareUnlocked,
    secretMissionUnlocked,
    startGame,
  } = useGameStore();
  const t = LOCALES[settings.language];
  const isBn = settings.language === 'bn';

  const missions = secretMissionUnlocked ? [...CAMPAIGN_MISSIONS, SECRET_MISSION] : CAMPAIGN_MISSIONS;
  const activeMission = missions.find((m) => m.id === selectedMissionId) ?? CAMPAIGN_MISSIONS[0];

  const difficulties: Array<{ id: Difficulty; label: string; mult: string; locked?: boolean }> = [
    { id: 'hard', label: t.hard, mult: '1.0x' },
    { id: 'extreme', label: t.extreme, mult: '1.45x' },
    { id: 'nightmare', label: t.nightmare, mult: '2.0x', locked: !nightmareUnlocked },
  ];

  return (
    <div className="overlay-screen">
      <div
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: 980,
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          padding: '1.25rem',
          gap: '1rem',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <button className="btn" onClick={() => setScreen('menu')}>
            <ArrowLeft size={16} />
            {t.back}
          </button>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.55rem', fontWeight: 800 }}>
            {isBn ? 'ক্যাম্পেইন মিশনসমূহ' : 'Campaign Missions'}
          </h2>
          <div style={{ display: 'flex', gap: '0.45rem' }}>
            {difficulties.map((d) => (
              <button
                key={d.id}
                disabled={d.locked}
                className={`btn ${selectedDifficulty === d.id ? 'btn-primary' : ''}`}
                style={{ padding: '0.42rem 0.78rem', fontSize: '0.82rem' }}
                title={d.locked ? t.nightmareLocked : undefined}
                onClick={() => setSelectedDifficulty(d.id)}
              >
                {d.locked && <Lock size={13} />}
                {d.label} <span style={{ opacity: 0.75 }}>{d.mult}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Mission Grid */}
        <div
          className="scroll-y"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: '0.75rem',
            paddingRight: '0.25rem',
          }}
        >
          {missions.map((m) => {
            const prog = completedMissions[m.id];
            const selected = activeMission.id === m.id;
            return (
              <button
                key={m.id}
                onClick={() => setSelectedMission(m.id)}
                style={{
                  textAlign: 'left',
                  padding: '0.9rem',
                  borderRadius: 14,
                  border: selected
                    ? '2px solid #f43f5e'
                    : m.secret
                    ? '1px solid rgba(250,204,21,0.5)'
                    : '1px solid rgba(255,255,255,0.12)',
                  background: selected
                    ? 'rgba(225,29,72,0.16)'
                    : m.secret
                    ? 'rgba(250,204,21,0.08)'
                    : 'rgba(255,255,255,0.04)',
                  color: 'white',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.35rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className={`badge ${m.secret ? 'badge-gold' : 'badge-green'}`}>
                    {m.secret ? (
                      <>
                        <Sparkles size={11} /> SECRET
                      </>
                    ) : (
                      `M${String(m.number).padStart(2, '0')}`
                    )}
                  </span>
                  <div style={{ display: 'flex', gap: 2 }}>
                    {[1, 2, 3].map((st) => (
                      <Star
                        key={st}
                        size={13}
                        fill={(prog?.stars ?? 0) >= st ? '#facc15' : 'none'}
                        color={(prog?.stars ?? 0) >= st ? '#facc15' : '#475569'}
                      />
                    ))}
                  </div>
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>
                  {isBn ? m.titleBn : m.titleEn}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                  {isBn ? m.locationBn : m.locationEn}
                </div>
                {prog && (
                  <div style={{ fontSize: '0.72rem', color: '#86efac', marginTop: 'auto' }}>
                    Best: {prog.bestScore.toLocaleString()} • {prog.bestTime.toFixed(1)}s
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Selected Mission Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
            paddingTop: '0.8rem',
            borderTop: '1px solid rgba(255,255,255,0.12)',
          }}
        >
          <div style={{ maxWidth: 620 }}>
            <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#fde047' }}>
              {isBn ? activeMission.titleBn : activeMission.titleEn} —{' '}
              {isBn ? activeMission.locationBn : activeMission.locationEn}
            </div>
            <div style={{ fontSize: '0.88rem', color: '#cbd5e1' }}>
              {isBn ? activeMission.objectiveBn : activeMission.objectiveEn}
            </div>
            <div style={{ display: 'flex', gap: '0.45rem', marginTop: '0.35rem', flexWrap: 'wrap' }}>
              <span className="badge badge-green">Time: {activeMission.timeLimitSec}s</span>
              <span className="badge badge-red">Decoys: {activeMission.decoyCount}</span>
              {activeMission.hasMud && <span className="badge badge-gold">Mud Roads</span>}
              {activeMission.hasFlyoverSplits && <span className="badge badge-gold">Flyover Splits</span>}
              {activeMission.fuelEnabled && <span className="badge badge-red">Fuel Management</span>}
              {activeMission.fogDensity > 0.015 && <span className="badge badge-gold">Dense Fog</span>}
            </div>
          </div>

          <button
            className="btn btn-primary"
            style={{ padding: '0.9rem 1.8rem', fontSize: '1.05rem', fontWeight: 800 }}
            onClick={() => startGame('campaign', activeMission.id, selectedDifficulty)}
          >
            <Play size={18} />
            {t.startChase}
          </button>
        </div>
      </div>
    </div>
  );
}
