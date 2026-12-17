import './styles.css';
import './extras.css';
import {initialLanguage,anomalyLabel,catalogLabel,headingFor,htmlLanguage,intro,language,mainChapters,selectLanguage,t,titleFor} from './language';
import { chapterNumber, createReader } from './reader';
import { createChapterTransition } from './chapter-transition';
import { createAnomaly } from './anomaly';
import { type ReadingId, ReadingProgress } from './progress';
import { mountAtlas } from './scene/atlas';
import { visual } from './visual';
import {archiveTitle,showArchive} from './archive';
import {preference,savePreference} from './storage';
import {mountSound} from './audio/sound';

const $=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const root=document.documentElement, dialog=$<HTMLDialogElement>('drawer');
const body=$('drawer-body'), nodes=$('nodes'), catalog=$<HTMLButtonElement>('catalog');
const reader=$('reader'),map=$('atlas');
const progress=new ReadingProgress();
selectLanguage(initialLanguage());
const sound=mountSound();
const book=createReader(progress,returnToMap,sound.turn,()=>reduced());
const passage=createChapterTransition(map,reader);
const setting=(key:string)=>preference('echo:atlas:'+key);
const save=(key:string,value:string)=>savePreference('echo:atlas:'+key,value);
const labels=$<HTMLButtonElement>('labels'), motion=$<HTMLButtonElement>('motion');
const media=matchMedia('(prefers-reduced-motion: reduce)');
let moving=!media.matches && setting('motion')!=='off';
let showLabels=setting('labels')!=='off';
let completed=progress.completed();
let extraStars:HTMLButtonElement[]=[];
let pinkComplete=progress.isComplete('extra2');
let focusIndex:number|null=0;
let returning=false;

