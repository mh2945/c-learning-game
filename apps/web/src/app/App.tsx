import { BattleScreen } from '../screens/battle/BattleScreen.tsx';
import { CharacterScreen } from '../screens/character/CharacterScreen.tsx';
import { LessonScreen } from '../screens/lesson/LessonScreen.tsx';
import { WorldMapScreen } from '../screens/map/WorldMapScreen.tsx';
import { MissionScreen } from '../screens/mission/MissionScreen.tsx';
import { QuizScreen } from '../screens/quiz/QuizScreen.tsx';
import { TitleScreen } from '../screens/title/TitleScreen.tsx';
import { useGame } from '../state/GameProvider.tsx';
import type { Screen } from '../state/store.ts';
import { LevelUpOverlay } from './LevelUpOverlay.tsx';
import { TopBar } from './TopBar.tsx';
import { useReducedMotion } from './useReducedMotion.ts';

// Placeholder titles until Tasks 7–12 give each screen its own component.
const SCREEN_TITLES: Record<
  Exclude<Screen['name'], 'title' | 'map' | 'lesson' | 'quiz' | 'mission' | 'character' | 'battle'>,
  string
> = {
  review: '오늘의 복습',
};

function ScreenView({ screen }: { screen: Screen }) {
  // Tasks 7–12 add one arm per screen.
  if (screen.name === 'title') return <TitleScreen />;
  if (screen.name === 'map') return <WorldMapScreen />;
  if (screen.name === 'lesson') return <LessonScreen nodeId={screen.nodeId} />;
  if (screen.name === 'quiz') return <QuizScreen nodeId={screen.nodeId} />;
  if (screen.name === 'mission') return <MissionScreen nodeId={screen.nodeId} />;
  if (screen.name === 'character') return <CharacterScreen />;
  if (screen.name === 'battle') return <BattleScreen nodeId={screen.nodeId} />;
  return <TopBar title={SCREEN_TITLES[screen.name]} />;
}

// A new key remounts the screen, so each screen starts fresh and its title takes focus.
const screenKey = (screen: Screen): string => ('nodeId' in screen ? `${screen.name}:${screen.nodeId}` : screen.name);

export function App() {
  const screen = useGame((s) => s.screen);
  const staleTab = useGame((s) => s.staleTab);
  const saveFailed = useGame((s) => s.saveStatus === 'error' || s.saveStatus === 'unavailable');
  const levelUp = useGame((s) => s.levelUp);
  useReducedMotion();

  return (
    <div className="app">
      {/* The tab always shows the game's name (index.html has it too; React keeps it in <head>). */}
      <title>C활자공방</title>
      {staleTab && (
        <p role="alert" className="app-alert">
          <span aria-hidden="true">■ </span>
          다른 탭에서 진행도가 바뀌었습니다. 이 탭을 새로 고치십시오.
        </p>
      )}
      {saveFailed && (
        <p role="alert" className="app-alert">
          <span aria-hidden="true">■ </span>
          진행도를 저장하지 못했습니다. 세이브를 내보내 백업하십시오.
        </p>
      )}
      <main className="app__screen">
        <ScreenView key={screenKey(screen)} screen={screen} />
      </main>
      {/* Over every screen. After <main>, so a result panel that focuses itself on mount does so first. */}
      {levelUp !== null && <LevelUpOverlay level={levelUp} />}
    </div>
  );
}
