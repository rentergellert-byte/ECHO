// Keep the original default user's keys. Each additional reader has a private
// namespace, including preferences that older releases shared across profiles.
export const prefix='echo:reader:v1:';
const fallback=new Map<string,string|null>();
export let sessionOnly=false;
export function read(key:string){
  if(fallback.has(key))return fallback.get(key)??null;
  try{return localStorage.getItem(key);}catch{sessionOnly=true;return null;}
}
function persist(key:string,value:string|null){
  if(value===null)localStorage.removeItem(key);
  else localStorage.setItem(key,value);
}
export function write(key:string,value:string){
  if(!sessionOnly){
    try{persist(key,value);return;}catch{sessionOnly=true;}
  }
  fallback.set(key,value);
}
export function keys(){
  const names=new Set(fallback.keys());
  try{for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key)names.add(key);}}catch{/* Session only. */}
  return [...names];
}
export function replaceKeys(updates:Map<string,string|null>){
  // Only update the allow-listed keys of the current reader. Restore old
  // values on a partial write, e.g. if the browser reaches its storage limit.
  if(sessionOnly){
    for(const [key,value] of updates)fallback.set(key,value);
    return;
  }
  const undo:[string,string|null][]=[];
  try{
    for(const [key,value] of updates){
      const old=localStorage.getItem(key);
      if(old===value)continue;
      persist(key,value);
      undo.push([key,old]);
    }
  }catch(error){
    for(const [key,old] of undo.reverse())persist(key,old);
    throw error;
  }
}

const preferenceNames=['echo:language','echo:audio:bgm','echo:audio:volume','echo:atlas:labels','echo:atlas:motion'];
let reader='default';
export function preferenceKey(key:string){
  return reader==='default'?key:prefix+reader+':pref:'+key;
}
export function usePreferences(id:string){
  const initial=preferenceNames.map(key=>read(preferenceKey(key)));
  reader=id;
  if(id==='default'||read(prefix+id+':preferences')==='1')return;
  preferenceNames.forEach((key,i)=>{
    const value=initial[i];
    if(value!==null && read(preferenceKey(key))===null)write(preferenceKey(key),value);
  });
  write(prefix+id+':preferences','1');
}
export const preference=(key:string)=>read(preferenceKey(key));
export const savePreference=(key:string,value:string)=>write(preferenceKey(key),value);
