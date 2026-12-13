import { filesOf, isSeveralFiles } from '@clg/core';
import { Fragment, type ReactNode } from 'react';
import './editor.css';

/**
 * A program's text, for a `<code>`: as it is, or, when it has several files, each file under its name instead of the
 * mark line. `draw` may draw more into a piece of the text than the text itself.
 */
export function ProgramText({ code, draw = (text) => text }: { code: string; draw?: (text: string) => ReactNode }) {
  if (!isSeveralFiles(code)) return <>{draw(code)}</>;
  return (
    <>
      {filesOf(code).map((file) => (
        <Fragment key={file.name}>
          <span className="file-name">{file.name}</span>
          {draw(file.text)}
        </Fragment>
      ))}
    </>
  );
}
