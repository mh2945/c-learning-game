import './markdown.css';

/**
 * A line of text with its `code` between backticks drawn as code. Nothing else in it is Markdown: these lines
 * hold text such as `<stdio.h>` and `*` that Markdown would take for its own.
 */
export function InlineCode({ text }: { text: string }) {
  return text.split(/(`[^`]+`)/).map((part, i) =>
    i % 2 === 1 ? (
      <code key={i} className="code-word">
        {part.slice(1, -1)}
      </code>
    ) : (
      part
    ),
  );
}
