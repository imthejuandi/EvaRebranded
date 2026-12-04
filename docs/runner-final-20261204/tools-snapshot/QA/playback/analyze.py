"""Independent J03 analysis; source-index dwell is a hard guard, not average-FPS inference."""
import json,math,os,hashlib
from pathlib import Path
ROOT=Path(os.environ.get('EVA_PLAYBACK_OUT','/workspace/eva-runner-final/QA/playback/run-01'))
EPS=1e-6
LIMITS={'startupMs':100,'rAFP95Ms':33.4,'rAFMaxGapMs':100,'movingIndexDwellMs':100,'nativeStarvationMs':100,'BnominalMs':148/72*1000,'AnominalMs':5000,'durationToleranceMs':100,'rateTolerance':.03}
load=lambda p:json.loads(Path(p).read_text())
write=lambda p,d:Path(p).write_text(json.dumps(d,indent=2)+'\n')
def percentile(values,p):
 values=sorted(values);return values[max(0,min(len(values)-1,math.ceil(p*len(values))-1))]if values else None
def slope(rows,key,clock='t'):
 if len(rows)<3:return None
 xs=[x[clock]/1000 for x in rows];ys=[x[key]for x in rows];xm=sum(xs)/len(xs);ym=sum(ys)/len(ys);den=sum((x-xm)**2 for x in xs)
 return sum((x-xm)*(y-ym)for x,y in zip(xs,ys))/den if den else None

def groups(rows,key,closed_at=None):
 out=[]
 for x in rows:
  value=x.get(key)
  if key=='cameraFrame'and x.get('cut')!='live':value=None
  if out and out[-1]['value']==value:
   out[-1]['last']=x['t'];out[-1]['lastNow']=x.get('sampleNow',x['t']);out[-1]['samples']+=1
   source=x.get('approachSource')if key=='cameraFrame'else x.get('source')
   if source not in out[-1]['sources']:out[-1]['sources'].append(source)
  else:
   if out:out[-1]['end']=x['t'];out[-1]['endNow']=x.get('sampleNow',x['t']);out[-1]['closedByObservedChange']=True
   out.append({'value':value,'start':x['t'],'startNow':x.get('sampleNow',x['t']),'last':x['t'],'lastNow':x.get('sampleNow',x['t']),'samples':1,'sources':[x.get('approachSource')if key=='cameraFrame'else x.get('source')]})
 if out:out[-1]['end']=max(out[-1]['last'],closed_at or out[-1]['last']);out[-1]['endNow']=max(out[-1]['lastNow'],closed_at or out[-1]['lastNow']);out[-1]['closedByObservedChange']=False
 for g in out:g['dwellMs']=g['end']-g['start'];g['sampleDwellMs']=g['endNow']-g['startNow']
 return out

def correlate(d,start,end,role='a'):
 t=d['trace'];lo,hi=start-100,end+100
 return {'raf':[x for x in t['raf']if lo<=x['t']<=hi], 'media':[x for x in t['media']if x['role']==role and lo<=x['t']<=hi], 'mediaEvents':[x for x in t['mediaEvents']if x['role']==role and lo<=x['t']<=hi], 'longTasks':[x for x in t['longTasks']if x['t']<=hi and x['t']+x['duration']>=lo], 'resources':[x for x in t.get('resources',[])if x['start']<=hi and x['end']>=lo]}

