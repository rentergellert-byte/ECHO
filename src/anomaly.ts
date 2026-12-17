import {anomalyLabel} from './language';
import './eof.css';
import {fracture,playEofFilm} from './eof-film';
import type {FieldLighting} from './scene/atlas';

export function createAnomaly(map:HTMLElement,project:(star:HTMLElement|null,lighting:FieldLighting)=>void,drift:(rate:number)=>void,
  reduced:()=>boolean,hasSeen:()=>boolean,activate:()=>void){
  let star:HTMLButtonElement|null=null,touches=0;
  let pulse:HTMLElement|null=null;
  let film:ReturnType<typeof playEofFilm>|null=null;
  function clearPulse(){pulse?.getAnimations().forEach(a=>a.cancel());pulse?.remove();pulse=null;}
  function touch(){
    if(!star||film)return;
    clearPulse();
    if(hasSeen()||++touches===3){touches=0;activate();return;}
    const strong=touches===2;
    const local=fracture(map,star,strong);pulse=local;
    const animation=local.animate([{opacity:0},{opacity:reduced()?.24:.94,offset:.22},{opacity:0}],
      {duration:strong?490:320,easing:'ease-out'});
    animation.onfinish=()=>{if(pulse===local)clearPulse();};
  }
  function cancel(){film?.cancel();film=null;clearPulse();touches=0;}
  function show(stage:'hidden'|'quiet'|'radiant',reveal=false){
    if(stage===(star?.dataset.stage??'hidden'))return;
    if(stage==='hidden'){cancel();star?.remove();star=null;project(null,'unlit');return;}
    if(!star){
      star=document.createElement('button');star.type='button';star.className='anomaly-star';
      star.setAttribute('aria-label',anomalyLabel());
      star.innerHTML='<i class="hit"></i><i class="anomaly-seed" aria-hidden="true"></i><i class="anomaly-rays" aria-hidden="true"></i><i class="anomaly-core" aria-hidden="true"></i>';
      star.onclick=touch;map.append(star);
    }
    star.dataset.stage=stage;
    const lighting=stage==='quiet'?'unlit':reveal && !reduced()?'unfolding':'lit';
    project(star,lighting);
  }
  return {show,cancel,get star(){return star;},get playing(){return Boolean(film);},
    reduce(){film?.reduce();if(star?.dataset.stage==='radiant')project(star,'lit');},
    play(enter:()=>void){
      if(!star||film)return;
      film=playEofFilm(map,star,reduced(),drift,()=>{film=null;enter();});
    }
  };
}
