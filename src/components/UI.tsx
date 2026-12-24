import { useState, type ReactNode } from 'react';
import { ArrowLeft, Star, Share2 } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { LOCALES } from '../data/locales';

export function useLanguage() {
  const language = useGameStore((s) => s.settings.language);
  return { t: LOCALES[language], bn: language === 'bn' };
}
export function Panel({
  title,
  children,
  action,
  kind = '',
  back,
}: {
  title: ReactNode;
  children: ReactNode;
  action?: ReactNode;
  kind?: string;
  back?: () => void;
}) {
  const { t } = useLanguage();
  return (
    <div className="overlay">
      <section className={'panel ' + kind}>
        <header className="panel-head">
          <button className="btn" onClick={back ?? (() => useGameStore.getState().setScreen('menu'))}>
            <ArrowLeft />
            {t.back}
          </button>
          <h2>{title}</h2>
          {action}
        </header>
        <div className="panel-body">{children}</div>
      </section>
    </div>
  );
}
export function Stars({ count }: { count: number }) {
  return (
    <span className="stars" aria-label={count + ' / 3'}>
      {[1, 2, 3].map((i) => (
        <Star key={i} className={i <= count ? 'earned' : ''} />
      ))}
    </span>
  );
}
export function Meter({ value }: { value: number }) {
  return (
    <span className="meter">
      <span style={{ transform: 'scaleX(' + Math.max(0, Math.min(1, value)) + ')' }} />
    </span>
  );
}
export function CopyScore({ text }: { text: string }) {
  const { t, bn } = useLanguage();
  const [status, setStatus] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(bn ? 'কপি হয়েছে' : 'Copied');
    } catch {
      setStatus(bn ? 'কপি করা যায়নি' : 'Copy failed');
    }
    window.setTimeout(() => setStatus(''), 2200);
  }
  return (
    <button className="btn" onClick={copy} title={t.share} aria-label={t.share}>
      <Share2 />
      {status}
    </button>
  );
}
