"""Restore exact approved B02; motion-compensate uploaded24fps into60fps."""
from pathlib import Path
import sys,json,hashlib,time,subprocess,importlib.util
import numpy as np
from PIL import Image
sys.path[:0]=['/workspace/eva-runner-final/tools/vfi-python','/workspace/eva-runner-final/tools/python','/workspace/eva-runner-final/tools/Practical-RIFE','/workspace/eva-runner-final/tools/rife425']
import cv2,torch
from train_log.IFNet_HDv3 import IFNet

Q=Path(__file__).parent;R=Path('/workspace/eva-runner-final/hd-runner-completion')
OLD=Path('/workspace/eva-runner-final/QA/runner-owner-clip-20261208')
spec=importlib.util.spec_from_file_location('prior',OLD/'produce.py');prior=importlib.util.module_from_spec(spec);spec.loader.exec_module(prior)
O=R/'public/art/runner-scroll/owner-524b-restored-20261208';O.mkdir(exist_ok=True)
SOURCE=R/'public/art/runner-scroll/owner-524b-20261208/master-original.mp4'
FIELD=(12,16,17);W,H=1920,1080
cv2.setNumThreads(1);torch.set_num_threads(2);torch.set_num_interop_threads(1)
M=np.array(json.loads((Q/'registration.json').read_text())['rawToApprovedB0'],np.float32)
MODEL=Path('/workspace/eva-runner-final/tools/rife425/train_log/flownet.pkl')
model=IFNet().eval();state=torch.load(MODEL,map_location='cpu',weights_only=True);state={k.removeprefix('module.'):v for k,v in state.items()};model.load_state_dict({k:state[k]for k in model.state_dict()},strict=True)
GRID=np.mgrid[0:H,0:W].astype(np.float32);gx=GRID[1];gy=GRID[0]

def tensor(a):
    # Infer flow at640x360; photograph is ALWAYS sampled at full1920x1080.
    small=cv2.resize(a,(640,360),interpolation=cv2.INTER_AREA)
    x=torch.from_numpy(small[:,:,::-1].copy().transpose(2,0,1)).float()[None]/255
    return torch.nn.functional.pad(x,(0,0,0,24),mode='replicate')

def between(a,b,x0,x1,t):
    with torch.inference_mode():
        flows,rawmask,_=model(torch.cat((x0,x1),1),timestep=float(t),scale_list=[16,8,4,2,1])
        flow=flows[-1][0,:,:360,:640].permute(1,2,0).numpy()
        mask=torch.sigmoid(rawmask)[0,0,:360,:640].numpy()
    flow=cv2.resize(flow,(W,H),interpolation=cv2.INTER_LINEAR)*3
    mask=cv2.resize(mask,(W,H),interpolation=cv2.INTER_LINEAR)[:,:,None]
    aa=cv2.remap(a,gx+flow[:,:,0],gy+flow[:,:,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    bb=cv2.remap(b,gx+flow[:,:,2],gy+flow[:,:,3],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    return np.rint(aa.astype(np.float32)*mask+bb.astype(np.float32)*(1-mask)).clip(0,255).astype(np.uint8)

def pack(photo,f):
    dst=np.empty((1280,2016,3),np.uint8);dst[:]=FIELD;dst[130:1210,:1920]=photo
    for bit in range(9):
        v=224 if f&(1<<bit)else 32
        dst[bit*16:(bit+1)*16,1984:2000]=v;dst[bit*16:(bit+1)*16,2000:2016]=256-v
    return dst

def run():
    start=time.time();frames=list(prior.frames(SOURCE,limit=120))
    b0=np.array(Image.open(R/'public/art/runner-scroll/review-b02/native-first.png').convert('RGB'))
    # Source RGB/B0 canvas share the measured browser grade before encoding.
    b0enc=np.clip(b0.astype(np.int16)-[1,1,0],0,255).astype(np.uint8)
    p=prior.encode(O/'approach-complete-60-desktop.mp4',2016,1280)
    lasti=-1;modelcalls=0;rows=[];samples=Q/'witness';samples.mkdir(exist_ok=True)
    for f in range(300):
        u=min(f*.4,119);i=int(u);t=u-i
        if i!=lasti:
            a=frames[i];b=frames[min(i+1,119)];x0=tensor(a);x1=tensor(b);lasti=i
        if f>=275:
            image=frames[119]
        elif t<1e-8:image=a
        else:image=between(a,b,x0,x1,t);modelcalls+=1
        image=prior.normalize(image)
        # One constant similarity; no per-frame person mesh/scale wobble.
        image=cv2.warpAffine(image,M,(W,H),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_CONSTANT,borderValue=FIELD)
        k=np.clip((f-275)/24,0,1);k=k*k*(3-2*k)
        if k>0:image=np.rint(image.astype(np.float32)*(1-k)+b0enc.astype(np.float32)*k).astype(np.uint8)
        if f==299:assert np.array_equal(image,b0enc)
        p.stdin.write(pack(image,f).tobytes())
        rows.append({'frame':f,'nativeTime':min(f/60,119/24),'sourcePair':([119,119] if f>=275 else [i,min(i+1,119)]),'fraction':(0.0 if f>=275 else float(t)),'approvedB0Blend':float(k)})
        if f in [0,1,2,3,40,41,42,43,80,81,82,83,120,121,122,123,180,181,182,183,240,241,242,243]or f>=270:
            Image.fromarray(image).resize((960,540),Image.Resampling.LANCZOS).save(samples/f'{f:03}.jpg',quality=93)
        if f%30==29:print(json.dumps({'frame':f,'modelCalls':modelcalls,'elapsedSeconds':round(time.time()-start,1)}),flush=True)
    p.stdin.close();assert p.wait()==0
    subprocess.run(['ffmpeg','-v','error','-y','-threads','2','-i',str(O/'approach-complete-60-desktop.mp4'),'-vf','reverse']+prior.codec()+[str(O/'approach-complete-reverse-60-desktop.mp4')],check=True)
    # Existing fallback path, derived from actual encoded film; B02 remainsimmutable.
    prior.O=O;prior.Q=Q;prior.bank_approach()
    receipt={'status':'ASSETS_READY_REVIEW_PENDING','sourceSHA256':hashlib.sha256(SOURCE.read_bytes()).hexdigest(),'originalFPS':24,'deliveryFPS':60,'durationSeconds':5,'sourceTimeRate':1,'interpolation':'RIFE4.25flowandvisibility640x360; onefullHDsourceRGBresample; no generatedbody','modelSHA256':hashlib.sha256(MODEL.read_bytes()).hexdigest(),'modelCalls':modelcalls,'uniformSourceRegistration':M.tolist(),'heldTailFrames':[275,299],'actualApprovedB0At299BeforeEncode':True,'approvedB02MediaUnchanged':True,'credits':0,'frameMap':rows,'files':[{'path':str(p.relative_to(O)),'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}for p in sorted(O.rglob('*'))if p.is_file()]}
    (Q/'ASSETS.json').write_text(json.dumps(receipt,indent=2)+'\n');print('READY',flush=True)

if __name__=='__main__':run()
