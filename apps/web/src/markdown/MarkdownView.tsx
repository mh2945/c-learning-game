import { createContext, memo, useContext, useId, useMemo, type ComponentProps } from 'react';
import Markdown, { type Components, type ExtraProps, type Options } from 'react-markdown';
import { ReasonButton } from '../app/ReasonButton.tsx';
import { ProgramText } from '../editor/ProgramText.tsx';
import './markdown.css';

const RUN_LABEL = '직접 실행해 보기';

type HastElement = NonNullable<ExtraProps['node']>;
type HastContent = HastElement['children'][number];

function isElement(node: HastContent | undefined): node is HastElement {
  return node?.type === 'element';
}

function textOf(node: HastContent): string {
  if (node.type === 'text') return node.value;
  return node.type === 'element' ? node.children.map(textOf).join('') : '';
}

const HEADING = /^h[1-6]$/;

/** A fenced block whose language is exactly `c` or `cpp` (the verifier's rule): `<pre><code class="language-c">`. */
function isProgram(node: HastElement): boolean {
  const code = node.children.find(isElement);
  if (node.tagName !== 'pre' || code?.tagName !== 'code') return false;
  const className = code.properties.className;
  return Array.isArray(className) && (className.includes('language-c') || className.includes('language-cpp'));
}

function walk(nodes: readonly HastContent[], visit: (node: HastElement) => void): void {
  for (const node of nodes) {
    if (!isElement(node)) continue;
    visit(node);
    walk(node.children, visit);
  }
}

/**
 * A rehype plugin, run before react-markdown's own filters: leaves out the first heading when its text
 * is `omitHeading`, then numbers the programs (`example`, from 1) and stamps each with the count.
 */
function rehypeLesson(options: { omitHeading: string | null }) {
  return (tree: { children: HastContent[] }): void => {
    const { omitHeading } = options;
    if (omitHeading !== null) {
      const index = tree.children.findIndex((node) => isElement(node) && HEADING.test(node.tagName));
      const heading = tree.children[index];
      if (heading !== undefined && textOf(heading).trim() === omitHeading.trim()) tree.children.splice(index, 1);
    }
    const blocks: HastElement[] = [];
    walk(tree.children, (node) => {
      if (isProgram(node)) blocks.push(node);
    });
    blocks.forEach((pre, i) => {
      pre.properties.example = i + 1;
      pre.properties.examples = blocks.length;
    });
  };
}

interface RunApi {
  onRunCode: ((code: string) => void) | undefined;
  reason: string | null;
}

// The components below are module constants, so a new reason or callback re-renders them in place: a
// component made during render would be a new type each time and remount the button that has focus.
const RunContext = createContext<RunApi>({ onRunCode: undefined, reason: null });

/** One example program: its code on a plate and, when something can run it, the run button below. */
function Example({ code, example, examples }: { code: string; example: number; examples: number }) {
  const { onRunCode, reason } = useContext(RunContext);
  const reasonId = useId();
  return (
    <div className="md-example">
      <div className="plate md-example__plate">
        <pre className="md-example__code">
          <code>
            <ProgramText code={code} />
          </code>
        </pre>
      </div>
      {onRunCode !== undefined && (
        <div className="md-example__run">
          <ReasonButton
            label={
              <>
                {RUN_LABEL}
                {examples > 1 && <span className="visually-hidden">{`, 예제 ${example}`}</span>}
              </>
            }
            className="btn"
            reasons={reason === null ? [] : [reasonId]}
            onClick={() => onRunCode(code)}
          />
          {reason !== null && (
            <p id={reasonId} className="md-example__reason">
              {reason}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function CodeBlock({ node, children }: ComponentProps<'pre'> & ExtraProps) {
  const { example, examples } = node?.properties ?? {};
  const code = node?.children.find(isElement);
  if (typeof example !== 'number' || typeof examples !== 'number' || code === undefined) {
    return <pre className="md-pre">{children}</pre>;
  }
  // remark-rehype ends a code block's text with one line break the source does not have.
  return <Example code={textOf(code).replace(/\n$/, '')} example={example} examples={examples} />;
}

function Link({ href, title, children }: ComponentProps<'a'> & ExtraProps) {
  return (
    <a href={href} title={title} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

// Headings move one level down, so the screen's title stays the only h1.
const COMPONENTS: Components = {
  h1: 'h2',
  h2: 'h3',
  h3: 'h4',
  h4: 'h5',
  h5: 'h6',
  pre: CodeBlock,
  a: Link,
};

const DISALLOWED = ['img'];

export interface MarkdownViewProps {
  source: string;
  /** Runs a c example's code. Without it, examples show no run button. */
  onRunCode?: (code: string) => void;
  /** Why examples cannot run now; the buttons stay disabled with this text beside them. */
  runDisabledReason?: string | null;
  /** Leaves out the first heading when it reads exactly this, as a screen title already shows it. */
  omitHeading?: string;
}

/**
 * Lesson Markdown as CommonMark only (no GFM: the same grammar as the M3 verifier). Raw HTML is
 * dropped, images are not drawn (a remote image would be a network call), links open in a new tab
 * without a referrer, and react-markdown's default URL filter keeps `javascript:` and `data:` out.
 * Memoized: a lesson is parsed again only when its props change, not on every render of the screen
 * around it (a typed key in the mission editor, a tick of the battle).
 */
export const MarkdownView = memo(function MarkdownView({
  source,
  onRunCode,
  runDisabledReason = null,
  omitHeading,
}: MarkdownViewProps) {
  const run = useMemo<RunApi>(() => ({ onRunCode, reason: runDisabledReason }), [onRunCode, runDisabledReason]);
  const rehypePlugins = useMemo<Options['rehypePlugins']>(
    () => [[rehypeLesson, { omitHeading: omitHeading ?? null }]],
    [omitHeading],
  );
  return (
    <RunContext value={run}>
      <div className="md">
        <Markdown skipHtml disallowedElements={DISALLOWED} components={COMPONENTS} rehypePlugins={rehypePlugins}>
          {source}
        </Markdown>
      </div>
    </RunContext>
  );
});
