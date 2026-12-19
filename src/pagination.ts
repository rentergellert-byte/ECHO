import type {Anchor} from './progress';
import {language} from './language';

// One logical paragraph can span text, emphasis, inline code and multiple columns.
function mapBlock(element:Element){
  const walker=document.createTreeWalker(element,NodeFilter.SHOW_TEXT);
  const runs:{node:Text;start:number}[]=[];
  let length=0;
  while(walker.nextNode()){
    const node=walker.currentNode as Text;
    if(!node.length)continue;
    runs.push({node,start:length});
    length+=node.length;
  }
  function glyph(offset:number){
    const at=Math.min(offset,length-1);
    let i=runs.length-1;
    while(i>0 && runs[i].start>at)i--;
    const {node,start}=runs[i];
    const range=document.createRange();
    range.setStart(node,at-start);range.setEnd(node,at-start+1);
    return range.getBoundingClientRect();
  }
  return {length,glyph};
}

// Empty break markers leave the manuscript and paragraph offsets intact. A new
// layout always starts with the browser's own line wrapping, free of old breaks.
function prepareColumns(text:HTMLElement,head:HTMLElement){
  for(const p of text.querySelectorAll('.page-start'))p.classList.remove('page-start');
  const markers=text.querySelectorAll('.sentence-break');
  for(const marker of markers)marker.remove();
  if(markers.length)text.normalize();
  const space=head.getBoundingClientRect().height+parseFloat(getComputedStyle(head).marginBottom);
  text.style.setProperty('--heading-space',space+'px');
}

function preferNaturalBreaks(text:HTMLElement,stride:number){
  const box=text.getBoundingClientRect();
  const line=parseFloat(getComputedStyle(text).lineHeight);
  const slack=Math.min(2.25*line,box.height*.15);
  const column=(rect:DOMRect)=>Math.floor((rect.left-box.left+.5)/stride);
  // Work in reading order: a forced break can change every later column.
  for(const p of text.querySelectorAll(':scope > p:not(.log,.multiline)')){
    let parts=p.getClientRects();
    if(parts.length<2)continue;
    if(box.bottom-parts[0].top<=slack){
      p.classList.add('page-start');
      parts=p.getClientRects();
      if(parts.length<2)continue;
    }
    // Live ranges follow the text even when a previous cut splits a text node.
    // Keep closing quotes and English inter-sentence spaces on the preceding page.
    const ends:Range[]=[];
    for(const node of p.childNodes){
      if(!(node instanceof Text))continue;
      for(const match of node.data.matchAll(/(?:[。！？]+[”’」』）】]*|[.!?]+["'”’)\]]*(?=\s))[ \t]*/gu)){
        const end=match.index+match[0].length;
        if(end===node.length && !node.nextSibling)continue;
        const range=document.createRange();
        range.setStart(node,match.index);range.setEnd(node,end);
        ends.push(range);
      }
    }
    for(const [i,range] of ends.entries()){
      const last=range.getClientRects();
      const rect=last[last.length-1];
      if(!rect || box.bottom-rect.bottom>slack)continue;
      const following=ends[i+1]?.getBoundingClientRect()??Array.from(p.getClientRects()).at(-1)!;
      if(column(following)<=column(rect))continue;
      const marker=document.createElement('span');
      marker.className='sentence-break';marker.setAttribute('aria-hidden','true');
      range.collapse(false);range.insertNode(marker);
    }
  }
}

export function measurePages(text:HTMLElement,head:HTMLElement|null){
  if(head)prepareColumns(text,head);
  const gap=parseFloat(getComputedStyle(text).columnGap);
  const stride=text.getBoundingClientRect().width+gap;
  if(head)preferNaturalBreaks(text,stride);
  const blocks=[...text.querySelectorAll(':scope > p,:scope > pre')].map(mapBlock);
  const count=Math.max(1,Math.round((text.scrollWidth+gap)/stride));
  function which(paragraph:number,offset:number){
    const x=blocks[paragraph].glyph(offset).left-text.getBoundingClientRect().left;
    return Math.max(0,Math.min(count-1,Math.floor((x+.5)/stride)));
  }
  function anchorAt(page:number):Anchor{
    if(page===0)return {paragraph:0,offset:0,language,position:0};
    let left=0,right=blocks.length-1;
    while(left<right){
      const mid=(left+right)>>>1;
      if(which(mid,blocks[mid].length-1)<page)left=mid+1;
      else right=mid;
    }
    const paragraph=left;
    left=0;right=blocks[paragraph].length-1;
    while(left<right){
      const mid=(left+right)>>>1;
      if(which(paragraph,mid)<page)left=mid+1;
      else right=mid;
    }
    // Keep the exact offset for this edition and an interpolated position for the other.
    const position=(paragraph+left/blocks[paragraph].length)/blocks.length;
    return {paragraph,offset:left,language,position,last:page===count-1};
  }
  function pageOf(a:Anchor){
    if(a.language!==language && typeof a.position==='number' && a.position>=0 && a.position<1){
      if(a.last)return count-1;
      const block=a.position*blocks.length;
      const paragraph=Math.floor(block);
      return which(paragraph,Math.floor((block-paragraph)*blocks[paragraph].length));
    }
    // Legacy saves contain only the Chinese paragraph and UTF-16 offset.
    return which(Math.min(a.paragraph,blocks.length-1),a.offset);
  }
  const last=blocks[blocks.length-1];
  return {count,stride,anchorAt,pageOf,lastGlyph:()=>last.glyph(last.length-1)};
}

