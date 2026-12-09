'use client';
import {BiologicalAgeSection} from './BiologicalAgeSection';
import { LifestylePassage } from './LifestylePassage';
import { MethodJourney } from './MethodJourney';
import {StoryScenePassage} from './StoryScenePassage';
import {FounderStory} from './FounderStory';
export function HealthEditorial({ calm = false }: {
    calm?: boolean;
}) {
    return <>
 <BiologicalAgeSection/>
 <MethodJourney calm={calm}/>
 <StoryScenePassage kind="life" calm={calm}/>
 <LifestylePassage calm={calm}/>
 <FounderStory/>
 </>;
}
