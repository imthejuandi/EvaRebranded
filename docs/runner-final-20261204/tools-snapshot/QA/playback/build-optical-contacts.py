import json,math,hashlib,os
from pathlib import Path
from bisect import bisect_right
from PIL import Image,ImageDraw,ImageFont,ImageOps
R=Path(os.environ.get('EVA_OPTICAL_OUT','/workspace/eva-runner-final/QA/playback/optical-ui-v5'));OUT=R/'contacts';OUT.mkdir(exist_ok=True)
try:font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14);small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',12)
except:font=small=ImageFont.load_default()
manifest={'sourceRoot':str(R),'method':'Ordered actual retained screenshots. Full-flow uses first actual image per100ms bucket; absent buckets remain absent. Gate sheets include every retained selected handoff image without temporal downsampling. No interpolated,duplicated or fabricated frames. NativeJPEG94 originals and exact losslessPNG checkpoints remain untouched. State associations are estimated from nearest prior sample,not independent exact raster proof.','contexts':[],'originalImages':[],'frozenIdentity':json.loads((R/'preflight.json').read_text())}

def sheets(case,tag,items,thumb,columns=4,rows=4):
 folder=OUT/case/tag;folder.mkdir(parents=True,exist_ok=True);tilew,tileh=thumb;caption=54;title=55;capacity=columns*rows;exports=[]
 for pageIndex,start in enumerate(range(0,len(items),capacity)):
  part=items[start:start+capacity];height=title+math.ceil(len(part)/columns)*(tileh+caption)
  canvas=Image.new('RGB',(columns*tilew,height),(11,17,18));draw=ImageDraw.Draw(canvas)
  draw.text((10,7),f'{case} | {tag} | {pageIndex+1}/{math.ceil(len(items)/capacity)}',font=font,fill=(245,244,238))
  draw.text((10,28),'Actual retained timestamps; originals indexed in manifest.json',font=small,fill=(185,190,185))
  for i,item in enumerate(part):
   x=i%columns*tilew;y=title+i//columns*(tileh+caption)
   with Image.open(R/case/item['file'])as source:resized=ImageOps.contain(source.convert('RGB'),(tilew,tileh),Image.Resampling.LANCZOS);canvas.paste(resized,(x+(tilew-resized.width)//2,y+(tileh-resized.height)//2))
   st=item.get('reviewState')or{};focus=st.get('focus')or{};line=f"#{item['index']:04d} +{item['localTimeMs']/1000:.3f}s A{st.get('cameraFrame','?')} B{st.get('lightFrame','-')}"
   sub=f"{st.get('phase','?')} {st.get('direction','')} {focus.get('focusSource','')} {focus.get('focusOffset','')}"
   draw.text((x+4,y+tileh+3),line,font=small,fill=(245,230,206));draw.text((x+4,y+tileh+20),sub[:48],font=small,fill=(195,204,205));draw.text((x+4,y+tileh+36),f"ink={st.get('ink')} cut={st.get('cut')} gap={item.get('priorGapMs',0):.1f}ms",font=small,fill=(170,181,183))
  dest=folder/f'{pageIndex+1:02d}.jpg';canvas.save(dest,quality=94,subsampling=0);exports.append(str(dest))
 return exports

for case in ['mobile','desktop','mobile-forced-A']:
 d=json.loads((R/case/'receipt.json').read_text());rr=d['trace']['raf'];times=[x['sampleNow']for x in rr];images=[]
 for index,original in enumerate(d['frames']):
  item=dict(original);i=bisect_right(times,item['localTimeMs'])-1;st=rr[i]if i>=0 else{};item['reviewState']={k:st.get(k)for k in ['t','sampleNow','phase','direction','cut','cameraFrame','approachSource','first','second','emphasis','ink','lightFrame','source','lightDirection','hidden','focus','heroForeground']};item['priorGapMs']=0 if index==0 else(item['timestamp']-d['frames'][index-1]['timestamp'])*1000;images.append(item)
  file=R/case/item['file'];manifest['originalImages'].append({'context':case,'file':str(file),'index':index,'timestamp':item['timestamp'],'sha256':hashlib.sha256(file.read_bytes()).hexdigest()})
 first=images[0]['localTimeMs'];seen=set();flow=[]
 for item in images:
  bucket=int((item['localTimeMs']-first)/100)
  if bucket not in seen:seen.add(bucket);flow.append(item)
 ev={x['event']:x['t']for x in d['events']};forwardRange=[ev['forward-gesture']-200,ev['question-arrival']+100];reverseRange=[ev['reverse-A-gesture']-200,ev['hero-return']+100]
 cutTimes=[b['sampleNow']for a,b in zip(rr,rr[1:])if a.get('cut')!=b.get('cut')];gates=[]
 for item in images:
  st=item['reviewState'];t=item['localTimeMs'];f=st.get('cameraFrame',0);focus=st.get('focus')or{};offset=int(focus.get('focusOffset')or-1)
  inEpoch=forwardRange[0]<=t<=forwardRange[1]or reverseRange[0]<=t<=reverseRange[1]
  early=inEpoch and(f<=12 or(not focus.get('hidden',True)and focus.get('focusSource')in ['preroll','release']and 0<=offset<=10))
  near=inEpoch and any(abs(t-c)<=200 for c in cutTimes)
  if early or near:gates.append(item)
 thumb=(288,180)if case=='desktop'else(196,421)
 context={'name':case,'receipt':str(R/case/'receipt.json'),'fullFlowCount':len(images),'tenFPSActualSelectedCount':len(flow),'allRetainedGateCount':len(gates),'movingCadence':d['movingCadence'],'returnOverlayAssertion':d.get('returnOverlayAssertion'),'flowSheets':sheets(case,'flow-10fps',flow,thumb),'gateSheets':sheets(case,'handoff-all-retained',gates,thumb),'flowIndex':[{'index':x['index'],'file':str(R/case/x['file']),'localTimeMs':x['localTimeMs'],'reviewState':x['reviewState']}for x in flow],'gateIndex':[{'index':x['index'],'file':str(R/case/x['file']),'localTimeMs':x['localTimeMs'],'reviewState':x['reviewState']}for x in gates],'losslessCheckpoints':[]}
 for checkpoint in d.get('losslessCanvasCheckpoints',[]):context['losslessCheckpoints'].append({**checkpoint,'file':str(R/case/checkpoint['file'])})
 manifest['contexts'].append(context)
 print(json.dumps({'context':case,'fullFrames':len(images),'tenFPSActual':len(flow),'gateFrames':len(gates),'flowSheets':len(context['flowSheets']),'gateSheets':len(context['gateSheets']),'checkpoints':len(context['losslessCheckpoints'])}))
manifest['originalImageCount']=len(manifest['originalImages']);(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
forced=manifest['contexts'][-1];items=[{'index':x['frame'],'file':x['file'],'localTimeMs':x['t'],'reviewState':{'cameraFrame':x['frame'],'phase':x['phase'],'ink':x['ink'],'cut':x['cut'],'focus':x['focus']},'priorGapMs':0}for x in forced['losslessCheckpoints']]
# Endpoint index uses the exact PNG files as its sources, not JPEG screenshots.
checkpointRoot=OUT/'mobile-forced-A/lossless-checkpoints';checkpointRoot.mkdir(parents=True,exist_ok=True)
page=Image.new('RGB',(960,1128),(9,14,15));draw=ImageDraw.Draw(page)
for i,x in enumerate(forced['losslessCheckpoints']):
 with Image.open(x['file'])as source:im=ImageOps.contain(source.convert('RGB'),(480,512),Image.Resampling.LANCZOS)
 px=i%2*480;py=i//2*564;page.paste(im,(px,py));draw.text((px+6,py+514),f"F{x['frame']} | ink={x['ink']} | {x['field']}",font=font,fill=(244,237,221));draw.text((px+6,py+536),Path(x['file']).name,font=small,fill=(175,190,190))
page.save(checkpointRoot/'index.png');(checkpointRoot/'index.json').write_text(json.dumps({'checkpoints':forced['losslessCheckpoints'],'missing':[],'originalPNGsUntouched':True},indent=2)+'\n')
(OUT/'README.md').write_text(f'''# Actual {R.name} optical evidence

All{manifest['originalImageCount']:,} original delivered screenshots and their timestamps are preserved and checksummed in manifest.json. Flow sheets select the first actual screenshot in each100ms bucket; empty buckets are not filled. Handoff sheets retain every selected early forward/reverse gate screenshot without downsampling. Labels identify actual image index,time,logical source state and capture gap.

Native screenshots are JPEG94 compositor captures. Exact forced-A canvas checkpointsF60,F150,F240,F299 are separate lossless PNGs with field,ink and pose metadata. These correctness readbacks occurred only during the forced optical context,never timing. Static hold intervals may produce no new paint and are represented by PNG endpoints. Larger moving capture gaps remain in the receipts and must not be interpreted as proof of perfection or automatically blamed on the product.

Start with each context's handoff-all-retained sheets for the repaired dark dip,then flow-10fps. The native/forced checkpoint index is mobile-forced-A/lossless-checkpoints/index.png; original PNG paths and metadata are in its index.json.
''')
print(json.dumps({'manifest':str(OUT/'manifest.json'),'originalImages':manifest['originalImageCount'],'checkpointIndex':str(checkpointRoot/'index.png')}))
