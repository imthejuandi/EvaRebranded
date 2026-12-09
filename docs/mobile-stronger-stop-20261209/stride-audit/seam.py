exec(open(__file__.replace('seam.py','measure.py')).read().split('R=[]')[0])
# Sliding all possible late-stride seam candidates, preserving later endpoint112.
rows=[]
for j in range(80,113):
 for d in range(28,49):
  i=j-d
  if i<0:continue
  r=fit(i,j)
  if r:rows.append(r[0])
rows.sort(key=lambda x:x['score'])
# Fixed transform from matched candidate: measure actual adjacent seam against native neighbor.
def metrics(i,j):
 r,w=fit(i,j);s=r['scale'];x=r['tx'];y=r['ty'];M=np.float32([[s,0,x],[0,s,y]])
 warp=lambda n:cv2.warpAffine(F[n],M,(540,960)).astype(float)
 mask=(G[j]>35)&(np.indices(G[j].shape)[0]>380)
 prev=warp(i-1);curr=warp(i);nxt=F[j+1].astype(float) if j<112 else F[j].astype(float)
 vbefore=curr-prev;native=F[j].astype(float)-F[j-1].astype(float);jump=nxt-curr
 return {'i':i,'j':j,'deleted_frame_count':j-i,'uniform_fit':r,'prior_motion_mae_DN':float(np.abs(vbefore)[mask].mean()),'native_later_motion_mae_DN':float(np.abs(native)[mask].mean()),'proposed_seam_motion_mae_DN':float(np.abs(jump)[mask].mean()),'velocity_vector_disagreement_mae_DN':float(np.abs(vbefore-native)[mask].mean())}
chosen=[metrics(72,111),metrics(73,112),metrics(rows[0]['frame'],rows[0]['target'])]
json.dump({'late_seam_candidates_sorted':rows,'neighbor_motion':chosen,'note':'DN is mean absolute RGB difference on target foreground at540x960. Uniform transform held fixed across each tested neighboring window. A proposed join replaces next original frame with target+1; j112 test joins to exact freeze112. No perceptual equality threshold is assumed.'},open(O+'/seam-measurements.json','w'),indent=2)
print(json.dumps({'best':rows[:3],'neighbors':chosen},indent=2))
# Five-frame matched neighborhood around endpoint stride correspondence73→112.
can=np.zeros((5*480,3*270,3),np.uint8)
r,_=fit(73,112);M=np.float32([[r['scale'],0,r['tx']],[0,r['scale'],r['ty']]])
for z,(i,j) in enumerate(zip(range(69,74),range(108,113))):
 a=cv2.warpAffine(F[i],M,(540,960));b=F[j]
 for k,im in enumerate([a,b,cv2.absdiff(a,b)]):
  im=cv2.resize(im,(270,480));cv2.putText(im, f'F{i} uniform' if k==0 else (f'F{j}' if k==1 else 'absolute difference'),(5,18),cv2.FONT_HERSHEY_SIMPLEX,.5,(255,255,255),1);can[z*480:(z+1)*480,k*270:(k+1)*270]=im
cv2.imwrite(O+'/endpoint-neighbor-window.jpg',can,[cv2.IMWRITE_JPEG_QUALITY,88])
