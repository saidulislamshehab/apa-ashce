import {
  Film,
  Play,
  Infinity as Endless,
  CalendarDays,
  Trophy,
  CarFront,
  Award,
  Settings,
  CircleHelp,
  Volume2,
  VolumeX,
  ChevronsRight,
  Box,
  Image,
  Flag,
  Gift,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { VEHICLE_MAP } from '../data/vehicles';
import { CAMPAIGN_MISSIONS } from '../data/missions';
import { toBnDigits } from '../data/locales';
import { useLanguage } from './UI';

export function MainMenu({ live, toggle }: { live: boolean; toggle: () => void }) {
  const {
    settings,
    updateSettings,
    setScreen,
    startGame,
    username,
    selectedVehicleId,
    completedMissions,
    endlessBestScore,
    startIntroReplay,
    coinBalance,
    setDailyModalOpen,
    canClaimDailyReward,
  } = useGameStore();
  const dailyReady = canClaimDailyReward();
  const { bn, t } = useLanguage();
  const vehicle = VEHICLE_MAP[selectedVehicleId];
  const done = CAMPAIGN_MISSIONS.filter((m) => completedMissions[m.id]).length;
  const soundLabel = settings.muted ? (bn ? 'সাউন্ড চালু' : 'Unmute') : t.muteAll;
  return (
    <main className="menu">
      <header className="menu-top">
        <button
          className="profile"
          style={{ background: 'none', border: 'none', padding: 0 }}
          title={bn ? 'খেলোয়াড় প্রোফাইল' : 'Player Profile'}
          onClick={() => setScreen('profile')}
        >
          <span className="flag" />
          <strong>{username || 'ঢাকা ড্রিফটার'}</strong>
        </button>
        <div className="tools">
          <button
            className="coin-badge"
            title={bn ? 'আমার কয়েন' : 'My Gold Coins'}
            onClick={() => setScreen('garage')}
          >
            <span className="coin-icon" aria-hidden="true">৳</span>
            {bn ? toBnDigits(coinBalance.toLocaleString()) : coinBalance.toLocaleString()}
          </button>
          <button
            style={{ position: 'relative' }}
            aria-label={bn ? 'দৈনিক পুরস্কার' : 'Daily Reward'}
            title={bn ? 'দৈনিক পুরস্কার' : 'Daily Reward'}
            onClick={() => setDailyModalOpen(true)}
          >
            <Gift />
            {dailyReady && <span className="daily-dot" aria-hidden="true" />}
          </button>
          <button
            aria-label={soundLabel}
            title={soundLabel}
            onClick={() => updateSettings({ muted: !settings.muted })}
          >
            {settings.muted ? <VolumeX /> : <Volume2 />}
          </button>
          <button aria-label={t.settings} title={t.settings} onClick={() => setScreen('settings')}>
            <Settings />
          </button>
        </div>
      </header>
      <div className="hero">
        <h1 aria-label={t.gameTitle}>
          <span>
            {bn ? 'আপা' : 'APA'}
            <i />
          </span>
          <span>{bn ? 'আসছে?' : 'ASHCE?'}</span>
        </h1>
        <div className="subtitle">{t.gameSubtitle}</div>
        <nav className="modes">
          <button className="play" onClick={() => setScreen('missions')}>
            <Play fill="currentColor" />
            {t.playCampaign}
            <ChevronsRight />
          </button>
          <button onClick={() => startGame('endless')}>
            <Endless />
            {t.endlessMode}
          </button>
          <button onClick={() => startGame('daily')}>
            <CalendarDays />
            {t.dailyChallenge}
          </button>
        </nav>
      </div>
      <aside className="menu-stats">
        <div>
          <Flag />
          মিশন
          <b>
            {toBnDigits(done)}
            <em> / ১০</em>
          </b>
        </div>
        <div>
          <Trophy />
          অন্তহীন সেরা
          <b>{toBnDigits(endlessBestScore.toLocaleString())}</b>
        </div>
      </aside>
      <button
        className="view-car"
        onClick={toggle}
        aria-pressed={live}
        title="গাড়ি দেখুন"
      >
        {live ? <Image /> : <Box />}
        {vehicle.nameBn}
        <span>{live ? 'ছবি' : '৩ডি'}</span>
      </button>
      <footer>
        <nav>
          <button onClick={() => setScreen('garage')}>
            <CarFront />
            {t.garage}
          </button>
          <button onClick={() => setScreen('leaderboard')}>
            <Trophy />
            {t.leaderboard}
          </button>
          <button onClick={() => setScreen('achievements')}>
            <Award />
            {t.achievements}
          </button>
          <button onClick={() => setScreen('howToPlay')}>
            <CircleHelp />
            {t.howToPlay}
          </button>
          <button onClick={startIntroReplay}>
            <Film />
            {t.watchIntro}
          </button>
        </nav>
        <small>
          <span style={{ display: 'block', color: 'rgba(255, 224, 128, 0.9)', fontWeight: 700, letterSpacing: '0.02em' }}>
            © ২০২৬ আপা আসছে?
          </span>
          {t.satireNote}
        </small>
      </footer>
    </main>
  );
}
