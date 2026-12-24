import { useState } from 'react';
import './VictoryOverlay.css';

const MISSION_LABELS = [
  { id: 'mission-1', label: 'মিশন ১: আপা আসছে!' },
  { id: 'mission-2', label: 'মিশন ২: দৌড়াও মামা!' },
  { id: 'mission-3', label: 'মিশন ৩: কাগজ দেখান!' },
  { id: 'mission-4', label: 'মিশন ৪: গেটের গণ্ডগোল' },
  { id: 'mission-5', label: 'মিশন ৫: কামব্যাক ক্যানসেল!' },
];

export function VictoryOverlay({
  totalScore = 0,
  highScore = 0,
  completedMissions = 5,
  missionScores = {},
  onReplay,
  onReturnMenu,
}) {
  const [shareFeedback, setShareFeedback] = useState(null);
  const safeTotal = Math.min(500, Math.max(0, totalScore));
  const safeBest = Math.min(500, Math.max(safeTotal, highScore));

  const handleShare = async () => {
    const gameUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const shareText = `আমি APA ASHCE! গেমের ৫টি মিশন শেষ করেছি! আমার স্কোর: ${safeTotal}/500। আপনি পারবেন তো? ${gameUrl}`;
    const shareData = {
      title: 'APA ASHCE! | আপা আসছে!',
      text: shareText,
      url: gameUrl || undefined,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareFeedback('শেয়ার হয়েছে!');
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareText);
        setShareFeedback('কপি হয়েছে!');
      } else {
        setShareFeedback('কপি করা যায়নি');
      }
    } catch (err) {
      if (err?.name !== 'AbortError' && navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(shareText);
          setShareFeedback('কপি হয়েছে!');
        } catch {
          setShareFeedback('আবার চেষ্টা করুন');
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
            <span className="victory-stat-value">{safeTotal}/500</span>
          </div>
          <div className="victory-stat">
            <span className="victory-stat-label">সেরা স্কোর</span>
            <span className="victory-stat-value">{safeBest}/500</span>
          </div>
          <div className="victory-stat victory-stat-wide">
            <span className="victory-stat-label">সম্পন্ন মিশন</span>
            <span className="victory-stat-value">{completedMissions}/5</span>
          </div>
        </div>

        <ul className="victory-breakdown" aria-label="Per-mission score breakdown">
          {MISSION_LABELS.map((m) => (
            <li key={m.id}>
              <span>{m.label}</span>
              <strong>{missionScores[m.id] ?? 0}</strong>
            </li>
          ))}
        </ul>

        <div className="victory-actions">
          <button type="button" className="arcade-btn btn-primary" onClick={handleShare}>
            <span>{shareFeedback || 'বন্ধুদের চ্যালেঞ্জ করুন'}</span>
          </button>
          <button type="button" className="arcade-btn btn-secondary" onClick={onReplay}>
            <span>আবার খেলুন</span>
          </button>
          <button type="button" className="victory-menu-btn" onClick={onReturnMenu}>
            ← মূল মেনু
          </button>
        </div>
      </div>
    </div>
  );
}
