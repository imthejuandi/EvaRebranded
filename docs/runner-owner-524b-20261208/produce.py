"""Owner524b: preserve photographed zoom/cadence; relight exactly its held actor."""
from pathlib import Path
import subprocess, json, hashlib, sys, io, struct
import numpy as np
from PIL import Image
from scipy import ndimage

Q=Path(__file__).parent
R=Path('/workspace/eva-runner-final/hd-runner-completion')
O=R/'public/art/runner-scroll/owner-524b-20261208'
RAW=O/'master-original.mp4'
FIELD=np.array([12,16,17],np.float32)
W,H=1920,1080
N=300

def frames(path,w=W,h=H,limit=None):
    args=['ffmpeg','-v','error','-threads','2','-i',str(path)]
    if limit:args+=['-frames:v',str(limit)]
    p=subprocess.Popen(args+['-f','rawvideo','-pix_fmt','rgb24','-threads','1','pipe:1'],stdout=subprocess.PIPE)
    try:
        while True:
            data=p.stdout.read(w*h*3)
            if not data:break
            assert len(data)==w*h*3
            yield np.frombuffer(data,np.uint8).reshape(h,w,3)
    finally:
        p.stdout.close();assert p.wait()==0

def codec():
    return ['-an','-c:v','libx264','-preset','fast','-crf','12','-profile:v','high','-level:v','5.1','-pix_fmt','yuv420p','-r','60','-fps_mode','cfr','-g','30','-bf','0','-refs','1','-threads','2','-color_primaries','bt709','-color_trc','iec61966-2-1','-colorspace','bt709','-color_range','tv','-movflags','+faststart']

def encode(path,w,h):
    return subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{w}x{h}','-framerate','60','-i','pipe:0','-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709']+codec()+[str(path)],stdin=subprocess.PIPE)

def normalize(a):
    # Only low-light field: all photographed pixels >=32DN remain unchanged.
    t=np.clip((a.max(axis=2).astype(np.float32)-12)/20,0,1)
    t=t*t*(3-2*t)
    return np.rint(FIELD+(a.astype(np.float32)-FIELD)*t[:,:,None]).clip(0,255).astype(np.uint8)

def forward():
    p=encode(O/'approach-complete-60-desktop.mp4',2016,1280)
    f=0;mapping=[]
    for i,a in enumerate(frames(RAW,limit=120)):
        a=normalize(a)
        while f<N and int(f*24/60)==i:
            dst=np.empty((1280,2016,3),np.uint8);dst[:]=FIELD.astype(np.uint8)
            dst[130:1210,:1920]=a
            for bit in range(9):
                v=224 if f&(1<<bit) else 32
                dst[bit*16:(bit+1)*16,1984:2000]=v
                dst[bit*16:(bit+1)*16,2000:2016]=256-v
            p.stdin.write(dst.tobytes());mapping.append(i);f+=1
        if i%24==23:print('Owner native frame',i,'delivery frames',f,flush=True)
    p.stdin.close();assert p.wait()==0 and f==300
    (Q/'native-cadence.json').write_text(json.dumps(mapping)+'\n')
    subprocess.run(['ffmpeg','-v','error','-y','-threads','2','-i',str(O/'approach-complete-60-desktop.mp4'),'-vf','reverse']+codec()+[str(O/'approach-complete-reverse-60-desktop.mp4')],check=True)

