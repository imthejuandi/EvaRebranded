'use client';
import {useSiteLanguage} from '@/components/site/SiteLanguage';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { bodySignalLayout, bodySignalState, bodyTitleTravel } from '@/lib/body-signal';
import {panelChoiceCopy, signalStoryCopy} from '@/lib/site-content/signal-story-copy';
import { BodySignalCanvas } from './BodySignalCanvas';
import { panelChoicePlayback, panelChoiceLayout, PANEL_CHOICE_DURATION } from '@/lib/panel-choice-playback';
import {panelNumberPitch,type ArtBox,type PanelVisual} from '@/lib/panel-choice-art';
import {PanelMarkLabels} from './PanelMarkLabels';
const ease = (n: number) => { const t = Math.max(0, Math.min(1, n)); return t * t * (3 - 2 * t); };
export function BodySignalFilm({ autoplaySequence = false, ambientActive = false, sequenceComplete = false, panelBox, fieldHeight }: {
    autoplaySequence?: boolean;
    ambientActive?: boolean;
    sequenceComplete?: boolean;
    panelBox?: ArtBox;
    fieldHeight?: number;
} = {}) {
    const __site = useSiteLanguage(), panelCopy = panelChoiceCopy[__site.locale];
    const copy = autoplaySequence ? panelCopy : signalStoryCopy[__site.locale];
    const playerFrame = useCurrentFrame(), { width, height } = useVideoConfig(), mobile = width < 700, pad = mobile ? 24 : 48;
    const frame = autoplaySequence && sequenceComplete ? PANEL_CHOICE_DURATION - 1 : playerFrame;
    const playback = autoplaySequence ? panelChoicePlayback(frame) : null;
    const narrative = playback?.narrative ?? frame;
    const artHeight = autoplaySequence ? fieldHeight ?? height : height;
    const layout = panelChoiceLayout(width, artHeight);
    const fork = playback ? {...layout, ...playback.fork} : undefined;
    const numberPitch=playback?panelNumberPitch(artHeight,bodySignalLayout(width,artHeight)):undefined;
    const panelVisual:PanelVisual|undefined = playback && panelBox && playback.chapter !== 2 ? {stage:playback.chapter as 0|1|3,frame,box:panelBox,numberPitch} : undefined;
    const panelUnderlay:PanelVisual|undefined = playback && panelBox
      ? frame >= 100 && frame < 126 ? {stage:0,frame,box:panelBox,numberPitch}
      : frame >= 200 && frame < 224 ? {stage:1,frame,box:panelBox,numberPitch}
      : undefined : undefined;
    const state = bodySignalState(narrative, width, artHeight, {materialFrame: playback?.materialFrame, orb: playback?.orb, fork, language: __site.locale,panelVisual,panelUnderlay,extentHeight:height});
    const chapter = playback?.chapter ?? state.chapter;
    const chapterCopy = copy.chapters[chapter];
    const introFont = mobile ? Math.min(width * .109, height * .059) : width * .047, titleHeight = introFont * 3.18;
    const titleTravel = bodyTitleTravel(narrative);
    const textShadow = '0 1px 2px #0b1010, 0 0 5px #0b1010';
    return <AbsoluteFill className="signal-story-film" data-panel-art-stage={playback?playback.chapter+1:undefined} data-body-signal-frame={frame} data-body-signal-phase={state.orb === 1 ? 'orb' : state.phase} data-body-resolve={state.resolve.toFixed(3)} style={{ background: '#0b1010', color: '#f3f0e8', fontFamily: 'Arial,Helvetica,sans-serif', overflow: 'hidden' }}>
  <div style={{ position: 'absolute', zIndex: 1, textShadow, top: mobile ? 36 : 48, left: pad, right: pad, display: 'flex', justifyContent: 'space-between', gap: 20, borderTop: '1px solid #f3f0e838', paddingTop: 17, fontSize: mobile ? 11 : 12, letterSpacing: '.1em' }}><span>{copy.eyebrow}</span><span>0{chapter + 1} / 04</span></div>
  {!autoplaySequence && <div style={{ position: 'absolute', zIndex: 1, textShadow, left: pad, top: mobile ? '15%' : '26%', width: mobile ? width - pad * 2 : width * .43, height: titleHeight }}>
   <div style={{ position: 'absolute', inset: 0, translate: `0 ${-18 * titleTravel}px`, opacity: 1 - ease(titleTravel / .45), fontSize: introFont, letterSpacing: '-.055em', lineHeight: 1.03 }}>{copy.introHeading[0]}<br/>{copy.introHeading[1]}<br/><span style={{ fontFamily: 'Georgia,serif', fontStyle: 'italic' }}>{copy.introHeading[2]}</span></div>
   <div style={{ position: 'absolute', inset: 0, translate: `0 ${18 * (1 - titleTravel)}px`, opacity: ease((titleTravel - .55) / .45), fontSize: mobile ? Math.min(width * .117, height * .065) : width * .057, letterSpacing: '-.055em', lineHeight: 1.03 }}>{copy.outcomeHeading[0]}<br/><span style={{ fontFamily: 'Georgia,serif', fontStyle: 'italic' }}>{copy.outcomeHeading[1]}</span></div>
  </div>}
  <BodySignalCanvas language={__site.locale} state={state} ambient={autoplaySequence && frame >= PANEL_CHOICE_DURATION - 1} active={ambientActive}/>
  <PanelMarkLabels visual={panelVisual} locale={__site.locale}/>
  {playback && playback.chapter === 2 && playback.labels > 0 && <div className="signal-fork-labels" style={{opacity: playback.labels}}>
    {panelCopy.paths.map((path, index) => <p key={path} style={{
      left: layout.labelLeft, right: pad,
      top: layout.centerY + (index === 0 ? -layout.halfGap : layout.halfGap) * playback.fork.spread,
    }}>{path}</p>)}
  </div>}
  {!autoplaySequence && <div className="signal-film-caption" data-signal-caption={chapterCopy.id} style={{ position: 'absolute', zIndex: 1, textShadow, left: pad, top: mobile ? undefined : '64%', bottom: mobile ? 106 : undefined, maxWidth: mobile ? width - 48 : 330 }}>
   <p className="signal-film-caption-title" style={{ fontSize: mobile ? 23 : 28, letterSpacing: '-.03em', marginBottom: 12 }}>{chapterCopy.title}</p>
   <p className="signal-film-caption-body" style={{ fontSize: 16, lineHeight: 1.5, maxWidth: 310, color: '#bec4bb' }}>{chapterCopy.body}</p>
  </div>}
 </AbsoluteFill>;
}
