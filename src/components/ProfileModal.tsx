import { User, Trophy, Flame, CarFront, Sparkles, Clock } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { toBnDigits } from '../data/locales';
import { Panel, useLanguage } from './UI';

export function ProfileModal() {
  const {
    username,
    coinBalance,
    totalCoinsEarned,
    totalCoinsSpent,
    completedMissions,
    totalVictories,
    bestMissionTime,
    unlockedVehicles,
    purchasedCosmetics,
    dailyRewardStreak,
    coinTransactions,
  } = useGameStore();
  const { bn } = useLanguage();
  const missionsCompleted = Object.keys(completedMissions).length;

  return (
    <Panel
      title={bn ? 'খেলোয়াড় প্রোফাইল' : 'Player Profile'}
      action={
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#ffe285' }}>
          <span className="coin-icon" aria-hidden="true">৳</span>
          <b>{bn ? toBnDigits(coinBalance.toLocaleString()) : coinBalance.toLocaleString()}</b>
        </span>
      }
    >
      <div className="cards" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
        <section>
          <h3>
            <User /> {username || 'DhakaDrifter'}
          </h3>
          <div className="pair">
            <span>{bn ? 'আমার কয়েন' : 'Current Balance'}</span>
            <b style={{ color: '#ffd452' }}>{bn ? toBnDigits(coinBalance.toLocaleString()) : coinBalance.toLocaleString()}</b>
          </div>
          <div className="pair">
            <span>{bn ? 'মোট আয়' : 'Total Earned'}</span>
            <b style={{ color: '#34d399' }}>+{bn ? toBnDigits(totalCoinsEarned.toLocaleString()) : totalCoinsEarned.toLocaleString()}</b>
          </div>
          <div className="pair">
            <span>{bn ? 'মোট খরচ' : 'Total Spent'}</span>
            <b>{bn ? toBnDigits(totalCoinsSpent.toLocaleString()) : totalCoinsSpent.toLocaleString()}</b>
          </div>
        </section>

        <section>
          <h3>
            <Trophy /> {bn ? 'পরিসংখ্যান' : 'Stats'}
          </h3>
          <div className="pair">
            <span>{bn ? 'সম্পন্ন মিশন' : 'Missions Completed'}</span>
            <b>{bn ? toBnDigits(missionsCompleted) : missionsCompleted}</b>
          </div>
          <div className="pair">
            <span>{bn ? 'মোট জয়' : 'Total Victories'}</span>
            <b>{bn ? toBnDigits(totalVictories) : totalVictories}</b>
          </div>
          <div className="pair">
            <span><Clock size={14} /> {bn ? 'সেরা সময়' : 'Best Time'}</span>
            <b>{bestMissionTime !== null ? `${bestMissionTime.toFixed(1)}s` : '—'}</b>
          </div>
        </section>

        <section>
          <h3>
            <Flame /> {bn ? 'সংগ্রহ ও ধারা' : 'Collection'}
          </h3>
          <div className="pair">
            <span><CarFront size={14} /> {bn ? 'আনলকড গাড়ি' : 'Vehicles'}</span>
            <b>{bn ? toBnDigits(unlockedVehicles.length) : unlockedVehicles.length}</b>
          </div>
          <div className="pair">
            <span><Sparkles size={14} /> {bn ? 'কসমেটিকস' : 'Cosmetics'}</span>
            <b>{bn ? toBnDigits(purchasedCosmetics.length) : purchasedCosmetics.length}</b>
          </div>
          <div className="pair">
            <span>{bn ? 'দৈনিক ধারা' : 'Daily Streak'}</span>
            <b>{bn ? `${toBnDigits(dailyRewardStreak)} দিন` : `${dailyRewardStreak}d`}</b>
          </div>
        </section>
      </div>

      <h3 style={{ margin: '18px 0 10px', color: 'var(--gold)' }}>
        {bn ? 'সাম্প্রতিক কয়েন লেনদেন' : 'Recent Coin Transactions'}
      </h3>
      {coinTransactions.length === 0 ? (
        <p>{bn ? 'এখনও কোনো লেনদেন নেই।' : 'No transactions yet.'}</p>
      ) : (
        <div className="coin-breakdown" style={{ background: 'var(--glass-bg)', borderColor: 'var(--line)' }}>
          {coinTransactions.slice(0, 12).map((tx) => (
            <div className="pair" key={tx.transactionId}>
              <span>{tx.description}</span>
              <b style={{ color: tx.amount >= 0 ? '#34d399' : '#f87171' }}>
                {tx.amount >= 0 ? '+' : ''}
                {bn ? toBnDigits(tx.amount) : tx.amount}
              </b>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}
