import {
  applyReviewAnswer,
  createRng,
  displayStreak,
  ensureDailyQuest,
  makeItem,
  toLocalDate,
  type ContentBundle,
  type LocalDate,
  type QuizItem,
  type QuizTemplate,
  type Rng,
  type SaveData,
} from '@clg/core';
import { useEffect, useId, useRef, useState } from 'react';
import { TopBar } from '../../app/TopBar.tsx';
import { QuestionView } from '../../quiz/QuestionView.tsx';
import { useGame, useGameStore } from '../../state/GameProvider.tsx';
import { conceptName } from '../../state/selectors.ts';
import { newSeed } from '../../util/seed.ts';
import { remainingTemplates, tomorrowCount } from './review-plan.ts';
import './review.css';

const WRONG = '오답입니다. 이 문항은 상자 1로 돌아갑니다.';
const EMPTY = '오늘 복습할 문항이 없습니다. 통과한 퀴즈의 문항은 다음 날부터 복습에 나옵니다.';
const FINISHED = '오늘 복습을 마쳤습니다. 내일 다시 오십시오.';
const SHIELD_GAINED = '보호권을 받았습니다.';
/** The Leitner boxes a card moves through. */
const BOXES = [1, 2, 3, 4, 5] as const;

/** The question on screen. Its item is made once and stays while it is shown. */
interface Step {
  /** The quest's day: a template asked again on a new day is a new question (see the key). */
  date: LocalDate;
  template: QuizTemplate;
  item: QuizItem;
  /** The card's box before this answer (1 when the template has no card yet). */
  box: number;
}

/** What the answer that finished the quest did to the streak. */
interface Finish {
  count: number;
  /** Shields went from 0 to 1. */
  shieldGained: boolean;
}

type Phase =
  /** Before the mount effect has set today's quest. */
  | { kind: 'starting' }
  /** `finish` is set once the answer on screen has finished the quest; "다음" then shows it. */
  | { kind: 'question'; step: Step; finish: Finish | null }
  | { kind: 'done'; finish: Finish }
  /** Nothing to ask: an empty quest, or a day already done. */
  | { kind: 'idle' };

/** The first question left in the saved quest, with a new item, or idle when none is left. */
function nextPhase(save: SaveData | null, bundle: ContentBundle, rng: Rng): Phase {
  const quest = save?.review.quest ?? null;
  const templateId = save === null ? undefined : remainingTemplates(save, bundle)[0];
  const template = templateId === undefined ? undefined : bundle.templates[templateId];
  if (save === null || quest === null || template === undefined) return { kind: 'idle' };
  const item = makeItem(template, save.progress.quizHistory, rng);
  const box = save.review.cards[template.id]?.box ?? 1;
  return { kind: 'question', step: { date: quest.date, template, item, box }, finish: null };
}

/** Above the prompt: the template's concepts, and its box drawn as five drawers with the card's inked. */
function QuestionMeta({ step, bundle }: { step: Step; bundle: ContentBundle }) {
  return (
    <>
      {step.template.concepts.map((id) => (
        <span key={id} className="review-tag">
          {conceptName(bundle, id)}
        </span>
      ))}
      <span className="review-tag">
        {`상자 ${step.box}`}
        <span className="review-tag__drawers" aria-hidden="true">
          {BOXES.map((n) => (
            <i key={n} data-card={n === step.box} />
          ))}
        </span>
      </span>
    </>
  );
}

/**
 * A panel's way back to the map. It carries `data-autofocus` and takes focus as the panel appears; the
 * level-up dialog also sends focus back to it when it closes.
 */
function PanelToMap({ describedBy, onMap }: { describedBy?: string; onMap(): void }) {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  return (
    <div className="page-way-on">
      <button
        ref={ref}
        type="button"
        className="btn btn--ink"
        data-autofocus
        aria-describedby={describedBy}
        onClick={onMap}
      >
        지도로
      </button>
    </div>
  );
}

/** Nothing to ask: the day already done (with tomorrow's count), or an empty quest. */
function IdlePanel({ save, bundle, now, onMap }: { save: SaveData; bundle: ContentBundle; now: Date; onMap(): void }) {
  const textId = useId();
  const finished = save.review.streak.lastCompleted === toLocalDate(now);
  return (
    <>
      <div id={textId} className="review-page__text">
        {finished ? (
          <>
            <p>{FINISHED}</p>
            <p>{`내일 나올 문항: ${tomorrowCount(save, bundle, now)}개`}</p>
          </>
        ) : (
          <p>{EMPTY}</p>
        )}
      </div>
      <PanelToMap describedBy={textId} onMap={onMap} />
    </>
  );
}

