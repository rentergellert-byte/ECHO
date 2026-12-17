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

export function measurePages(text:HTMLElement){
  const blocks=[...text.querySelectorAll(':scope > p,:scope > pre')].map(mapBlock);
  const gap=parseFloat(getComputedStyle(text).columnGap);
  const stride=text.getBoundingClientRect().width+gap;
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

