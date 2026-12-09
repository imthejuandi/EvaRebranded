exec(open(__file__.replace('whole_stride.py','measure.py')).read().split('R=[]')[0])
rows=[]
for j in range(28,113):
 for d in range(28,49):
  i=j-d
  if i<1:continue
  r=fit(i,j)
  if not r:continue
  m,w=r;mask=G[j]>35
  m['foreground_mae_DN']=float(np.abs(w.astype(float)-F[j].astype(float))[mask].mean());rows.append(m)
rows.sort(key=lambda r:r['foreground_mae_DN']);json.dump(rows,open(O+'/all-whole-stride-fit-candidates.json','w'),indent=2)
print(json.dumps(rows[:5],indent=2))
r=rows[0];i,j=r['frame'],r['target'];M=np.float32([[r['scale'],0,r['tx']],[0,r['scale'],r['ty']]])
W=lambda n:cv2.warpAffine(F[n],M,(540,960)).astype(float)
mask=G[j]>35;prev=W(i-1);cur=W(i);nxt=F[j+1].astype(float);native=F[j].astype(float)-F[j-1].astype(float)
extra={'best_pair':[i,j],'removed_frames':j-i,'prior_motion_mae_DN':float(np.abs(cur-prev)[mask].mean()),'native_later_motion_mae_DN':float(np.abs(native)[mask].mean()),'seam_motion_mae_DN':float(np.abs(nxt-cur)[mask].mean()),'velocity_vector_disagreement_mae_DN':float(np.abs(cur-prev-native)[mask].mean())};json.dump(extra,open(O+'/best-whole-stride-neighbors.json','w'),indent=2);print(extra)
sheet=np.concatenate([W(i).astype('uint8'),F[j],cv2.absdiff(W(i).astype('uint8'),F[j])*2],axis=1);cv2.putText(sheet,f'F{i} uniform | F{j} | absdiff x2',(5,25),cv2.FONT_HERSHEY_SIMPLEX,.7,(255,255,255),1);cv2.imwrite(O+'/best-whole-stride.jpg',sheet)
