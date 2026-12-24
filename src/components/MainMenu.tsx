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
  Globe,
  Volume2,
  VolumeX,
  ChevronsRight,
  Box,
  Image,
  Flag,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { VEHICLE_MAP } from '../data/vehicles';
import { CAMPAIGN_MISSIONS } from '../data/missions';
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
  } = useGameStore();
  const { bn, t } = useLanguage();
  const vehicle = VEHICLE_MAP[selectedVehicleId];
  const done = CAMPAIGN_MISSIONS.filter((m) => completedMissions[m.id]).length;
  const soundLabel = settings.muted ? (bn ? 'সাউন্ড চালু' : 'Unmute') : t.muteAll;
  return (
    <main className="menu">
      <header className="menu-top">
        <div className="profile">
          <span className="flag" />
          <strong>{username || 'DhakaDrifter'}</strong>
        </div>
        <div className="tools">
          <button onClick={() => updateSettings({ language: bn ? 'en' : 'bn' })}>
            <Globe />
            {bn ? 'EN' : 'বাংলা'}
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
          {bn ? 'মিশন' : 'Missions'}
          <b>
            {done}
            <em> / 10</em>
          </b>
        </div>
        <div>
          <Trophy />
          {bn ? 'এন্ডলেস সেরা' : 'Endless best'}
          <b>{endlessBestScore.toLocaleString()}</b>
        </div>
      </aside>
      <button
        className="view-car"
        onClick={toggle}
        aria-pressed={live}
        title={bn ? 'গাড়ি দেখুন' : 'Toggle 3D vehicle view'}
      >
        {live ? <Image /> : <Box />}
        {bn ? vehicle.nameBn : vehicle.nameEn}
        <span>{live ? (bn ? 'ফিরুন' : 'Artwork') : '3D'}</span>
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
        <small>{t.satireNote}</small>
      </footer>
    </main>
  );
}
