import sys,os,json,hashlib
sys.path.insert(0,'/workspace/eva-runner-final/tools/python')
import cv2,numpy as np
O=os.path.dirname(__file__); P='/workspace/eva-runner-final/hd-runner-completion/public/art/runner-scroll/mobile-black-field-20261209/approach-approved.mp4'
c=cv2.VideoCapture(P); fs=[]
while True:
 ok,f=c.read()
 if not ok:break
 fs.append(cv2.resize(f,(540,960)))
np.savez_compressed(O+'/frames-small.npz',frames=np.array(fs[:113]))
for a,b in [(0,55),(56,112)]:
 sheet=np.zeros((8*248,8*140,3),np.uint8)
 for n in range(a,b+1):
  i=n-a; im=cv2.resize(fs[n],(136,242));cv2.putText(im,'F%03d'%n,(3,17),cv2.FONT_HERSHEY_SIMPLEX,.5,(0,255,255),1)
  y,x=divmod(i,8);sheet[y*248:y*248+242,x*140:x*140+136]=im
 cv2.imwrite(O+'/contact-%03d-%03d.jpg'%(a,b),sheet,[cv2.IMWRITE_JPEG_QUALITY,88])
print(len(fs))