def native_presentation(d,start,end,role):
 rows=[x for x in d['trace']['media']if x['role']==role and start<=x.get('callbackNow',x['t'])<=end]
 counters=[x for x in rows if x.get('videoQuality')]
 gaps=[]
 for a,b in zip(rows,rows[1:]):
  actual=b.get('callbackNow',b['t'])-a.get('callbackNow',a['t']);nominal=b['t']-a['t'];submitted=b['presentedFrames']-a['presentedFrames']
  if max(actual,nominal)>100+EPS:
   qa=a.get('videoQuality')or{};qb=b.get('videoQuality')or{}
   gaps.append({'fromSource':a['frame'],'toSource':b['frame'],'callbackGapMs':actual,'nominalCallbackGapMs':nominal,'presentedFrameDelta':submitted,'droppedFrameDelta':qb.get('droppedVideoFrames',0)-qa.get('droppedVideoFrames',0),'callbackLateAgainstExpectedMs':b.get('callbackNow',b['t'])-b['expectedDisplayTime'],'classification':'Multiple compositor submissions occurred between retained callbacks;callback delivery/state timing is not proof of a frozen native picture.'if submitted>1 else'Counters do not show additional compositor submissions in this interval;correlate drops/media waiting rather than assuming callback-only delay.'})
 first=counters[0]['videoQuality']if counters else{};last=counters[-1]['videoQuality']if counters else{}
 return {'role':role,'samples':len(rows),'counterSamples':len(counters),'presentedFrameDelta':rows[-1]['presentedFrames']-rows[0]['presentedFrames']if len(rows)>1 else None,'qualityDelta':{k:last.get(k,0)-first.get(k,0)for k in ['totalVideoFrames','droppedVideoFrames','corruptedVideoFrames']}if counters else None,'callbackGapsOver100ms':gaps,'qualification':'rVFC counts submitted compositor frames,not physicalpanel pixels. B source148at1.2x gives72sourcefps on typically60Hz display;fewer148compositor frames alone is not corruption. Counters do not erase strict guard failures.'}