function DailyReview({ save }: { save: SaveData }) {
  const store = useGameStore();
  const { bundle, now } = store.context();
  // One generator per visit, for every item it makes.
  const [rng] = useState(() => createRng(newSeed()));
  const [phase, setPhase] = useState<Phase>({ kind: 'starting' });

  // Today's quest, once per mount (core keeps one already set for today), then its first question.
  useEffect(() => {
    setPhase(nextPhase(store.update(ensureDailyQuest), bundle, rng));
  }, [store, bundle, rng]);

  // The first question takes focus when it first appears, so its number keys work at once. Later ones
  // take it themselves (QuestionView). This runs after the TopBar's own effect, so it wins over the <h1>.
  const pageRef = useRef<HTMLDivElement>(null);
  const focusedFirst = useRef(false);
  const asking = phase.kind === 'question';
  useEffect(() => {
    if (!asking || focusedFirst.current) return;
    focusedFirst.current = true;
    pageRef.current?.querySelector<HTMLElement>('.question')?.focus();
  }, [asking]);

  const toMap = (): void => store.go({ name: 'map' });

  const onAnswered = ({ correct }: { correct: boolean }): void => {
    if (phase.kind !== 'question') return;
    const { item } = phase.step;
    const shieldsBefore = store.getState().save?.review.streak.shields;
    const result = store.apply((s, c) => applyReviewAnswer(s, c, item, correct));
    // Not done, or refused (the day changed under the quest): nothing to celebrate.
    if (result === null || !result.questDone) return;
    const { count, shields } = result.save.review.streak;
    const finish: Finish = { count, shieldGained: shieldsBefore === 0 && shields === 1 };
    setPhase((p) => (p.kind === 'question' ? { ...p, finish } : p));
  };

  const onNext = (): void => {
    if (phase.kind !== 'question') return;
    if (phase.finish !== null) {
      setPhase({ kind: 'done', finish: phase.finish });
      return;
    }
    // Keeps today's quest; past midnight it sets the new day's, so the screen goes on with that one.
    setPhase(nextPhase(store.update(ensureDailyQuest), bundle, rng));
  };

  const quest = save.review.quest;
  const left = remainingTemplates(save, bundle);
  // Today's questions: answered and left (a template the content has since dropped is in neither).
  const total = (quest?.answered.length ?? 0) + left.length;
  const { streak } = save.review;
  const finish = phase.kind === 'done' ? phase.finish : null;

  return (
    <>
      <TopBar title="오늘의 복습" onBack={{ label: '지도로', onClick: toMap }} />
      {phase.kind !== 'starting' && (
        <div className="review">
          {/* role="list": Safari drops the list role from a list drawn without markers. */}
          <ul role="list" className="slip review-slip">
            <li>{`연속 학습 ${displayStreak(streak, toLocalDate(now))}일`}</li>
            <li>{`보호권 ${streak.shields}개`}</li>
            <li>{`오늘의 문항 ${total}개`}</li>
          </ul>
          <div ref={pageRef} className="page review-page" data-phase={phase.kind}>
            {phase.kind === 'question' && (
              <QuestionView
                key={`${phase.step.date}:${phase.step.template.id}`}
                template={phase.step.template}
                item={phase.step.item}
                meta={<QuestionMeta step={phase.step} bundle={bundle} />}
                wrongText={WRONG}
                onAnswered={onAnswered}
                onNext={onNext}
              />
            )}
            {phase.kind === 'done' && <h2 className="seal-mark seal-mark--result">완료</h2>}
            {/* Always here (empty until the quest is done), so the streak line is heard when it comes. */}
            <p className="review-page__news" aria-live="polite">
              {finish !== null && (
                <>
                  <span className="review-page__streak">{`연속 학습 ${finish.count}일이 되었습니다.`}</span>
                  {/* The space keeps the two sentences apart when the line is read out. */}
                  {finish.shieldGained && (
                    <>
                      {' '}
                      <span className="review-page__shield">{SHIELD_GAINED}</span>
                    </>
                  )}
                </>
              )}
            </p>
            {phase.kind === 'done' && <PanelToMap onMap={toMap} />}
            {phase.kind === 'idle' && <IdlePanel save={save} bundle={bundle} now={now} onMap={toMap} />}
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Today's review. On mount it sets today's quest (`ensureDailyQuest`), then asks its questions one at a
 * time, each recorded at once with `applyReviewAnswer`. The slip on top tells the streak, the shields
 * and today's question count. The answer that finishes the quest stamps the day: after "다음" the seal,
 * and the new streak (and a shield, when one is earned) on the live line. An empty quest or a day
 * already done says so. Every end offers "지도로".
 */
export function ReviewScreen() {
  const store = useGameStore();
  const save = useGame((s) => s.save);

  if (save === null) {
    return (
      <>
        <TopBar title="오늘의 복습" onBack={{ label: '지도로', onClick: () => store.go({ name: 'map' }) }} />
        <section className="page">
          <p>불러온 세이브가 없습니다. 타이틀에서 새로 시작하거나 세이브를 가져오십시오.</p>
        </section>
      </>
    );
  }
  return <DailyReview save={save} />;
}
