import { ArrowLeft, Check, Lock } from 'lucide-react';
import { VEHICLES } from '../data/vehicles';
import { LOCALES } from '../data/locales';
import { useGameStore } from '../store/useGameStore';

export function GarageModal() {
  const { settings, setScreen, selectedVehicleId, unlockedVehicles, setSelectedVehicle } = useGameStore();
  const t = LOCALES[settings.language];
  const isBn = settings.language === 'bn';

  return (
    <div className="overlay-screen">
      <div
        className="glass-panel"
        style={{ width: '100%', maxWidth: 960, maxHeight: '90vh', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button className="btn" onClick={() => setScreen('menu')}>
            <ArrowLeft size={16} />
            {t.back}
          </button>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800 }}>
            {t.garage} ({unlockedVehicles.length}/{VEHICLES.length})
          </h2>
          <div style={{ width: 70 }} />
        </div>

        <div
          className="scroll-y"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(255px, 1fr))', gap: '0.85rem' }}
        >
          {VEHICLES.map((v) => {
            const unlocked = unlockedVehicles.includes(v.id);
            const equipped = selectedVehicleId === v.id;
            return (
              <div
                key={v.id}
                style={{
                  padding: '1rem',
                  borderRadius: 16,
                  border: equipped
                    ? '2px solid #22c55e'
                    : v.isSecret && !unlocked
                    ? '1px solid rgba(250,204,21,0.35)'
                    : '1px solid rgba(255,255,255,0.12)',
                  background: equipped ? 'rgba(22,163,74,0.14)' : 'rgba(255,255,255,0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                  opacity: unlocked ? 1 : 0.72,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div
                    style={{
                      width: 36,
                      height: 16,
                      borderRadius: 6,
                      background: `linear-gradient(90deg, ${v.primaryColor} 65%, ${v.accentColor} 100%)`,
                      border: '1px solid rgba(255,255,255,0.3)',
                    }}
                  />
                  {v.isSecret && <span className="badge badge-gold">SECRET</span>}
                </div>

                <div>
                  <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>{isBn ? v.nameBn : v.nameEn}</div>
                  <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>{isBn ? v.taglineBn : v.taglineEn}</div>
                </div>

                {[
                  { label: 'Speed', val: (v.stats.topSpeed / 220) * 100, color: '#38bdf8', text: `${v.stats.topSpeed}` },
                  { label: 'Accel', val: v.stats.acceleration * 10, color: '#facc15', text: `${v.stats.acceleration}/10` },
                  { label: 'Handle', val: v.stats.handling * 10, color: '#22c55e', text: `${v.stats.handling}/10` },
                  { label: 'Armor', val: (v.stats.durability / 200) * 100, color: '#fb7185', text: `${v.stats.durability}` },
                  { label: 'Nitro', val: (v.stats.nitroCapacity / 150) * 100, color: '#a855f7', text: `${v.stats.nitroCapacity}` },
                ].map((s) => (
                  <div key={s.label} style={{ display: 'grid', gridTemplateColumns: '52px 1fr 40px', alignItems: 'center', gap: 6, fontSize: '0.72rem' }}>
                    <span style={{ color: '#94a3b8' }}>{s.label}</span>
                    <div className="bar-track" style={{ height: 6 }}>
                      <div className="bar-fill" style={{ width: `${Math.min(100, s.val)}%`, background: s.color }} />
                    </div>
                    <span style={{ textAlign: 'right', color: '#e2e8f0' }}>{s.text}</span>
                  </div>
                ))}

                <button
                  disabled={!unlocked}
                  className={`btn ${equipped ? 'btn-green' : ''}`}
                  style={{ marginTop: '0.35rem', padding: '0.52rem', fontSize: '0.84rem' }}
                  onClick={() => setSelectedVehicle(v.id)}
                >
                  {equipped ? (
                    <>
                      <Check size={15} /> {t.equipped}
                    </>
                  ) : unlocked ? (
                    t.equip
                  ) : (
                    <>
                      <Lock size={14} /> {t.locked}
                    </>
                  )}
                </button>
                {!unlocked && (
                  <div style={{ fontSize: '0.7rem', color: '#fde047', textAlign: 'center' }}>
                    {isBn ? v.unlockRequirementBn : v.unlockRequirementEn}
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