function labelStar(button:HTMLElement,id:ReadingId){
  const name=button.querySelector('.name,.extra-label');
  if(!name)return;
  name.textContent=titleFor(id);
  button.setAttribute('aria-label',t('阅读','Read ')+headingFor(id));
}
function buildStars(){
  const stars=mainChapters.map((_,i)=>{
    if(i>completed){
      const point=document.createElement('span');
      point.className='node locked';point.setAttribute('aria-hidden','true');return point;
    }
    const button=document.createElement('button');
    button.type='button';button.className='node available'+(i<completed?' completed':'');
    button.style.setProperty('--breath-delay',(-i*3.71)+'s');
    button.innerHTML='<span class="hit" aria-hidden="true"></span><span class="starlight" aria-hidden="true"></span>';
    const tag=document.createElement('span');tag.className='tag';tag.setAttribute('aria-hidden','true');
    tag.innerHTML='<span class="num" lang="en">CHAPTER '+chapterNumber(i)+'</span><span class="name"></span>';
    button.append(tag);labelStar(button,i);
    button.onclick=()=>openChapter(i);
    return button;
  });
  nodes.replaceChildren(...stars);
  $('readable-count').textContent=String(Math.min(completed+1,mainChapters.length)).padStart(2,'0');
  return stars;
}
let stars=buildStars();
const atlas=mountAtlas({canvas:$<HTMLCanvasElement>('space'),nodes:stars,sky:$('sky')});
const reduced=()=>!moving||media.matches;
const anomaly=createAnomaly(map,atlas.setAnomaly,atlas.drift,reduced,()=>progress.canReadFile(),activateSignal);
root.style.setProperty('--star-radiance',String(visual.starRadiance));
function redrawExtras(force=false){
  const visible=book.current()===-1 && progress.canReadExtra();
  const pink=progress.isComplete('extra2');
  const unfold=!force && pink && !pinkComplete;
  pinkComplete=pink;
  if(!visible || force){extraStars.forEach(star=>star.remove());extraStars=[];}
  if(visible && !extraStars.length){
    extraStars=(['extra1','extra2'] as const).map((id,i)=>{
      const star=document.createElement('button');star.type='button';
      star.className='extra-star '+(i?'pink':'silver');star.dataset.extra=String(i+1);
      star.innerHTML='<i class="extra-light" aria-hidden="true"></i><span class="extra-label"></span>';
      labelStar(star,id);
      star.onclick=()=>{history.pushState({echoFromMap:true},'','#read/extra'+(i+1));syncRoute(true);};
      map.append(star);return star;
    });
  }
  atlas.setExtras(extraStars,visible && pink,unfold && !reduced());
}
function redrawStars(force=false){
  redrawExtras(force);
  const count=progress.completed(),newLight=!force && count>completed;
  if(force)anomaly.show('hidden');
  if(book.current()!==-1 || count!==mainChapters.length)anomaly.show('hidden');
  else if(!progress.isComplete('eof'))anomaly.show('quiet');
  else{
    const pending=progress.eofRevealPending();
    const canReveal=!document.hidden && !map.hidden && !dialog.open;
    if(!pending || canReveal){
      anomaly.show('radiant',pending && canReveal);
      if(pending)progress.setEofRevealPending(false);
    }
  }
  if(!force && count===completed)return;
  completed=count;stars=buildStars();atlas.setNodes(stars);
  if(newLight && moving){
    stars[count]?.animate?.([{opacity:.12},{opacity:1}],{duration:1800,easing:'ease-out'});
  }
}
function title(index:ReadingId){
  document.title=index===-1?t('回声 · Project ECHO','Echo · Project ECHO'):headingFor(index)+t(' · 回声',' · Echo');
}
function labelControls(){
  labels.title=showLabels?t('关闭章节提示','Hide chapter labels'):t('开启章节提示','Show chapter labels');
  motion.title=moving?t('暂停星图动态','Pause star map'):t('继续星图动态','Resume star map');
  labels.setAttribute('aria-label',labels.title);motion.setAttribute('aria-label',motion.title);
}
function localize(){
  root.lang=htmlLanguage();
  document.querySelector<HTMLMetaElement>('meta[name="description"]')!.content=t('《回声》互动科幻小说星图','Echo, an interactive science fiction novel in a star map');
  title(book.current());
  for(const group of document.querySelectorAll('.language')){
    group.setAttribute('aria-label',t('语言','Language'));
    for(const button of group.querySelectorAll<HTMLButtonElement>('button')){
      button.setAttribute('aria-pressed',String(button.dataset.lang===language));
    }
  }
  $('space').setAttribute('aria-label',t('白色星光织成的三维莫比乌斯带，十七颗章节星沿带分布','Seventeen chapter stars follow a Möbius strip of white light'));
  nodes.setAttribute('aria-label',t('正文章节星图','Chapter stars'));
  map.querySelector('nav')!.setAttribute('aria-label',t('星图设置','Star map settings'));
  labels.querySelector('span')!.textContent=t('章节提示','Labels');
  labelControls();
  $('book-title').textContent=t('回声','Echo');
  const alternate=map.querySelector<HTMLElement>('.english')!;
  alternate.textContent=t('Echo','回声');alternate.lang=t('en','zh-CN');
  map.querySelector('.book p')!.textContent=intro();
  map.querySelector('.atlas-name span:nth-child(2)')!.textContent=t('章节星图','Star map');
  catalog.querySelector('span')!.textContent=catalogLabel();
  reader.querySelector('.return-map')!.textContent=t('返回星图','Star map');
  reader.querySelector('.pager')!.setAttribute('aria-label',t('翻页','Page navigation'));
  $('reader-catalog').title=catalogLabel();
  $('reader-catalog').setAttribute('aria-label',catalogLabel());
  $('close').setAttribute('aria-label',t('关闭','Close'));
  sound.refreshLabels();
}
function switchLanguage(next:string|undefined){
  if((next!=='zh' && next!=='en') || !selectLanguage(next))return;
  localize();
  stars.forEach(labelStar);
  extraStars.forEach((star,i)=>labelStar(star,i?'extra2':'extra1'));
  anomaly.star?.setAttribute('aria-label',anomalyLabel());
  if(book.current()===-1)atlas.refreshLabels();
  else void book.open(book.current());
}
for(const button of document.querySelectorAll<HTMLButtonElement>('.language button')){
  button.onclick=()=>switchLanguage(button.dataset.lang);
}
localize();
function apply(){
  root.dataset.labels=showLabels?'on':'off';root.dataset.motion=moving?'on':'off';
  labels.setAttribute('aria-pressed',String(showLabels));
  labelControls();
  $('play-icon').setAttribute('d',moving?'M8 5v14M16 5v14':'m8 5 10 7-10 7Z');
  atlas.motion(moving);
  if(!moving)passage.finish();
  if(reduced()){anomaly.reduce();book.stopMotion();}
}
labels.onclick=()=>{showLabels=!showLabels;save('labels',showLabels?'on':'off');apply();};
motion.onclick=()=>{moving=!moving;save('motion',moving?'on':'off');apply();};
media.addEventListener('change',()=>{
  moving=!media.matches && setting('motion')!=='off';
  apply();
});
apply();

