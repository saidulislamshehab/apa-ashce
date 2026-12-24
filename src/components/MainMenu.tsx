import {
  Play,
  Infinity as InfinityIcon,
  Calendar,
  Trophy,
  Car,
  Award,
  Settings,
  HelpCircle,
  Globe,
  Clapperboard,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { LOCALES } from '../data/locales';
import { VEHICLE_MAP } from '../data/vehicles';

export function MainMenu() {
  const {
    settings,
    setScreen,
    startGame,
    startIntroReplay,
    updateSettings,
    selectedVehicleId,
    completedMissions,
    endlessBestScore,
    unlockedAchievements,
  } = useGameStore();
  const t = LOCALES[settings.language];
  const vehicle = VEHICLE_MAP[selectedVehicleId];
  const completedCount = Object.keys(completedMissions).length;

  return (
    <div
      className="overlay-screen"
      style={{
        background:
          'linear-gradient(180deg, rgba(6,18,13,0.45) 0%, rgba(4,12,9,0.72) 55%, rgba(4,10,7,0.92) 100%)',
        backdropFilter: 'blur(2px)',
      }}
    >
      {/* Top Bar */}
      <div
        style={{
          position: 'absolute',
          top: '1.1rem',
          left: '1.2rem',
          right: '1.2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="badge badge-green">3D Arcade Chase</span>
          <span className="badge badge-red">Missions {completedCount}/10</span>
          <span className="badge badge-gold">Best Endless: {endlessBestScore.toLocaleString()}</span>
        </div>

        <button
          className="btn"
          style={{ padding: '0.48rem 0.9rem', fontSize: '0.84rem' }}
          onClick={() => updateSettings({ language: settings.language === 'en' ? 'bn' : 'en' })}
        >
          <Globe size={16} />
          {settings.language === 'en' ? 'বাংলা' : 'EN'}
        </button>
      </div>

      {/* Hero Title */}
      <div style={{ textAlign: 'center', maxWidth: 720, marginBottom: '1.8rem' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: '0.4rem',
            padding: '0.28rem 0.9rem',
            borderRadius: 999,
            background: 'rgba(225,29,72,0.18)',
            border: '1px solid rgba(225,29,72,0.45)',
            fontSize: '0.82rem',
            fontWeight: 700,
            color: '#fecdd3',
            letterSpacing: '0.08em',
          }}
        >
          DECEMBER RUMOR • SATIRE EDITION
        </div>
        <h1
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(2.8rem, 7vw, 5.2rem)',
            fontWeight: 800,
            lineHeight: 0.95,
            letterSpacing: '-0.02em',
            background: 'linear-gradient(135deg, #ffffff 10%, #fde047 55%, #fb7185 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: 'drop-shadow(0 8px 24px rgba(0,0,0,0.6))',
          }}
        >
          {t.gameTitle}
        </h1>
        <p
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(1.1rem, 2.5vw, 1.55rem)',
            color: '#86efac',
            fontWeight: 700,
            marginTop: '0.25rem',
          }}
        >
          {t.gameSubtitle}
        </p>
        <p style={{ color: 'rgba(226,232,240,0.8)', fontSize: '0.9rem', marginTop: '0.35rem' }}>
          {settings.language === 'en'
            ? `Active Ride: ${vehicle.nameEn} • ${unlockedAchievements.length} Achievements`
            : `বর্তমান গাড়ি: ${vehicle.nameBn} • ${unlockedAchievements.length} অ্যাচিভমেন্ট`}
        </p>
      </div>

      {/* Main Action Grid */}
      <div
        className="glass-panel"
        style={{
          padding: '1.25rem',
          width: '100%',
          maxWidth: 680,
          display: 'grid',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.75rem' }}>
          <button
            className="btn btn-primary pulse-red"
            style={{ padding: '0.95rem 1.2rem', fontSize: '1.08rem', fontWeight: 800 }}
            onClick={() => setScreen('missions')}
          >
            <Play size={20} />
            {t.playCampaign}
          </button>

          <button
            className="btn btn-green"
            style={{ padding: '0.95rem 1.2rem', fontSize: '1.02rem', fontWeight: 700 }}
            onClick={() => startGame('endless')}
          >
            <InfinityIcon size={20} />
            {t.endlessMode}
          </button>

          <button
            className="btn"
            style={{
              padding: '0.95rem 1.2rem',
              background: 'rgba(250,204,21,0.16)',
              borderColor: 'rgba(250,204,21,0.45)',
              color: '#fef08a',
            }}
            onClick={() => startGame('daily')}
          >
            <Calendar size={19} />
            {t.dailyChallenge}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.6rem' }}>
          <button className="btn" onClick={() => setScreen('leaderboard')}>
            <Trophy size={16} />
            {t.leaderboard}
          </button>
          <button className="btn" onClick={() => setScreen('garage')}>
            <Car size={16} />
            {t.garage}
          </button>
          <button className="btn" onClick={() => setScreen('achievements')}>
            <Award size={16} />
            {t.achievements}
          </button>
          <button className="btn" onClick={() => setScreen('settings')}>
            <Settings size={16} />
            {t.settings}
          </button>
          <button className="btn" onClick={() => setScreen('howToPlay')}>
            <HelpCircle size={16} />
            {t.howToPlay}
          </button>
          <button className="btn" onClick={startIntroReplay}>
            <Clapperboard size={16} />
            {t.watchIntro}
          </button>
        </div>
      </div>

      <p
        style={{
          position: 'absolute',
          bottom: '0.85rem',
          fontSize: '0.76rem',
          color: 'rgba(226,232,240,0.58)',
          textAlign: 'center',
          padding: '0 1rem',
        }}
      >
        {t.satireNote}
      </p>
    </div>
  );
}
