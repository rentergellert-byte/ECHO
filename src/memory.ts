import {chapter,mainChapters,type Language} from './language';
import type {ReadingId} from './progress';

export type Anchor={
  paragraph:number;offset:number;language?:Language;position?:number;last?:boolean;page?:number;
};
export type Settings={language:Language;music:boolean;volume:number;labels:boolean;motion:boolean};
export type Memory={
  format:'echo-memory'; version:1; visited:boolean; current:string|null;
  completed:string[]; opened:string[]; anchors:Record<string,Anchor>; settings:Settings;
};

// File slugs are stable across translations. Keep legacy storage IDs internal.
export const chapters:ReadingId[]=[...mainChapters.map(item=>Number(item.id)),'eof','extra1','extra2'];
export const slug=(id:ReadingId)=>chapter(id).file;
export const idOf=(name:string)=>chapters.find(id=>slug(id)===name);
const record=(value:unknown):value is Record<string,unknown>=>
  !!value && typeof value==='object' && !Array.isArray(value);
function fields(value:Record<string,unknown>,names:string[]){
  return Object.keys(value).every(key=>names.includes(key));
}
const integer=(n:unknown,min:number,max:number)=>typeof n==='number' && Number.isSafeInteger(n) && n>=min && n<=max;
const unit=(n:unknown)=>typeof n==='number' && n>=0 && n<=1;
export function validAnchor(a:unknown):a is Anchor{
  return record(a) && fields(a,['paragraph','offset','language','position','last','page'])
    && integer(a.paragraph,0,10000) && integer(a.offset,0,1000000)
    && (a.language===undefined||a.language==='zh'||a.language==='en')
    && (a.position===undefined||(unit(a.position)&&a.position!==1))
    && (a.last===undefined||typeof a.last==='boolean')
    && (a.page===undefined||integer(a.page,1,100000));
}
function validSettings(s:unknown):s is Settings{
  return record(s) && fields(s,['language','volume','music','labels','motion'])
    && (s.language==='zh'||s.language==='en') && unit(s.volume)
    && typeof s.music==='boolean' && typeof s.labels==='boolean' && typeof s.motion==='boolean';
}
function validList(list:unknown):list is string[]{
  return Array.isArray(list) && list.length<=chapters.length && new Set(list).size===list.length
    && list.every(name=>typeof name==='string' && idOf(name)!==undefined);
}
export function validMemory(data:unknown):data is Memory{
  if(!record(data)||data.format!=='echo-memory'||data.version!==1||
    !fields(data,['format','version','visited','current','completed','opened','anchors','settings'])||
    typeof data.visited!=='boolean'||!validSettings(data.settings)||!record(data.anchors)||
    !validList(data.completed)||!validList(data.opened))return false;
  const {completed,opened,current,anchors}=data;
  // Check the same progression invariants as normal navigation. No chapter
  // names or unlock instructions are included in validation errors.
  const allowed=new Set<string>();
  let all=true;
  for(const item of mainChapters){
    if(all)allowed.add(item.file);
    all=all && completed.includes(item.file);
  }
  if(opened.some(name=>name!==slug('eof'))||(!all && opened.length))return false;
  if(opened.length){
    allowed.add(slug('eof'));
    if(completed.includes(slug('eof'))){
      allowed.add(slug('extra1'));allowed.add(slug('extra2'));
    }
  }
  return completed.every(name=>allowed.has(name))
    && (current===null||(typeof current==='string' && allowed.has(current)))
    && Object.entries(anchors).every(([name,a])=>allowed.has(name) && validAnchor(a));
}
export const maxMemoryBytes=64*1024;
export async function parseMemory(file:File){
  if(!/\.json$/i.test(file.name)||!file.size||file.size>maxMemoryBytes)return null;
  try{
    const raw=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
    const data:unknown=JSON.parse(raw);
    return validMemory(data)?data:null;
  }catch{return null;}
}
