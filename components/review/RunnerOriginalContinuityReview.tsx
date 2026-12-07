'use client';

import {ScrollStory} from '@/components/story/ScrollStory';
import {RunnerOriginalReviewProvider} from '@/components/story/runner-original-review';

export default function RunnerOriginalContinuityReview() {
  return <RunnerOriginalReviewProvider>
    <ScrollStory key="original-runner-continuity-v1"/>
  </RunnerOriginalReviewProvider>;
}
