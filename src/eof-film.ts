import {t} from './language';
import {visual} from './visual';
import {binaryField} from './binary-field';

function ramp(value:number,start:number,end:number){
  const t=Math.min(1,Math.max(0,(value-start)/(end-start)));
  return t*t*(3-2*t);
}

// Use the atlas's own art plate and framing for small displaced pieces of the crossing.
export function fracture(map:HTMLElement,star:HTMLElement,strong:boolean){
  const layer=document.createElement('div');layer.className='signal-fracture';layer.setAttribute('aria-hidden','true');
  const plate=map.querySelector<HTMLElement>('#plate')!;
  layer.dataset.orientation=plate.dataset.orientation;
  const size=parseFloat(plate.style.width),top=parseFloat(plate.style.top)-size/2;
  const box=star.getBoundingClientRect(),bounds=map.getBoundingClientRect();
  const cx=box.left-bounds.left+box.width/2,cy=box.top-bounds.top+box.height/2;
  const width=Math.min(map.clientWidth*(strong?.70:.32),strong?650:260);
  const bands=strong?[[-32,4,-9],[-14,11,12],[1,3,-14],[13,6,7],[28,3,-5]]:[[-7,4,-5],[4,5,6]];
  for(const [dy,height,dx] of bands){
    const strip=document.createElement('i'),x=cx-width/2,y=cy+dy;
    Object.assign(strip.style,{left:(x+dx)+'px',top:y+'px',width:width+'px',height:height+'px',
      backgroundSize:size+'px '+size+'px',backgroundPosition:(map.clientWidth/2-size/2-x)+'px '+(top-y)+'px'});
    layer.append(strip);
  }
  map.append(layer);
  return layer;
}

export function playEofFilm(map:HTMLElement,star:HTMLElement,reduced:boolean,drift:(speed:number)=>void,enter:()=>void){
  const modal=document.createElement('dialog');modal.className='signal-film';modal.setAttribute('aria-label',t('异常信号','Anomalous signal'));
  modal.innerHTML='<div class="signal-dark"></div><div class="signal-spread"></div><canvas aria-hidden="true"></canvas>'+
    '<div class="signal-report" lang="en"><strong>[ERROR: TIME_OVERFLOW]</strong><div class="signal-trace"></div></div>'+
    '<button type="button" class="signal-skip">'+t('跳过转场','Skip transition')+'</button>';
  const dark=modal.querySelector<HTMLElement>('.signal-dark')!,spread=modal.querySelector<HTMLElement>('.signal-spread')!;
  const report=modal.querySelector<HTMLElement>('.signal-report')!,trace=modal.querySelector<HTMLElement>('.signal-trace')!;
  const messages=['[ERROR] INVALID EXECUTION STATE','[ERROR] TIMELINE BOUNDARY EXCEEDED',
    '[ERROR] UNEXPECTED MEMORY REGION','ATTEMPTING RECOVERY...','RECOVERY FAILED.'];
  const lines=messages.map(message=>{const line=document.createElement('div');line.textContent=message;trace.append(line);return line;});
  const sea=modal.querySelector('canvas')!,draw=binaryField(sea);
  const skip=modal.querySelector('button')!;
  const tear=fracture(map,star,true);
  map.classList.add('signal-active');
  document.body.append(modal);modal.showModal();skip.focus({preventScroll:true});
  let duration:number=reduced?visual.eofReducedMs:visual.eofSequenceMs;
  let elapsed=0,last:number|null=null,frame=0,lastDraw=-1000,done=false;
  function paint(){
    const t=elapsed/duration;
    const phase=t<.15?'rupture':t<.46?'report':t<.86?'binary':'silence';
    modal.dataset.phase=phase;
    drift(reduced?0:1-ramp(t,0,.15));
    const rect=star.getBoundingClientRect();
    spread.style.left=rect.x+rect.width/2+'px';spread.style.top=rect.y+rect.height/2+'px';
    spread.style.opacity=String((reduced?.24:.85)*(1-ramp(t,.12,.32)));
    spread.style.scale=String(reduced?1:.35+1.65*ramp(t,0,.25));
    tear.style.opacity=String(reduced?0:(.30+.70*ramp(t,.02,.12))*(1-ramp(t,.16,.30)));
    dark.style.opacity=String(.70*ramp(t,0,.19)+.30*ramp(t,.29,.55));
    report.style.opacity=String(ramp(t,.115,.175)*(1-ramp(t,.405,.50)));
    lines.forEach((line,i)=>{line.style.opacity=String(ramp(t,.16+i*.044,.19+i*.044));});
    const seaOpacity=ramp(t,.42,.55)*(1-ramp(t,.76,.86));
    sea.style.opacity=String(seaOpacity);
    if(seaOpacity>0 && (elapsed-lastDraw>32 || lastDraw<0)){
      // In the final beats the surface comes to rest before its light dies.
      const travel=Math.min(t,.77)-.42;
      draw(reduced?1:travel*5.3);lastDraw=elapsed;
    }
  }
  function dispose(){
    done=true;cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',visibility);
    modal.close();modal.remove();tear.remove();map.classList.remove('signal-active');drift(1);
  }
  function finish(){if(!done){dispose();enter();}}
  function tick(now:number){
    if(done || document.hidden)return;
    if(last!==null)elapsed+=Math.max(0,now-last);
    last=now;
    if(elapsed>=duration){finish();return;}
    paint();frame=requestAnimationFrame(tick);
  }
  function visibility(){
    cancelAnimationFrame(frame);last=null;
    if(!document.hidden&&!done)frame=requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange',visibility);
  skip.onclick=finish;
  modal.addEventListener('cancel',event=>{event.preventDefault();finish();});
  paint();frame=requestAnimationFrame(tick);
  return {
    cancel(){if(!done)dispose();},
    reduce(){if(reduced || done)return;elapsed=elapsed/duration*visual.eofReducedMs;duration=visual.eofReducedMs;reduced=true;lastDraw=-1000;paint();}
  };
}
