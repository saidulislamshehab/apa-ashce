import { useEffect } from 'react';
import './MainMenuOverlay.css';

function SoundIcon({ muted }) {
  if (muted) {
    return (
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path
          d="M4 9v6h4l5 4V5L8 9H4z"
          fill="#1b1b1b"
          stroke="#1b1b1b"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M16 9l5 6M21 9l-5 6"
          stroke="#e63946"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path
        d="M4 9v6h4l5 4V5L8 9H4z"
        fill="#1b1b1b"
        stroke="#1b1b1b"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M16 8.5c1.5 1.3 1.5 5.7 0 7M18.8 5.8c3 2.8 3 9.6 0 12.4"
        fill="none"
        stroke="#006a4e"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function TrophyIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M7 4h10v4a5 5 0 0 1-10 0V4z"
        fill="#f4c430"
        stroke="#1b1b1b"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M7 6H4a2 2 0 0 0 2 4h1M17 6h3a2 2 0 0 1-2 4h-1M12 13v4M8 20h8M10 17h4"
        fill="none"
        stroke="#1b1b1b"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        d="M6 4l14 8-14 8V4z"
        fill="currentColor"
        stroke="#1b1b1b"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MainMenuOverlay({
  highScore = 0,
  muted = false,
  activeModal = null,
  onStart,
  onOpenHelp,
  onCloseModal,
  onToggleSound,
}) {
  useEffect(() => {
    if (!activeModal) {
      return undefined;
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onCloseModal?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeModal, onCloseModal]);

  return (
    <div className="menu-overlay" aria-label="APA ASHCE main menu">
      {/* Top Arcade HUD Strip */}
      <header className="menu-hud">
        <div className="score-badge" aria-label={`Personal high score: ${highScore}`}>
          <TrophyIcon />
          <span className="score-label">সেরা স্কোর</span>
          <span className="score-value">{highScore}</span>
        </div>

        <button
          type="button"
          className={`sound-btn ${muted ? 'is-muted' : ''}`}
          onClick={onToggleSound}
          aria-pressed={muted}
          aria-label={muted ? 'Sound off. Click to turn sound on.' : 'Sound on. Click to mute sound.'}
          title={muted ? 'সাউন্ড চালু করুন' : 'সাউন্ড বন্ধ করুন'}
        >
          <SoundIcon muted={muted} />
          <span className="sound-btn-label">{muted ? 'অফ' : 'অন'}</span>
        </button>
      </header>

      {/* Center Hero Title & Action Buttons */}
      <section className="menu-center">
        <div className="logo-block">
          <h1 className="logo-en">APA ASHCE!</h1>
          <div className="logo-bn-row">
            <span className="logo-bn">আপা আসছে!</span>
          </div>
          <p className="menu-tagline">আপা আসছে, মামা রেডি তো?</p>
        </div>

        <div className="menu-actions">
          <button type="button" className="arcade-btn btn-primary" onClick={onStart}>
            <PlayIcon />
            <span>খেলা শুরু করুন</span>
          </button>

          <button type="button" className="arcade-btn btn-secondary" onClick={onOpenHelp}>
            <span>কীভাবে খেলবেন</span>
          </button>
        </div>
      </section>

      {/* Subtle Satire & Entertainment Disclaimer */}
      <footer className="menu-footer">
        <p className="menu-disclaimer">
          কাল্পনিক চরিত্র ও ব্যঙ্গধর্মী বিনোদনমূলক গেম — কোনো বাস্তব ব্যক্তি বা ঘটনার সাথে সম্পর্কিত নয়।
        </p>
      </footer>

      {/* How To Play Modal */}
      {activeModal === 'help' && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseModal?.();
          }}
        >
          <div
            className="comic-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-modal-title"
          >
            <div className="modal-ribbon">নির্দেশিকা</div>
            <h2 id="help-modal-title" className="modal-title">
              কীভাবে খেলবেন
            </h2>

            <ul className="how-to-list">
              <li>
                <span className="step-dot">১</span>
                <span>কাল্পনিক বর্ডার চেকপোস্টে আপা ঢোকার চেষ্টা করবেন — মামাকে সাথে নিয়ে মজার মিশনে বাধা দিন!</span>
              </li>
              <li>
                <span className="step-dot">২</span>
                <span>মোবাইলে <strong>ট্যাপ</strong> এবং কম্পিউটারে <strong>ক্লিক</strong> করেই খেলা যাবে — একদম সহজ ও হালকা।</span>
              </li>
              <li>
                <span className="step-dot">৩</span>
                <span>মিশনগুলো সম্পূর্ণ অহিংস, মজার ও ব্যঙ্গধর্মী আর্কেড চ্যালেঞ্জ হিসেবে তৈরি করা হচ্ছে।</span>
              </li>
              <li>
                <span className="step-dot">৪</span>
                <span>টিপস: এই মেনুতে <strong>আপা</strong> বা <strong>মামাকে</strong> ট্যাপ করে দেখুন কী হয়!</span>
              </li>
            </ul>

            <button type="button" className="arcade-btn btn-primary modal-close-btn" onClick={onCloseModal}>
              <span>বুঝেছি! বন্ধ করুন</span>
            </button>
          </div>
        </div>
      )}

      {/* Play Pressed (Missions Next Phase) Comic Popup */}
      {activeModal === 'coming-soon' && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseModal?.();
          }}
        >
          <div
            className="comic-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ready-modal-title"
          >
            <div className="modal-ribbon modal-ribbon-red">চেকপোস্ট অ্যালার্ট!</div>
            <h2 id="ready-modal-title" className="modal-title">
              মামা ব্যারিয়ার নামিয়েছেন!
            </h2>
            <p className="modal-copy">
              মিশনগুলো এখনো প্রস্তুত হচ্ছে — পরবর্তী ধাপেই বর্ডার চেকপোস্টের আসল আর্কেড মিশন চালু হবে।
            </p>
            <p className="modal-copy-sub">
              ততক্ষণ মেনু স্ক্রিনে আপা আর মামাকে ট্যাপ করে মজা নিন!
            </p>

            <button type="button" className="arcade-btn btn-secondary modal-close-btn" onClick={onCloseModal}>
              <span>মেনুতে ফিরুন</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
