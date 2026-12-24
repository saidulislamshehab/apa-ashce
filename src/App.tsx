import { useGameStore } from './store/useGameStore';
import { MenuBackdrop3D } from './components/MenuBackdrop3D';
import { MainMenu } from './components/MainMenu';
import { MissionSelect } from './components/MissionSelect';
import { GameViewport } from './components/GameViewport';
import { GarageModal } from './components/GarageModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { AchievementsModal } from './components/AchievementsModal';
import { SettingsModal } from './components/SettingsModal';
import { HowToPlayModal } from './components/HowToPlayModal';
import { PauseModal } from './components/PauseModal';
import { ResultModal } from './components/ResultModal';
import { IntroCutscene } from './components/IntroCutscene';

export default function App() {
  const screen = useGameStore((s) => s.screen);
  const inGame = screen === 'playing' || screen === 'paused' || screen === 'result';

  return (
    <div className="app-root">
      {inGame ? <GameViewport /> : screen === 'intro' ? <IntroCutscene /> : <MenuBackdrop3D />}

      {screen === 'menu' && <MainMenu />}
      {screen === 'missions' && <MissionSelect />}
      {screen === 'garage' && <GarageModal />}
      {screen === 'leaderboard' && <LeaderboardModal />}
      {screen === 'achievements' && <AchievementsModal />}
      {screen === 'settings' && <SettingsModal />}
      {screen === 'howToPlay' && <HowToPlayModal />}
      {screen === 'paused' && <PauseModal />}
      {screen === 'result' && <ResultModal />}
    </div>
  );
}
