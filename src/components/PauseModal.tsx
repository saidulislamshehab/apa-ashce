import { Play, RotateCcw, Home, Settings } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { LOCALES } from '../data/locales';

export function PauseModal() {
  const { settings, setScreen, restartGame } = useGameStore();
  const t = LOCALES[settings.language];

  return (
    <div className="overlay-screen">
      <div className="glass-panel" style={{ width: '100%', maxWidth: 380, padding: '1.6rem', display: 'flex', flexDirection: 'column', gap: '0.8rem', textAlign: 'center' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 800 }}>{t.pause}</h2>
        <button className="btn btn-green" onClick={() => setScreen('playing')}>
          <Play size={18} /> {t.resume}
        </button>
        <button className="btn btn-primary" onClick={restartGame}>
          <RotateCcw size={18} /> {t.restart}
        </button>
        <button className="btn" onClick={() => setScreen('settings')}>
          <Settings size={18} /> {t.settings}
        </button>
        <button className="btn" onClick={() => setScreen('menu')}>
          <Home size={18} /> {t.mainMenu}
        </button>
      </div>
    </div>
  );
}
