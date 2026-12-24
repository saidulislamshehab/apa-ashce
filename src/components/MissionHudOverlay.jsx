import { useEffect, useRef, useState } from 'react';
import { playCountdownTick } from '../utils/audio';
import './MissionHudOverlay.css';

export function MissionHudOverlay({
  missionState,
  highScore = 0,
  muted = false,
  paused = false,
  introPhase = 'playing', // 'intro' | 'countdown' | 'playing'
  countdownValue = null,
  missionMeta = null,
  retryCount = 0,
  onStartMissionPlay,
  onToggleSound,
  onTogglePause,
  onRetry,
  onContinue,
  onReturnMenu,
}) {
  const {
    missionId = 'mission-1',
    name = 'মিশন ১: আপা আসছে!',
    instruction = 'দূরবীন দেখলেই ট্যাপ করুন!',
    status = 'playing',
    score = 0,
    collected = 0,
    targetCount = 5,
    lives = null,
    maxLives = 3,
    timeLeft = 10,
    timeBonus = 0,
  } = missionState || {};

  const isMission2 = missionId === 'mission-2';
  const isMission3 = missionId === 'mission-3';
  const isMission4 = missionId === 'mission-4';
  const isMission5 = missionId === 'mission-5';
  const isUrgent = status === 'playing' && timeLeft <= 3;

  // Juice: score increment pop animation
  const prevScoreRef = useRef(score);
  const [scorePop, setScorePop] = useState(false);

  useEffect(() => {
    if (score > prevScoreRef.current) {
      setScorePop(true);
      const t = window.setTimeout(() => setScorePop(false), 260);
      prevScoreRef.current = score;
      return () => window.clearTimeout(t);
    }
    prevScoreRef.current = score;
    return undefined;
  }, [score]);

  // Juice: crisp countdown tick SFX on final 3 seconds
  const lastTickRef = useRef(null);
  useEffect(() => {
    if (status === 'playing' && timeLeft > 0 && timeLeft <= 3 && lastTickRef.current !== timeLeft) {
      lastTickRef.current = timeLeft;
      playCountdownTick(timeLeft === 1);
    } else if (timeLeft > 3 || status !== 'playing') {
      lastTickRef.current = null;
    }
  }, [status, timeLeft]);

  return (
    <div className="mission-overlay" aria-label="Mission 1 interface">
      {/* Top Arcade HUD */}
      <header className="mission-hud">
        <div className="mission-hud-left">
          <div className="hud-pill hud-title-pill">{name}</div>
        </div>

        <div className="mission-hud-stats">
          <div
            className={`hud-pill hud-timer ${isUrgent ? 'is-urgent' : ''}`}
            aria-label={`Time left: ${timeLeft} seconds`}
          >
            <span className="hud-icon" aria-hidden="true">⏱</span>
            <span>{timeLeft}s</span>
          </div>

          <div className={`hud-pill hud-score ${scorePop ? 'is-popping' : ''}`} aria-label={`Score: ${score}`}>
            <span className="hud-label">স্কোর</span>
            <span className="hud-num">{score}</span>
          </div>

          {isMission2 && lives !== null ? (
            <div className="hud-pill hud-lives" aria-label={`Lives: ${lives} of ${maxLives}`}>
              {Array.from({ length: maxLives }).map((_, idx) => (
                <span key={idx} className={`hud-heart ${idx < lives ? 'is-alive' : 'is-lost'}`}>
                  ❤️
                </span>
              ))}
            </div>
          ) : (
            <div className="hud-pill hud-progress" aria-label={`Progress: ${collected} of ${targetCount}`}>
              {!isMission5 && (
                <span className="hud-pips" aria-hidden="true">
                  {Array.from({ length: targetCount }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`hud-pip ${idx < collected ? 'is-filled' : ''}`}
                    />
                  ))}
                </span>
              )}
              <span className="hud-num">
                {collected}/{targetCount}
              </span>
            </div>
          )}

          <button
            type="button"
            className="intro-chip-btn hud-sound-btn"
            onClick={onToggleSound}
            aria-pressed={muted}
            aria-label={muted ? 'Turn sound on' : 'Mute sound'}
          >
            {muted ? '🔇' : '🔊'}
          </button>

          {status === 'playing' && (
            <button
              type="button"
              className="intro-chip-btn hud-sound-btn"
              onClick={onTogglePause}
              aria-pressed={paused}
              aria-label={paused ? 'Resume game' : 'Pause game'}
              title={paused ? 'চালিয়ে যান' : 'বিরতি'}
            >
              {paused ? '▶' : '⏸'}
            </button>
          )}
        </div>
      </header>

      {/* Pause Modal */}
      {status === 'playing' && paused && (
        <div className="modal-backdrop" role="presentation">
          <div className="comic-modal mission-result-modal" role="dialog" aria-modal="true">
            <div className="modal-ribbon">বিরতি</div>
            <h2 className="modal-title">গেম পজ করা হয়েছে</h2>
            <p className="modal-copy">একটু চা খেয়ে আবার শুরু করুন, মামা!</p>
            <div className="result-actions">
              <button
                type="button"
                className="arcade-btn btn-primary"
                onClick={onTogglePause}
              >
                <span>▶ চালিয়ে যান</span>
              </button>
              <button
                type="button"
                className="arcade-btn btn-secondary"
                onClick={onRetry}
              >
                <span>↺ আবার চেষ্টা করুন</span>
              </button>
              <button
                type="button"
                className="victory-menu-btn"
                onClick={onReturnMenu}
              >
                ← মেনুতে ফিরুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GDD Sec 2.3: Mission Intro Card */}
      {introPhase === 'intro' && missionMeta && (
        <div className="modal-backdrop" role="presentation">
          <div className="comic-modal mission-result-modal" role="dialog" aria-modal="true">
            <div className="modal-ribbon">মিশন {missionMeta.number}/5</div>
            <h2 className="modal-title">{missionMeta.shortTitle}</h2>
            <p className="modal-copy">{missionMeta.instruction}</p>
            <p className="modal-copy-sub">{missionMeta.objective}</p>
            <button
              type="button"
              className="arcade-btn btn-primary modal-close-btn"
              onClick={onStartMissionPlay}
            >
              <span>শুরু করুন</span>
            </button>
          </div>
        </div>
      )}

      {/* GDD Sec 2.3: 3 → 2 → 1 → শুরু! Countdown */}
      {introPhase === 'countdown' && countdownValue && (
        <div className="modal-backdrop" role="status" aria-live="assertive">
          <div
            style={{
              fontSize: '5.5rem',
              fontWeight: 900,
              color: '#ffe066',
              WebkitTextStroke: '5px #1b1b1b',
              textShadow: '0 8px 0 #d62828',
              animation: 'popIn 0.2s cubic-bezier(0.22, 1.5, 0.36, 1)',
            }}
          >
            {countdownValue}
          </div>
        </div>
      )}

      {/* Instruction Ribbon during gameplay */}
      {introPhase === 'playing' && status === 'playing' && (
        <div className="mission-instruction-wrap">
          <div className="mission-instruction" role="status" aria-live="polite">
            {instruction}
          </div>
        </div>
      )}

      {/* Win Modal (Mission 5 transitions automatically into Ending Cinematic) */}
      {status === 'won' && !isMission5 && (
        <div className="modal-backdrop" role="presentation">
          <div className="comic-modal mission-result-modal" role="dialog" aria-modal="true">
            <div className="modal-ribbon">চমৎকার মামা!</div>
            <h2 className="modal-title mission-win-title">মিশন সফল!</h2>
            <p className="modal-copy">
              {isMission4
                ? 'সাবাশ! চেকপোস্টের গেট ঠিক হয়ে গেছে, আপা এবার আর ঢুকতে পারবে না!'
                : isMission3
                ? 'মামা, মিলছে! সবগুলো কাল্পনিক কার্ড একদম নিখুঁতভাবে মিলিয়েছেন!'
                : isMission2
                ? 'সাবাশ! সব বাধা পেরিয়ে সীমান্ত চেকপোস্টে পৌঁছে গেছেন!'
                : 'দারুণ পর্যবেক্ষণ! সময়মতো দূরবীন দিয়ে আপার গাড়ির খবর পেয়েছেন।'}
            </p>

            <div className="result-stats">
              <div className="result-stat-box">
                <span className="result-stat-label">মোট স্কোর</span>
                <span className="result-stat-value">{score}</span>
              </div>
              <div className="result-stat-box">
                <span className="result-stat-label">{isMission2 ? 'লাইফ বোনাস' : 'টাইম বোনাস'}</span>
                <span className="result-stat-value">+{timeBonus}</span>
              </div>
              <div className="result-stat-box">
                <span className="result-stat-label">সেরা স্কোর</span>
                <span className="result-stat-value">{Math.max(highScore, score)}</span>
              </div>
            </div>

            <div className="result-actions">
              <button
                type="button"
                className="arcade-btn btn-primary"
                onClick={onContinue}
              >
                <span>
                  {isMission4
                    ? 'শেষ মিশন →'
                    : 'পরের মিশন →'}
                </span>
              </button>
              <button
                type="button"
                className="arcade-btn btn-secondary"
                onClick={onRetry}
              >
                <span>আবার খেলুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fail Modal */}
      {status === 'failed' && (
        <div className="modal-backdrop" role="presentation">
          <div className="comic-modal mission-result-modal" role="dialog" aria-modal="true">
            <div className="modal-ribbon modal-ribbon-red">{isMission2 ? 'আরে ভাই!' : 'সময় শেষ!'}</div>
            <h2 className="modal-title mission-fail-title">
              {isMission2 ? 'বাধায় ধাক্কা খেলেন!' : 'ইশ! মিস হয়ে গেল!'}
            </h2>
            <p className="modal-copy">
              {isMission5
                ? `আপনি ${collected}/${targetCount} বার ট্যাপ করেছেন। আরেকটু জোরে চেষ্টা করুন, মামা!`
                : isMission4
                ? `আপনি ${collected}/${targetCount}টি বাটন চেপেছেন। আরেকবার চেষ্টা করুন, মামা!`
                : isMission3
                ? `আপনি ${collected}/${targetCount}টি কার্ড মিলিয়েছেন। আরেকবার চেষ্টা করুন, মামা!`
                : isMission2
                ? 'আরও একটু ডানে-বামে সরে যান মামা — সীমান্ত চেকপোস্ট একদম কাছেই!'
                : `আপনি ${collected}/${targetCount}টি দূরবীন সংগ্রহ করেছেন। আরেকবার চেষ্টা করুন, মামা!`}
            </p>

            <div className="result-stats">
              <div className="result-stat-box">
                <span className="result-stat-label">স্কোর</span>
                <span className="result-stat-value">{score}</span>
              </div>
              <div className="result-stat-box">
                <span className="result-stat-label">{isMission2 ? 'বাকি সময়' : 'সংগ্রহ'}</span>
                <span className="result-stat-value">
                  {isMission2 ? `${timeLeft}s` : `${collected}/${targetCount}`}
                </span>
              </div>
            </div>

            <div className="result-actions">
              <button
                type="button"
                className="arcade-btn btn-primary"
                onClick={onRetry}
              >
                <span>আবার চেষ্টা করুন</span>
              </button>
              <button
                type="button"
                className="arcade-btn btn-secondary"
                onClick={onReturnMenu}
              >
                <span>মূল মেনু</span>
              </button>
              {retryCount >= 2 && (
                <p className="modal-copy-sub" style={{ marginTop: 4, marginBottom: 0 }}>
                  টিপস: ধীরে ও শান্তভাবে ট্যাপ করুন মামা — আপনি পারবেন!
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
