import { bookStage, booksInOrder, chaptersOf, realmOf, type Book, type BookStage, type ContentBundle, type NodeId, type Realm } from '@clg/core';
import { useId, useMemo } from 'react';
import { TopBar } from '../../app/TopBar.tsx';
import { useGame, useGameStore } from '../../state/GameProvider.tsx';
import './shelf.css';

const HOW_REALMS_RISE = '책마다 언어 하나를 가르칩니다. 책의 마지막 보스를 이기면 대성이고, 대성한 책이 늘수록 경지가 오릅니다.';
const NONE_MASTERED = '아직 대성한 책이 없습니다.';
const NO_HIGHER_REALM = '더 높은 경지는 아직 전해지지 않았습니다.';

const STILL_WRITTEN = '아직 쓰고 있는 책입니다.';

const STAGE_NAMES = { entered: '입문', small: '소성', great: '대성' } as const satisfies Partial<Record<BookStage, string>>;

/** What one more book leads to. The realms' names all take the same particle. */
const nextLine = ({ mastered, next }: Realm): string =>
  next === null ? NO_HIGHER_REALM : `책 한 권을 ${mastered === 0 ? '' : '더 '}대성하면 ${next}에 오릅니다.`;

/** The realm as a seal pressed on the page; an empty place for one while there is none. */
function RealmPage({ realm }: { realm: Realm }) {
  const headingId = useId();
  return (
    <section className="page shelf-realm" aria-labelledby={headingId}>
      {realm.name === null ? (
        <span className="shelf-realm__seal shelf-realm__seal--none" aria-hidden="true" />
      ) : (
        <span className="seal-mark seal-mark--result shelf-realm__seal" aria-hidden="true">
          <span className="shelf-realm__letters" data-letters={[...realm.name].length}>
            {realm.name}
          </span>
        </span>
      )}
      <div className="shelf-realm__text">
        <h2 id={headingId} className="visually-hidden">
          경지
        </h2>
        <p className="shelf-realm__name">{realm.name === null ? NONE_MASTERED : `경지: ${realm.name}`}</p>
        <p>{nextLine(realm)}</p>
        <p className="shelf-realm__how">{HOW_REALMS_RISE}</p>
      </div>
    </section>
  );
}

/** One book: its spine standing on the plank, and the label under it with the way in. */
function BookOnShelf({ bundle, book, completed, onOpen }: { bundle: ContentBundle; book: Book; completed: ReadonlySet<NodeId>; onOpen: () => void }) {
  const chapters = chaptersOf(bundle, book.id);
  const stage = bookStage(bundle, book, completed);
  const begun = chapters.some((chapter) => chapter.nodes.some((node) => completed.has(node.id)));
  const done = chapters.filter((chapter) => chapter.nodes.every((node) => completed.has(node.id))).length;
  // Every title ends in 비급서, so the particle fits them all.
  const first = booksInOrder(bundle).filter((b) => book.assumes.includes(b.id) && bookStage(bundle, b, completed) !== 'great');
  return (
    <li className="shelf-book" aria-label={book.title} data-book={book.id}>
      <div className="shelf-book__stand" aria-hidden="true">
        <div className="shelf-book__spine">
          <span className="shelf-book__mark">{book.mark}</span>
          {/* The letters above say which: a long language name would not fit down the slip. */}
          <span className="shelf-book__slip">비급서</span>
          <span className="shelf-book__volume">{`제${book.order}권`}</span>
        </div>
      </div>
      <div className="shelf-book__label">
        <p className="shelf-book__title">{book.title}</p>
        <p className="shelf-book__stage" data-stage={stage}>
          {stage === 'none' ? (begun ? '수련 중' : '아직 펴지 않음') : STAGE_NAMES[stage]}
        </p>
        <p className="shelf-book__progress">{`${chapters.length}장 중 ${done}장 완료`}</p>
        {book.great === null && <p className="shelf-book__note">{STILL_WRITTEN}</p>}
        {first.length > 0 && (
          <p className="shelf-book__note">{`${first.map((b) => b.title).join(', ')}를 먼저 배우면 좋습니다. 이미 안다면 바로 펴도 됩니다.`}</p>
        )}
        <button type="button" className="btn" onClick={onOpen}>
          {`${book.title} 펴기`}
        </button>
      </div>
    </li>
  );
}

/** 만권루: the player's realm, and every book there is, spine out on one shelf. Opening one goes to its map. */
export function ShelfScreen() {
  const store = useGameStore();
  const completedNodes = useGame((s) => s.save?.progress.completedNodes);
  const { bundle } = store.context();
  const completed = useMemo(() => new Set(completedNodes ?? []), [completedNodes]);

  return (
    <>
      <TopBar title="만권루" onBack={{ label: '지도로', onClick: () => store.go({ name: 'map' }) }} />
      <RealmPage realm={realmOf(bundle, completed)} />
      <section className="shelf" aria-label="책장">
        {/* role="list": Safari drops the list role from a list drawn without markers. */}
        <ol role="list" className="shelf__books">
          {booksInOrder(bundle).map((book) => (
            <BookOnShelf key={book.id} bundle={bundle} book={book} completed={completed} onOpen={() => store.openBook(book.id)} />
          ))}
        </ol>
      </section>
    </>
  );
}
