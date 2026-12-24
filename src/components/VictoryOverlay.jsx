import { useState } from 'react';
import './VictoryOverlay.css';

const SHARE_MESSAGE = 'আমি APA ASHCE! গেমের সব মিশন শেষ করেছি! আপনি পারবেন তো?';

function formatTime(seconds) {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function VictoryOverlay({
  totalScore = 0,
  highScore = 0,
  completedMissions = 5,
  totalTimeSeconds = 0,
  onReplay,
  onReturnMenu,
}) {
  const [shareFeedback, setShareFeedback] = useState(null);

  const handleShare = async () => {
    const shareText = `${SHARE_MESSAGE} (মোট স্কোর: ${totalScore})`;
    const shareData = {
      title: 'APA ASHCE! | আপা আসছে!',
      text: shareText,
      url: typeof window !== 'undefined' ? window.location.href : undefined,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareFeedback('শেয়ার হয়েছে!');
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareText);
        setShareFeedback('লিংক কপি হয়েছে!');
      } else {
        setShareFeedback('কপি করুন: ' + shareText);
      }
    } catch (err) {
      // User canceled share sheet or clipboard denied; try gentle fallback.
      if (err?.name !== 'AbortError' && navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(shareText);
          setShareFeedback('লিংক কপি হয়েছে!');
        } catch {
          setShareFeedback('শেয়ার করতে আবার চেষ্টা করুন');
        }
      }
    }

    window.setTimeout(() => setShareFeedback(null), 2600);
  };

  return (
    <div className="victory-overlay" role="dialog" aria-modal="true" aria-labelledby="victory-title">
      <div className="victory-card">
        <div className="victory-ribbon">অভিনন্দন!</div>
        <h1 id="victory-title" className="victory-title">
          মিশন সফল!
        </h1>
        <p className="victory-subtitle">মামা, কামব্যাক ক্যানসেল!</p>

        <div className="victory-stats">
          <div className="victory-stat">
            <span className="victory-stat-label">মোট স্কোর</span>
            <span className="victory-stat-value">{totalScore}</span>
          </div>
          <div className="victory-stat">
            <span className="victory-stat-label">সেরা স্কোর</span>
            <span className="victory-stat-value">{Math.max(highScore, totalScore)}</span>
          </div>
          <div className="victory-stat">
            <span className="victory-stat-label">মিশন সম্পন্ন</span>
            <span className="victory-stat-value">{completedMissions}/5</span>
          </div>
          <div className="victory-stat">
            <span className="victory-stat-label">মোট সময়</span>
            <span className="victory-stat-value">{formatTime(totalTimeSeconds)}</span>
          </div>
        </div>

        <div className="victory-actions">
          <button type="button" className="arcade-btn btn-primary" onClick={handleShare}>
            <span>{shareFeedback || 'স্কোর শেয়ার করুন'}</span>
          </button>
          <button type="button" className="arcade-btn btn-secondary" onClick={onReplay}>
            <span>আবার খেলুন</span>
          </button>
          <button type="button" className="victory-menu-btn" onClick={onReturnMenu}>
            ← মেনুতে ফিরুন
          </button>
        </div>

        <p className="victory-disclaimer">
          কাল্পনিক চরিত্র ও ব্যঙ্গধর্মী বিনোদনমূলক গেম — ধন্যবাদ খেলার জন্য!
        </p>
      </div>
    </div>
  );
}
