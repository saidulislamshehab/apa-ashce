import { useEffect, useState } from 'react';
import { Play, RotateCcw, Settings, Home } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { SettingsModal } from './SettingsModal';
import { useLanguage } from './UI';
export function PauseModal() {
  const { setScreen, restartGame } = useGameStore();
  const { t } = useLanguage();
  const [options, setOptions] = useState(false);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.repeat) {
        e.stopImmediatePropagation();
        if (options) setOptions(false);
        else setScreen('playing');
      }
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [options, setScreen]);
  if (options) return <SettingsModal back={() => setOptions(false)} />;
  return (
    <div className="overlay">
      <section className="compact">
        <h2>{t.pause}</h2>
        <button className="btn primary" onClick={() => setScreen('playing')}>
          <Play />
          {t.resume}
        </button>
        <button className="btn" onClick={restartGame}>
          <RotateCcw />
          {t.restart}
        </button>
        <button className="btn" onClick={() => setOptions(true)}>
          <Settings />
          {t.settings}
        </button>
        <button className="btn" onClick={() => setScreen('menu')}>
          <Home />
          {t.mainMenu}
        </button>
      </section>
    </div>
  );
}
