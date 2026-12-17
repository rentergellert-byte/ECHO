import * as THREE from 'three';

// A single point cloud spans the viewport. Depth controls parallax, drift,
// apparent size and the amount of light scattered around each speck.
export function skyDepth(){
  const geometry=new THREE.BufferGeometry();
  const stars=new Float32Array(2400*3);
  let seed=1701;
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  for(let i=0;i<stars.length;i+=3){
    stars[i]=random();stars[i+1]=random();stars[i+2]=random()**2;
  }
  geometry.setAttribute('position',new THREE.BufferAttribute(stars,3));
  const viewport=new THREE.Vector2(),offset=new THREE.Vector2(),origin=new THREE.Vector2();
  const uniforms={
    viewport:{value:viewport},offset:{value:offset},origin:{value:origin},
    age:{value:0},pixel:{value:1},unit:{value:1},exposure:{value:0}
  };
  const material=new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,depthTest:false,
    vertexShader:`
      uniform vec2 viewport,offset,origin;
      uniform float age,pixel,unit,exposure;
      varying vec4 light;
      void main(){
        float depth=position.z;
        float phase=position.y*160.+position.x*35.;
        float drift=age*(.04+.42*depth);
        vec2 travel=vec2(drift,drift*.34+sin(age*.042+phase)*2.*depth);
        vec2 p=mod(position.xy*(viewport+40.)+travel,viewport+40.)-20.;
        p+=offset*(1.+7.*depth);
        vec2 delta=(p-origin)/unit;
        float field=exposure*(1.-smoothstep(.12,2.7,length(delta)));
        p+=field*(vec2(-delta.y,delta.x)*sin(age*.33+phase)*1.6+delta*2.6);
        gl_Position=vec4(p/viewport*2.-1.,.95,1.);
        gl_PointSize=pixel*(2.5+6.*depth*depth);
        vec3 tint=mix(vec3(.58,.72,1.),vec3(1.,.90,.78),.5+.5*sin(phase));
        tint=mix(tint,vec3(1.,.46,.39),field*.75);
        light=vec4(tint,(.25+.37*depth)*(.89+.11*sin(age*.21+phase)));
      }`,
    fragmentShader:`
      varying vec4 light;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float r=dot(p,p);
        float alpha=exp(-100.*r)+.15*exp(-19.*r);
        gl_FragColor=vec4(light.rgb,light.a*alpha);
      }`
  });
  const points=new THREE.Points(geometry,material);
  points.frustumCulled=false;points.renderOrder=-5;
  return {points,layout(width:number,height:number,scale:number,anchor:number){
    viewport.set(width,height);origin.set(width*.5,height-anchor);uniforms.unit.value=scale;
    geometry.setDrawRange(0,Math.min(stars.length/3,Math.ceil(width*height/640)));
  },update(seconds:number,view:THREE.Vector2,light:number,dpr:number){
    offset.set(-view.x,-view.y);uniforms.age.value=seconds;
    uniforms.exposure.value=light;uniforms.pixel.value=dpr;
  }};
}
