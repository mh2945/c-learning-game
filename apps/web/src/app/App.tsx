import { useGame } from '../state/GameProvider.tsx';
import type { Screen } from '../state/store.ts';
import { TopBar } from './TopBar.tsx';
import { useReducedMotion } from './useReducedMotion.ts';

// Placeholder titles until Tasks 5–12 give each screen its own component.
const SCREEN_TITLES: Record<Screen['name'], string> = {
  title: 'C활자공방',
  map: '지도',
  character: '캐릭터',
  review: '오늘의 복습',
  lesson: '레슨',
  quiz: '퀴즈',
  mission: '미션',
  battle: '보스전',
};

function ScreenView({ screen }: { screen: Screen }) {
  // Tasks 5–12 turn this into a switch on screen.name, one arm per screen.
  return <TopBar title={SCREEN_TITLES[screen.name]} />;
}

// A new key remounts the screen, so each screen starts fresh and its title takes focus.
const screenKey = (screen: Screen): string => ('nodeId' in screen ? `${screen.name}:${screen.nodeId}` : screen.name);

export function App() {
  const screen = useGame((s) => s.screen);
  const staleTab = useGame((s) => s.staleTab);
  const saveFailed = useGame((s) => s.saveStatus === 'error' || s.saveStatus === 'unavailable');
  useReducedMotion();

  return (
    <div className="app">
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
    </div>
  );
}