def approach(d,event):
 t=d['trace'];start=event['t'];reverse=event['event']=='reverse-A-gesture-intent'
 endEvent=next((x for x in d['events']if x['t']>start and x['event']==('reverse-A-hero'if reverse else'replay-question-actionable'if event['event']=='replay-gesture-intent'else'first-question-actionable')),None)
 end=endEvent['t']if endEvent else t['raf'][-1]['t']
 actualInput=next((x for x in t['gestures']if x['t']>=start and x['event']in ['touchmove','wheel']),None)
 inputTime=actualInput['t']if actualInput else start
 before=[x for x in t['raf']if x['sampleNow']<=inputTime];baseline=before[-1]if before else None
 def response(row):
  if baseline is None:return False
  if reverse and row.get('cameraFrame',299)<baseline.get('cameraFrame',299):return True
  if not reverse and row.get('cameraFrame',0)>baseline.get('cameraFrame',0):return True
  for key in ['first','second','emphasis','ink']:
   if reverse and row.get(key,0)<baseline.get(key,0)-.0001:return True
  if float(row.get('heroForeground')or 1)<float(baseline.get('heroForeground')or 1)-.0001:return True
  for a,b in zip(row.get('signals',[]),baseline.get('signals',[])):
   try:
    if float(a or 0)<float(b or 0)-.0001:return True
   except ValueError:pass
  return False
 firstResponse=next((x for x in t['raf']if inputTime<=x['sampleNow']<=end and response(x)),None)
 responseMs=firstResponse['sampleNow']-inputTime if firstResponse else None
 afterInput=[x for x in t['raf']if inputTime<=x['sampleNow']<=end]
 def outroDone(x):
  try:return x.get('heroForeground')not in [None,'']and float(x['heroForeground'])<=.0001 and all(float(v or 0)<=.0001 for v in x.get('signals',[]))
  except ValueError:return False
 outro=next((x for x in afterInput if outroDone(x)),None)
 cutRow=next((x for x in afterInput if x.get('cut')=='live'),None)
 allrows=[x for x in t['raf']if start<=x['t']<=end+100]
 rr=allrows
 gs=groups(rr,'cameraFrame',end);moving=[g for g in gs if isinstance(g['value'],(int,float))and 1<=g['value']<=298]
 holds=[g for g in moving if max(g['dwellMs'],g['sampleDwellMs'])>100+EPS or not g['closedByObservedChange']]
 media=[x for x in t['media']if x['role']==('a-reverse'if reverse else'a')and start<=x['t']<=end and 1<=x['frame']<=298]
 sourceRows=[x for x in rr if x.get('cut')=='live'and 1<=x.get('cameraFrame',-1)<=298]
 frameRate=slope(sourceRows,'cameraFrame');sampleRate=slope(sourceRows,'cameraFrame','sampleNow');nativeRate=slope(media,'mediaTime')
 steps=[{'from':a['cameraFrame'],'to':b['cameraFrame'],'dt':b['sampleNow']-a['sampleNow'],'allowance':math.ceil(max(0,b['sampleNow']-a['sampleNow'])*.06)+3}for a,b in zip(sourceRows,sourceRows[1:])]
 jumps=[x for x in steps if abs(x['to']-x['from'])>x['allowance']];backtrack=[x for x in steps if (x['to']>x['from']if reverse else x['to']<x['from'])]
 early=[x for x in t['raf']+t['mutations']if start<=x['t']<=end and x.get('cut')=='live'and x.get('phase')=='approach'and 0<x.get('cameraFrame',0)<255 and max(x.get(k,0)for k in ['first','second','emphasis','ink'])>.00001]
 f200=[x for x in early if 197<=x['cameraFrame']<=203]
 waits=[];pending=None;role='a-reverse'if reverse else'a'
 for x in t['mediaEvents']:
  if x['role']!=role or not start<=x['t']<=end:continue
  if x['event']=='waiting'and pending is None:pending=x
  elif x['event']in ['playing','canplay','pause','ended']and pending is not None:waits.append({'start':pending,'end':x,'duration':x['t']-pending['t']});pending=None
 if pending:waits.append({'start':pending,'end':None,'duration':end-pending['t']})
 plateaus=[]
 for x in rr:
  v=x.get('a')or{};eligible=not reverse and x.get('approachSource')=='video'and 0<x.get('cameraFrame',0)<299 and x.get('arcShow',0)>0 and not v.get('paused',True)and not v.get('seeking',True)and v.get('ready',4)<=2
  clock=v.get('currentTime')if eligible else None
  if clock is not None and plateaus and not plateaus[-1].get('closed')and abs(clock-plateaus[-1]['clock'])<=.001:plateaus[-1]['last']=x['t']
  else:
   if plateaus and not plateaus[-1].get('closed'):plateaus[-1]['end']=x['t'];plateaus[-1]['closed']=True
   if clock is not None:plateaus.append({'clock':clock,'start':x['t'],'last':x['t']})
 if plateaus and not plateaus[-1].get('closed'):plateaus[-1]['end']=end
 starvation=[]
 for p in plateaus:
  for w in waits:
   lo=max(p['start'],w['start']['t']);hi=min(p['end'],w['end']['t']if w['end']else end)
   if hi-lo>100+EPS:starvation.append(dict(p,intersection=[lo,hi],duration=hi-lo))
 firstMove=next((x for x in rr if x.get('cut')=='live'and(0<x.get('cameraFrame',0)<299)),None)
 lastFrame=next((x for x in allrows if firstMove and x['t']>=firstMove['t']and (x.get('cut')!='live' or x.get('cameraFrame')==0 if reverse else x.get('cameraFrame')==299)),None)
 nativeSpan=(lastFrame['sampleNow']-firstMove['sampleNow'])if firstMove and lastFrame else None
 movingRaf=[x for x in rr if firstMove and lastFrame and firstMove['t']<=x['t']<=lastFrame['t']]
 gaps=[b['t']-a['t']for a,b in zip(movingRaf,movingRaf[1:])];sampleGaps=[b['sampleNow']-a['sampleNow']for a,b in zip(movingRaf,movingRaf[1:])]
 held=[x for x in allrows if not reverse and end<=x['t']<=end+100 and x.get('phase')=='question']
 heldNative=bool(held)and all(x.get('cameraFrame')==299 and((x.get('a')or{}).get('paused')or x.get('endpointSurface')=='frames')for x in held)
 expectedRate=-60 if reverse else 60
 checks={'completed':endEvent is not None,'gestureToFirstResponse':responseMs is not None and responseMs<=100+EPS,'AFullMovingDuration':nativeSpan is not None and abs(nativeSpan-5000)<=100+EPS,'sourceIndexDwell':bool(moving)and not holds,'noBacktracking':not backtrack,'noElapsedTimeFrameJump':not jumps,'cameraRate':frameRate is not None and abs(frameRate/expectedRate-1)<=.03,'noEarlyWordsOrInk':not([x for x in early if x['cameraFrame']<=200]if reverse else early),'noF200Reading':not f200,'noNativeStarvation':not starvation,'rAFP95':bool(gaps)and percentile(gaps,.95)<=33.4+EPS,'rAFMaxGap':bool(gaps)and max(gaps)<=100+EPS,'finalNative299Hold':heldNative if not reverse else True}
 # Explicit fault injection remains visible in results; it never becomes a new normal-path PASS.
 return {'event':event['event'],'verdict':'PASS'if all(checks.values())else'FIX','checks':checks,'start':start,'end':end,'actualInput':actualInput,'gestureToFirstVisibleResponseMs':responseMs,'inputToQuestionOrHeroMs':end-inputTime,'inputToCutLiveMs':cutRow['sampleNow']-inputTime if cutRow else None,'outroToCutReadinessHoldMs':cutRow['sampleNow']-outro['sampleNow']if cutRow and outro else None,'outroToFirstCameraFrameMs':firstMove['sampleNow']-outro['sampleNow']if firstMove and outro else None,'gestureToCameraFirstMovementMs':firstMove['sampleNow']-start if firstMove else None,'cameraFirstToEndpointMs':nativeSpan,'displayedFPS':frameRate,'actualSampleFPS':sampleRate,'nativeMediaRate':nativeRate,'maxIndexDwellMs':max((g['dwellMs']for g in moving),default=0),'maxActualSampleDwellMs':max((g['sampleDwellMs']for g in moving),default=0),'rAFP95Ms':percentile(gaps,.95),'maxRAFGapMs':max(gaps,default=0),'maxActualSampleGapMs':max(sampleGaps,default=0),'holds':holds,'jumps':jumps,'backtracks':backtrack,'earlyReading':early,'reverseRetractionQualification':'Reverse may retain already-read copy during retraction aboveF200; no preF255 early-reading failure is assigned solely for expected reverse copy. Initial/replay/stalled forward F255 gate unchanged.'if reverse else None,'F200Reading':f200,'starvation':starvation,'waitingIntervals':waits,'entryF0':[g for g in gs if g['value']==0],'tail291_298':[g for g in moving if g['value']>=291],'groups':moving,'groupingQualification':'Full observed stream grouped before moving selection. cut=original closes the visible A surface even when the legacy arcBeat label remains approach during return lead. Initial incorrect window preserved separately.','correlations':[correlate(d,g['start'],g['end'],role)for g in sorted(moving,key=lambda g:max(g['dwellMs'],g['sampleDwellMs']),reverse=True)[:3]],'faultInjection':t.get('faults',[]),'nativePresentation':native_presentation(d,start,end,'a-reverse'if reverse else'a')}

