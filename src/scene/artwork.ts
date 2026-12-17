import * as THREE from 'three';
import { visual } from '../visual';
import { makeRibbon, TAU } from './geometry';
import { aureole, filaments, stardust } from './matter';
import { ribbonVertex,ribbonFragment } from './shaders';
import {scattering} from './anomaly-field';
import {fanVolume} from './pink-field';

export function makeArtwork(compact:boolean){
  const group=new THREE.Group();
  const exposure=new THREE.Uniform(0),flow=new THREE.Uniform(0),pink=new THREE.Uniform(0);
  const pinkFan=new THREE.Uniform(new THREE.Vector4(0,0,1,-16));
  const fan=fanVolume(pink,pinkFan,flow);
  const vapor=aureole(exposure),dust=stardust(compact,exposure),mist=scattering(exposure,flow);
  const ribbon=new THREE.ShaderMaterial({
    vertexShader:ribbonVertex,fragmentShader:ribbonFragment,
    uniforms:{time:flow,iridescence:{value:visual.iridescence},glow:{value:visual.glow},exposure,pink,pinkFan},
    side:THREE.DoubleSide,forceSinglePass:true,depthWrite:false,depthTest:false,transparent:true
  });
  group.add(fan,mist,vapor,new THREE.Mesh(makeRibbon(),ribbon),filaments(exposure,flow),dust);
  return {group,
    pink(level:number,x:number,y:number,radius:number,depth:number,withVolume=true){
      pink.value=level;pinkFan.value.set(x,y,radius,depth);fan.visible=level>0 && withVolume;
    },
    anomaly(level:number){exposure.value=level;mist.visible=level>0;},
    sampling(pixelRatio:number,pixelsPerWorldUnit:number){
      dust.material.uniforms.pixel.value=pixelRatio;
      dust.material.uniforms.scale.value=Math.min(1.4,Math.max(.68,pixelsPerWorldUnit/110));
      vapor.material.uniforms.worldPixels.value=pixelsPerWorldUnit*pixelRatio;
    },
    time(seconds:number){
      flow.value=seconds*TAU/visual.flowPeriod;
      dust.material.uniforms.clock.value=seconds*TAU/visual.breathingPeriod;
    }
  };
}

