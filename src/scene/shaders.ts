import {incidentGLSL,strandGLSL,valueNoiseGLSL} from './anomaly-field';
import {fanGLSL} from './pink-field';

export const ribbonVertex = /* glsl */`
attribute vec4 aFrame;
attribute float aPath;
varying vec4 frame;
varying vec3 place;
varying vec4 viewPath;
void main() {
  frame=aFrame;
  place=position;
  vec4 viewPosition=modelViewMatrix*vec4(position,1.);
  viewPath=vec4(viewPosition.xyz,aPath);
  gl_Position=projectionMatrix*viewPosition;
}`;
export const ribbonFragment = /* glsl */`
precision highp float;
uniform float time;
uniform float iridescence;
uniform float glow;
uniform float pink;
uniform vec4 pinkFan;
varying vec4 viewPath;
uniform float exposure;
varying vec4 frame;
varying vec3 place;
${valueNoiseGLSL}
${incidentGLSL}
${strandGLSL}
${fanGLSL}
float strands(float coordinate, float frequency, float sharpness){
  float k=coordinate*frequency;
  float aa=max(fwidth(k),.011);
  float line=1.-smoothstep(sharpness,sharpness+aa,abs(fract(k+.5)-.5));
  return mix(line,sharpness*2.,smoothstep(.28,.75,aa));
}
void main(){
  float t=atan(frame.y,frame.x); if(t<0.) t+=6.283185307;
  float w=dot(frame.zw,vec2(cos(t*.5),sin(t*.5)));
  float a=abs(w);
  // The signed offsets change sides after a full revolution; the visible weave is periodic.
  float drift=.18*sin(2.5*t+time+.9*w*w)+.095*sin(4.5*t-time*.6+2.3*w*w);
  float field=w*(.93+.22*sin(3.*t+.7)+.12*cos(5.*t-time))+drift;
  float warp=.097*sin(3.5*t+.3+6.*w*w)+.045*sin(5.5*t-time*.6+13.*w*w);
  float incident=exposure*incidentAt(place);
  warp+=incident*.021*sin(1.5*t-time*.29+.8*w*w)*(.65+.35*cos(6.*w*w));
  float cords=strands(field+warp,10.5,.019);
  float silk=strands(field+.37*warp+.045*sin(11.*field),35.,.036);
  float gauze=strands(w+.22*sin(t*.5+time)*cos(4.*w*w+2.*t),73.,.033);
  float body=1.-smoothstep(.79,1.,a);
  float endFade=1.-smoothstep(.965,1.,a);
  vec2 nc=place.xy*vec2(1.3,2.8)+frame.zw*4.+time*.12;
  float cloud=noise2(nc)*.49+noise2(nc*2.8+.31)*.32+noise2(nc*7.3)*.19;
  float grain=noise2(place.xy*vec2(90.,113.)+frame.zw*86.);
  float veins=.5+.5*cos(17.*field+2.4*cos(1.5*t-time));
  float ridge=exp(-pow((abs(w)-.887)/.042,2.));
  float seam=exp(-pow((abs(w)-.952)/.013,2.));
  float flare=.5+.5*sin(2.*t+.4+1.0*cos(3.*t-time*.31));
  float front=smoothstep(-1.35,1.25,place.z);
  float grazing=1.-abs(normalize(cross(dFdx(place),dFdy(place))).z);
  float crossing=exp(-place.x*place.x/(1.36*1.36));
  float shadow=(1.-front)*crossing;
  float light=(.44+.39*front+.23*flare+.13*grazing)*(1.-.37*shadow);
  float haze=smoothstep(.23,.80,cloud);
  float radiance=.105+.28*haze+.11*veins*veins+(.18*cords+.29*silk+.15*gauze)*(.25+1.3*haze);
  radiance+=(.21*ridge+.65*seam)*(.4+1.4*haze);
  float core=exp(-pow((field+.39*sin(.5*t-time*.4)+warp)/.21,2.));
  float fold=exp(-pow((abs(field+.52*cos(1.5*t+.6))-.19)/.055,2.));
  radiance+=.47*core*(.34+.92*haze)+.16*fold*(.5+.5*flare);
  vec3 pearl=vec3(.86,.90,.99);
  float warm=smoothstep(.25,.94,sin(2.*t-.33)+.28*w*cos(.5*t));
  vec3 spectral=mix(vec3(.59,.73,1.),vec3(1.,.84,.66),warm);
  spectral=mix(spectral,vec3(.75,.66,.96),.32*(1.-warm)*sin(t)*sin(t));
  vec3 tint=mix(pearl,spectral,iridescence*(.70+.25*veins));
  // Integer harmonics of the orbit close across the half-twisted seam.
  float path=t-time;
  float cool=pow(.5+.5*cos(path),7.);
  float blush=pow(.5-.5*cos(path),9.);
  float catchLight=(.14+.23*silk+.26*ridge+.12*fold)*(1.-.77*incident);
  tint=mix(tint,vec3(.66,.75,1.04),cool*catchLight);
  tint=mix(tint,vec3(1.,.76,.88),blush*catchLight);
  radiance+=.085*(cool+blush)*(.25+silk+ridge+.46*fold);
  float strength=(radiance*.97+.17*grain*grain)*light*endFade*glow;
  strength*=1.-crossing*(.15+.14*(1.-front));
  float alpha=1.-exp(-1.62*strength);
  // Cool occluding body and optically thin, much brighter filaments.
  vec3 shade=mix(tint*.70,tint*1.23,clamp(.34+cords*.5+silk*.26+ridge*.4+core*.55,0.,1.));
  shade=mix(shade,vec3(1.,.985,.962),clamp((seam*.52+cords*.16+core*.22)*light,0.,.8));
  if(exposure>0. || pink>0.){
    float red=0.,rose=0.;
    float inward=.5+.5*w*tanh(-2.6*place.y);
    float rim=ridge*(.35+.65*inward);
    // Keep the specular seam and the brightest core fibers silver.
    float specular=clamp(.73*seam+.60*core*(.35+.65*silk)+.18*front*cords,0.,.90);
    if(exposure>0.){
      float along=exposure*strandInfluence(viewPath.w);
      float wave=signalWave(viewPath.w,frame.x,time);
      float carrier=(.58*cords+.55*silk+.48*fold)*(.29+.71*veins)+.33*rim;
      float transmission=along*(.64+.60*wave)*(.82+.28*haze);
      red=incident*(.042+.17*rim)+transmission*carrier;
      alpha+=(1.-alpha)*endFade*transmission*(.09*rim+.12*carrier);
    }
    if(pink>0.){
      vec2 ray=viewPath.xy-pinkFan.xy;
      float depth=viewPath.z-pinkFan.w;
      float scatter=fanAt(ray,pinkFan.z)*fanDensity(ray,depth,time);
      rose=pink*scatter*(.27+.16*front+.13*grazing+.12*fold);
    }
    red=min(red,.85)*(1.-specular);
    rose=min(rose,.54)*(1.-specular)*(1.-red)*(.98-.68*incident);
    // Both lights share a single budget at each fiber, including at the crossing.
    vec3 scarlet=mix(vec3(.95,.37,.36),vec3(1.,.52,.48),front);
    shade=shade*(1.-red-rose)+scarlet*red+vec3(1.,.75,.82)*rose;
  }
  gl_FragColor=vec4(shade,alpha*(.60+.40*body));
}`;
export const dustVertex=/* glsl */`
attribute float aSize;
attribute float aSeed;
uniform float pixel;
uniform float scale;
uniform float clock;
uniform float exposure;
varying float lum;
varying float hue;
varying float incident;
${incidentGLSL}
void main(){
  vec4 mv=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=clamp(aSize*pixel*scale,1.,5.8*pixel);
  lum=(.49+.51*aSeed)*(.91+.09*sin(clock+aSeed*60.)) * min(1.,pow(aSize*pixel*scale,2.));
  hue=aSeed;
  incident=exposure*incidentAt(position)*(.30+.70*aSeed);
}`;
export const dustFragment=/* glsl */`
varying float lum;
varying float hue;
varying float incident;
void main(){
  vec2 d=gl_PointCoord-.5;
  float l=exp(-dot(d,d)*15.)*(1.-smoothstep(.24,.5,length(d)));
  vec3 c=mix(vec3(.55,.69,.94),vec3(1.,.86,.72),smoothstep(.57,.97,hue));
  c=mix(c,vec3(1.,.59,.62),incident*.68);
  gl_FragColor=vec4(c,l*lum*(.76+.13*incident));
}`;