def bank_approach():
    D=O/'focus-complete-desktop';D.mkdir(exist_ok=True)
    first=[];last=[]
    for f,a in enumerate(frames(O/'approach-complete-60-desktop.mp4',2016,1280)):
        # Existing browser RGB correction measured on this BT.709 transport.
        photo=np.clip(a[130:1210,:1920].astype(np.int16)+[1,1,0],0,255).astype(np.uint8)
        im=Image.fromarray(photo);small=im.resize((640,360),Image.Resampling.LANCZOS)
        if f%30==0:sheet=Image.new('RGB',(3840,1800),tuple(FIELD.astype(int)))
        sheet.paste(small,((f%6)*640,((f%30)//6)*360))
        if f%30==29:sheet.save(D/f'{f//30:02}.webp',lossless=True,method=3)
        if f<33:first.append(small.copy())
        if f>=273:last.append(small.copy())
        if f==299:
            im.save(O/'approach-complete-hold-60-desktop.png')
            im.save(Q/'actual-hold.png')
    for name,ims in [('native-preroll',first),('native-release',last)]:
        sheet=Image.new('RGB',(3840,360*((len(ims)+5)//6)),tuple(FIELD.astype(int)))
        for i,im in enumerate(ims):sheet.paste(im,((i%6)*640,(i//6)*360))
        sheet.save(D/(name+'.webp'),lossless=True,method=3)

def relight():
    sys.path.insert(0,'/workspace/eva-runner-final/tools/rvm-python')
    import onnxruntime as ort
    a=np.asarray(Image.open(Q/'actual-hold.png').convert('RGB'))
    opts=ort.SessionOptions();opts.intra_op_num_threads=2;opts.inter_op_num_threads=1
    model=Path('/workspace/eva-runner-final/QA/runner-continuation-20261208/semantic/rvm_mobilenetv3_fp32.onnx')
    session=ort.InferenceSession(str(model),opts,providers=['CPUExecutionProvider'])
    states=[np.zeros((1,1,1,1),np.float32)for _ in range(4)]
    for i in range(4):
        inputs={'src':a.astype(np.float32).transpose(2,0,1)[None]/255,'downsample_ratio':np.array([.25],np.float32),**dict(zip(['r1i','r2i','r3i','r4i'],states))}
        result=session.run(['pha','r1o','r2o','r3o','r4o'],inputs);alpha=result[0][0,0];states=result[1:]
    matte=ndimage.gaussian_filter(np.clip(alpha,0,1).astype(np.float32),2.0)
    Image.fromarray(np.rint(matte*255).astype(np.uint8)).save(Q/'lighting-matte.png')
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    wall=np.exp(-((xx-200)/800)**4-((yy-170)/780)**4)
    wall=FIELD+(np.array([215,197,243])-FIELD)*wall[:,:,None]
    # Preserve a faint blue hair rim, without relighting facial anatomy.
    blue=np.clip((a[:,:,2].astype(np.float32)-a[:,:,0].astype(np.float32))/40,0,1)
    gain=.085+.15*blue
    dark=FIELD+(a.astype(np.float32)-FIELD)*gain[:,:,None]
    end=dark*matte[:,:,None]+wall*(1-matte[:,:,None])
    end=np.clip(np.rint(end),0,255).astype(np.uint8)
    Image.fromarray(end).save(O/'hold-native.png')
    Image.fromarray(end).save(Q/'lighting-end.png')
    # Lighting blends one fixed actor. No B02 actor, homography or replacement.
    t=np.clip((np.arange(148)-2)/94,0,1);t=t*t*(3-2*t)
    p=encode(O/'light-60-desktop.mp4',W,H)
    D=O/'backlight-frames/desktop';D.mkdir(parents=True,exist_ok=True)
    keys=[0,21,42,63,84,105,126,147];payload=[];offset=0;keymeta=[]
    for f,blend in enumerate(t):
        im=Image.fromarray(np.rint(a.astype(np.float32)*(1-blend)+end.astype(np.float32)*blend).astype(np.uint8))
        # Same display grade as the A bank.
        rgb=np.asarray(im);p.stdin.write(np.clip(rgb.astype(np.int16)-[1,1,0],0,255).astype(np.uint8).tobytes())
        if f%30==0:sheet=Image.new('RGB',(3840,1800),tuple(FIELD.astype(int)))
        sheet.paste(im.resize((640,360),Image.Resampling.LANCZOS),((f%6)*640,((f%30)//6)*360))
        if f%30==29 or f==147:sheet.save(D/f'{f//30:02}.webp',lossless=True,method=3)
        if f in keys:
            b=io.BytesIO();im.save(b,format='WEBP',lossless=True,method=3);data=b.getvalue();payload.append(data)
            keymeta.append({'frame':f,'offset':offset,'length':len(data)});offset+=len(data)
    p.stdin.close();assert p.wait()==0
    blends=[]
    for f,v in enumerate(t):
        j=int(min(6,max(0,np.searchsorted(keys,f,side='right')-1)));k=j+1
        alpha=float((v-t[keys[j]])/max(1e-9,t[keys[k]]-t[keys[j]]))
        if f==0:j=k=0;alpha=0
        if f==147:j=6;k=7;alpha=1
        blends.append([j,k,max(0,min(1,alpha))])
    data={'version':1,'width':W,'height':H,'frames':148,'fps':60,'keys':keymeta,'blends':blends}
    head=json.dumps(data,separators=(',',':')).encode()
    (O/'lighting-hd.pack').write_bytes(b'EVALIT01'+struct.pack('<I',len(head))+head+b''.join(payload))
    subprocess.run(['ffmpeg','-v','error','-y','-threads','2','-i',str(O/'light-60-desktop.mp4'),'-vf','reverse']+codec()+[str(O/'light-reverse-60-desktop.mp4')],check=True)
    (Q/'lighting.json').write_text(json.dumps({'exposures':(1-t*(1-.085)).tolist(),'exactActorFrame':119,'generatedAnatomy':False,'mattingModelSHA256':hashlib.sha256(model.read_bytes()).hexdigest()})+'\n')

if __name__=='__main__':
    O.mkdir(exist_ok=True)
    forward();bank_approach();relight()
    files=[{'path':str(p.relative_to(O)),'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}for p in sorted(O.rglob('*'))if p.is_file()]
    (Q/'ASSETS.json').write_text(json.dumps({'sourceSHA256':hashlib.sha256(RAW.read_bytes()).hexdigest(),'nativeFrames':120,'originalFPS':24,'deliveryFrames':300,'deliveryFPS':60,'trim':'Only already-held tail120..144 excluded from playback; raw145frame master retained unchanged','sourceTimeRate':1,'generationCredits':0,'files':files},indent=2)+'\n')
    print('Assets ready',sum(x['bytes']for x in files),'bytes',flush=True)
