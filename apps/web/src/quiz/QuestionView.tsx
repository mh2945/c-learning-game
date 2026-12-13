import { filesOf, gradeAnswer, isSeveralFiles, lineName, type QuizAnswer, type QuizItem, type QuizTemplate, type QuizVariant } from '@clg/core';
import {
  Fragment,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { ReasonButton } from '../app/ReasonButton.tsx';
import { ProgramText } from '../editor/ProgramText.tsx';
import { InlineCode } from '../markdown/InlineCode.tsx';
import { MarkdownView } from '../markdown/MarkdownView.tsx';
import { displayOptions, showWhitespace, variantOf, type DisplayOption } from './variant.ts';
import './question.css';

const RIGHT = '정답입니다.';
const WRONG = '오답입니다. 복습에 넣었습니다.';
const TAB_NOTICE = 'Esc 다음 Tab을 누르면 입력란을 빠져나갑니다.';
const PREVIEW_CAPTION = '보이지 않는 글자 표시: 공백 ·, 탭 →, 줄바꿈 ↵';
const PICK_LINE_FIRST = '틀린 줄을 먼저 고르십시오.';
const WRITE_OUTPUT_FIRST = '출력을 먼저 적으십시오.';

/** Where a number key is typing, not choosing: text entry, and any open dialog. */
const TYPING_TARGET = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [aria-modal="true"]';
const MODIFIER_KEYS: ReadonlySet<string> = new Set(['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock']);

/** Multi-line text with its invisible characters drawn, each line end marked and kept as a line break. */
function visibleLines(text: string): string {
  return text.split('\n').map(showWhitespace).join('↵\n');
}

function CodePlate({ children }: { children: ReactNode }) {
  return (
    <div className="plate question__plate">
      <pre className="question__code">
        <code>{children}</code>
      </pre>
    </div>
  );
}

/** Fill-blank code with each `____` drawn as a bright paper cell, holding the chosen option once answered. */
function BlankCode({ code, filled }: { code: string; filled: string | null }) {
  return (
    <CodePlate>
      <ProgramText
        code={code}
        draw={(text) =>
          text.split('____').map((part, i) => (
            <Fragment key={i}>
              {i > 0 && (
                <span className="question__blank">{filled ?? <span className="visually-hidden">빈칸</span>}</span>
              )}
              {part}
            </Fragment>
          ))
        }
      />
    </CodePlate>
  );
}

interface ChoiceProps {
  options: DisplayOption[];
  /** The variant's answer, as an original index. */
  answer: number;
  /** The screen position chosen, once answered. */
  chosen: number | null;
  /** Fill-blank options are code, set in the code face. */
  asCode: boolean;
  onChoose(position: number): void;
}

/**
 * The option a number key chooses, as a screen position, or null when the key is not choosing: not a
 * digit 1–6, past the last option, typed into a field or a dialog, composing Hangul, or pressed with
 * Ctrl, Alt or Meta (Shift is allowed: some keyboard layouts need it for digits).
 */
function digitChoice(event: KeyboardEvent, optionCount: number): number | null {
  if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return null;
  if (!/^[1-6]$/.test(event.key)) return null;
  if (event.target instanceof Element && event.target.closest(TYPING_TARGET) !== null) return null;
  const position = Number(event.key) - 1;
  return position < optionCount ? position : null;
}

/**
 * The option buttons, two to a row, numbered 1–6 (the question's number keys choose them too). Once
 * answered the options lock, and the right one and a wrong choice say so in words.
 */
function ChoiceOptions({ options, answer, chosen, asCode, onChoose }: ChoiceProps) {
  const locked = chosen !== null;

  return (
    <div className={asCode ? 'question__options question__options--code' : 'question__options'}>
      {options.map((option, position) => {
        const right = locked && option.originalIndex === answer;
        const wrongChoice = locked && position === chosen && !right;
        return (
          <button
            key={option.originalIndex}
            type="button"
            className="btn question__option"
            data-original-index={option.originalIndex}
            data-mark={right ? 'right' : wrongChoice ? 'chosen' : undefined}
            aria-keyshortcuts={String(position + 1)}
            disabled={locked}
            onClick={() => onChoose(position)}
          >
            <span className="question__key" aria-hidden="true">
              {position + 1}
            </span>
            <span className="question__label">{asCode ? option.label : <InlineCode text={option.label} />}</span>
            {right && <span className="question__tag">정답</span>}
            {wrongChoice && <span className="question__tag">고른 답</span>}
          </button>
        );
      })}
    </div>
  );
}

/**
 * The output field. Tab types a tab at the caret (outputs can hold tabs, and grading keeps those inside
 * a line); Escape lets the next Tab leave the field instead. Neither key acts while an IME composes.
 * 답하기 waits, focusable and saying why, until something is written.
 */
function OutputAnswer({ locked, onAnswer }: { locked: boolean; onAnswer(text: string): void }) {
  const [text, setText] = useState('');
  const tabLeaves = useRef(false);
  const fieldId = useId();
  const noticeId = useId();
  const captionId = useId();
  const reasonId = useId();
  // Nothing written yet: no chapter's output is empty, so a press now could only be a slip. A space
  // or a line end is something written, and is graded.
  const empty = text === '';

  const onKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape') {
      tabLeaves.current = true;
      return;
    }
    if (event.key !== 'Tab') {
      if (!MODIFIER_KEYS.has(event.key)) tabLeaves.current = false;
      return;
    }
    const leave = tabLeaves.current || locked || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey;
    tabLeaves.current = false;
    if (leave) return;
    event.preventDefault();
    const field = event.currentTarget;
    field.setRangeText('\t', field.selectionStart, field.selectionEnd, 'end');
    setText(field.value);
  };

  return (
    <div className="question__output">
      <p id={noticeId} className="question__notice">
        {TAB_NOTICE}
      </p>
      <label htmlFor={fieldId} className="question__field-label">
        출력
      </label>
      <textarea
        id={fieldId}
        className="question__field"
        rows={3}
        value={text}
        readOnly={locked}
        aria-describedby={noticeId}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        onChange={(event) => setText(event.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => {
          tabLeaves.current = false;
        }}
      />
      <figure className="question__preview" aria-labelledby={captionId}>
        <figcaption id={captionId} className="question__caption">
          {PREVIEW_CAPTION}
        </figcaption>
        <pre className="question__preview-text">{visibleLines(text)}</pre>
      </figure>
      <div className="question__actions">
        <ReasonButton
          label="답하기"
          className="btn btn--seal"
          reasons={empty ? [reasonId] : []}
          disabled={locked}
          onClick={() => onAnswer(text)}
        />
        {empty && !locked && (
          <p id={reasonId} className="question__reason">
            {WRITE_OUTPUT_FIRST}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * The code as one toggle button per line, named `${n}행` (with its file, when there are several) and described by
 * the line's code. Lines are told apart by where they stand in the whole text, as `bugLine` is. The chosen
 * line gets a proofreading mark; "이 줄이 틀렸습니다" answers with it. Once answered, the buggy line says so.
 */
interface LinePickerProps {
  code: string;
  bugLine: number;
  locked: boolean;
  onAnswer(line: number): void;
}

function LinePicker({ code, bugLine, locked, onAnswer }: LinePickerProps) {
  const [chosen, setChosen] = useState<number | null>(null);
  const lineId = useId();
  const reasonId = useId();
  const text = code.replace(/\n+$/, '');
  const several = isSeveralFiles(text);
  const inert = chosen === null;

  return (
    <div className="question__bug">
      <div className="plate question__plate">
        <div className="question__lines">
          {filesOf(text).map((file) => (
            <Fragment key={file.name}>
              {several && <p className="file-name question__file">{file.name}</p>}
              {file.text !== '' &&
                file.text
                  .replace(/\n$/, '')
                  .split('\n')
                  .map((line, i) => {
                    const n = file.firstLine + i;
                    return (
                      <button
                        key={n}
                        type="button"
                        className="question__line"
                        aria-label={lineName(text, n)}
                        aria-describedby={`${lineId}-${n}`}
                        aria-pressed={chosen === n}
                        data-bug={locked && n === bugLine ? 'true' : undefined}
                        disabled={locked}
                        onClick={() => setChosen((current) => (current === n ? null : n))}
                      >
                        <span className="question__ln" aria-hidden="true">
                          {i + 1}
                        </span>
                        <code id={`${lineId}-${n}`} className="question__line-code">
                          {line}
                        </code>
                        {locked && n === bugLine && (
                          <span className="question__line-tag" aria-hidden="true">
                            틀린 줄
                          </span>
                        )}
                      </button>
                    );
                  })}
            </Fragment>
          ))}
        </div>
      </div>
      <div className="question__actions">
        {/* aria-disabled while no line is chosen: the button keeps focus and says why beside it. */}
        <ReasonButton
          label="이 줄이 틀렸습니다"
          className="btn btn--seal"
          reasons={inert ? [reasonId] : []}
          disabled={locked}
          onClick={() => {
            if (chosen !== null) onAnswer(chosen);
          }}
        />
        {inert && !locked && (
          <p id={reasonId} className="question__reason">
            {PICK_LINE_FIRST}
          </p>
        )}
      </div>
    </div>
  );
}

/** The right answer, shown after a wrong one. Outputs show their spaces, tabs and line ends. */
function RightAnswer({ variant }: { variant: QuizVariant }) {
  const captionId = useId();
  switch (variant.type) {
    case 'mcq':
      return (
        <p className="question__answer">
          {'정답: '}
          <InlineCode text={variant.options[variant.answer] ?? ''} />
        </p>
      );
    case 'fill-blank':
      return <p className="question__answer">{`정답: ${variant.options[variant.answer] ?? ''}`}</p>;
    case 'find-bug':
      return <p className="question__answer">{`정답: ${lineName(variant.code, variant.bugLine)}`}</p>;
    case 'predict-output':
      return (
        <figure className="question__expected" aria-labelledby={captionId}>
          <figcaption id={captionId} className="question__answer">
            정답 출력
          </figcaption>
          <pre className="question__preview-text">{visibleLines(variant.expected)}</pre>
        </figure>
      );
  }
}

export interface QuestionViewProps {
  template: QuizTemplate;
  item: QuizItem;
  /** Called once, the moment the question is answered (before "다음"). */
  onAnswered(result: { correct: boolean }): void;
  onNext(): void;
  /** The label of the button that goes on after the answer. */
  nextLabel?: string;
  /** Shown above the prompt (tags such as a concept name). */
  meta?: ReactNode;
  /** The verdict for a wrong answer; the default says it went into the review. */
  wrongText?: string;
  /**
   * Whether the verdict line is a polite live region (the default). Off where the screen announces the
   * outcome itself (the battle log), so a screen reader hears it once; the verdict still shows.
   */
  announceVerdict?: boolean;
}

/**
 * One quiz question of any of the four types. Answering grades it with core `gradeAnswer`, calls
 * `onAnswered` once, locks the answer, shows the verdict on a line that is always there (a polite live
 * region unless `announceVerdict` is off), and opens the dashed explanation box with the button that
 * goes on (which takes focus). When it appears while nothing has focus (the previous question's button
 * was just removed), the question takes focus. The number keys choose an option while focus is inside
 * the question. Give each question its own `key`: the answer state belongs to one item.
 */
export function QuestionView({
  template,
  item,
  onAnswered,
  onNext,
  nextLabel = '다음',
  meta,
  wrongText = WRONG,
  announceVerdict = true,
}: QuestionViewProps) {
  const variant = variantOf(template, item);
  const [answered, setAnswered] = useState<{ answer: QuizAnswer; correct: boolean } | null>(null);
  // State lags a render behind; the ref stops a second answer that arrives before the re-render.
  const answeredOnce = useRef(false);
  const rootRef = useRef<HTMLElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const promptId = useId();

  const submit = (answer: QuizAnswer): void => {
    if (answeredOnce.current) return;
    answeredOnce.current = true;
    const correct = gradeAnswer(variant, item, answer);
    setAnswered({ answer, correct });
    onAnswered({ correct });
  };

  useEffect(() => {
    const active = document.activeElement;
    if (active === null || active === document.body) rootRef.current?.focus();
  }, []);

  useEffect(() => {
    if (answered !== null) nextRef.current?.focus();
  }, [answered]);

  const locked = answered !== null;
  const chosen = answered?.answer.kind === 'choice' ? answered.answer.index : null;
  const options = displayOptions(variant, item);
  const choose = (position: number): void => submit({ kind: 'choice', index: position });
  const choosesByKey = !locked && (variant.type === 'mcq' || variant.type === 'fill-blank');

  // The number keys choose only while focus is inside the question (WCAG 2.1.4): an answer is final.
  const onKeyDown = (event: ReactKeyboardEvent<HTMLElement>): void => {
    if (!choosesByKey) return;
    const position = digitChoice(event.nativeEvent, options.length);
    if (position === null) return;
    event.preventDefault();
    choose(position);
  };

  return (
    <section
      ref={rootRef}
      tabIndex={-1}
      className="question"
      aria-labelledby={promptId}
      data-template-id={template.id}
      data-variant-index={template.variants.indexOf(variant)}
      onKeyDown={onKeyDown}
    >
      {meta !== undefined && <div className="question__meta">{meta}</div>}
      <div id={promptId} className="question__prompt">
        <MarkdownView source={variant.prompt} />
      </div>

      {variant.type === 'mcq' && variant.code !== undefined && <CodePlate><ProgramText code={variant.code} /></CodePlate>}
      {variant.type === 'predict-output' && <CodePlate><ProgramText code={variant.code} /></CodePlate>}
      {variant.type === 'fill-blank' && (
        <BlankCode code={variant.code} filled={chosen === null ? null : (options[chosen]?.label ?? null)} />
      )}

      {(variant.type === 'mcq' || variant.type === 'fill-blank') && (
        <ChoiceOptions
          options={options}
          answer={variant.answer}
          chosen={chosen}
          asCode={variant.type === 'fill-blank'}
          onChoose={choose}
        />
      )}
      {variant.type === 'predict-output' && (
        <OutputAnswer locked={locked} onAnswer={(text) => submit({ kind: 'text', text })} />
      )}
      {variant.type === 'find-bug' && (
        <LinePicker
          code={variant.code}
          bugLine={variant.bugLine}
          locked={locked}
          onAnswer={(line) => submit({ kind: 'line', line })}
        />
      )}

      <div
        className="question__feedback"
        data-result={answered === null ? undefined : answered.correct ? 'right' : 'wrong'}
      >
        <p className="question__verdict" aria-live={announceVerdict ? 'polite' : undefined}>
          {answered !== null && (
            <>
              <span className="question__verdict-mark" aria-hidden="true">
                {answered.correct ? '○' : '×'}
              </span>
              {answered.correct ? RIGHT : wrongText}
            </>
          )}
        </p>
        {answered !== null && (
          <>
            {!answered.correct && <RightAnswer variant={variant} />}
            <MarkdownView source={variant.explain} />
            {variant.type === 'mcq' && template.source !== undefined && (
              <p className="question__source">
                <a href={template.source} target="_blank" rel="noreferrer">
                  근거 보기
                </a>
              </p>
            )}
            <div className="question__next">
              <button ref={nextRef} type="button" className="btn btn--ink" onClick={onNext}>
                {nextLabel}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
