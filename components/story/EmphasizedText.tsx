import type {ReactNode} from 'react';

/** Emphasize authored phrases without changing the underlying explanation. */
export function EmphasizedText({text, emphasis}: {text: string; emphasis: readonly string[]}) {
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
