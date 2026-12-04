import json,math,os
from pathlib import Path
from bisect import bisect_right
from PIL import Image,ImageDraw,ImageFont,ImageOps
R=Path(os.environ.get('EVA_OPTICAL_OUT','/workspace/eva-runner-final/QA/playback/optical-ui-v7'));OUT=R/'return-contacts';OUT.mkdir(exist_ok=True)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13)
manifest={'receipt':str(R/'preflight.json'),'method':'Actual V7 retained screenshots,not fabricated uniformframes. Ordered return excerpt uses one actual image per100msbucket; cut proof preserves every retained image around the boundary. Coverage ends at the real recorderstop.','contexts':[]}
def render(name,tag,items,w,h):
 target=OUT/name/tag;target.mkdir(parents=True,exist_ok=True);cols=4;rows=3;cap=cols*rows;files=[]
 for page,start in enumerate(range(0,len(items),cap)):
  part=items[start:start+cap];im=Image.new('RGB',(cols*w,45+math.ceil(len(part)/cols)*(h+48)),(9,14,15));dr=ImageDraw.Draw(im);dr.text((8,8),name+' / '+tag+' / '+str(page+1),font=font,fill=(246,238,223))
  for i,x in enumerate(part):
   px=i%cols*w;py=45+i//cols*(h+48)
   with Image.open(R/name/x['file'])as source:scaled=ImageOps.contain(source.convert('RGB'),(w,h),Image.Resampling.LANCZOS);im.paste(scaled,(px+(w-scaled.width)//2,py+(h-scaled.height)//2))
   st=x['state'];n=st.get('native')or{};dr.text((px+4,py+h+3),f"#{x['index']} {x['afterCutMs']:+.0f}ms A{st.get('cameraFrame')} arc={st.get('arcShow')}",font=font,fill=(245,235,215));dr.text((px+4,py+h+23),f"{st.get('cut')} n={n.get('currentTime',0):.3f} paused={n.get('paused')}",font=font,fill=(180,200,203))
  file=target/f'{page+1:02d}.jpg';im.save(file,quality=95,subsampling=0);files.append(str(file))
 return files
for name in ['mobile','desktop','mobile-forced-A']:
 d=json.loads((R/name/'receipt.json').read_text());rr=d['trace']['raf'];times=[x['sampleNow']for x in rr];cut=d['returnOverlayAssertion']['cutExitMs'];selected=[]
 for x in d['frames']:
  if cut-250<=x['localTimeMs']<=cut+2200:
   i=bisect_right(times,x['localTimeMs'])-1;st=rr[i]if i>=0 else{};selected.append({**x,'afterCutMs':x['localTimeMs']-cut,'state':{k:st.get(k)for k in ['t','sampleNow','cut','cameraFrame','arcShow','native','focus','phase','heroForeground']}})
 buckets=set();sparse=[]
 for x in selected:
  b=int((x['localTimeMs']-(cut-250))/100)
  if b not in buckets:buckets.add(b);sparse.append(x)
 boundary=[x for x in selected if -200<=x['afterCutMs']<=350]
 w,h=(360,225)if name=='desktop'else(196,421)
 entry={'context':name,'literalAssertion':d['returnOverlayAssertion'],'actualPostcutCoverageMs':d['frames'][-1]['localTimeMs']-cut,'orderedReturnSheets':render(name,'postcut-actual-10fps',sparse,w,h),'everyRetainedCutSheets':render(name,'cut-every-retained',boundary,w,h),'orderedIndex':sparse,'boundaryIndex':boundary};manifest['contexts'].append(entry)
 print(json.dumps({k:entry[k]for k in ['context','actualPostcutCoverageMs','orderedReturnSheets','everyRetainedCutSheets']}))
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');print(str(OUT/'manifest.json'))
