import type {ReactNode} from 'react';

/** Emphasize authored phrases without changing the underlying explanation. */
export function EmphasizedText({text, emphasis, breakAfter}: {text: string; emphasis: readonly string[]; breakAfter?: string}) {
  const breakStart = breakAfter ? text.indexOf(breakAfter) : -1;
  if (breakAfter && breakStart >= 0 && breakStart + breakAfter.length < text.length) {
    const boundary = breakStart + breakAfter.length;
    return <><span className="proof-copy-group"><EmphasizedText text={text.slice(0, boundary)} emphasis={emphasis}/></span><span className="proof-copy-group"><EmphasizedText text={text.slice(boundary)} emphasis={emphasis}/></span></>;
  }
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const phrase of emphasis) {
    const start = text.indexOf(phrase, cursor);
    if (start < 0) continue;
    parts.push(text.slice(cursor, start), <strong key={start}>{phrase}</strong>);
    cursor = start + phrase.length;
  }
  parts.push(text.slice(cursor));
  return <>{parts}</>;
}
