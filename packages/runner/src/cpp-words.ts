// What the C++ runtime (cpp-runtime.ts) reports, in words. The texts come from the program, which can also call the
// imports itself with anything, so nothing here trusts them beyond printing them, cut.

import { LIBRARY_IMPORT, STOP, THROWN_IMPORT, TRACED_THROWS, UNCAUGHT_EXPORT } from './cpp-runtime.ts';
import { placeOf, placeText } from './lines.ts';
import { withLongTrace } from './memory.ts';

/** Stops the program where the runtime gave up. */
export class LibraryStop extends Error {
  /** Where its text is in the program's memory. */
  readonly at: number;
  constructor(at: number) {
    super('the C++ library stopped the program');
    this.name = 'LibraryStop';
    this.at = at;
  }
}

const TEXT_MAX_BYTES = 1024;

/** The text that begins at `at` in the program's memory. */
function textAt(memory: ArrayBufferLike | undefined, at: number): string {
  if (memory === undefined || at >= memory.byteLength) return '';
  const bytes = new Uint8Array(memory, at, Math.min(TEXT_MAX_BYTES, memory.byteLength - at));
  const end = bytes.indexOf(0);
  // Copied: a decoder does not take a view of shared memory.
  return new TextDecoder().decode(bytes.slice(0, end === -1 ? bytes.length : end));
}

const SHOWN_MAX = 200;
const cut = (text: string): string => (text.length > SHOWN_MAX ? `${text.slice(0, SHOWN_MAX)}…` : text);

const INDEX = '쓸 수 있는 인덱스는 0부터 size() - 1까지입니다.';

/** What libc++ says, and what that means for the one who wrote the program. */
const RULES: readonly (readonly [RegExp, string])[] = [
  [/^vector\[\] index out of bounds/, `벡터의 범위를 벗어난 인덱스를 썼습니다. ${INDEX}`],
  [/^string index out of bounds/, `문자열의 범위를 벗어난 인덱스를 썼습니다. ${INDEX}`],
  [/index out of (bounds|range)|out-of-bounds access/, `컨테이너의 범위를 벗어난 인덱스를 썼습니다. ${INDEX}`],
  [/\bempty\b/, '빈 벡터나 문자열의 값을 꺼내려 했습니다. empty()로 비었는지 먼저 확인하십시오.'],
  [
    /strict[- ]weak/i,
    '정렬에 준 비교 함수가 앞뒤가 맞지 않는 답을 했습니다. 두 값이 같을 때는 false여야 하므로, <= 대신 <로 비교하십시오.',
  ],
  [/disengaged/, '값이 없는 optional에서 값을 꺼내려 했습니다. has_value()로 먼저 확인하십시오.'],
  [/iterator/, '쓸 수 없는 반복자를 넘겼습니다. end()이거나, 다른 컨테이너의 것이거나, 이미 지운 자리가 아닌지 확인하십시오.'],
];

/** Why the program stopped itself, from what the runtime said. */
export function describeLibrary(err: LibraryStop, memory: ArrayBufferLike | undefined, file: Uint8Array | undefined): string {
  const said = textAt(memory, err.at).trim();
  if (said === STOP.leaving) {
    return '나갈 수 없는 예외: noexcept로 선언한 함수나 소멸자 밖으로 예외가 나가려 했습니다. 그 안에서 catch로 받으십시오.';
  }
  const line = placeText(placeOf(err.stack, file));
  if (said === STOP.nothingToRethrow) {
    return `던질 예외 없음: ${line}처리하고 있는 예외가 없는데 throw;로 다시 던지려 했습니다. throw;는 catch 안에서만 쓰십시오.`;
  }
  if (said === STOP.terminate) return `비정상 종료: ${line}std::terminate가 호출되었습니다.`;
  // "/usr/include/c++/v1/__vector/vector.h:412: libc++ Hardening assertion __n < size() failed: vector[] index out of bounds"
  const message = / failed: (.*)$/s.exec(said)?.[1] ?? said;
  const meaning = RULES.find(([pattern]) => pattern.test(message))?.[1];
  return `라이브러리 오류: ${line}${meaning ?? `표준 라이브러리를 규칙에 맞지 않게 썼습니다. 라이브러리가 남긴 말은 "${cut(message)}"입니다.`}`;
}

