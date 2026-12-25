import { Home, Info, ShieldCheck, AlertTriangle } from 'lucide-react';
import { Panel } from './UI';

export function CreditsPage({ onHome }: { onHome: () => void }) {
  return (
    <Panel title="ক্রেডিট">
      <div className="cards" style={{ gridTemplateColumns: '1fr' }}>
        <section>
          <h3>
            <Info /> আপা আসছে? — মহাপলায়ন
          </h3>
          <p>
            একটি সম্পূর্ণ কাল্পনিক ও ব্যঙ্গাত্মক ৩ডি বাংলাদেশি আর্কেড কার-চেজ গেম।
          </p>
          <p>
            ব্যবহৃত প্রযুক্তি: React, Three.js, Rapier3D, Zustand, Vite, Howler, Firebase Firestore এবং Express/MongoDB।
          </p>
          <button className="btn primary" style={{ marginTop: 12, alignSelf: 'start' }} onClick={onHome}>
            <Home /> মূল মেনুতে ফিরুন
          </button>
        </section>
      </div>
    </Panel>
  );
}

export function PrivacyPage({ onHome }: { onHome: () => void }) {
  return (
    <Panel title="গোপনীয়তা নীতি">
      <div className="cards" style={{ gridTemplateColumns: '1fr' }}>
        <section>
          <h3>
            <ShieldCheck /> তথ্য ও নিরাপত্তা
          </h3>
          <p>
            আপনার খেলার অগ্রগতি, সেটিংস, কয়েন ব্যালেন্স এবং আনলক করা গাড়ি আপনার ব্রাউজারে (localStorage) এবং লিডারবোর্ড স্কোর Firebase/ব্যাকএন্ড সার্ভারে সংরক্ষিত থাকে।
          </p>
          <p>কোনো পাসওয়ার্ড বা গোপন তথ্য ব্রাউজারে সংরক্ষণ করা হয় না।</p>
          <button className="btn primary" style={{ marginTop: 12, alignSelf: 'start' }} onClick={onHome}>
            <Home /> মূল মেনুতে ফিরুন
          </button>
        </section>
      </div>
    </Panel>
  );
}

export function NotFoundPage({ onHome }: { onHome: () => void }) {
  return (
    <div className="overlay">
      <section className="panel compact" style={{ padding: '2rem', gap: 14 }}>
        <AlertTriangle size={42} color="#ffc029" />
        <h2 style={{ fontSize: '2.2rem' }}>৪০৪</h2>
        <p>দুঃখিত, এই পাতাটি খুঁজে পাওয়া যায়নি।</p>
        <button className="btn primary" onClick={onHome}>
          <Home /> মূল মেনুতে ফিরুন
        </button>
      </section>
    </div>
  );
}
