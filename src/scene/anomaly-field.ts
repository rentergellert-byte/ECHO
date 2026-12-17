import * as THREE from 'three';
import {surface} from './geometry';

export const anomalyCenter=surface(0,0).lerp(surface(Math.PI,0),.5);
const reach=new THREE.Vector3(3.52,2.04,3.85);
const strandReach=5.7;
export const strandInfluence=(distance:number)=>1-THREE.MathUtils.smoothstep(distance,.15,strandReach);
export const strandGLSL=`
  float strandInfluence(float d){return 1.-smoothstep(.15,${strandReach.toFixed(2)},d);}
  float signalWave(float d,float sheet,float flow){
    float phase=3.15*d-9.3*flow+.59*sin(.93*d-3.1*flow+sheet)+.33*sheet;
    return pow(.5+.5*cos(phase),3.)*(.83+.17*sin(1.2*d-4.6*flow+sheet));
  }`;

// Use the same finite volume for canvas materials and orbiting HTML nodes.
export function incidentAt(point:THREE.Vector3){
  const r=Math.hypot((point.x-anomalyCenter.x)/reach.x,(point.y-anomalyCenter.y)/reach.y,(point.z-anomalyCenter.z)/reach.z);
  return 1-THREE.MathUtils.smoothstep(r,.10,1);
}
const tuple=(v:THREE.Vector3)=>v.toArray().map(n=>n.toFixed(6)).join(',');
export const incidentGLSL=`
  float incidentAt(vec3 point){
    vec3 p=(point-vec3(${tuple(anomalyCenter)}))/vec3(${tuple(reach)});
    return 1.-smoothstep(.10,1.,length(p));
  }`;

export const valueNoiseGLSL=`
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise2(vec2 p){
    vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }`;

export function scattering(exposure:THREE.Uniform<number>,flow:THREE.Uniform<number>){
  const volume=new THREE.Group();
  const geometry=new THREE.PlaneGeometry(7.4,4.05);
  for(const front of [false,true]){
    const material=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,depthTest:false,
      uniforms:{exposure,flow,front:{value:Number(front)}},
      vertexShader:`varying vec2 p,raySlope;
        void main(){
          p=position.xy;
          vec3 ray=inverse(mat3(modelViewMatrix))*vec3(0.,0.,1.);
          raySlope=ray.xy/ray.z;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec2 p,raySlope;
        uniform float exposure,flow,front;
        ${valueNoiseGLSL}
        void main(){
          vec2 extent=mix(vec2(3.62,1.96),vec2(2.74,1.58),front);
          float falloff=1.-smoothstep(.05,1.,length(p/extent));
          if(falloff<=0.)discard;
          vec2 drift=vec2(.16*sin(flow*.85),.11*cos(flow*.7));
          float density=0.;
          // Integrate across the thickness of each stream. The rear stream runs
          // along the underpass, the nearer one follows the rising overpass.
          for(int i=0;i<3;i++){
            float z=(float(i)-1.)*.32;
            vec2 q=p+z*raySlope;
            float axis=q.y-mix(-.43,.50,front)*q.x;
            vec2 grain=vec2(q.x*1.7,axis*3.6)+vec2(z*1.3,front*3.7)+drift;
            float warp=noise2(grain*.63+.31);
            float grainLight=.68*noise2(grain+1.9*warp)+.32*noise2(2.8*grain-warp);
            float bend=axis+.27*sin(2.4*q.x+z+front*3.)+.65*(warp-.5)+z*.43;
            float mist=exp(-3.3*bend*bend);
            float filament=bend+.14*sin(4.1*q.x+2.2*warp);
            float thread=exp(-58.*filament*filament);
            density+=(.38*mist+.38*thread)*(.25+.95*smoothstep(.22,.79,grainLight))/3.;
          }
          float nucleus=exp(-dot(p*vec2(1.55,2.35),p*vec2(1.55,2.35)));
          float pulse=.96+.04*sin(7.6*flow+.70*sin(3.1*flow));
          float opticalDepth=exposure*pulse*falloff*(density+.24*nucleus)*mix(.82,.44,front);
          vec3 tint=mix(vec3(.66,.134,.18),vec3(.97,.31,.30),front*.70+nucleus*.26);
          gl_FragColor=vec4(tint,1.-exp(-opticalDepth));
        }`
    });
    const cloud=new THREE.Mesh(geometry,material);
    cloud.position.z=front?.85:-1.18;
    cloud.renderOrder=front?1:-2;
    volume.add(cloud);
  }
  volume.position.copy(anomalyCenter);volume.visible=false;
  return volume;
}