const BUILT_IN: Readonly<Record<string, string>> = {
  ...{ b: 'bool', c: 'char', a: 'signed char', h: 'unsigned char', s: 'short', t: 'unsigned short', i: 'int', j: 'unsigned int' },
  ...{ l: 'long', m: 'unsigned long', x: 'long long', y: 'unsigned long long', f: 'float', d: 'double', e: 'long double' },
};
const STRING_TYPE = /^NSt3__212basic_stringIcNS_11char_traitsIcEENS_9allocatorIcEEEE/;

/** A type as it is written in C++, from the name the compiler gives it; undefined for what is rarely thrown. */
export function typeName(mangled: string): string | undefined {
  if (STRING_TYPE.test(mangled)) return 'std::string';
  if (mangled.startsWith('P')) {
    const to = typeName(mangled.slice(1));
    return to === undefined ? undefined : `${to}*`;
  }
  if (mangled.startsWith('K')) {
    const what = typeName(mangled.slice(1));
    return what === undefined ? undefined : `const ${what}`;
  }
  const builtIn = Object.hasOwn(BUILT_IN, mangled) ? BUILT_IN[mangled] : undefined;
  if (builtIn !== undefined) return builtIn;
  const nested = mangled.startsWith('N');
  let rest = nested ? mangled.slice(1) : mangled;
  const parts: string[] = [];
  if (rest.startsWith('St')) {
    parts.push('std');
    rest = rest.slice(2);
  }
  for (let length = /^\d+/.exec(rest)?.[0]; length !== undefined; length = /^\d+/.exec(rest)?.[0]) {
    const name = rest.slice(length.length, length.length + Number(length));
    rest = rest.slice(length.length + Number(length));
    // The library's own inner namespace, and one without a name, are not written.
    if (!name.startsWith('__') && !name.startsWith('_GLOBAL__')) parts.push(name);
  }
  if (parts.length === 0 || (parts.length === 1 && parts[0] === 'std')) return undefined;
  if (rest.startsWith('I')) return `${parts.join('::')}<…>`;
  return rest === (nested ? 'E' : '') ? parts.join('::') : undefined;
}

/** What one run threw, so that an exception nobody catches has its line. */
export interface ThrowWatch {
  imports: Readonly<Record<string, (...args: unknown[]) => void>>;
  /** Why the program stopped, once an exception has left main. */
  describe(instance: WebAssembly.Instance | undefined, memory: ArrayBufferLike | undefined, file: Uint8Array | undefined): string;
}

export function watchThrows(): ThrowWatch {
  const traces = new Map<number, Error>();
  const whole = (n: unknown): number => Math.trunc(Number(n)) >>> 0;
  return {
    imports: {
      [THROWN_IMPORT]: (number) => {
        const key = whole(number);
        if (key < TRACED_THROWS) traces.set(key, withLongTrace(() => new Error()));
      },
      [LIBRARY_IMPORT]: (at) => {
        throw withLongTrace(() => new LibraryStop(whole(at)));
      },
    },
    describe: (instance, memory, file) => {
      let said: string[] = [];
      try {
        const uncaught = instance?.exports[UNCAUGHT_EXPORT];
        if (typeof uncaught === 'function') said = textAt(memory, whole((uncaught as () => unknown)())).split('\n');
      } catch {
        // what() is the program's own and may fail as well.
      }
      const [number = '', type = '', ...what] = said;
      const line = number === '' ? '' : placeText(placeOf(traces.get(Number(number))?.stack, file));
      const name = typeName(type);
      const text = cut(what.join('\n'));
      const kind = name === undefined ? '' : ` 예외의 형은 ${name}${text === '' ? '입니다.' : `이고, 담긴 글은 "${text}"입니다.`}`;
      return `잡지 않은 예외: ${line}던진 예외를 아무도 잡지 않았습니다.${kind} 던지는 곳을 try로 감싸고 catch로 받으십시오.`;
    },
  };
}
