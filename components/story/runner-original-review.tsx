'use client';

import {createContext, useContext, type ReactNode} from 'react';

// The original-footage candidate belongs only to its explicit review route.
// Normal landing pages never opt in, including server rendering and replay.
const RunnerOriginalReviewContext = createContext(false);

export function RunnerOriginalReviewProvider({children}: {children: ReactNode}) {
  return <RunnerOriginalReviewContext.Provider value={true}>{children}</RunnerOriginalReviewContext.Provider>;
}

export function useRunnerOriginalReview() {
  return useContext(RunnerOriginalReviewContext);
}