def lighting(d,epoch):
 t=d['trace'];start=epoch['click']['t'];end=epoch['complete']['t'];reverse=epoch['direction']=='reverse';initial=147 if reverse else 0
 rows=[x for x in t['raf']if start<=x['t']<=end];visible=[x for x in rows if not x['hidden']and x.get('lightDirection')==epoch['direction']and isinstance(x.get('lightFrame'),(int,float))and x.get('source')]
 first=next((x for x in visible if x['lightFrame']!=initial),None);firstMutation=next((x for x in t['mutations']if start<=x['t']<=end and not x['hidden']and x.get('lightDirection')==epoch['direction']and isinstance(x.get('lightFrame'),(int,float))and x['lightFrame']!=initial),None)
 gs=groups(visible,'lightFrame',end);interior=[g for g in gs if 0<g['value']<147];gaps=[b-a for a,b in zip([start]+[x['t']for x in rows],[x['t']for x in rows]+[end])if b>=a];frameRows=[x for x in visible if 0<x['lightFrame']<147];fps=slope(frameRows,'lightFrame')
 startup=first['t']-start if first else None;startupNow=first['sampleNow']-start if first else None;duration=end-start
 kinds=sorted(set(x['source']for x in visible));dims=sorted(set((x['width'],x['height'])for x in visible));readyBefore=[x for x in t['buttonStates']if x['t']<=start and x['ready']=='true'and x['disabled']=='false'];lastFalse=max((x['t']for x in t['buttonStates']if x['t']<start and x['ready']=='false'),default=0);readyEpoch=next((x for x in readyBefore if x['t']>lastFalse),None);readyDelay=start-readyEpoch['t']if readyEpoch else None
 checks={'clickIncludesAllReadinessHold':True,'startup':startup is not None and max(startup,startupNow)<=100+EPS,'clickToEndpointDuration':abs(duration-148/72*1000)<=100+EPS,'rAFP95':bool(gaps)and percentile(gaps,.95)<=33.4+EPS,'rAFMaxGap':bool(gaps)and max(gaps)<=100+EPS,'interiorDwell':bool(interior)and max(max(g['dwellMs'],g['sampleDwellMs'])for g in interior)<=100+EPS,'fullHD':bool(visible)and dims==[(1920,1080)],'movingSourceNotStill':bool(kinds)and 'still'not in kinds,'expectedForcedSource':kinds==['frames']if d.get('blockB')else True,'nativeOrPhotographedProgressionRate':fps is not None and abs(abs(fps)/72-1)<=.03}
 return {'direction':epoch['direction'],'verdict':'PASS'if all(checks.values())else'FIX','checks':checks,'click':start,'complete':end,'clickToCompleteMs':duration,'clickToChangedRafMs':startup,'clickToChangedSampleMs':startupNow,'clickToChangedMutationMs':firstMutation['t']-start if firstMutation else None,'readyToClickMs':readyDelay,'rAFP95Ms':percentile(gaps,.95),'maxRAFGapMs':max(gaps,default=0),'maxInteriorDwellMs':max((max(g['dwellMs'],g['sampleDwellMs'])for g in interior),default=0),'sourceFPS':fps,'sourceKinds':kinds,'dimensions':dims,'uniqueFrames':len(set(x['lightFrame']for x in visible)),'groups':gs,'startupCorrelation':correlate(d,start,start+200,'reverse'if reverse else'forward'),'nativePresentation':native_presentation(d,start,end,'reverse'if reverse else'forward')}

