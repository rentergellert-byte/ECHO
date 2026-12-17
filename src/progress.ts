import {mainChapters} from './language';

import {chapters,slug,idOf,validAnchor,validMemory,type Settings,type Anchor,type Memory} from './memory';
import {keys,prefix,preferenceKey,read,replaceKeys,usePreferences,write} from './storage';
export type {Anchor} from './memory';
export type ReadingId=number|'eof'|'extra1'|'extra2';
type Profile={id:string;name:string;schemaVersion:1};
const profileKey=(id:string)=>prefix+'profile:'+id;
function json<T>(value:string|null):T|null{
  try{return value?JSON.parse(value) as T:null;}catch{return null;}
}
function getProfile(id:string|null){
  const profile=id && /^(?:default|[a-f0-9-]{36})$/i.test(id)?json<Profile>(read(profileKey(id))):null;
  return profile && profile.id===id && profile.schemaVersion===1 && typeof profile.name==='string' && profile.name.length<=30?profile:null;
}
function previousProfile(){
  try{return getProfile(sessionStorage.getItem(prefix+'active'))??getProfile(read(prefix+'last'));}catch{return getProfile(read(prefix+'last'));}
}
export class ReadingProgress {
  profile:Profile=previousProfile()??{id:'default',name:'读者一',schemaVersion:1};
  constructor(){
    if(!getProfile(this.profile.id))this.select(this.profile);
    else this.pinToTab();
  }
  private pinToTab(){
    usePreferences(this.profile.id);
    const visited=prefix+this.profile.id+':visited';
    if(read(visited)!=='1')write(visited,'1');
    try{sessionStorage.setItem(prefix+'active',this.profile.id);}catch{/* This window still has its selection. */}
  }
  select(profile:Profile){
    this.profile=profile;
    write(profileKey(profile.id),JSON.stringify(profile));
    write(prefix+'last',profile.id);
    this.pinToTab();
  }
  profiles(){
    return keys().filter(k=>k.startsWith(profileKey(''))).map(k=>getProfile(k.slice(profileKey('').length))).filter((p):p is Profile=>p!==null);
  }
  create(name:string){
    const id=crypto.randomUUID?.()??Array.from(crypto.getRandomValues(new Uint8Array(18)),n=>n.toString(16).padStart(2,'0')).join('');
    this.select({id,name,schemaVersion:1});
  }
  private key(kind:string,index:ReadingId){return prefix+this.profile.id+':'+kind+':'+index;}
  completed(){
    let count=0;
    while(count<mainChapters.length && read(this.key('finished',count))==='1')count++;
    return count;
  }
  hasAnomaly(){return this.completed()===mainChapters.length;}
  canReadFile(){return this.hasAnomaly() && read(this.key('opened','eof'))==='1';}
  openFile(){if(this.hasAnomaly())write(this.key('opened','eof'),'1');}
  canReadExtra():boolean{return this.isComplete('eof');}
  isComplete(index:ReadingId):boolean{
    if(index==='extra1'||index==='extra2')return this.canReadExtra() && read(this.key('finished',index))==='1';
    return index==='eof'?this.canReadFile() && read(this.key('finished','eof'))==='1':index<this.completed();
  }
  eofRevealPending(){
    const key=this.key('reveal-pending','eof');
    if(read(key)==='1')return true;
    try{return sessionStorage.getItem(key)==='1';}catch{return false;}
  }
  setEofRevealPending(pending:boolean){
    const key=this.key('reveal-pending','eof');
    write(key,pending?'1':'0');
    // Another map can see completion first. Reserve the reveal in the tab that finished reading too.
    try{if(pending)sessionStorage.setItem(key,'1');else sessionStorage.removeItem(key);}catch{/* Use the profile marker. */}
  }
  complete(index:ReadingId){
    if(index==='extra1'||index==='extra2'){
      if(!this.canReadExtra())return false;
    }else if(index==='eof'){
      if(!this.canReadFile())return false;
      if(this.isComplete('eof'))return true;
      this.setEofRevealPending(true);
    }else if(index!==this.completed()||index>=mainChapters.length)return false;
    // Completion is immutable and uses its own key, independent of page turns in other tabs.
    write(this.key('finished',index),'1');return true;
  }
  canRead(index:ReadingId):boolean{
    return typeof index==='number'?index>=0 && index<mainChapters.length && index<=this.completed():
      index==='eof'?this.canReadFile():this.canReadExtra();
  }
  anchor(index:ReadingId):Anchor{
    const a=json<Anchor>(read(this.key('anchor',index)));
    return validAnchor(a)?a:{paragraph:0,offset:0};
  }
  private get base(){return prefix+this.profile.id+':';}
  rememberChapter(index:ReadingId){
    write(this.base+'current',slug(index));
    if(typeof index==='number')write(this.base+'recent',String(index));
  }
  current():ReadingId|null{
    const name=read(this.base+'current');
    const previous=read(this.base+'recent');
    const id=name?idOf(name):previous!==null && /^\d+$/.test(previous)?Number(previous):undefined;
    return id!==undefined && this.canRead(id)?id:null;
  }
  save(index:ReadingId,anchor:Anchor){
    write(this.key('anchor',index),JSON.stringify(anchor));
    this.rememberChapter(index);
  }
  snapshot(settings:Settings):Memory{
    const current=this.current();
    const anchors:Memory['anchors']={};
    for(const id of chapters){
      if(this.canRead(id) && (id===current || read(this.key('anchor',id))!==null)){
        const anchor=this.anchor(id);
        anchors[slug(id)]={...anchor,page:anchor.page??1};
      }
    }
    return {
      format:'echo-memory',version:1,visited:read(this.base+'visited')==='1',
      current:current===null?null:slug(current),anchors,settings,
      completed:chapters.filter(id=>this.isComplete(id)).map(slug),
      opened:this.canReadFile()?[slug('eof')]:[],
    };
  }
  replace(memory:Memory|null){
    if(memory && !validMemory(memory))throw new Error('Invalid archive');
    const updates=new Map<string,string|null>();
    for(const id of chapters){
      const anchor=memory?.anchors[slug(id)];
      updates.set(this.key('anchor',id),anchor?JSON.stringify(anchor):null);
      updates.set(this.key('finished',id),memory?.completed.includes(slug(id))?'1':null);
    }
    updates.set(this.key('opened','eof'),memory?.opened.length?'1':null);
    updates.set(this.key('reveal-pending','eof'),null);
    const current=memory?.current?idOf(memory.current):null;
    updates.set(this.base+'current',memory?.current??null);
    updates.set(this.base+'recent',typeof current==='number'?String(current):null);
    updates.set(this.base+'visited',memory?.visited===false?'0':'1');
    if(memory){
      const s=memory.settings;
      updates.set(preferenceKey('echo:language'),s.language);
      updates.set(preferenceKey('echo:audio:bgm'),s.music?'on':'off');
      updates.set(preferenceKey('echo:audio:volume'),String(s.volume));
      updates.set(preferenceKey('echo:atlas:labels'),s.labels?'on':'off');
      updates.set(preferenceKey('echo:atlas:motion'),s.motion?'on':'off');
    }
    updates.set(this.base+'revision',String(Date.now()));
    replaceKeys(updates);
    this.clearPending();
  }
  clearPending(){
    try{sessionStorage.removeItem(this.key('reveal-pending','eof'));}catch{/* Not available. */}
  }
  isReplacement(key:string|null){return key===this.base+'revision';}
  ownsUpdate(key:string|null){return key===null||key===this.key('opened','eof')||key.startsWith(prefix+this.profile.id+':finished:');}
}
