import {chapter,language} from './language';
import type {ReadingId} from './progress';

const sources=import.meta.glob<string>('../content/*/*.md',{query:'?raw',import:'default'});
export function chapterSource(id:ReadingId){
  return sources['../content/'+language+'/'+chapter(id).file+'.md']();
}

// The editions use inline code, italics (also around inline code) and bold.
// Only create the supported elements. Treat all other characters as literal text.
function inline(parent:HTMLElement,source:string){
  let cursor=0;
  for(const match of source.matchAll(/\x60([^\x60]+)\x60|\*\*([^*]+)\*\*|\*([^*]+)\*/g)){
    if(match.index>cursor)parent.append(source.slice(cursor,match.index));
    const [,literal,bold,emphasis]=match;
    const span=document.createElement(literal?'code':bold?'strong':'em');
    if(literal)span.textContent=literal;
    else inline(span,bold??emphasis);
    parent.append(span);
    cursor=match.index+match[0].length;
  }
  if(cursor<source.length)parent.append(source.slice(cursor));
}

export function renderChapter(raw:string){
  const [title,...lines]=raw.replace(/^\uFEFF/,'').split(/\r?\n/);
  if(!title.startsWith('# '))throw new Error('Missing heading');
  const body=document.createDocumentFragment();
  let pending:string[]=[],fence:string|null=null;
  function paragraph(){
    if(!pending.length)return;
    const p=document.createElement('p');
    if(pending.length>1)p.classList.add('multiline');
    inline(p,pending.join('\n'));
    if([...p.childNodes].every(node=>node.nodeName==='CODE'||!node.textContent?.trim()))p.classList.add('log');
    body.append(p);
    pending=[];
  }
  for(const line of lines){
    if(fence!==null){
      if(line!=='```'){pending.push(line);continue;}
      const pre=document.createElement('pre'),code=document.createElement('code');
      code.className='language-'+fence;
      code.textContent=pending.join('\n');
      pre.append(code);body.append(pre);
      pending=[];fence=null;
    }else if(line.startsWith('```')){
      paragraph();fence=line.slice(3);
    }else if(line.trim())pending.push(line);
    else paragraph();
  }
  paragraph();
  if(fence!==null||!body.childElementCount)throw new Error('Incomplete chapter');
  return {heading:title.slice(2),body};
}
