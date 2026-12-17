import {preference,savePreference} from './storage';
import edition from '../content/chapters.json';
import type {ReadingId} from './progress';

export type Language='zh'|'en';
const key='echo:language';

export function initialLanguage():Language{
  const saved=preference(key);
  if(saved==='zh'||saved==='en')return saved;
  return /^zh\b/i.test(navigator.language)?'zh':'en';
}
export let language=initialLanguage();
export const t=(zh:string,en:string)=>language==='zh'?zh:en;
export const htmlLanguage=()=>t('zh-CN','en');
export function selectLanguage(next:Language){
  const changed=next!==language;
  language=next;
  savePreference(key,language);
  return changed;
}

export const mainChapters=edition.chapters.filter(chapter=>typeof chapter.id==='number');
export const intro=()=>edition.intro[language];
export function chapter(id:ReadingId){
  const item=edition.chapters.find(item=>item.id===id);
  if(!item)throw new Error('Unknown chapter');
  return item;
}
export const headingFor=(id:ReadingId)=>chapter(id)[language];
export const titleFor=(id:ReadingId)=>headingFor(id).replace(/^[^：:]+[：:]\s*/,'');
export const anomalyLabel=()=>t('触碰中央星光','Touch the central star');
export const catalogLabel=()=>t('章节索引','Chapters');
