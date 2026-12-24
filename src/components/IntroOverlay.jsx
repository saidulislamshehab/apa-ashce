import './IntroOverlay.css';

export function IntroOverlay({
  phase = 'rural',
  muted = false,
  onSkip,
  onToggleSound,
  onReplay,
  onReturnMenu,
  onStartMission,
}) {
  const showNewsBanner = phase === 'news' || phase === 'hero';
  const showReadyPrompt = phase === 'ready';

  const handleMissionClick = () => {
    onStartMission?.();
  };

  return (
    <div className="intro-overlay" aria-label="Opening cinematic">
      {/* Top Bar: Sound & Skip */}
      <header className="intro-topbar">
        <button
          type="button"
          className="intro-chip-btn"
          onClick={onToggleSound}
          aria-pressed={muted}
          aria-label={muted ? 'Turn sound on' : 'Mute sound'}
        >
          {muted ? '🔇 অফ' : '🔊 অন'}
        </button>

        {!showReadyPrompt && (
          <button
            type="button"
            className="intro-chip-btn intro-skip-btn"
            onClick={onSkip}
          >
            স্কিপ করুন »
          </button>
        )}
      </header>

      {/* Humorous Retro TV Breaking News Banner */}
      {showNewsBanner && (
        <div className="news-banner-wrap" role="status" aria-live="polite">
          <div className="news-pill">
            <span className="live-dot" aria-hidden="true" />
            <span>ব্রেকিং নিউজ!</span>
          </div>
          <div className="news-headline">আপা আসছে!</div>
        </div>
      )}

      {/* Final Storyline Call-To-Action */}
      {showReadyPrompt && (
        <section className="intro-ready-panel" aria-live="polite">
          <div className="ready-badge">মিশন ব্রিফিং</div>
          <h2 className="ready-title">মামা, মিশনের জন্য রেডি তো?</h2>

          <button
            type="button"
            className="arcade-btn btn-primary intro-mission-btn"
            onClick={handleMissionClick}
          >
            <span>মিশন শুরু করুন</span>
          </button>

          <div className="intro-sub-actions">
            <button type="button" className="intro-link-btn" onClick={onReplay}>
              ↺ আবার দেখুন
            </button>
            <button type="button" className="intro-link-btn" onClick={onReturnMenu}>
              ← মেনুতে ফিরুন
            </button>
          </div>
        </section>
      )}

      {/* Bottom Ticker during cinematic */}
      {showNewsBanner && (
        <footer className="news-ticker" aria-hidden="true">
          <span className="news-ticker-tag">সতর্কতা</span>
          <span className="news-ticker-text">
            কাল্পনিক সীমান্ত চেকপোস্টে ভিআইপি গাড়ি আসছে — চা-ওয়ালা ও মামা সতর্ক অবস্থানে!
          </span>
        </footer>
      )}
    </div>
  );
}
