import * as THREE from 'three';
import {valueNoiseGLSL} from './anomaly-field';

const outer=Math.cos(85*Math.PI/180), inner=Math.cos(43*Math.PI/180);
export const pinkHeight=(portrait:boolean)=>portrait?4.4:2.6;
export const pinkRadius=(portrait:boolean)=>portrait?10.8:8.65;
export const pinkBreath=(seconds:number)=>.93+.045*Math.sin(seconds*.213)+.025*Math.sin(seconds*.14+.72);

// Keep the projected aperture aligned with the star as the ribbon rolls.
export function fanAt(x:number,y:number,radius:number){
  const d=Math.max(.001,Math.hypot(x,y));
  return THREE.MathUtils.smoothstep(-y/d,outer,inner)*(1-THREE.MathUtils.smoothstep(d/radius,.13,1));
}
export const fanGLSL=`
  float fanAt(vec2 ray,float radius){
    float d=max(length(ray),.001);
    return smoothstep(${outer.toFixed(6)},${inner.toFixed(6)},-ray.y/d)*(1.-smoothstep(.13,1.,d/radius));
  }
  float fanDensity(vec2 ray,float depth,float flow){
    float d=length(ray);
    float angle=atan(ray.x,max(.025,-ray.y));
    float bend=.045*sin(d*.82-flow*1.3+depth)+.034*depth;
    float plume=.5+.5*cos(7.2*(angle+bend)+.93*sin(3.6*angle+depth*.36+flow*.67));
    plume=mix(.54,plume,smoothstep(.18,1.65,d));
    vec2 drift=vec2(.16*sin(flow*1.6+depth),flow*.78-depth*.31);
    vec2 p=vec2((angle+bend)*2.3,d*.64)+drift;
    float haze=.66*noise2(p)+.34*noise2(p*2.5+.42*depth);
    return .23+.37*plume+.54*smoothstep(.19,.86,haze);
  }`;

// Separate the broad backscatter behind the silver from the thinner,
// nearer veil. Each samples a different depth through the same fan.
export function fanVolume(pink:THREE.Uniform<number>,pinkFan:THREE.Uniform<THREE.Vector4>,flow:THREE.Uniform<number>){
  const volume=new THREE.Group(),geometry=new THREE.PlaneGeometry(2,1);
  for(const front of [false,true]){
    const material=new THREE.ShaderMaterial({
      uniforms:{pink,pinkFan,flow,front:{value:Number(front)}},
      transparent:true,depthWrite:false,depthTest:false,
      vertexShader:`uniform vec4 pinkFan;uniform float front;varying vec2 ray;
        void main(){
          ray=vec2(position.x,position.y-.5)*pinkFan.z;
          gl_Position=projectionMatrix*vec4(pinkFan.xy+ray,pinkFan.w+mix(-1.9,1.35,front),1.);
        }`,
      fragmentShader:`uniform vec4 pinkFan;uniform float pink,front,flow;varying vec2 ray;
        ${valueNoiseGLSL}
        ${fanGLSL}
        void main(){
          float envelope=fanAt(ray,pinkFan.z);
          if(envelope<=0.)discard;
          float depth=mix(-1.9,1.35,front);
          float density=.58*fanDensity(ray,depth,flow)+.42*fanDensity(ray,depth+.64,flow);
          float thickness=1.-exp(-4.6*length(ray));
          float tau=pink*envelope*density*thickness*mix(.25,.044,front);
          vec3 tint=mix(vec3(.86,.59,.68),vec3(.99,.78,.83),front);
          gl_FragColor=vec4(tint,1.-exp(-tau));
        }`
    });
    const sheet=new THREE.Mesh(geometry,material);
    sheet.frustumCulled=false;sheet.renderOrder=front?1.5:-3;
    volume.add(sheet);
  }
  volume.visible=false;
  return volume;
}
