import { ArrowLeft, Trash2 } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { LOCALES } from '../data/locales';
import type { GraphicsQuality } from '../types/game';

export function SettingsModal() {
  const { settings, updateSettings, username, setUsername, setScreen, resetProgress } = useGameStore();
  const t = LOCALES[settings.language];

  return (
    <div className="overlay-screen">
      <div className="glass-panel" style={{ width: '100%', maxWidth: 560, padding: '1.4rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button className="btn" onClick={() => setScreen('menu')}>
            <ArrowLeft size={16} />
            {t.back}
          </button>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 800 }}>{t.settings}</h2>
          <div style={{ width: 65 }} />
        </div>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.88rem' }}>
          <span style={{ color: '#94a3b8' }}>Driver Username</span>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            maxLength={20}
            style={{
              padding: '0.6rem 0.8rem',
              borderRadius: 10,
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(0,0,0,0.35)',
              color: 'white',
            }}
          />
        </label>

        <div>
          <div style={{ fontSize: '0.86rem', color: '#94a3b8', marginBottom: 6 }}>{t.language}</div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className={`btn ${settings.language === 'en' ? 'btn-green' : ''}`} onClick={() => updateSettings({ language: 'en' })}>
              English
            </button>
            <button className={`btn ${settings.language === 'bn' ? 'btn-green' : ''}`} onClick={() => updateSettings({ language: 'bn' })}>
              বাংলা
            </button>
          </div>
        </div>

        <div>
          <div style={{ fontSize: '0.86rem', color: '#94a3b8', marginBottom: 6 }}>{t.graphics}</div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {(['low', 'medium', 'high'] as GraphicsQuality[]).map((g) => (
              <button
                key={g}
                className={`btn ${settings.graphics === g ? 'btn-primary' : ''}`}
                onClick={() => updateSettings({ graphics: g })}
              >
                {t[g]}
              </button>
            ))}
          </div>
        </div>

        {[
          { label: t.musicVol, key: 'musicVolume' as const },
          { label: t.sfxVol, key: 'sfxVolume' as const },
          { label: t.voiceVol, key: 'voiceVolume' as const },
        ].map((s) => (
          <label key={s.key} style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.86rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#94a3b8' }}>{s.label}</span>
              <span>{Math.round(settings[s.key] * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings[s.key]}
              onChange={(e) => updateSettings({ [s.key]: Number(e.target.value) })}
            />
          </label>
        ))}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
          <label className="btn" style={{ justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.82rem' }}>{t.muteAll}</span>
            <input type="checkbox" checked={settings.muted} onChange={(e) => updateSettings({ muted: e.target.checked })} />
          </label>
          <label className="btn" style={{ justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.82rem' }}>{t.showFps}</span>
            <input type="checkbox" checked={settings.showFps} onChange={(e) => updateSettings({ showFps: e.target.checked })} />
          </label>
          <label className="btn" style={{ justifyContent: 'space-between', gridColumn: 'span 2' }}>
            <span style={{ fontSize: '0.82rem' }}>{t.tiltSteering}</span>
            <input type="checkbox" checked={settings.tiltSteering} onChange={(e) => updateSettings({ tiltSteering: e.target.checked })} />
          </label>
        </div>

        <button
          className="btn"
          style={{ borderColor: 'rgba(225,29,72,0.4)', color: '#fda4af', marginTop: '0.25rem' }}
          onClick={() => {
            if (window.confirm('Reset all local progress, unlocks, and ghost replays?')) {
              resetProgress();
            }
          }}
        >
          <Trash2 size={15} /> Reset Local Progress
        </button>
      </div>
    </div>
  );
}
