import { ArrowLeft, Award, Lock } from 'lucide-react';
import { EASTER_EGGS } from '../data/easterEggs';
import { LOCALES } from '../data/locales';
import { useGameStore } from '../store/useGameStore';

export function AchievementsModal() {
  const { settings, setScreen, unlockedAchievements } = useGameStore();
  const t = LOCALES[settings.language];
  const isBn = settings.language === 'bn';

  return (
    <div className="overlay-screen">
      <div
        className="glass-panel"
        style={{ width: '100%', maxWidth: 820, maxHeight: '88vh', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button className="btn" onClick={() => setScreen('menu')}>
            <ArrowLeft size={16} />
            {t.back}
          </button>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 800 }}>
            {t.achievements} ({unlockedAchievements.length}/{EASTER_EGGS.length})
          </h2>
          <div style={{ width: 70 }} />
        </div>

        <div
          className="scroll-y"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '0.75rem' }}
        >
          {EASTER_EGGS.map((e) => {
            const done = unlockedAchievements.includes(e.id);
            const masked = e.hidden && !done;
            return (
              <div
                key={e.id}
                style={{
                  padding: '0.95rem',
                  borderRadius: 14,
                  border: done ? '1px solid rgba(250,204,21,0.6)' : '1px solid rgba(255,255,255,0.12)',
                  background: done ? 'rgba(250,204,21,0.12)' : 'rgba(255,255,255,0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.35rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  {done ? <Award size={20} color="#facc15" /> : <Lock size={16} color="#64748b" />}
                  <span className={`badge ${done ? 'badge-gold' : e.hidden ? 'badge-red' : 'badge-green'}`}>
                    {done ? 'UNLOCKED' : e.hidden ? 'SECRET' : 'HINT'}
                  </span>
                </div>
                <div style={{ fontWeight: 800, fontSize: '1rem' }}>
                  {masked ? '???' : isBn ? e.titleBn : e.titleEn}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                  {done ? (isBn ? e.descriptionBn : e.descriptionEn) : isBn ? e.hintBn : e.hintEn}
                </div>
                {done && e.rewardTextEn && (
                  <div style={{ fontSize: '0.72rem', color: '#86efac', marginTop: 'auto' }}>
                    {isBn ? e.rewardTextBn : e.rewardTextEn}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
