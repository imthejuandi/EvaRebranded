exec(open(__file__.replace('bands.py','measure.py')).read().split('R=[]')[0])
rows=json.load(open(O+'/expanded-all-stride-fit-candidates.json'));results=[]
for lo,hi in [(8,15),(16,20),(21,27),(28,48),(49,64)]:
 r=next(x for x in rows if lo<=x['target']-x['frame']<=hi);i,j=r['frame'],r['target'];rr,w=fit(i,j)
 results.append({'band':[lo,hi],'best_fit':r})
 can=np.concatenate([w,F[j],cv2.absdiff(w,F[j])*2],axis=1);cv2.putText(can,f'F{i} uniform | F{j} | absdiff x2',(5,25),cv2.FONT_HERSHEY_SIMPLEX,.7,(255,255,255),1);cv2.imwrite(O+f'/band-{lo}-{hi}-F{i}-F{j}.jpg',can)
json.dump(results,open(O+'/expanded-band-best.json','w'),indent=2);print(json.dumps(results,indent=2))
