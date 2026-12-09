import {MobileEntryBootstrap} from '@/components/story/MobileEntryBootstrap';
import {RunnerOriginalReviewProvider} from '@/components/story/runner-original-review';
export const metadata={"alternates": {"languages": {"es": "/es", "en": "/en"}}};
import {ScrollStory} from '@/components/story/ScrollStory';
export default function Home(){return <RunnerOriginalReviewProvider><MobileEntryBootstrap/><ScrollStory/></RunnerOriginalReviewProvider>}
