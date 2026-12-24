import { Pause, Shield, Zap, Compass, Radar, Fuel, Volume2 } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { LOCALES } from '../data/locales';

interface Props {
  onPause: () => void;
}

export function HudOverlay({ onPause }: Props) {
  const hud = useGameStore((s) => s.hud);
  const settings = useGameStore((s) => s.settings);
  const t = LOCALES[settings.language];
  const isBn = settings.language === 'bn';

  if (!hud) return null;

  const hpPct = Math.max(0, Math.min(100, (hud.playerHp / hud.playerMaxHp) * 100));
  const tgtPct = Math.max(0, Math.min(100, (hud.targetHp / hud.targetMaxHp) * 100));
  const nitroPct = Math.max(0, Math.min(100, (hud.nitro / hud.nitroMax) * 100));

  return (
    <div className="hud-layer">
      {/* Screen hit/damage flashes */}
      {hud.damageFlash > 0.02 && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: `radial-gradient(circle, transparent 45%, rgba(225,29,72,${hud.damageFlash * 0.55}) 100%)`,
            pointerEvents: 'none',
          }}
        />
      )}
      {hud.hitFlash > 0.02 && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            border: `4px solid rgba(250,204,21,${hud.hitFlash * 0.85})`,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* TOP GROUP: Top HUD bar + Upper Notifications (keeps road completely clear) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
        {/* TOP BAR */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
        {/* Target HP & Distance */}
        <div className="hud-card" style={{ padding: '0.58rem 0.82rem', minWidth: 190, maxWidth: 250 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontWeight: 700, color: '#fda4af' }}>
            <span>{t.target} {hud.mode === 'endless' ? `W${hud.endlessWave}` : ''}</span>
            <span>{hud.targetDistanceM}m</span>
          </div>
          <div className="bar-track" style={{ marginTop: 4 }}>
            <div className="bar-fill" style={{ width: `${tgtPct}%`, background: 'linear-gradient(90deg, #e11d48, #fb7185)' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontWeight: 700, color: '#86efac', marginTop: 8 }}>
            <span>{t.durability}</span>
            <span>{Math.round(hpPct)}%</span>
          </div>
          <div className="bar-track" style={{ marginTop: 4 }}>
            <div
              className="bar-fill"
              style={{
                width: `${hpPct}%`,
                background: hpPct > 40 ? 'linear-gradient(90deg, #16a34a, #4ade80)' : 'linear-gradient(90deg, #f59e0b, #ef4444)',
              }}
            />
          </div>
        </div>

        {/* Center Timer & Score */}
        <div className="hud-card" style={{ padding: '0.5rem 1.05rem', textAlign: 'center' }}>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(1.25rem, 3vw, 1.7rem)',
              fontWeight: 800,
              lineHeight: 1,
              color: hud.timeRemainingSec < 15 ? '#fb7185' : '#fef08a',
            }}
          >
            {hud.timeRemainingSec.toFixed(1)}s
          </div>
          <div style={{ fontSize: '0.74rem', color: '#cbd5e1', fontWeight: 600, marginTop: 2 }}>
            {t.score}: <span style={{ color: '#ffffff' }}>{hud.score.toLocaleString()}</span>
            {hud.combo > 1 && <span style={{ color: '#facc15', marginLeft: 6 }}>x{hud.combo}</span>}
          </div>
          <div style={{ fontSize: '0.68rem', color: '#86efac' }}>
            {t.checkpoint} {hud.checkpoint}/{hud.totalCheckpoints}
          </div>
        </div>

        {/* Right: Minimap + Pause */}
        <div style={{ display: 'flex', gap: '0.55rem', alignItems: 'flex-start' }}>
          <div
            className="hud-card"
            style={{
              width: 78,
              height: 112,
              position: 'relative',
              overflow: 'hidden',
              background: 'rgba(15, 23, 42, 0.72)',
            }}
          >
            {/* Lane divider lines */}
            <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, background: 'rgba(250,204,21,0.4)' }} />
            {hud.minimap.map((b, i) => {
              const color =
                b.kind === 'player'
                  ? '#22c55e'
                  : b.kind === 'target'
                  ? '#f43f5e'
                  : b.kind === 'decoy'
                  ? '#facc15'
                  : b.kind === 'powerup'
                  ? '#38bdf8'
                  : '#94a3b8';
              const size = b.kind === 'player' || b.kind === 'target' ? 8 : 5;
              return (
                <div
                  key={i}
                  style={{
                    position: 'absolute',
                    left: `${50 + b.x * 42}%`,
                    top: `${50 + b.y * 44}%`,
                    width: size,
                    height: size,
                    borderRadius: '50%',
                    background: color,
                    transform: 'translate(-50%, -50%)',
                    boxShadow: b.kind === 'target' ? '0 0 8px #f43f5e' : undefined,
                  }}
                />
              );
            })}
          </div>

          <button
            className="btn"
            style={{ pointerEvents: 'auto', padding: '0.55rem', borderRadius: 12 }}
            onClick={onPause}
            aria-label={t.pause}
          >
            <Pause size={18} />
          </button>
        </div>
      </div>

        {/* UPPER NOTIFICATIONS / BANNERS (Events / Dialogue / Warnings) */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.4rem',
            width: '100%',
            padding: '0 0.5rem',
          }}
        >
          {hud.wrongWayWarning && (
            <div className="badge badge-red" style={{ fontSize: '0.9rem', padding: '0.35rem 0.9rem' }}>
              {t.wrongWay}
            </div>
          )}
          {hud.isUTurnActive && (
            <div className="badge badge-gold" style={{ fontSize: '0.88rem' }}>
              ↩ OPERATION U-TURN! Sharp Drift Ahead!
            </div>
          )}
          {hud.discoveredDecoyWarning && (
            <div className="badge badge-red" style={{ fontSize: '0.88rem' }}>
              {hud.discoveredDecoyWarning}
            </div>
          )}
          {hud.activeEventText && (
            <div className="hud-card" style={{ padding: '0.38rem 0.95rem', fontSize: '0.88rem', fontWeight: 700, color: '#fde047' }}>
              {hud.activeEventText}
            </div>
          )}
          {hud.activeDialogue && (
            <div
              className="hud-card"
              style={{
                padding: '0.48rem 1rem',
                fontSize: '0.9rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                borderColor: 'rgba(22,163,74,0.6)',
                maxWidth: 460,
              }}
            >
              <Volume2 size={15} color="#4ade80" />
              <span>{isBn ? hud.activeDialogue.textBn : hud.activeDialogue.textEn}</span>
            </div>
          )}
          {hud.shortcutPrompt && (
            <div className="badge badge-green" style={{ fontSize: '0.84rem' }}>
              ☕ {t.shortcutHint} +320
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM BAR: Active Buffs + Speedometer & Nitro */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '0.75rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            {hud.shieldActiveSec > 0 && (
              <span className="badge" style={{ background: 'rgba(168,85,247,0.3)', border: '1px solid #a855f7' }}>
                <Shield size={12} /> {hud.shieldActiveSec.toFixed(1)}s
              </span>
            )}
            {hud.tractionActiveSec > 0 && (
              <span className="badge badge-gold">
                <Zap size={12} /> Grip {hud.tractionActiveSec.toFixed(1)}s
              </span>
            )}
            {hud.scannerActiveSec > 0 && (
              <span className="badge" style={{ background: 'rgba(59,130,246,0.3)', border: '1px solid #3b82f6' }}>
                <Compass size={12} /> Scan {hud.scannerActiveSec.toFixed(1)}s
              </span>
            )}
            {hud.detectorActiveSec > 0 && (
              <span className="badge badge-red">
                <Radar size={12} /> Decoy ID {hud.detectorActiveSec.toFixed(1)}s
              </span>
            )}
            {hud.isOnMud && <span className="badge badge-gold">MUD!</span>}
            {hud.isDrifting && <span className="badge badge-green">DRIFT +{hud.combo}x</span>}
          </div>
          {settings.showFps && (
            <span style={{ fontSize: '0.7rem', color: hud.fpsLowWarning ? '#fb7185' : '#94a3b8' }}>
              {hud.fps} FPS
            </span>
          )}
        </div>

        {/* Speedometer & Nitro */}
        <div className="hud-card" style={{ padding: '0.62rem 0.95rem', minWidth: 168, textAlign: 'right' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.6rem' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#94a3b8' }}>G{hud.gear}</span>
            <span
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.9rem',
                fontWeight: 800,
                lineHeight: 0.95,
                color: hud.isBoosting ? '#38bdf8' : '#ffffff',
              }}
            >
              {hud.speedKmh}
              <span style={{ fontSize: '0.7rem', color: '#94a3b8', marginLeft: 4 }}>{t.speed}</span>
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: '#7dd3fc', marginTop: 6 }}>
            <span>{t.nitro}</span>
            <span>{Math.round(nitroPct)}%</span>
          </div>
          <div className="bar-track" style={{ marginTop: 3 }}>
            <div className="bar-fill" style={{ width: `${nitroPct}%`, background: 'linear-gradient(90deg, #0284c7, #38bdf8)' }} />
          </div>

          {hud.fuel < 99.5 && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: '#fde047', marginTop: 5 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                  <Fuel size={11} /> {t.fuel}
                </span>
                <span>{hud.fuel}%</span>
              </div>
              <div className="bar-track" style={{ marginTop: 2 }}>
                <div className="bar-fill" style={{ width: `${hud.fuel}%`, background: '#f59e0b' }} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
