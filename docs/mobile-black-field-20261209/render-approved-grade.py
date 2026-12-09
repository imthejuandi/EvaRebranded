from pathlib import Path
import subprocess,json,hashlib,time
R=Path('/workspace/eva-runner-final/hd-runner-completion');Q=Path(__file__).parent;O=R/'public/art/runner-scroll/mobile-black-field-20261209';O.mkdir(parents=True,exist_ok=True)
old=R/'public/art/runner-scroll/mobile-approved-20261208'
expected={'approach-approved.mp4':'226f3438a8af480a8e7de15e212cf5b79eb0bede5eeb873a6502bbc86313297a','approach-reverse.mp4':'68213ac58c8ac818f24bd4bb4aefbdc3dddc50f9b64589f6993184e4ea24d779'}
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for name,h in expected.items():assert sha(old/name)==h
lut=Q/'approved-black-field-65.cube'
def smooth(v):
 t=max(0.,min(1.,v));return t*t*(3-2*t)
with lut.open('w')as f:
 f.write('TITLE "Approved EVA black field"\nLUT_3D_SIZE 65\nDOMAIN_MIN 0.0 0.0 0.0\nDOMAIN_MAX 1.0 1.0 1.0\n')
 for bi in range(65):
  b=bi/64
  for gi in range(65):
   g=gi/64
   for ri in range(65):
    r=ri/64;m=255*max(r,g,b);red=255*r;a=max(smooth((m-22)/29),smooth((red-16)/20));f.write(f'{r*a:.10f} {g*a:.10f} {b*a:.10f}\n')
rows=[]
for name in expected:
 src=old/name;out=O/name
 cmd=['ffmpeg','-y','-v','error','-i',str(src),'-vf','format=gbrp,lut3d=file='+str(lut)+':interp=tetrahedral,format=yuv420p','-c:v','libx264','-preset','fast','-crf','16','-movflags','+faststart','-an',str(out)]
 start=time.time();subprocess.run(cmd,check=True)
 probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(out)]));v=probe['streams'][0]
 rows.append({'name':name,'path':str(out.relative_to(R)),'sourceSHA256':expected[name],'sha256':sha(out),'bytes':out.stat().st_size,'frames':int(v['nb_frames']),'width':v['width'],'height':v['height'],'fps':v['r_frame_rate'],'duration':probe['format']['duration'],'codec':v['codec_name'],'audioStreams':sum(s['codec_type']=='audio'for s in probe['streams']),'secondsToRender':time.time()-start})
 print(json.dumps(rows[-1]),flush=True)
png=O/'hold-150.png';subprocess.run(['ffmpeg','-y','-v','error','-i',str(O/'approach-approved.mp4'),'-vf','select=eq(n\,150)','-frames:v','1',str(png)],check=True)
rows.append({'name':'hold-150.png','path':str(png.relative_to(R)),'sha256':sha(png),'bytes':png.stat().st_size,'source':'exact decoded graded forward F150'})
manifest={'grade':'Owner-approved65gridLUT: a=max(smoothstep(clamp((255maxRGB-22)/29)),smoothstep(clamp((255R-16)/20)));RGB*=a; B/G/R loops Rfastest; tetrahedral','lutSHA256':sha(lut),'encoding':'FFmpeg format=gbrp,lut3d tetrahedral,format=yuv420p;libx264fastcrf16,+faststart,silent. No resize,retime,warp,rematting.','reproductionReason':'Available Library tool cannot export binary video IDs; explicit authorized deterministic local reproduction used.','providedLibrarySHA256':{'forward':'63a601f163505843e3539a19c72efd83a61fe0524794bcf7fa5a8a3250b1a60c','reverse':'a55fdf9f055a90bc41d72c97600b019d73482b3ad2cff75b07159aeac6627eb8','hold':'fdfa32e3f5406168003c2cfb3b8edd1149f5f6a7d098c0b2941ac0be7ab770ab'},'files':rows,'creditsSpent':0,'originalSourceFilesUnchanged':all(sha(old/n)==h for n,h in expected.items())}
(Q/'DERIVATIVE-MANIFEST.json').write_text(json.dumps(manifest,indent=2)+'\n');print(json.dumps({'complete':True,'files':rows}),flush=True)
