exec(open(__file__.replace('expanded.py','measure.py')).read().split('R=[]')[0])
# Shape-only measurable pose proxy, early uncropped full-body frames0..39.
V=[]
for g in G[:40]:
 mask=(g>65).astype('uint8');n,l,st,c=cv2.connectedComponentsWithStats(mask);k=1+np.argmax(st[1:,4]);x,y,w,h,_=st[k];norm=cv2.resize((l[y:y+h,x:x+w]==k).astype('uint8'),(64,128),interpolation=cv2.INTER_NEAREST)
 # Silhouette horizontal extents at8 equal-height bands, normalized to full body width.
 vec=[]
 for band in range(8):
  yy,xx=np.where(norm[band*16:(band+1)*16]>0);vec.extend([float(xx.min()/64) if len(xx) else 0,float(xx.max()/64) if len(xx) else 0])
 V.append(vec)
V=np.array(V);cad=[]
for d in range(8,33):cad.append({'offset':d,'mean_normalized_silhouette_extent_distance':float(np.mean(np.linalg.norm(V[d:]-V[:-d],axis=1))),'pair_count':len(V)-d})
json.dump({'method':'largest connected luminance>65 silhouette; bounding-box normalize64x128; x extents in8 horizontal bands; Euclidean distance16D; frames0..39 before major crop','per_frame_proxy':V.tolist(),'cadence_by_offset':cad},open(O+'/pose-cadence.json','w'),indent=2)
rows=[]
for j in range(8,113):
 for d in range(8,65):
  i=j-d
  if i<0:continue
  q=fit(i,j)
  if not q:continue
  r,w=q;mask=G[j]>35;r['foreground_mae_DN']=float(np.abs(w.astype(float)-F[j].astype(float))[mask].mean());rows.append(r)
rows.sort(key=lambda r:r['foreground_mae_DN']);json.dump(rows,open(O+'/expanded-all-stride-fit-candidates.json','w'),indent=2)
end=[]
for i in range(112):
 q=fit(i,112)
 if q:end.append(q[0])
end.sort(key=lambda r:r['score']);json.dump(end,open(O+'/expanded-all-earlier-endpoints.json','w'),indent=2)
print(json.dumps({'candidate_count':len(rows),'best_pairs':rows[:8],'best_endpoints':end[:5],'cadence_sorted':sorted(cad,key=lambda r:r['mean_normalized_silhouette_extent_distance'])[:8]},indent=2))
for r in rows[:4]+[end[0]]:
 i,j=r['frame'],r['target'];rr,w=fit(i,j);can=np.concatenate([w,F[j],cv2.absdiff(w,F[j])*2],axis=1);cv2.putText(can,f'F{i} uniform | F{j} | absdiff x2',(5,25),cv2.FONT_HERSHEY_SIMPLEX,.7,(255,255,255),1);cv2.imwrite(O+f'/expanded-F{i}-F{j}.jpg',can)
