import * as THREE from 'three';
import { arcParameter, crossingDistance, surface, TAU } from './geometry';
import { visual as v } from '../visual';
import { dustFragment,dustVertex } from './shaders';
import {incidentGLSL,strandGLSL} from './anomaly-field';

function seeded(seed: number) {
  return () => { seed=(Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296; };
}
export function stardust(reduced:boolean,exposure:THREE.Uniform<number>){
  const count=reduced?v.mobileDustCount:v.dustCount, rand=seeded(19700101);
  const points=new Float32Array(count*3), sizes=new Float32Array(count), seeds=new Float32Array(count);
  const point=new THREE.Vector3();
  for(let i=0;i<count;i++){
    const t=arcParameter(rand());
    const strand=Math.floor(rand()*23)/11-1;
    const mist=rand()<.37;
    let w=strand+.16*Math.sin(t*2.5+strand*3)+.075*Math.cos(t*6.5+strand*6);
    w+=(rand()+rand()-1)*(mist?1.40:.09);
    surface(t,w,point);
    const spread=(mist?.39:.04)*(.45+.55*Math.abs(w));
    point.x+=(rand()+rand()-1)*spread;
    point.y+=(rand()+rand()-1)*spread;
    point.z+=(rand()+rand()-1)*spread*1.8;
    point.toArray(points,3*i);
    sizes[i]=.25+1.95*rand()**4+(rand()>.993?1.45:0);
    seeds[i]=rand();
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(points,3));
  geo.setAttribute('aSize',new THREE.BufferAttribute(sizes,1));
  geo.setAttribute('aSeed',new THREE.BufferAttribute(seeds,1));
  const mat=new THREE.ShaderMaterial({vertexShader:dustVertex,fragmentShader:dustFragment,
    uniforms:{pixel:{value:1},scale:{value:1},clock:{value:0},exposure},transparent:true,
    depthWrite:false,depthTest:false});
  const obj=new THREE.Points(geo,mat);obj.renderOrder=3;
  return obj;
}
// Diffuse starlight scatters around only a few strands. Gaussian sprites provide
// a soft, wide halo without bleaching the fabric through a full-frame bloom pass.
export function aureole(exposure:THREE.Uniform<number>){
  const rand=seeded(4208),positions:number[]=[],colors:number[]=[],radii:number[]=[],opacity:number[]=[];
  const point=new THREE.Vector3();
  for(let i=0;i<1900;i++){
    const t=TAU*rand(), sheet=Math.sin(t*2.5+.4)*.34+(rand()+rand()-1)*1.02;
    surface(t,sheet,point);
    positions.push(...point.toArray());
    const gold=(1+Math.sin(2*t-.65))*.5;
    colors.push(.62+.36*gold,.73+.11*gold,.99-.27*gold);
    radii.push(.32+.81*rand()**1.8);
    const crossing=Math.exp(-((point.x/1.36)**2));
    opacity.push((.017+.026*rand())*(.48+.52*Math.cos(t-1.2)**2)*(1-.33*crossing));
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setAttribute('radius',new THREE.Float32BufferAttribute(radii,1));
  geo.setAttribute('opacity',new THREE.Float32BufferAttribute(opacity,1));
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,vertexColors:true,
    uniforms:{worldPixels:{value:110},exposure},
    vertexShader:`attribute float radius;attribute float opacity;uniform float worldPixels,exposure;
      ${incidentGLSL}
      varying vec3 tint;varying float strength;void main(){
      float spill=exposure*incidentAt(position);
      tint=mix(color,vec3(.99,.46,.54),spill*.61);strength=opacity*(1.+spill*.19);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=radius*worldPixels;}`,
    fragmentShader:`varying vec3 tint;varying float strength;void main(){vec2 p=gl_PointCoord-.5;
      float r=dot(p,p);gl_FragColor=vec4(tint,strength*exp(-15.*r)*(1.-smoothstep(.12,.25,r)));}`});
  const cloud=new THREE.Points(geo,material);cloud.renderOrder=-1;return cloud;
}
// Stray filaments have two turns, following the strip's single boundary.
export function filaments(exposure:THREE.Uniform<number>,flow:THREE.Uniform<number>){
  const rand=seeded(705);
  const positions:number[]=[], colors:number[]=[], paths:number[]=[];
  const p=new THREE.Vector3(), prev=new THREE.Vector3();
  for(let i=0;i<28;i++){
    const side=rand()<.5?-1:1, base=.68+rand()*.69;
    const phase=rand()*TAU;
    for(let j=0;j<=1200;j++){
      const t=j/1200*TAU*2;
      const w=side*(base+.105*Math.sin(2*t+phase)+.065*Math.sin(5*t+phase));
      surface(t,w,p);
      if(j>0){
        positions.push(...prev.toArray(),...p.toArray());
        paths.push(crossingDistance((j-1)/1200*TAU*2),phase,crossingDistance(t),phase);
        const k=(.018+.065*(1+Math.sin(t*3+phase))*.5)*(1.08-Math.abs(base-1.03)*1.65);
        for(let q=0;q<2;q++) colors.push(k*.84,k*.88,k);
      }
      prev.copy(p);
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setAttribute('aPathPhase',new THREE.Float32BufferAttribute(paths,2));
  const mat=new THREE.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,depthTest:false,uniforms:{exposure,flow},
    vertexShader:`attribute vec2 aPathPhase;uniform float exposure,flow; varying float spill,strength; ${strandGLSL}
      void main(){strength=color.b;spill=exposure*strandInfluence(aPathPhase.x)*
        (.30+.70*signalWave(aPathPhase.x,cos(aPathPhase.y),flow))*(.55+.45*cos(aPathPhase.y)*cos(aPathPhase.y));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float spill,strength;
      void main(){vec3 tint=mix(vec3(.81,.84,.96),vec3(1.,.38,.34),spill*.93);
      #ifdef ECHO_SIGNAL_MASK
        gl_FragColor=vec4(vec3(1.),min(1.,strength*17.*spill));
      #else
        gl_FragColor=vec4(tint,strength*(.67+.78*spill));
      #endif
      }`});
  const lines=new THREE.LineSegments(g,mat);lines.renderOrder=2;return lines;
}

