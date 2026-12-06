from pathlib import Path
import sys,json,hashlib
sys.path.insert(0,'/workspace/eva-runner-final/tools/python')
import cv2,numpy as np
from PIL import Image,ImageDraw
R=Path('/workspace/eva-runner-final');O=R/'QA/arm-morph-20261206/source-audit';cv2.setNumThreads(1)
rgb=np.array(Image.open(O/'raw-arm-rgb.png').convert('RGB')).astype(np.float32);field=np.array([9,14,15],np.float32);h,w=rgb.shape[:2]
# A constant-field photographed edge, with no colour-dependent skin/shirt holes.
contrast=np.max(rgb-field,axis=2);binary=(contrast>40).astype('uint8')
# one physical arm+attachment component; fill all enclosed holes then smooth0.8px.
n,l,stats,_=cv2.connectedComponentsWithStats(binary,8);body=(l==1+np.argmax(stats[1:,cv2.CC_STAT_AREA])).astype('uint8');padded=np.pad(body,1);flood=padded.copy();cv2.floodFill(flood,None,(0,0),2);holes=(flood[1:-1,1:-1]==0);body[holes]=1
body=cv2.morphologyEx(body,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
alpha=cv2.GaussianBlur(body.astype(np.float32),(0,0),.8)
# Existing B shoulder/shirt own the left/top attachment. Smooth overlap, no colour cutouts.
y,x=np.mgrid[:h,:w].astype(np.float32)
def s(t):
 t=np.clip(t,0,1);return t*t*(3-2*t)
alpha*=s(x/22)*s(y/18)
# Extend real foreground colour to the matte edge from a5px eroded interior.
core=cv2.erode(body,np.ones((9,9),np.uint8));dist,labels=cv2.distanceTransformWithLabels(1-core,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
ys,xs=np.where(core>0);indices=labels-1;nearest=rgb[ys[indices],xs[indices]]
edge=(dist>0)&(alpha>0);out=rgb.copy();out[edge]=nearest[edge]
rgba=np.dstack([out.clip(0,255).astype('uint8'),np.rint(alpha*255).astype('uint8')]);p=O/'arm-light-handoff-candidate1.png';Image.fromarray(rgba,'RGBA').save(p,compress_level=1)
Image.fromarray(np.uint8(alpha*255)).save(O/'candidate1-alpha.png');lilac=Image.new('RGBA',(w,h),(190,166,224,255));lilac.alpha_composite(Image.open(p));lilac.convert('RGB').save(O/'candidate1-on-lilac.png')
info={'path':str(p),'dimensions':[w,h],'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'originalPhotographUnchangedInterior':True,'interiorRGBChangedPixels':int(np.any(out!=rgb,axis=2)[core>0].sum()),'edgeRGBChangedPixels':int(np.any(out!=rgb,axis=2).sum()),'allEnclosedAlphaHolesFilled':int(holes.sum()),'method':'Constant-field full photographic foreground mask >40nativeRGB codes, largest connected component, fill allholes,3pxclose,0.8pxmatte. Smooth22pxleft/18pxtop attachment to original B.9pxerosion nearest recorded skin edge-color extension only where photographic edge is partially contaminated. No pose/geometry/body synthesis.','limitations':'Threshold matte may slightly tighten native softedge; requires exact B43/58/browser and all148composite review.'}
(O/'candidate1-metadata.json').write_text(json.dumps(info,indent=2));print(json.dumps(info))
