import './reader.css';
import {headingFor,htmlLanguage,t} from './language';
import {chapterSource,renderChapter} from './manuscript';
import { measurePages } from './pagination';
import {textMotion} from './text-motion';
import { type Anchor, type ReadingId, ReadingProgress } from './progress';

export const chapterNumber=(index:number)=>String(index+1).padStart(2,'0');
const element=(id:string)=>document.getElementById(id)!;

function createFileMargins(source:string){
  const art=document.createElement('div');
  art.className='file-atmosphere';art.setAttribute('aria-hidden','true');art.inert=true;
  // Only echo the opening declarations in the margins, including on later pages.
  const opening=source.trimStart().split(/\r?\n[ \t]*\r?\n/,2);
  for(const [i,edge] of ['left','right'].entries()){
    const side=document.createElement('div'),trace=document.createElement('span');
    side.className='file-margin '+edge;
    trace.textContent=(opening[i]??'').split(/\r?\n/,3).join('\n');
    side.append(trace);art.append(side);
  }
  return art;
}

export function createReader(progress:ReadingProgress,returnToMap:()=>void,onTurn:()=>void,reduced:()=>boolean){
  const reader=element('reader'),text=element('chapter-text'), frame=element('page-window');
  const identity=reader.querySelector<HTMLElement>('.reader-bar .identity span')!;
  const motion=textMotion(reader.querySelector<HTMLElement>('.chapter')!,frame,reduced);
  const bookIdentity=identity.textContent;
  const indicator=element('page-number'), heading=element('chapter-heading');
  const head=reader.querySelector<HTMLElement>('.chapter-head')!;
  const previous=element('previous-page') as HTMLButtonElement;
  const next=element('next-page') as HTMLButtonElement;
  const typeMetrics=document.createElement('span');
  typeMetrics.className='type-metrics';
  typeMetrics.setAttribute('aria-hidden','true');
  let index:ReadingId=-1,page=0,revision=0;
  let pages:ReturnType<typeof measurePages>|null=null;
  let anchor:Anchor={paragraph:0,offset:0};
  let loaded=false,failed=false;
  let endFrame=0,endPainted=false;
  let fileMargins:HTMLElement|undefined;

  function display(){
    if(!pages)return;
    head.classList.toggle('continuation',page>0 && index!=='eof');
    text.style.transform='translateX('+(-page*pages.stride)+'px)';
    indicator.textContent=(page+1)+' / '+pages.count;
    indicator.setAttribute('aria-label',t('第 '+(page+1)+' 页，共 '+pages.count+' 页','Page '+(page+1)+' of '+pages.count));
    previous.disabled=page===0;
    next.disabled=page===pages.count-1 && !endPainted;
    next.textContent=page<pages.count-1?t('下一页','Next'):progress.isComplete(index)?t('返回星图','Star map'):
      index==='eof'?t('读完文件','Finish file'):t('读完本章','Finish');
  }
  function reflow(){
    if(!loaded||!frame.clientWidth||!frame.clientHeight)return;
    const priorCount=pages?.count,priorPage=page;
    pages=measurePages(text,index==='eof'?null:head);
    page=pages.pageOf(anchor);
    if(pages.count!==priorCount || page!==priorPage)watchEnd(false);
    display();
  }
  function visibleEnd(){
    if(!pages||page!==pages.count-1||document.hidden||!text.lastElementChild)return false;
    const last=pages.lastGlyph(),box=frame.getBoundingClientRect();
    return last.width>0 && last.right>=Math.max(0,box.left) && last.left<Math.min(innerWidth,box.right)
      && last.top<Math.min(innerHeight,box.bottom) && last.bottom>Math.max(0,box.top);
  }
  function cancelEnd(){
    cancelAnimationFrame(endFrame);endFrame=0;endPainted=false;
  }
  function watchEnd(fromForwardTurn:boolean){
    cancelEnd();
    if(!pages || page!==pages.count-1 || document.hidden)return;
    // Give the browser a paint before accepting either a forward turn or an explicit finish.
    endFrame=requestAnimationFrame(()=>{
      endFrame=requestAnimationFrame(()=>{
        endFrame=0;endPainted=!document.hidden;
        if(endPainted && fromForwardTurn && visibleEnd())progress.complete(index);
        display();
      });
    });
  }
  function turn(direction:number){
    if(!pages)return;
    const target=page+direction;
    if(target<0||target>=pages.count)return;
    page=target;
    anchor={...pages.anchorAt(page),page:page+1};
    progress.save(index,anchor);
    watchEnd(direction>0);
    display();
    motion.page(direction);
    onTurn();
  }
  previous.onclick=()=>turn(-1);
  next.onclick=()=>{
    if(failed){void open(index);return;}
    if(!pages)return;
    if(page<pages.count-1){turn(1);return;}
    if(!endPainted || !visibleEnd())return;
    progress.complete(index);
    if(progress.isComplete(index))returnToMap();
  };
  document.addEventListener('keydown',event=>{
    if(!loaded||reader.inert||document.querySelector('dialog[open]')||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault();turn(event.key==='ArrowLeft'?-1:1);
    }
  });
  let touch:Touch|undefined;
  frame.addEventListener('touchstart',event=>{touch=event.touches.length===1?event.changedTouches[0]:undefined;},{passive:true});
  frame.addEventListener('touchcancel',()=>{touch=undefined;},{passive:true});
  frame.addEventListener('touchend',event=>{
    const end=event.changedTouches[0],start=touch;
    touch=undefined;
    if(!start||!end||start.identifier!==end.identifier||window.getSelection()?.toString())return;
    const dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
    if(Math.abs(dx)>42 && Math.abs(dx)>1.4*Math.abs(dy))turn(dx<0?1:-1);
  },{passive:true});

  const layoutObserver=new ResizeObserver(reflow);
  layoutObserver.observe(frame);
  layoutObserver.observe(head);
  // A reader's font and line spacing can change inside an otherwise fixed viewport.
  layoutObserver.observe(typeMetrics);
  document.fonts.addEventListener('loadingdone',reflow);
  document.addEventListener('visibilitychange',()=>{
    if(!loaded)return;
    watchEnd(false);display();
  });

  async function open(chapter:ReadingId,onReady?:()=>void){
    const extra=chapter==='extra1'||chapter==='extra2'?chapter:null;
    const request=++revision;
    const translating=loaded && index===chapter;
    const changing=loaded && index!==chapter && !reduced();
    cancelEnd();motion.stop();
    index=chapter;pages=null;loaded=false;failed=false;page=0;
    previous.disabled=true;next.disabled=true;
    const content=chapterSource(chapter).catch(()=>null);
    if(translating)await content;
    if(request!==revision)return;
    if(changing){
      // Keep the previous page visible while the next chapter is in transit.
      await content;
      if(request!==revision)return;
      await motion.leave();
      if(request!==revision)return;
    }
    fileMargins?.remove();fileMargins=undefined;
    anchor=progress.anchor(index);
    // Avoid flashing the opening title while a saved chapter is still loading.
    head.classList.toggle('continuation',chapter!=='eof' && (anchor.paragraph>0 || anchor.offset>0));
    reader.classList.toggle('system-reader',chapter==='eof');
    identity.textContent=chapter==='eof'?'BEYOND THE STORY':bookIdentity;
    element('chapter-number').textContent=chapter==='eof'?t('只读','READ ONLY'):extra?t('番外 ','SIDE STORY ')+(extra==='extra1'?'01':'02'):'CHAPTER '+chapterNumber(chapter as number);
    heading.textContent=headingFor(chapter);
    reader.lang=htmlLanguage();
    previous.textContent=t('上一页','Previous');
    text.replaceChildren();text.style.transform='';
    indicator.removeAttribute('aria-label');indicator.textContent='';
    next.textContent=t('下一页','Next');
    try{
      const raw=await content;
      if(request!==revision)return;
      if(raw===null)throw new Error('Chapter unavailable');
      const {heading:title,body}=renderChapter(raw);
      heading.textContent=title;
      text.append(typeMetrics,body);
      if(chapter==='eof'){
        fileMargins=createFileMargins(text.querySelector('pre')!.textContent!);
        reader.querySelector('.chapter')!.append(fileMargins);
      }
      loaded=true;reflow();
      if(changing)motion.enter();
      progress.rememberChapter(index);
      onReady?.();
    }catch{
      if(request!==revision)return;
      motion.stop();
      loaded=false;failed=true;
      head.classList.remove('continuation');
      indicator.textContent=t('正文加载失败','Unable to load text');next.textContent=t('重试','Retry');next.disabled=false;
    }
  }
  function clearFile(){
    if(reader.classList.contains('system-reader')){
      fileMargins?.remove();fileMargins=undefined;
      identity.textContent=bookIdentity;
      text.replaceChildren();heading.textContent='';element('chapter-number').textContent='';
      reader.classList.remove('system-reader');
    }
  }
  function close(){
    cancelEnd();motion.stop();revision++;loaded=false;pages=null;touch=undefined;index=-1;
  }
  return {open,close,clearFile,stopMotion:motion.stop,refresh:display,current:()=>index};
}
