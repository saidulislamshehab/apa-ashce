import { ArrowLeft } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { LOCALES } from '../data/locales';

export function HowToPlayModal() {
  const { settings, setScreen } = useGameStore();
  const t = LOCALES[settings.language];
  const isBn = settings.language === 'bn';

  return (
    <div className="overlay-screen">
      <div className="glass-panel" style={{ width: '100%', maxWidth: 680, maxHeight: '88vh', padding: '1.4rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button className="btn" onClick={() => setScreen('menu')}>
            <ArrowLeft size={16} />
            {t.back}
          </button>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 800 }}>{t.howToPlay}</h2>
          <div style={{ width: 65 }} />
        </div>

        <div className="scroll-y" style={{ display: 'grid', gap: '0.75rem', fontSize: '0.9rem', color: '#e2e8f0' }}>
          <div className="hud-card" style={{ padding: '0.9rem' }}>
            <h3 style={{ color: '#fde047', marginBottom: 6 }}>{isBn ? 'কন্ট্রোল (ডেস্কটপ)' : 'Desktop Controls'}</h3>
            <p><strong>W / ↑</strong> — Accelerate &nbsp;|&nbsp; <strong>S / ↓</strong> — Brake / Reverse</p>
            <p><strong>A / D or ← / →</strong> — Steer Left / Right</p>
            <p><strong>Space</strong> — Handbrake / Drift (builds Nitro & Score Multiplier!)</p>
            <p><strong>Shift</strong> — Nitro Boost &nbsp;|&nbsp; <strong>H</strong> — Horn &nbsp;|&nbsp; <strong>Esc</strong> — Pause</p>
          </div>

          <div className="hud-card" style={{ padding: '0.9rem' }}>
            <h3 style={{ color: '#86efac', marginBottom: 6 }}>{isBn ? 'জয়ের কৌশল' : 'How to Win'}</h3>
            <p>
              {isBn
                ? 'ভুয়া গাড়ি (Decoy) এড়িয়ে আসল VIP গাড়িতে সঠিকভাবে ধাক্কা দিন। ড্রিফট ও নিয়ার-মিস করলে কম্বো এবং নাইট্রো বাড়ে!'
                : 'Spot the real getaway SUV (look for the golden antenna & red target ring) and disable it with clean high-speed contact before time runs out!'}
            </p>
            <p style={{ marginTop: 6, color: '#fda4af' }}>
              {isBn
                ? 'সাবধান: সাধারণ ট্রাফিক বা ভুয়া গাড়িতে ধাক্কা দিলে হেলথ ও স্কোর কমে যাবে।'
                : 'Randomly crashing into buses, CNGs, rickshaws, or decoys destroys your HP and drops your score!'}
            </p>
          </div>

          <div className="hud-card" style={{ padding: '0.9rem' }}>
            <h3 style={{ color: '#38bdf8', marginBottom: 6 }}>{isBn ? 'পাওয়ার-আপ' : 'Power-Ups'}</h3>
            <p>Nitro Boost • Emergency Repair • Temporary Shield • Super Traction • Route Scanner • Decoy Detector</p>
          </div>
        </div>
      </div>
    </div>
  );
}
