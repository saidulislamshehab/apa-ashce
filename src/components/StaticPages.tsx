import { Home, Info, ShieldCheck, AlertTriangle, Mail, FileText } from 'lucide-react';
import { Panel } from './UI';

export function AboutPage({ onHome }: { onHome: () => void }) {
  return (
    <Panel title="গেম সম্পর্কে">
      <div className="cards" style={{ gridTemplateColumns: '1fr' }}>
        <section>
          <h3>
            <Info /> আপা আসছে? — ৩ডি বাংলাদেশি আর্কেড কার-চেজ
          </h3>
          <p>
            আপা আসছে? (APA ASHCHE?) একটি সম্পূর্ণ কাল্পনিক ও ব্যঙ্গাত্মক ৩ডি ব্রাউজার কার-চেজ গেম। কোনো ডাউনলোড ছাড়াই সরাসরি ফোন, ট্যাব বা কম্পিউটারের ব্রাউজারে খেলা যায়।
          </p>
          <p>
            ঢাকার হাইওয়ে, ফ্লাইওভার, ব্যস্ত ট্রাফিক, সিএনজি, রিকশা এবং গ্রামীণ শর্টকাট পেরিয়ে আসল গাড়িটিকে শনাক্ত করে থামানোই আপনার লক্ষ্য। ১০টি মিশন, অন্তহীন মোড, গোল্ড কয়েন ইকোনমি, গ্যারেজ, ৩টি ক্যামেরা ভিউ এবং জাইরোস্কোপ/জয়স্টিক/টাচ কন্ট্রোল রয়েছে।
          </p>
          <button className="btn primary" style={{ marginTop: 12, alignSelf: 'start' }} onClick={onHome}>
            <Home /> মূল মেনুতে ফিরুন
          </button>
        </section>
      </div>
    </Panel>
  );
}

export function ContactPage({ onHome }: { onHome: () => void }) {
  return (
    <Panel title="যোগাযোগ">
      <div className="cards" style={{ gridTemplateColumns: '1fr' }}>
        <section>
          <h3>
            <Mail /> মতামত ও বাগ রিপোর্ট
          </h3>
          <p>
            গেমটি সম্পর্কে কোনো পরামর্শ, বাগ রিপোর্ট বা ক্রেডিট সংক্রান্ত প্রশ্ন থাকলে আমাদের অফিসিয়াল ওয়েবসাইটের মাধ্যমে যোগাযোগ করুন।
          </p>
          <p>ওয়েবসাইট: https://apaashce.online</p>
          <button className="btn primary" style={{ marginTop: 12, alignSelf: 'start' }} onClick={onHome}>
            <Home /> মূল মেনুতে ফিরুন
          </button>
        </section>
      </div>
    </Panel>
  );
}

export function CreditsPage({ onHome }: { onHome: () => void }) {
  return (
    <Panel title="ক্রেডিট">
      <div className="cards" style={{ gridTemplateColumns: '1fr' }}>
        <section>
          <h3>
            <Info /> আপা আসছে? — মহাপলায়ন
          </h3>
          <p>একটি সম্পূর্ণ কাল্পনিক ও ব্যঙ্গাত্মক ৩ডি বাংলাদেশি আর্কেড কার-চেজ গেম।</p>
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
          <p>কোনো পাসওয়ার্ড বা সংবেদনশীল ব্যক্তিগত তথ্য ব্রাউজারে সংরক্ষণ করা হয় না।</p>
          <button className="btn primary" style={{ marginTop: 12, alignSelf: 'start' }} onClick={onHome}>
            <Home /> মূল মেনুতে ফিরুন
          </button>
        </section>
      </div>
    </Panel>
  );
}

export function TermsPage({ onHome }: { onHome: () => void }) {
  return (
    <Panel title="শর্তাবলি">
      <div className="cards" style={{ gridTemplateColumns: '1fr' }}>
        <section>
          <h3>
            <FileText /> ব্যবহারের শর্তাবলি
          </h3>
          <p>
            আপা আসছে? একটি সম্পূর্ণ কাল্পনিক, বিনোদনমূলক ও ব্যঙ্গাত্মক আর্কেড গেম। এর চরিত্র, ঘটনা ও সংলাপ কোনো বাস্তব ব্যক্তি বা প্রতিষ্ঠানের উদ্দেশ্যে নয়।
          </p>
          <p>
            লিডারবোর্ডে অসদুপায় বা স্কোর টেম্পারিং করলে এন্ট্রি বাদ দেওয়া হতে পারে।
          </p>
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
