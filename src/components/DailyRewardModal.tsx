import { useState } from 'react';
import { Gift, Check, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { ECONOMY_CONFIG, getUtcDateKey } from '../game/config/economyConfig';
import { toBnDigits } from '../data/locales';
import { useLanguage } from './UI';

export function DailyRewardModal() {
  const {
    dailyModalOpen,
    setDailyModalOpen,
    dailyRewardStreak,
    lastDailyRewardDate,
    claimDailyReward,
    coinBalance,
  } = useGameStore();
  const { bn } = useLanguage();
  const [claimedMsg, setClaimedMsg] = useState<string | null>(null);

  if (!dailyModalOpen) return null;

  const today = getUtcDateKey();
  const alreadyClaimed = lastDailyRewardDate === today;
  const yesterday = getUtcDateKey(new Date(Date.now() - 86400000));
  const nextDay = alreadyClaimed
    ? dailyRewardStreak
    : lastDailyRewardDate === yesterday
      ? (dailyRewardStreak % 7) + 1
      : 1;

  return (
    <div className="overlay" role="dialog" aria-modal="true" style={{ zIndex: 45 }}>
      <section className="panel compact" style={{ width: 'min(560px, 100%)' }}>
        <div className="panel-head">
          <h2>
            <Gift /> {bn ? 'দৈনিক পুরস্কার' : 'Daily Rewards'}
          </h2>
          <button
            className="btn"
            aria-label={bn ? 'বন্ধ করুন' : 'Close'}
            onClick={() => setDailyModalOpen(false)}
          >
            <X />
          </button>
        </div>
        <div className="panel-body">
          <p style={{ marginBottom: 8 }}>
            {bn
              ? `ধারাবাহিক লগইন: ${toBnDigits(dailyRewardStreak)} দিন · আমার কয়েন: ${toBnDigits(coinBalance.toLocaleString())}`
              : `Streak: ${dailyRewardStreak} day(s) · Balance: ${coinBalance.toLocaleString()} coins`}
          </p>
          <div className="daily-grid">
            {ECONOMY_CONFIG.dailyRewards.map((amount, idx) => {
              const day = idx + 1;
              const isClaimed = alreadyClaimed ? day <= dailyRewardStreak : day < nextDay;
              const isToday = day === nextDay && !alreadyClaimed;
              return (
                <div
                  key={day}
                  className={
                    'daily-card' + (isClaimed ? ' claimed' : '') + (isToday ? ' today' : '')
                  }
                >
                  <span>{bn ? `দিন ${toBnDigits(day)}` : `Day ${day}`}</span>
                  <span className="coin-icon" aria-hidden="true">৳</span>
                  <b>+{bn ? toBnDigits(amount) : amount}</b>
                  {isClaimed && <Check size={14} color="#34d399" />}
                </div>
              );
            })}
          </div>
          {claimedMsg && (
            <p role="status" style={{ color: '#34d399', fontWeight: 700, marginBottom: 8 }}>
              {claimedMsg}
            </p>
          )}
          <div className="actions" style={{ justifyContent: 'center', borderTop: 'none', paddingBottom: 0 }}>
            <button
              className="btn primary"
              disabled={alreadyClaimed}
              onClick={() => {
                const res = claimDailyReward();
                if (res.ok) {
                  setClaimedMsg(
                    bn
                      ? `অভিনন্দন! +${toBnDigits(res.amount)} গোল্ড কয়েন পেয়েছেন!`
                      : `Claimed +${res.amount} GOLD COINS!`
                  );
                }
              }}
            >
              {alreadyClaimed
                ? bn
                  ? 'আজকের পুরস্কার নেওয়া হয়েছে'
                  : 'Claimed Today'
                : bn
                  ? `দৈনিক পুরস্কার নিন (+${toBnDigits(ECONOMY_CONFIG.dailyRewards[nextDay - 1])})`
                  : `Claim +${ECONOMY_CONFIG.dailyRewards[nextDay - 1]} Coins`}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