def fault_contract(d,epoch):
 starts=[x for x in d['trace'].get('faults',[])if x.get('event')=='start'];release=next((x for x in d['trace'].get('faults',[])if x.get('event')=='release'),None)
 if not starts:return {'verdict':'NOT VERIFIED','checks':{'faultActuallyInjected':False},'strictTimingVerdictRetained':epoch['verdict']}
 fault=starts[0];frame=fault['sourceFrame'];start=fault['t'];end=epoch['end'];rr=[x for x in d['trace']['raf']if start<=x['sampleNow']<=end and x.get('cut')=='live']
 same=next((x for x in rr if x.get('approachSource')=='frames'and x.get('cameraFrame')==frame and not(x.get('focus')or{}).get('hidden',True)),None)
 resumed=next((x for x in rr if x.get('approachSource')=='frames'and x.get('cameraFrame',0)>frame and not(x.get('focus')or{}).get('hidden',True)),None)
 after=[x for x in rr if resumed and x['sampleNow']>=resumed['sampleNow']and frame<x.get('cameraFrame',0)<299]
 fps=slope(after,'cameraFrame','sampleNow');reset=[x for x in rr if x.get('cameraFrame',frame)<frame-1]
 steps=[{'from':a['cameraFrame'],'to':b['cameraFrame'],'elapsedMs':b['sampleNow']-a['sampleNow']}for a,b in zip(after,after[1:])]
 acceleration=[x for x in steps if x['to']-x['from']>math.ceil(max(0,x['elapsedMs'])*.06)+3]
 checks={'faultActuallyInjected':True,'sameFrameFallback':same is not None,'recoveredBeforeSuppressionReleased':resumed is not None and release is not None and resumed['sampleNow']<release['t'],'noProgressReset':not reset,'noRecoveryAcceleration':fps is not None and fps<=60*1.03 and not acceleration,'noEarlyReading':epoch['checks']['noEarlyWordsOrInk']and epoch['checks']['noF200Reading'],'arrivesAtUsableQuestion':epoch['checks']['completed'],'bothControlsComplete':len(d['transitions'])==2 and all(x.get('complete')for x in d['transitions'])}
 preFault=[g for g in epoch['holds']if g['end']<start];preInputOK=epoch['checks']['gestureToFirstResponse']
 return {'verdict':'PASS'if all(checks.values())else'FIX','checks':checks,'faultSourceFrame':frame,'faultStartMs':start,'sameFrameFallbackDelayMs':same['sampleNow']-start if same else None,'firstRecoveredMovementDelayMs':resumed['sampleNow']-start if resumed else None,'recoveredSourceFPS':fps,'sourceResets':reset,'recoveryStepViolations':acceleration,'preFaultNormalContinuityHolds':preFault,'preFaultInputResponseWithin100ms':preInputOK,'preFaultNormalVerdict':'PASS'if not preFault and preInputOK else'FIX','strictTimingVerdictRetained':epoch['verdict'],'rawMovingDurationMs':epoch['cameraFirstToEndpointMs'],'rawMaximumIndexDwellMs':epoch['maxIndexDwellMs'],'qualification':'Intentional native outage is not expected to preserve uninterrupted5s timing. All delays remain disclosed. Normal pre-fault issues,replay/reverse,and Bcontrols retain original thresholds; no delay is subtracted or converted into a normal-path pass.'}

