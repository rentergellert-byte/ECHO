import * as THREE from 'three';
import { arcParameter, crossingDistance, surface, TAU } from './geometry';
import { makeArtwork } from './artwork';
import { skyDepth } from './sky-depth';
import { fitHitAreas } from './hit-areas';
import { visual as v } from '../visual';
import {anomalyCenter,incidentAt,strandInfluence} from './anomaly-field';
import {fanAt,pinkBreath,pinkHeight,pinkRadius} from './pink-field';

type AtlasOptions = {
  canvas:HTMLCanvasElement; nodes:HTMLElement[]; sky:HTMLElement;
};
export type FieldLighting='unlit'|'unfolding'|'lit';
export function mountAtlas({canvas,nodes,sky}:AtlasOptions) {
  const camera=new THREE.OrthographicCamera(-6,6,3,-3,.1,60);
  camera.position.z=16;camera.updateMatrixWorld();
  const scene=new THREE.Scene();
  let renderer:THREE.WebGLRenderer|undefined;
  const options={alpha:true,antialias:true,powerPreference:'low-power' as const};
  const gl=canvas.getContext('webgl2',options) as WebGL2RenderingContext|null;
  if(gl) try { renderer=new THREE.WebGLRenderer({canvas,context:gl,...options}); }catch{ /* retain the baked art plate */ }
  const fallback=document.querySelector<HTMLElement>('#plate')!;
  const fanNear=document.querySelector<HTMLElement>('.pink-fan')!;
  const fanFar=document.querySelector<HTMLElement>('.pink-fan-depth')!;
  const fanLayers=[fanFar,fanNear];
  const art=renderer?makeArtwork(innerWidth<700):null;
  const depth=renderer?skyDepth():null;
  if(depth)scene.add(depth.points);
  const group=art?.group??new THREE.Group();scene.add(group);
  renderer?.setClearColor(0,0);
  document.documentElement.dataset.render=renderer?'webgl':'plate';
  let width=0,height=0,portrait=false,unit=100,anchorY=0;
  let age=0,orbit=0,lastPaint:number|null=null,raf=0,motion=true,overlay=false;
  const pointer=new THREE.Vector2(), view=new THREE.Vector2(), pp=new THREE.Vector3();
  const screen=nodes.map(()=>({x:0,y:0}));
  let anomaly:HTMLElement|null=null,drift=1,labelAge=0;
  let irradiated=false,exposure=0;
  let extras:HTMLElement[]=[],pinkTarget=0,pinkLight=0;
  const reflection=nodes.map(()=>({level:-1,x:0,y:0,pink:-1,bearing:-1}));
  const getHits=()=>(anomaly?[...nodes,anomaly]:nodes).map(node=>node.querySelector<HTMLElement>('.hit'));
  const getLabelWidths=()=>nodes.map(node=>node.querySelector<HTMLElement>('.tag')?.offsetWidth??0);
  let hits=getHits(),labelWidths=getLabelWidths();
  let dpr=1, slowFrames=0, baseRoll=0;
  function layout(){
    if(!canvas.clientWidth||!canvas.clientHeight)return;
    width=canvas.clientWidth;height=canvas.clientHeight;
    labelWidths=getLabelWidths();
    portrait=width/height<.84;
    baseRoll=portrait?v.portraitRoll:v.desktopRoll;
    group.scale.set(1,portrait?1.37:1,1);
    group.rotation.set(0,0,baseRoll);
    group.updateMatrixWorld();
    const frame=portrait?v.portraitFrame:v.desktopFrame;
    unit=Math.min(width*(portrait?v.portraitWidthFraction:v.widthFraction)/frame.width,height*(portrait?.54:.62)/frame.height);
    anchorY=height*(portrait?.545:.555);
    depth?.layout(width,height,unit,anchorY);
    camera.left=-width/(2*unit);camera.right=-camera.left;
    camera.top=anchorY/unit;camera.bottom=-(height-anchorY)/unit;camera.updateProjectionMatrix();
    dpr=Math.min(devicePixelRatio||1,portrait?1.65:v.pixelRatioLimit);
    if(renderer){renderer.setPixelRatio(dpr);renderer.setSize(width,height,false);}
    art?.sampling(dpr,unit);
    fallback.style.width=unit*12+'px';fallback.style.height=unit*12+'px';
    fallback.style.top=anchorY+'px';fallback.dataset.orientation=portrait?'portrait':'wide';
    paint(0);
  }
  function setExposure(value:number){
    exposure=value;
    const light=value*value*(3-2*value);
    art?.anomaly(light);
    if(!renderer)fallback.style.setProperty('--field-exposure',light.toFixed(3));
    anomaly?.style.setProperty('--unfold',light.toFixed(3));
  }
  function paint(dt:number){
    dt*=drift;
    if(motion && !overlay){age+=dt;orbit=(orbit+dt)%v.chapterOrbitPeriod;}
    const phase=orbit/v.chapterOrbitPeriod;
    if(renderer){
      const ease=1-Math.exp(-4*dt);
      if(motion && !overlay)view.lerp(pointer,ease);
      group.rotation.set(view.y*v.parallax,view.x*v.parallax,baseRoll+.006*Math.sin(4*TAU*phase));
    }
    group.updateMatrixWorld();
    art?.time(age);
    if(pinkLight<pinkTarget)pinkLight=motion?Math.min(1,pinkLight+dt/3.4):1;
    let fanX=0,fanY=0,fanPixels=1,fanStrength=0;
    if(extras.length){
      pp.copy(anomalyCenter).applyMatrix4(group.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      const centerX=width*.5+pp.x*unit,centerY=anchorY-pp.y*unit;
      const aboveCrossing=pinkHeight(portrait);
      const starY=centerY-aboveCrossing*unit;
      const light=pinkLight*pinkLight*(3-2*pinkLight);
      const radius=pinkRadius(portrait)*(.24+.76*light);
      fanX=centerX;fanY=starY;fanPixels=radius*unit;fanStrength=light*pinkBreath(age);
      art?.pink(fanStrength,pp.x,pp.y+aboveCrossing,radius,pp.z);
      if(pinkTarget && !renderer){
        fallback.style.setProperty('--pink-exposure',String(light));
        for(const layer of fanLayers){
          const near=layer===fanNear;
          const driftPhase=near?age/29:age/43+.41;
          const sway=(near?3.4:-2.6)*Math.sin(driftPhase*TAU);
          layer.style.left=centerX+'px';layer.style.top=starY+'px';
          layer.style.setProperty('--fan-radius',radius*unit+'px');
          layer.style.setProperty('--pink-light',String(fanStrength));
          layer.style.setProperty('--mist-x',sway.toFixed(3)+'%');
          // One cycle travels exactly one tile inside the stationary feathered fan.
          layer.style.setProperty('--mist-y',((driftPhase%1)*36).toFixed(3)+'%');
        }
      }
      extras.forEach((star,i)=>{
        const x=i===0?width*.15:centerX;
        const y=i===0?Math.min(height-140,centerY+unit*(portrait?5.2:2.7)):starY;
        star.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
      });
    }
    if(irradiated && exposure<1)setExposure(motion?Math.min(1,exposure+dt/2.6):1);
    if(!renderer && irradiated){
      const cycle=age/9.9+.06*Math.sin(age*.19);
      fallback.style.setProperty('--signal-step',((cycle%1)*34).toFixed(3)+'%');
    }
    if(anomaly){
      pp.copy(anomalyCenter).applyMatrix4(group.matrixWorld).project(camera);
      const point=screen[nodes.length];
      point.x=(pp.x*.5+.5)*width;point.y=(.5-pp.y*.5)*height;
      anomaly.style.transform='translate('+point.x+'px,'+point.y+'px) translate(-50%,-50%)';
    }
    for(let i=0;i<nodes.length;i++){
      const t=arcParameter(v.orbitOrigin+phase+i/nodes.length);
      surface(t,.12*Math.sin(t*.5),pp);
      const level=irradiated?Math.round((.66*incidentAt(pp)+.34*strandInfluence(crossingDistance(t)))*exposure*64):0;
      pp.applyMatrix4(group.matrixWorld).project(camera);
      const x=(pp.x*.5+.5)*width, y=(.5-pp.y*.5)*height;
      screen[i].x=x;screen[i].y=y;
      const button=nodes[i];
      const cached=reflection[i];
      if(irradiated){
        const origin=screen[nodes.length];
        const dx=origin.x-x,dy=origin.y-y,distance=Math.max(1,Math.hypot(dx,dy));
        const sx=Math.round(50+11*dx/distance),sy=Math.round(50+11*dy/distance);
        if(level!==cached.level || (level && (sx!==cached.x || sy!==cached.y))){
          button.style.setProperty('--incident',String(level/64));
          button.style.setProperty('--source-side',sx+'%');
          button.style.setProperty('--source-height',sy+'%');
          cached.level=level;cached.x=sx;cached.y=sy;
        }
      }
      if(pinkTarget){
        const dx=x-fanX,dy=fanY-y;
        const amount=Math.round(64*fanStrength*fanAt(dx,dy,fanPixels)*(1-.67*level/64));
        const bearing=5*Math.round(Math.atan2(-dx,-dy)*180/Math.PI/5);
        if(amount!==cached.pink || (amount && bearing!==cached.bearing)){
          button.style.setProperty('--pink-reflection',String(amount/64));
          button.style.setProperty('--pink-bearing',bearing+'deg');
          cached.pink=amount;cached.bearing=bearing;
        }
      }
      button.style.transform='translate('+x.toFixed(2)+'px,'+y.toFixed(2)+'px) translate(-50%,-50%)';
      if(labelWidths[i]){
        const flip=x>width/2 && x+labelWidths[i]+42>width-12?'yes':'no';
        const lift=y>height-(height<550?98:132)?'yes':'no';
        if(button.dataset.flip!==flip)button.dataset.flip=flip;
        if(button.dataset.lift!==lift)button.dataset.lift=lift;
      }
    }
    if(anomaly){
      const point=screen[nodes.length];
      labelAge+=dt;
      if(dt===0 || labelAge>.35){
        labelAge=0;
        const exclusion=new DOMRect(point.x-35,point.y-22,70,44);
        const placed:DOMRect[]=[exclusion];
        const boxes=nodes.map(node=>node.querySelector('.tag')?.getBoundingClientRect());
        boxes.forEach((box,i)=>{
          if(!box)return;
          const overlaps=placed.some(rect=>box.left<rect.right+5 && box.right>rect.left-5 && box.top<rect.bottom+3 && box.bottom>rect.top-3);
          nodes[i].toggleAttribute('data-crowded',overlaps);
          if(!overlaps)placed.push(box);
        });
      }
    }
    fitHitAreas(screen,hits);
    if(renderer){
      depth?.update(age,view,exposure,dpr);
      renderer.render(scene,camera);
    }
    if(motion && !overlay && renderer) sky.style.transform='translate('+(-view.x*2.4).toFixed(2)+'px,'+(-view.y*2.4).toFixed(2)+'px)';
  }
  function loop(now:number){
    raf=0;if(document.hidden)return;
    const rate=portrait||!renderer?30:60;
    if(lastPaint===null||now-lastPaint>=1000/rate-1){
      const step=lastPaint===null?0:(now-lastPaint)/1000;
      lastPaint=now;paint(step);
      if(renderer && dpr>1.1 && step>.052 && !document.hidden){
        if(++slowFrames===45){dpr=Math.max(1,dpr*.8);renderer.setPixelRatio(dpr);art?.sampling(dpr,unit);slowFrames=0;}
      }else slowFrames=Math.max(0,slowFrames-1);
    }
    if(motion && !overlay && drift>0)raf=requestAnimationFrame(loop);
  }
  function wake(){if(!raf&&!document.hidden){lastPaint=null;raf=requestAnimationFrame(loop);}}
  window.addEventListener('pointermove',e=>pointer.set(e.clientX/width*2-1,1-e.clientY/height*2),{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;}else wake();});
  const resize=new ResizeObserver(layout);resize.observe(canvas);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer=undefined;document.documentElement.dataset.render='plate';setExposure(exposure);group.rotation.set(0,0,baseRoll);paint(0);});
  canvas.addEventListener('webglcontextrestored',()=>location.reload());
  layout();wake();
  return {
    setExtras(next:HTMLElement[],pink:boolean,unfold=false){
      extras=next;
      if(!pink || !pinkTarget)pinkLight=pink && !unfold?1:0;
      pinkTarget=pink?1:0;
      if(!pink)art?.pink(0,0,0,1,-16);
      canvas.parentElement?.toggleAttribute('data-pink',pink);
      paint(0);wake();
    },
    setAnomaly(star:HTMLElement|null,lighting:FieldLighting){
      anomaly=star;screen.length=nodes.length;
      if(star)screen.push({x:0,y:0});
      irradiated=lighting!=='unlit';
      canvas.parentElement?.toggleAttribute('data-irradiated',irradiated);
      setExposure(lighting==='lit'?1:0);
      hits=getHits();paint(0);
      if(lighting==='unfolding')wake();
    },
    drift(value:number){const stopped=drift===0;drift=value;if(stopped && value>0)wake();},
    fit(){if(canvas.clientWidth!==width || canvas.clientHeight!==height)layout();},
    refreshLabels(){labelWidths=getLabelWidths();paint(0);},
    setNodes(next:HTMLElement[]){nodes=next;for(const sample of reflection){sample.level=-1;sample.pink=-1;}hits=getHits();labelWidths=getLabelWidths();paint(0);},
    overlay(value:boolean){overlay=value;wake();},
    motion(value:boolean){motion=value;if(!value){view.set(0,0);sky.style.transform='none';}paint(0);wake();},
  };
}

