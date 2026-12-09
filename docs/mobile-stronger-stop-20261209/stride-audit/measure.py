import sys,os,json,hashlib
sys.path.insert(0,'/workspace/eva-runner-final/tools/python')
import cv2,numpy as np
O=os.path.dirname(__file__); P='/workspace/eva-runner-final/hd-runner-completion/public/art/runner-scroll/mobile-black-field-20261209/approach-approved.mp4'
from scipy.optimize import minimize
F=np.load(O+'/frames-small.npz')['frames'];G=[cv2.cvtColor(f,cv2.COLOR_BGR2GRAY) for f in F]; sift=cv2.SIFT_create(nfeatures=1200);kp=[];ds=[]
for g in G:
 k,d=sift.detectAndCompute(g,None);kp.append(k);ds.append(d)
def fit(i,j):
 matches=cv2.BFMatcher().knnMatch(ds[i],ds[j],k=2);m=[a for a,b in matches if a.distance<.72*b.distance]
 a=np.float32([kp[i][x.queryIdx].pt for x in m]);b=np.float32([kp[j][x.trainIdx].pt for x in m])
 if len(a)<4:return None
 aff,inl=cv2.estimateAffinePartial2D(a,b,method=cv2.RANSAC,ransacReprojThreshold=4)
 if aff is None:return None
 good=inl[:,0]>0;a=a[good];b=b[good]
 # Fit strictly uniform scale plus translation, NO rotation/shear/nonuniform scale.
 A=np.zeros((len(a)*2,3));A[0::2,0]=a[:,0];A[1::2,0]=a[:,1];A[0::2,1]=1;A[1::2,2]=1
 p=np.linalg.lstsq(A,b.reshape(-1),rcond=None)[0];s,x,y=p
 M=np.float32([[s,0,x],[0,s,y]]);w=cv2.warpAffine(F[i],M,(540,960))
 # Fixed endpoint head/torso ROIs; exclude black background via target luminance.
 out={'frame':i,'target':j,'scale':float(s),'tx':float(x),'ty':float(y),'feature_inliers':len(a),'feature_residual_px':float(np.mean(np.linalg.norm(a*s+[x,y]-b,axis=1)))}
 for name,(x0,y0,x1,y1) in {'head':(100,380,420,685),'shoulder_torso':(0,685,455,960),'face':(245,430,415,665)}.items():
  mask=G[j][y0:y1,x0:x1]>35;diff=np.abs(w[y0:y1,x0:x1].astype(float)-F[j][y0:y1,x0:x1]);out[name+'_mae_DN']=float(diff[mask].mean())
 out['score']=out['head_mae_DN']+out['shoulder_torso_mae_DN'];return out,w
R=[]
for i in range(0,97):
 r=fit(i,112)
 if r:R.append(r[0])
R.sort(key=lambda r:r['score']);json.dump({'source_sha256':hashlib.sha256(open(P,'rb').read()).hexdigest(),'ranked_uniform_endpoint_fits':R},open(O+'/measurements.json','w'),indent=2)
print(json.dumps(R[:10],indent=2))
# Comparison image at matched uniform framing.
for i in [R[0]['frame'],68,69,70,71,72]:
 r,w=fit(i,112);sheet=np.concatenate([w,F[112],cv2.absdiff(w,F[112])*2],axis=1);cv2.putText(sheet,f'F{i} uniform fit | F112 | absdiff x2',(10,25),cv2.FONT_HERSHEY_SIMPLEX,.7,(255,255,255),1);cv2.imwrite(O+f'/fit-F{i}-F112.jpg',sheet)
