import { BattleScreen } from '../screens/battle/BattleScreen.tsx';
import { CharacterScreen } from '../screens/character/CharacterScreen.tsx';
import { LessonScreen } from '../screens/lesson/LessonScreen.tsx';
import { WorldMapScreen } from '../screens/map/WorldMapScreen.tsx';
import { MissionScreen } from '../screens/mission/MissionScreen.tsx';
import { EpilogueScreen } from '../screens/prologue/EpilogueScreen.tsx';
import { PrologueScreen } from '../screens/prologue/PrologueScreen.tsx';
import { QuizScreen } from '../screens/quiz/QuizScreen.tsx';
import { ReviewScreen } from '../screens/review/ReviewScreen.tsx';
import { ShelfScreen } from '../screens/shelf/ShelfScreen.tsx';
import { TitleScreen } from '../screens/title/TitleScreen.tsx';
import { useGame } from '../state/GameProvider.tsx';
import type { Screen } from '../state/store.ts';
import { FactionGate } from './FactionGate.tsx';
import { LevelUpOverlay } from './LevelUpOverlay.tsx';
import { ScreenErrorBoundary } from './ScreenErrorBoundary.tsx';
import { StaleTabDialog } from './StaleTabDialog.tsx';
import { useReducedMotion } from './useReducedMotion.ts';

function ScreenView({ screen }: { screen: Screen }) {
  if (screen.name === 'title') return <TitleScreen />;
  if (screen.name === 'map') return <WorldMapScreen />;
  if (screen.name === 'shelf') return <ShelfScreen />;
  if (screen.name === 'lesson') return <LessonScreen nodeId={screen.nodeId} />;
  if (screen.name === 'quiz') return <QuizScreen nodeId={screen.nodeId} />;
  if (screen.name === 'mission') return <MissionScreen nodeId={screen.nodeId} />;
  if (screen.name === 'character') return <CharacterScreen />;
  if (screen.name === 'battle') return <BattleScreen nodeId={screen.nodeId} />;
  if (screen.name === 'prologue') return <PrologueScreen chapterId={screen.chapterId} />;
  if (screen.name === 'epilogue') return <EpilogueScreen chapterId={screen.chapterId} />;
  return <ReviewScreen />;
}

// A new key remounts the screen, so each screen starts fresh and its title takes focus; a screen that
// failed to draw is forgotten on the way to the next.
function screenKey(screen: Screen): string {
  if ('chapterId' in screen) return `${screen.name}:${screen.chapterId}`;
  return 'nodeId' in screen ? `${screen.name}:${screen.nodeId}` : screen.name;
}

export function App() {
  const screen = useGame((s) => s.screen);
  const staleTab = useGame((s) => s.staleTab);
  const saveFailed = useGame((s) => s.saveStatus === 'error' || s.saveStatus === 'unavailable');
  const levelUp = useGame((s) => s.levelUp);
  useReducedMotion();

  return (
    <div className="app">
      {/* The tab always shows the game's name (index.html has it too; React keeps it in <head>). */}
      <title>C언어 비급서</title>
      {saveFailed && (
        <p role="alert" className="app-alert">
          <span aria-hidden="true">■ </span>
          진행도를 저장하지 못했습니다. 세이브를 내보내 백업하십시오.
        </p>
      )}
      <main className="app__screen">
        <ScreenErrorBoundary key={screenKey(screen)}>
          <ScreenView screen={screen} />
        </ScreenErrorBoundary>
      </main>
      {/* Over every screen. After <main>, so a result panel that focuses itself on mount does so first. */}
      {staleTab ? (
        <StaleTabDialog />
      ) : (
        <>
          <FactionGate />
          {levelUp !== null && <LevelUpOverlay level={levelUp} />}
        </>
      )}
    </div>
  );
}