def delivery(d):
 t=d['trace'];bank=[x for x in t.get('resources',[])if 'lighting-hd.pack'in x['name']];firstQ=next((x for x in t['buttonStates']if x['ready']=='true'and x['label']=='See the data'),None);qtime=firstQ['t']if firstQ else None
 conclusions=[]
 for b in bank:
  previous=[x for x in t['raf']if x['sampleNow']<=b['start']]
  fetch=next((x for x in t['fetches']if 'lighting-hd.pack'in x['url']and abs(x['t']-b['start'])<100),None)
  exact=fetch.get('gateSnapshot')if fetch else None
  row=exact or(previous[-1]if previous else None)
  v=(row or{}).get('a')or{};duration=v.get('duration');full=duration is not None and any(lo<1/60 and hi>=duration-1/60 for lo,hi in v.get('buffered',[]))
  hero=(row or{}).get('native')or{};heroDuration=hero.get('duration');heroFull=heroDuration is not None and any(lo<1/60 and hi>=heroDuration-1/60 for lo,hi in hero.get('buffered',[]))
  isQ=(row or{}).get('phase')in ['question','backlight','evidence']or(qtime is not None and b['start']>=qtime)
  idleHero=(row or{}).get('phase')=='hero'and(row or{}).get('cut')=='original'
  def buffered(video):
   dur=(video or{}).get('duration');return dur is not None and any(lo<1/60 and hi>=dur-1/60 for lo,hi in(video or{}).get('buffered',[]))
  forward=(row or{}).get('forward')or{};backward=(row or{}).get('backward')or{}
  bothB=buffered(forward)and buffered(backward);bFailed=bool(forward.get('errorCode'))
  earlierClick=any(c['t']<=b['start']for c in t['clicks'])
  fallbackRequested=earlierClick and(row or{}).get('arcIntent')=='2'
  allowed=bothB or bFailed or fallbackRequested
  conclusions.append({'resource':b,'lastSnapshotBeforeRequest':row,'fullyBufferedAtSnapshot':full,'heroFullyBufferedAtSnapshot':heroFull,'bothBBufferedAtSnapshot':bothB,'BFailedAtSnapshot':bFailed,'afterActualFallbackIntent':fallbackRequested,'exactFetchCallSnapshot':exact is not None,'QAt':qtime,'allowedByObservedGate':allowed,'qualification':'Exact fetch-call snapshot is preferred; if unavailable the last rAF sample can lag actual native buffers and false is a review flag. V2 bank policy: both native B films fully buffered or native B failed, or actual fallback transport already requested. Native B preload is separately permitted after A full (idle hero also requires hero full); prime play only Q.'})
 prime=[x for x in t['mediaEvents']if x['role']in ['forward','reverse']and x['event']=='call-play'];earlyPrime=[x for x in prime if qtime is None or x['t']<qtime]
 return {'bank':conclusions,'bankFetches':[x for x in t['fetches']if 'lighting-hd.pack'in x['url']],'nativePrimePlayCallsBeforeFirstQ':earlyPrime,'BMediaRequests':[x for x in d['network']if 'light-photographic'in x['url']]}

