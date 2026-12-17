import * as THREE from 'three';
import {makeArtwork} from '../src/scene/artwork';
import {visual} from '../src/visual';
import {anomalyCenter} from '../src/scene/anomaly-field';
import {pinkBreath,pinkHeight,pinkRadius} from '../src/scene/pink-field';
import {filaments} from '../src/scene/matter';

export function bakePlate(portrait:boolean,anomaly=false,pink=false,signalMask=false){
  const camera=new THREE.OrthographicCamera(-6,6,6,-6,.1,60);
  camera.position.z=16;
  const scene=new THREE.Scene(), art=makeArtwork(portrait);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
  renderer.setClearColor(0,0);
  const width=portrait?1440:1920;
  renderer.setSize(width,width,false);
  art.group.scale.y=portrait?1.37:1;
  art.group.rotation.z=portrait?visual.portraitRoll:visual.desktopRoll;
  art.sampling(1,width/12);art.time(0);art.anomaly(anomaly?1:0);scene.add(art.group);
  if(signalMask){
    const threads=filaments(new THREE.Uniform(1),new THREE.Uniform(0));
    threads.material.defines={ECHO_SIGNAL_MASK:1};
    art.group.clear().add(threads);
  }
  if(pink){
    art.group.updateMatrixWorld();camera.updateMatrixWorld();
    const origin=anomalyCenter.clone().applyMatrix4(art.group.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
    // The static ribbon gets the same reflections; CSS supplies moving air on this rendering path.
    art.pink(pinkBreath(0),origin.x,origin.y+pinkHeight(portrait),pinkRadius(portrait),origin.z,false);
  }
  renderer.render(scene,camera);
  const url=renderer.domElement.toDataURL('image/webp',.97);
  renderer.dispose();renderer.forceContextLoss();
  return url;
}
