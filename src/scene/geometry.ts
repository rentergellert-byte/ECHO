import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import { visual as v } from '../visual';

export const TAU = Math.PI * 2;
export function center(t: number, out = new Vector3()) {
  const s = Math.sin(t), c = Math.cos(t);
  return out.set(v.ringRadius*s, v.lobeHeight*Math.sin(2*t)*(1+.15*s), v.crossingDepth*c+.22*Math.sin(2*t));
}
const tangent = new Vector3(), normal = new Vector3(), binormal = new Vector3();
export function surface(t: number, w: number, out = new Vector3()) {
  const s=Math.sin(t), c=Math.cos(t), s2=Math.sin(2*t), c2=Math.cos(2*t);
  tangent.set(v.ringRadius*c,v.lobeHeight*(2*c2*(1+.15*s)+.15*c*s2),-v.crossingDepth*s+.44*c2).normalize();
  normal.set(-tangent.y,tangent.x,0).normalize();
  binormal.crossVectors(tangent,normal);
  const twist = t*.5 + v.twistPhase - .32*Math.sin(t-.3) + .61*Math.sin(2*t-.55) + .12*Math.sin(3*t+.8);
  const crossing = Math.exp(-((s/.25)**2));
  const width = v.ribbonHalfWidth*(.98+.16*Math.cos(2*t-.7))*(1-v.crossingTaper*crossing);
  center(t,out).addScaledVector(normal,w*width*Math.cos(twist)).addScaledVector(binormal,w*width*Math.sin(twist));
  // A gentle, periodic camber. At the seam (2π,w) is exactly (0,-w).
  return out.addScaledVector(binormal, .075*(1-w*w)*Math.cos(2*t-.5));
}
export function makeRibbon() {
  const steps=768, across=24, stride=across+1;
  const xyz:number[]=[], frame:number[]=[], path:number[]=[], index:number[]=[];
  const p=new Vector3();
  for(let i=0;i<steps;i++){
    const t=TAU*i/steps;
    const distance=crossingDistance(t);
    for(let j=0;j<=across;j++){
      const w=2*j/across-1;
      xyz.push(...surface(t,w,p).toArray());
      path.push(distance);
      // These four coordinates are continuous across the half-twisted seam.
      frame.push(Math.cos(t),Math.sin(t),w*Math.cos(t*.5),w*Math.sin(t*.5));
    }
  }
  const strips:{z:number; indices:number[]}[]=[];
  for(let i=0;i<steps;i++){
    const next=(i+1)%steps, reverse=next===0;
    for(let j=0;j<across;j++){
      const a=i*stride+j, b=a+1, c=next*stride+(reverse?across-j:j), d=c+(reverse?-1:1);
      strips.push({z:(xyz[a*3+2]+xyz[d*3+2])/2,indices:[a,c,b,b,c,d]});
    }
  }
  // Back-to-front compositing keeps the overpass distinct through the translucent weave.
  strips.sort((a,b)=>a.z-b.z).forEach(strip=>index.push(...strip.indices));
  const mesh=new BufferGeometry();
  mesh.setAttribute('position',new Float32BufferAttribute(xyz,3));
  mesh.setAttribute('aFrame',new Float32BufferAttribute(frame,4));
  mesh.setAttribute('aPath',new Float32BufferAttribute(path,1));
  mesh.setIndex(index);
  return mesh;
}
const samples=3072, arc=new Float64Array(samples+1);
const last=center(0), nextPoint=new Vector3();
for(let i=1;i<=samples;i++){
  center(TAU*i/samples,nextPoint);
  arc[i]=arc[i-1]+last.distanceTo(nextPoint);
  last.copy(nextPoint);
}
export function arcParameter(fraction:number){
  const d=((fraction%1+1)%1)*arc[samples];
  let lo=0, hi=samples;
  while(hi-lo>1){const mid=(lo+hi)>>1;if(arc[mid]<d)lo=mid;else hi=mid;}
  return TAU*(lo+(d-arc[lo])/(arc[hi]-arc[lo]))/samples;
}
// Distance along the weave to the nearer of its two passes through EOF.
export function crossingDistance(t:number){
  const at=(((t/TAU)%1+1)%1)*samples, i=Math.floor(at);
  const s=arc[i]+(arc[i+1]-arc[i])*(at-i);
  return Math.min(s,Math.abs(s-arc[samples/2]),arc[samples]-s);
}

