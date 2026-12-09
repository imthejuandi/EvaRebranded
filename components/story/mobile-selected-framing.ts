import media from './mobile-approved-source.json';

/** Uniform cover for the selected portrait, its held picture and registered light.
 * The highest visible hair in the two films is at source row 227. Limit the
 * upper crop to 144 source rows so short viewports keep clearance over it.
 */
export function selectedAperture(width:number,height:number,visibleHeight=height){
 const scale=Math.max(width/1080,height/2320,visibleHeight/2320);
 const x=(width-1080*scale)/2;
 // Keep the original framing while browser chrome resizes, until an edge would show.
 const y=Math.max((height-2320*scale)/2,-144*scale,visibleHeight-2320*scale);
 return {scale,x,y};
}

/** Native720×798 light geometry is measured independently per selected pose.
 * Keep its aspect ratio, position and scale fixed through all light pictures. */
export function selectedLightMatrix(width:number,height:number,visibleHeight=height):number[]{
 const p=selectedAperture(width,height,visibleHeight),m=media.lightToApproach;
 return [m[0]*p.scale,m[1]*p.scale,m[2]*p.scale,m[3]*p.scale,m[4]*p.scale+p.x,m[5]*p.scale+p.y];
}
