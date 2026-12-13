import type { RefObject } from 'react';
import { Modal } from '../../app/Modal.tsx';

interface Credit {
  what: string;
  who: string;
  links: readonly { href: string; label: string }[];
}

/** A file in public/licenses. */
const licence = (name: string, label: string) => ({ href: `${import.meta.env.BASE_URL}licenses/${name}`, label });

const CREDITS: readonly Credit[] = [
  {
    what: '이 게임',
    who: '코드는 자유롭게 쓸 수 있습니다. 글과 문제, 이야기, 그림은 출처를 밝히고 같은 조건으로 나누면 상업적이지 않은 일에 쓸 수 있습니다.',
    links: [
      licence('game.txt', '코드 (MIT)'),
      { href: 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.ko', label: '글과 그림 (CC BY-NC-SA 4.0)' },
    ],
  },
  {
    what: '소스와 문의',
    who: '소스를 보고, 틀린 곳을 알리는 곳입니다.',
    links: [{ href: 'https://github.com/mh2945/c-learning-game', label: 'GitHub' }],
  },
  {
    what: 'C 컴파일러',
    who: 'LLVM 프로젝트의 clang을 YoWASP가 브라우저에서 돌도록 만든 것입니다.',
    links: [licence('llvm.txt', 'LLVM (Apache 2.0, LLVM 예외)'), licence('yowasp.txt', 'YoWASP (Apache 2.0, ISC)')],
  },
  {
    what: 'C 표준 라이브러리',
    who: 'printf 같은 함수는 wasi-libc의 것입니다.',
    links: [licence('wasi-libc.txt', 'wasi-libc (MIT 외)')],
  },
  { what: '글꼴', who: 'Lee Minseo의 갈무리입니다.', links: [licence('galmuri.txt', '갈무리 (SIL OFL 1.1)')] },
  {
    what: '픽셀 효과',
    who: '베기, 폭발, 빛 같은 효과의 바탕은 pixelfx입니다.',
    links: [licence('pixelfx.txt', 'pixelfx (MIT)')],
  },
  {
    what: '화면',
    who: 'React, CodeMirror, react-markdown, Zod와 그 짝들입니다.',
    // The build writes this one from what it bundles (vite.config.ts); the dev server has no such file.
    links: import.meta.env.PROD ? [licence('packages.txt', '꾸러미마다의 라이선스 (MIT 외)')] : [],
  },
];

/** On what terms the game may be used, what it is made with, and the licence each part asks to be passed on with it. */
export function CreditsDialog({ onClose, returnFocus }: { onClose: () => void; returnFocus: RefObject<HTMLElement | null> }) {
  return (
    <Modal title="이 게임에 쓴 것들" onClose={onClose} returnFocus={returnFocus}>
      <dl className="credits">
        {CREDITS.map(({ what, who, links }) => (
          <div key={what} className="credits__row">
            <dt>{what}</dt>
            <dd>
              {who}
              {links.map(({ href, label }) => (
                <a key={href} href={href} target="_blank" rel="noreferrer">
                  {label}
                </a>
              ))}
            </dd>
          </div>
        ))}
      </dl>
      <p className="modal__text">
        배우는 차례는 「씹어먹는 C 언어」(modoocode)를 참고했고, 글과 문제, 이야기, 그림은 이 게임을 위해 새로 만들었습니다.
      </p>
      <div className="modal__actions">
        <button type="button" className="btn btn--ink" onClick={onClose}>
          닫기
        </button>
      </div>
    </Modal>
  );
}
