from pathlib import Path
import importlib.util,subprocess,json,hashlib,sys,shutil
import numpy as np
from PIL import Image
sys.path.insert(0,'/workspace/eva-runner-final/tools/python')
import cv2
Q=Path(__file__).parent;R=Path('/workspace/eva-runner-final/hd-runner-completion')
O=R/'public/art/runner-scroll/owner-524b-restored-20261208'
FAILED=Q/'rejected-tail-media'
if O.exists()and not FAILED.exists():shutil.move(O,FAILED)
O.mkdir(exist_ok=True)
for name in ['ASSETS.json','independent-media-review.json','actual-hold.png']:
    p=Q/name
    if p.exists():shutil.copyfile(p,Q/('rejected-tail-'+name))
if(Q/'independent-contacts').exists()and not(Q/'rejected-tail-contacts').exists():shutil.move(Q/'independent-contacts',Q/'rejected-tail-contacts')
spec=importlib.util.spec_from_file_location('prior',Q.parent/'runner-owner-clip-20261208/produce.py');p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)
SOURCE=R/'public/art/runner-scroll/owner-524b-20261208/master-original.mp4'
last=None
for im in p.frames(SOURCE,limit=120):last=im
M=np.array(json.loads((Q/'registration.json').read_text())['rawToApprovedB0'],np.float32)
held=cv2.warpAffine(p.normalize(last),M,(1920,1080),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_CONSTANT,borderValue=(12,16,17))
Image.fromarray(held).save(Q/'registered-raw119-intact.png')
enc=p.encode(O/'approach-complete-60-desktop.mp4',2016,1280)
for f,a in enumerate(p.frames(FAILED/'approach-complete-60-desktop.mp4',2016,1280)):
    dst=np.clip(a.astype(np.int16)+[1,1,0],0,255).astype(np.uint8)
    if f>=275:dst[130:1210,:1920]=held
    enc.stdin.write(dst.tobytes())
enc.stdin.close();assert enc.wait()==0
subprocess.run(['ffmpeg','-v','error','-y','-threads','2','-i',str(O/'approach-complete-60-desktop.mp4'),'-vf','reverse']+p.codec()+[str(O/'approach-complete-reverse-60-desktop.mp4')],check=True)
p.O=O;p.Q=Q;p.bank_approach()
x=json.loads((Q/'rejected-tail-ASSETS.json').read_text());x.update(status='INTACT_HOLD_ASSETS_READY_REVIEW_PENDING',actualApprovedB0At299BeforeEncode=False,heldTail='Registeredoriginalraw119heldintact275..299; no B0convergence; originalB02mix0..84lightingframes',revision=2)
for row in x['frameMap']:
    row['approvedB0Blend']=0
    if row['frame']>=275:row['nativeTime']=119/24;row['sourcePair']=[119,119];row['fraction']=0
x['files']=[{'path':str(f.relative_to(O)),'bytes':f.stat().st_size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()}for f in sorted(O.rglob('*'))if f.is_file()]
(Q/'ASSETS.json').write_text(json.dumps(x,indent=2)+'\n');print('INTACT HOLD READY',flush=True)