def main():
 reports=[]
 for f in sorted(ROOT.glob('*/trace.json')):
  d=load(f)
  if 'trace'not in d:write(f.parent/'analysis.json',{'case':d['name'],'verdict':'NOT VERIFIED','error':d.get('error')});continue
  aa=[approach(d,e)for e in d['events']if e['event']in ['forward-gesture-intent','replay-gesture-intent','reverse-A-gesture-intent']];
  for epoch in aa:
   if d.get('fault')and epoch['event']=='forward-gesture-intent':epoch['faultContract']=fault_contract(d,epoch)
  bb=[lighting(d,x)for x in d['transitions']if x.get('complete')]
  top=next((x for x in d['events']if x['event']=='top-jump'),None);reset=next((x for x in d['events']if x['event']=='top-reset'),None);resetReport=None
  if top:
   r=[x for x in d['trace']['raf']if top['t']<=x['t']<=top['t']+150];reverse=[x for x in r if x.get('phase')=='approach'and x.get('direction')=='reverse'];elapsed=reset['t']-top['t']if reset else None;resetReport={'elapsedMs':elapsed,'reverseRows':reverse,'pass':elapsed is not None and elapsed<=100 and not reverse}
  staleReturn=[]
  for event in [e for e in d['events']if e['event']=='reverse-A-gesture-intent']:
   rows=[x for x in d['trace']['raf']if x['sampleNow']>=event['t']];boundary=next((x for a,x in zip(rows,rows[1:])if a.get('cut')=='live'and x.get('cut')=='original'),None)
   if boundary:staleReturn.extend(x for x in rows if boundary['sampleNow']+16.8<x['sampleNow']<=boundary['sampleNow']+2000 and x.get('cut')=='original'and x.get('arcShow',0)>.01)
  failures=[]
  if staleReturn:failures.append('opaque held arc remains over resumed native on return')
  if d.get('error')or d.get('errors'):failures.append('browser/harness error')
  if not aa or any((x['faultContract']['verdict']!='PASS'or x['faultContract'].get('preFaultNormalVerdict')!='PASS')if x.get('faultContract')else x['verdict']!='PASS'for x in aa):failures.append('A clock/source-index/reading or declared fault-contract guards')
  if len(bb)!=2 or any(x['verdict']!='PASS'for x in bb):failures.append('B first-use/startup/delivery/movement guards')
  if resetReport and not resetReport['pass']:failures.append('top-jump reset')
  r={'case':d['name'],'verdict':'PASS'if not failures else'FIX','failures':failures,'approaches':aa,'lighting':bb,'reset':resetReport,'staleReturnOverlayRows':staleReturn,'delivery':delivery(d),'pageErrors':d['errors'],'harnessError':d.get('error'),'browserClosed':d['browserClosed'],'qualification':'Independent timing only. Injected fault holds remain explicitly reported. No physical-device/optical perfection or ten-judge acceptance.'};write(f.parent/'analysis.json',r);reports.append(r)
 summary={'cases':[{'case':r['case'],'verdict':r['verdict'],'failures':r['failures']}for r in reports],'overall':'PASS'if reports and all(r['verdict']=='PASS'for r in reports)else'FIX','limits':LIMITS,'historicalFailure':'Prior R3 native startup123.3ms/rAFp9550ms retained as historical, not reused as newPASS.','combinedTenJudgeAcceptance':'NOT VERIFIED','published':False};write(ROOT/'summary.json',summary);print(json.dumps(summary,indent=2))
if __name__=='__main__':main()
