import './chapter-transition.css';
import {visual} from './visual';

export function createChapterTransition(map:HTMLElement,reader:HTMLElement){
  const light=document.createElement('div');
  light.className='chapter-light';light.setAttribute('aria-hidden','true');
  const source=document.createElement('div');
  source.className='chapter-light-source';
  const halo=document.createElement('i'),ray=document.createElement('i'),core=document.createElement('i');
  halo.className='chapter-halo';ray.className='chapter-ray';core.className='chapter-core';
  source.append(halo,ray,core);light.append(source);
  const heading=reader.querySelector<HTMLElement>('.chapter-head')!;
  const number=reader.querySelector<HTMLElement>('#chapter-number')!;
  const glimmer=document.createElement('i');
  glimmer.className='chapter-glimmer';glimmer.setAttribute('aria-hidden','true');
  const mapDetails=map.querySelectorAll<HTMLElement>('.masthead,.book,.atlas-footer,#nodes');
  const page=reader.querySelector<HTMLElement>('#page-window')!;
  const bar=reader.querySelector<HTMLElement>('.reader-bar')!;
  const pager=reader.querySelector<HTMLElement>('.pager')!;
  let finishCurrent:(()=>void)|null=null;
  let clock:Animation|null=null;

  function play(star:HTMLElement,entering:boolean,from:number|null,onFinish:()=>void){
    light.dataset.tone=star.classList.contains('anomaly-star')?'eof':
      star.classList.contains('pink')?'pink':star.classList.contains('silver')?'silver':'pearl';
    light.dataset.stage=star.dataset.stage??'';
    const box=star.getBoundingClientRect();
    source.style.left=(box.left+box.width/2)+'px';
    source.style.top=(box.top+box.height/2)+'px';
    document.body.append(light);
    number.append(glimmer);
    document.documentElement.classList.add('chapter-passage');
    map.inert=true;reader.inert=true;

    // All tracks share one clock. Reversing their order returns the light to the same star.
    const duration=entering?visual.chapterEnterMs:visual.chapterReturnMs;
    const options:KeyframeAnimationOptions={duration,direction:entering?'normal':'reverse',fill:'both'};
    const animations:Animation[]=[];
    function track(element:HTMLElement,frames:Keyframe[]){
      animations.push(element.animate(frames,options));
    }
    function fadeIn(element:HTMLElement,start:number,end:number){
      track(element,[{opacity:0,offset:0},{opacity:0,offset:start,easing:'ease-out'},
        {opacity:1,offset:end},{opacity:1,offset:1}]);
    }
    track(map,[{opacity:1,offset:0},{opacity:1,offset:.10,easing:'ease-in-out'},
      {opacity:.40,offset:.38,easing:'ease-out'},{opacity:0,offset:.67},{opacity:0,offset:1}]);
    for(const detail of mapDetails){
      track(detail,[{opacity:1,offset:0},{opacity:1,offset:.08,easing:'ease-in-out'},
        {opacity:0,offset:.40},{opacity:0,offset:1}]);
    }
    fadeIn(reader,.32,.73);
    track(core,[{opacity:0,transform:'scale(.78)',offset:0,easing:'ease-out'},
      {opacity:.95,transform:'scale(1.16)',offset:.21,easing:'ease-in-out'},
      {opacity:.78,transform:'scale(1.23)',offset:.42,easing:'ease-out'},
      {opacity:0,transform:'scale(.74)',offset:.65},{opacity:0,transform:'scale(.74)',offset:1}]);
    track(ray,[{opacity:0,transform:'scaleX(.32)',offset:0},
      {opacity:.57,transform:'scaleX(.84)',offset:.25,easing:'ease-out'},
      {opacity:0,transform:'scaleX(1.17)',offset:.58},{opacity:0,transform:'scaleX(1.17)',offset:1}]);
    track(halo,[{opacity:0,transform:'scale(.16)',offset:0,easing:'ease-out'},
      {opacity:.45,transform:'scale(.40)',offset:.22,easing:'ease-in-out'},
      {opacity:.84,transform:'scale(.88)',offset:.47,easing:'ease-out'},
      {opacity:0,transform:'scale(1.24)',offset:.85},{opacity:0,transform:'scale(1.24)',offset:1}]);
    fadeIn(heading,.41,.80);
    track(heading,[{transform:'translateY(5px)',offset:0},{transform:'translateY(5px)',offset:.41,easing:'ease-out'},
      {transform:'none',offset:.86},{transform:'none',offset:1}]);
    track(glimmer,[{opacity:0,offset:0},{opacity:0,offset:.44,easing:'ease-out'},
      {opacity:.95,offset:.66,easing:'ease-in-out'},{opacity:0,offset:.95},{opacity:0,offset:1}]);
    fadeIn(bar,.48,.86);
    fadeIn(page,.60,.98);
    fadeIn(pager,.64,1);
    if(from!==null){
      const time=duration*(entering?from:1-from);
      animations.forEach(animation=>{animation.currentTime=time;});
    }

    function finish(){
      if(finishCurrent!==finish)return;
      finishCurrent=null;clock=null;
      animations.forEach(animation=>animation.cancel());
      light.remove();glimmer.remove();document.documentElement.classList.remove('chapter-passage');
      map.inert=false;reader.inert=false;
      onFinish();
    }
    finishCurrent=finish;
    clock=animations[0];clock.onfinish=finish;
  }
  return {play,finish:()=>finishCurrent?.(),get active(){return finishCurrent!==null;},
    get position(){return clock?.effect?.getComputedTiming().progress??null;}};
}