function activateSignal(){
  if(book.current()!==-1 || passage.active || anomaly.playing || !progress.hasAnomaly())return;
  const state={echoFromMap:true};
  if(progress.canReadFile()){
    history.pushState(state,'','#read/eof');syncRoute(true);return;
  }
  const owner=progress.profile.id;
  history.pushState(state,'','#signal');
  sound.scene('eof','eof');
  anomaly.play(()=>{
    if(location.hash==='#signal' && progress.profile.id===owner && progress.hasAnomaly()){
      progress.openFile();
      history.replaceState(state,'','#read/eof');
    }
    syncRoute();
  });
}
function syncRoute(withPassage=false){
  returning=false;
  if(location.hash==='#signal' && anomaly.playing && progress.hasAnomaly())return;
  if(anomaly.playing){anomaly.cancel();sound.scene(-1);}
  const match=/^#read\/(\d{2})$/.exec(location.hash);
  const requested=match?Number(match[1])-1:-1;
  const extra=/^#read\/(extra[12])$/.exec(location.hash)?.[1] as 'extra1'|'extra2'|undefined;
  const allowedExtra=extra && progress.canReadExtra()?extra:undefined;
  const file=location.hash==='#read/eof' && progress.canReadFile();
  const reading=Boolean(allowedExtra) || file || (requested>=0 && requested<mainChapters.length && requested<=progress.completed());
  const index=allowedExtra??(file?'eof':reading?requested:-1), previous=book.current();
  if(!reading && (location.hash.startsWith('#read/')||location.hash==='#signal'))history.replaceState(null,'','#map');
  if(index===previous){
    if(!reading && !passage.active)redrawStars();
    return;
  }
  const from=passage.position;
  passage.finish();
  const cue=!reading?'return':file?'eof':previous===-1?'enter':'chapter';
  sound.scene(index,withPassage?cue:undefined);
  if(!reading && progress.hasAnomaly()){
    anomaly.show(progress.isComplete('eof') && !progress.eofRevealPending()?'radiant':'quiet');
  }
  const atStar=reading?index:previous;
  const transitionStar=typeof atStar==='number'?stars[atStar]:
    atStar==='eof'?anomaly.star:extraStars[atStar==='extra1'?0:1];
  const animate=withPassage && !!transitionStar && !reduced() && !document.hidden
    && typeof map.animate==='function' && (previous===-1 || !reading);
  if(dialog.open)dialog.close();
  atlas.overlay(true);
  map.hidden=false;
  if(animate)atlas.fit();
  title(index);
  if(!reading)atlas.refreshLabels();
  if(reading){
    if(!animate)anomaly.show('hidden');
    focusIndex=history.state?.echoFromCatalog?null:requested;
    reader.hidden=false;
    void book.open(index,animate?()=>{
      // A slow chapter download can arrive after the page's scheduled fade.
      if(moving && !media.matches && (passage.position??1)>.60){
        $('chapter-text').animate([{opacity:0},{opacity:1}],{duration:260,easing:'ease-out'});
      }
    }:undefined);
  }else{
    book.close();
  }
  window.scrollTo(0,0);
  function settle(){
    map.hidden=reading;reader.hidden=!reading;
    if(reading && animate)anomaly.show('hidden');
    if(!reading){book.clearFile();redrawStars();}
    atlas.overlay(reading||dialog.open);
    const focus=reading?$('chapter-heading'):previous==='extra1'||previous==='extra2'?extraStars[previous==='extra1'?0:1]??catalog:previous==='eof'?anomaly.star??catalog:focusIndex===null?catalog:stars[focusIndex]??catalog;
    focus.focus({preventScroll:true});
  }
  if(animate)passage.play(transitionStar,reading,from,settle);
  else{
    settle();
    if(file && previous===-1 && !reduced())reader.animate([{opacity:0},{opacity:1}],{duration:440,easing:'ease-out'});
  }
}
function openChapter(index:number){
  const route='#read/'+chapterNumber(index);
  if(index>progress.completed())return;
  if(book.current()===index){dialog.close();return;}
  if(book.current()!==-1)history.replaceState(history.state,'',route);
  else history.pushState({echoFromMap:true,echoFromCatalog:dialog.open},'',route);
  syncRoute(true);
}
function returnToMap(){
  if(returning)return;
  if(history.state?.echoFromMap){returning=true;history.back();return;}
  history.replaceState(null,'','#map');syncRoute(true);
}
function panel(kicker:string,title:string){
  $('drawer-kicker').textContent=kicker;
  const heading=document.createElement('h2');heading.id='drawer-title';heading.textContent=title;
  body.replaceChildren(heading);dialog.scrollTop=0;
  if(!dialog.open){dialog.showModal();atlas.overlay(true);}
  $('close').focus({preventScroll:true});
}
function readerName(profile:{id:string;name:string}){
  return profile.id==='default'?t('读者一','Reader 1'):profile.name;
}
function volumeControl(){
  const label=document.createElement('label'),range=document.createElement('input');
  const value=document.createElement('span');
  label.className='music-volume';range.type='range';
  range.min='0';range.max='100';range.value=String(Math.round(sound.volume*100));
  value.textContent=range.value+'%';
  range.oninput=()=>{
    sound.setVolume(range.valueAsNumber/100);
    value.textContent=range.value+'%';
  };
  label.append(t('音乐音量','Music volume'),range,value);
  return label;
}
function loadSettings(){
  selectLanguage(initialLanguage());
  showLabels=setting('labels')!=='off';
  moving=!media.matches && setting('motion')!=='off';
  sound.loadPreferences();localize();apply();
}
function memoryApplied(){
  progress.clearPending();
  loadSettings();
  if(book.current()!==-1 || location.hash==='#signal'){
    history.replaceState(null,'','#map');syncRoute();
  }
  redrawStars(true);
}
function openCatalog(){
  panel('PROJECT ECHO',catalogLabel());
  const tools=document.createElement('div');tools.className='archive-tools';
  const recent=progress.current();
  if(recent!==null && book.current()===-1){
    const resume=document.createElement('button');resume.className='resume-reading';
    resume.textContent=t('继续阅读','Resume reading');
    resume.onclick=()=>{
      if(!progress.canRead(recent))return;
      if(typeof recent==='number'){openChapter(recent);return;}
      history.pushState({echoFromMap:true},'','#read/'+recent);syncRoute(true);
    };
    tools.append(resume);
  }
  const memory=document.createElement('button');memory.className='memory-entry';
  memory.textContent=archiveTitle();
  memory.onclick=()=>showArchive(panel,progress,()=>({
    language,labels:showLabels,motion:setting('motion')!=='off',music:sound.enabled,volume:sound.volume
  }),openCatalog,memoryApplied);
  tools.append(memory);body.append(tools);
  const list=document.createElement('ol');list.className='chapter-list';
  mainChapters.slice(0,progress.completed()+1).forEach((_,index)=>{
    const li=document.createElement('li'),row=document.createElement('button');
    row.onclick=()=>openChapter(index);
    const no=document.createElement('span');no.className='chapter-index';no.textContent=chapterNumber(index);
    row.append(no,document.createTextNode(titleFor(index)));
    if(index===recent){
      const marker=document.createElement('small');marker.className='profile-current';marker.textContent=t('上次阅读','Last read');row.append(marker);
    }
    li.append(row);list.append(li);
  });
  body.append(list,volumeControl());
  if(book.current()!==-1)return;
  const switcher=document.createElement('button');switcher.className='switch-reader';
  switcher.textContent=readerName(progress.profile)+t(' · 切换读者',' · Switch reader');switcher.onclick=openProfiles;
  body.append(switcher);
}
function openProfiles(){
  panel('PROJECT ECHO',t('读者档案','Reader profiles'));
  const list=document.createElement('ul');list.className='chapter-list';
  for(const profile of progress.profiles()){
    const li=document.createElement('li'),choose=document.createElement('button');
    choose.textContent=readerName(profile);
    if(profile.id===progress.profile.id){
      const current=document.createElement('span');current.className='profile-current';current.textContent=t('当前','Current');choose.append(current);
    }
    choose.onclick=()=>{progress.select(profile);loadSettings();redrawStars(true);openCatalog();};
    li.append(choose);list.append(li);
  }
  const form=document.createElement('form');form.className='new-reader';
  const label=document.createElement('label');label.htmlFor='profile-name';label.textContent=t('新读者名字','New reader name');
  const name=document.createElement('input');name.id='profile-name';name.maxLength=30;name.required=true;
  const add=document.createElement('button');add.type='submit';add.textContent=t('建立档案','Create profile');
  form.append(label,name,add);
  form.onsubmit=event=>{
    event.preventDefault();
    if(!name.value.trim()){name.focus();return;}
    progress.create(name.value.trim());redrawStars(true);openCatalog();
  };
  body.append(list,form);
}
catalog.onclick=openCatalog;
$('reader-catalog').onclick=openCatalog;
$('close').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>{
  atlas.overlay(passage.active||book.current()!==-1||dialog.open);
  if(!passage.active && book.current()===-1)redrawStars();
});
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const box=dialog.getBoundingClientRect();
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close();
});
document.querySelector<HTMLAnchorElement>('.return-map')!.onclick=event=>{
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  event.preventDefault();returnToMap();
};
window.addEventListener('hashchange',()=>syncRoute(true));
window.addEventListener('pageshow',()=>syncRoute());
window.addEventListener('resize',()=>passage.finish());
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){passage.finish();book.stopMotion();}
  else if(!passage.active && book.current()===-1)redrawStars();
});
window.addEventListener('storage',event=>{
  if(progress.isReplacement(event.key)){
    if(dialog.open)dialog.close();
    memoryApplied();return;
  }
  if(!progress.ownsUpdate(event.key))return;
  if(location.hash==='#signal')syncRoute();
  if(book.current()===-1){
    redrawStars();
    if(dialog.open && $('drawer-title').textContent===catalogLabel())openCatalog();
  }else{syncRoute();book.refresh();}
});
syncRoute();
