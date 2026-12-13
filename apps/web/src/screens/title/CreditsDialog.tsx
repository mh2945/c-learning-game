import type { RefObject } from 'react';
import { Modal } from '../../app/Modal.tsx';

interface Credit {
  what: string;
  who: string;
  /** Files in public/licenses. */
  files: readonly { name: string; label: string }[];
}

const CREDITS: readonly Credit[] = [
  {
    what: 'C 컴파일러',
    who: 'LLVM 프로젝트의 clang을 YoWASP가 브라우저에서 돌도록 만든 것입니다.',
    files: [
      { name: 'llvm.txt', label: 'LLVM (Apache 2.0, LLVM 예외)' },
      { name: 'yowasp.txt', label: 'YoWASP (Apache 2.0, ISC)' },
    ],
  },
  {
    what: 'C 표준 라이브러리',
    who: 'printf 같은 함수는 wasi-libc의 것입니다.',
    files: [{ name: 'wasi-libc.txt', label: 'wasi-libc (MIT 외)' }],
  },
  { what: '글꼴', who: 'Lee Minseo의 갈무리입니다.', files: [{ name: 'galmuri.txt', label: '갈무리 (SIL OFL 1.1)' }] },
  {
    what: '픽셀 효과',
    who: '베기, 폭발, 빛 같은 효과의 바탕은 pixelfx입니다.',
    files: [{ name: 'pixelfx.txt', label: 'pixelfx (MIT)' }],
  },
  {
    what: '화면',
    who: 'React, CodeMirror, react-markdown, Zod와 그 짝들입니다.',
    // The build writes this one from what it bundles (vite.config.ts); the dev server has no such file.
    files: import.meta.env.PROD ? [{ name: 'packages.txt', label: '꾸러미마다의 라이선스 (MIT 외)' }] : [],
  },
];

/** What the game is made with, and the licence each part asks to be passed on with it. */
export function CreditsDialog({ onClose, returnFocus }: { onClose: () => void; returnFocus: RefObject<HTMLElement | null> }) {
  return (
    <Modal title="이 게임에 쓴 것들" onClose={onClose} returnFocus={returnFocus}>
      <dl className="credits">
        {CREDITS.map(({ what, who, files }) => (
          <div key={what} className="credits__row">
            <dt>{what}</dt>
            <dd>
              {who}
              {files.map(({ name, label }) => (
                <a key={name} href={`${import.meta.env.BASE_URL}licenses/${name}`} target="_blank" rel="noreferrer">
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
