import {MobileEntryBootstrap} from '@/components/story/MobileEntryBootstrap';
import {RunnerOriginalReviewProvider} from '@/components/story/runner-original-review';
import {ScrollStory as Page} from '@/components/story/ScrollStory';
export const metadata={"title": {"absolute": "EVA — Know your health."}, "description": "Understand your biomarkers, explore your results, and follow your health over time.", "alternates": {"languages": {"es": "/es", "en": "/en"}}};
export default function Route(){return <RunnerOriginalReviewProvider><MobileEntryBootstrap/><Page/></RunnerOriginalReviewProvider>}
