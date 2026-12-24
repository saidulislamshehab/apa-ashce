import { touchDevice } from '../game/engine/GraphicsConfig';
import { Panel, useLanguage } from './UI';
import { POWERUP_MAP } from '../data/powerups';
export function HowToPlayModal() {
  const { bn, t } = useLanguage();
  const keys = ['W / ↑', 'S / ↓', 'A D / ← →', 'Space', 'Shift', 'H', 'Esc'];
  const actions = bn
    ? ['গতি বাড়ান', 'ব্রেক / রিভার্স', 'বাঁয়ে / ডানে', 'ড্রিফট', 'নাইট্রো', 'হর্ন', 'বিরতি']
    : ['Accelerate', 'Brake / reverse', 'Steer', 'Drift', 'Nitro', 'Horn', 'Pause'];
  return (
    <Panel title={t.howToPlay}>
      <div className="cards guide">
        <section>
          <h3>{bn ? 'লক্ষ্য' : 'The chase'}</h3>
          <p>
            {bn
              ? 'লাল রিং আর সোনালি অ্যান্টেনা দেখে আসল গাড়িতে ধাক্কা দিন। সময় শেষ হওয়ার আগেই থামান।'
              : 'Find the SUV with a golden antenna and red ring. Ram it at speed to wear down its armor before time runs out.'}
          </p>
          <p>
            {bn
              ? 'ভুয়া গাড়ি ও সাধারণ যানবাহন এড়িয়ে চলুন।'
              : 'Avoid decoys and traffic to protect your car and score. Drift and make near misses to refill nitro.'}
          </p>
          <p>
            {bn
              ? 'মোবাইলে পোর্ট্রেট ও ল্যান্ডস্কেপ দুই মোডেই খেলা যাবে। বাঁয়ে তীর, ডানে গ্যাস ও ব্রেক।'
              : 'Play in either portrait or landscape mode on mobile. Steer on the bottom-left, gas/brake/nitro on the bottom-right.'}
          </p>
        </section>
        <section>
          <h3>{bn ? 'কন্ট্রোল' : 'Controls'}</h3>
          {touchDevice && <p>গ্যাস ধরে রেখে বাঁয়ে বা ডানে চাপুন। ব্রেক, ড্রিফট ও নাইট্রো ডানদিকে। বিরতির বোতাম উপরে ডানদিকে।</p>}
          {keys.map((k, i) => (
            <div className="pair" key={k}>
              <span>{actions[i]}</span>
              <kbd>{k}</kbd>
            </div>
          ))}
        </section>
        <section>
          <h3>{bn ? 'পাওয়ার-আপ' : 'Power-ups'}</h3>
          {Object.values(POWERUP_MAP).map((p) => (
            <div className="power" key={p.type}>
              <i style={{ background: p.color }} />
              {bn ? p.nameBn : p.nameEn}
            </div>
          ))}
        </section>
      </div>
    </Panel>
  );
}
