import assert from 'node:assert/strict';
import {base,browserPath} from './test-environment.mjs';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';

const browser=await chromium.launch({
  executablePath:browserPath,
  args:['--enable-unsafe-swiftshader']
});
const issues=[];
async function inChapter(page,index){
  const number=String(index+1).padStart(2,'0');
  await page.waitForURL('**/#read/'+number);
  await page.waitForFunction(()=>!document.querySelector('#next-page').disabled);
  const source=await readFile(new URL('../content/zh/chapter-'+number+'.md',import.meta.url),'utf8');
  const displayed=await page.locator('#chapter-text p').allTextContents();
  assert.deepEqual(displayed,source.replaceAll('`','').trimEnd().split(/\r?\n\r?\n/).slice(1));
}
async function toLastPage(page){
  const [current,count]=(await page.locator('#page-number').innerText()).split(' / ').map(Number);
  assert.ok(count>1);
  for(let i=current;i<count;i++)await page.getByRole('button',{name:'下一页',exact:true}).click();
  await page.getByRole('button',{name:'返回星图',exact:true}).waitFor();
  return count;
}
async function mapWith(page,count){
  await page.locator('#atlas').waitFor();
  assert.equal(await page.locator('#nodes button').count(),count);
  assert.equal(await page.locator('#nodes .locked').count(),17-count);
}
async function checkWholeBook(viewport){
  const page=await browser.newPage({locale:'zh-CN',viewport,reducedMotion:'reduce'});
  page.on('pageerror',e=>issues.push(e.message));
  await page.goto(base);
  let totalPages=0;
  for(let index=0;index<17;index++){
    await mapWith(page,index+1);
    await page.locator('#nodes button .hit').nth(index).click();
    await inChapter(page,index);
    const result=await page.evaluate(()=>{
      const text=document.querySelector('#chapter-text');
      const box=document.querySelector('#page-window').getBoundingClientRect();
      const stride=box.width+parseFloat(getComputedStyle(text).columnGap);
      const count=Number(document.querySelector('#page-number').textContent.split('/')[1]);
      const range=document.createRange(),columns=new Set();
      let clipped=0;
      const walker=document.createTreeWalker(text,NodeFilter.SHOW_TEXT);
      while(walker.nextNode()){
        const node=walker.currentNode;
        // In pre-wrap, a trailing space may hang outside a line without clipping any ink.
        for(const run of node.data.matchAll(/\S+/gu)){
          range.setStart(node,run.index);range.setEnd(node,run.index+run[0].length);
          for(const line of range.getClientRects()){
            const column=Math.floor((line.left-box.left+.5)/stride);
            columns.add(column);
            if(line.left-column*stride<box.left-1 || line.right-column*stride>box.right+1 ||
               line.top<box.top-1 || line.bottom>box.bottom+1)clipped++;
          }
        }
      }
      for(let p=1;p<count;p++)document.querySelector('#next-page').click();
      return {columns:[...columns],count,clipped};
    });
    assert.equal(result.clipped,0,'Clipped lines in chapter '+(index+1));
    assert.deepEqual(result.columns,Array.from({length:result.count},(_,i)=>i));
    totalPages+=result.count;
    await page.getByRole('button',{name:'返回星图',exact:true}).click();
    await page.locator('#atlas').waitFor();
    assert.equal(await page.locator('#nodes .completed').count(),index+1);
  }
  await mapWith(page,17);
  console.log(viewport.width+'×'+viewport.height+' — all 17 sources, '+totalPages+' rendered pages and every sequential unlock verified.');
  await page.close();
}
try{
  for(const viewport of [{width:1280,height:720},{width:390,height:844}]){
    const context=await browser.newContext({locale:'zh-CN',viewport,reducedMotion:'reduce',hasTouch:viewport.width<600});
    const page=await context.newPage();
    page.on('pageerror',e=>issues.push(e.message));
    await page.goto(base+'#read/02');
    await page.waitForURL('**/#map');await mapWith(page,1);
    await page.locator('#nodes button .hit').click();await inChapter(page,0);
    await page.keyboard.press('ArrowRight');
    const position=await page.locator('#page-number').innerText();
    assert.match(position,/^2 \/ /);
    await page.reload();await inChapter(page,0);
    assert.equal(await page.locator('#page-number').innerText(),position);
    const snapshot=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.includes(':anchor:'))));
    const largerType=await page.addStyleTag({content:'#chapter-text{font-size:22px;line-height:2.2}'});
    await page.waitForFunction(old=>document.querySelector('#page-number').textContent.split('/')[1]!==old.split('/')[1],position);
    const anchor=JSON.parse(Object.values(snapshot)[0]);
    assert.ok(await page.evaluate(({paragraph,offset})=>{
      const block=document.querySelectorAll('#chapter-text p')[paragraph];
      const range=document.createRange(),node=(block.firstElementChild??block).firstChild;
      range.setStart(node,offset);range.setEnd(node,offset+1);
      const glyph=range.getBoundingClientRect(),frame=document.querySelector('#page-window').getBoundingClientRect();
      return glyph.left>=frame.left-1 && glyph.right<=frame.right+1 && glyph.top>=frame.top && glyph.bottom<=frame.bottom;
    },anchor),'A font change must keep the saved text visible.');
    await largerType.evaluate(style=>style.remove());
    await page.waitForFunction(old=>document.querySelector('#page-number').textContent===old,position);
    if(viewport.width<600){
      const cdp=await context.newCDPSession(page);
      async function swipe(start,end){
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:start,y:400}]});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:end,y:402}]});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }
      await swipe(300,80);assert.match(await page.locator('#page-number').innerText(),/^3 \//);
      await swipe(80,300);assert.equal(await page.locator('#page-number').innerText(),position);
      await cdp.detach();
    }
    await page.setViewportSize({width:viewport.height,height:viewport.width});
    await page.waitForFunction(()=>document.querySelector('#page-window').clientHeight>0);
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.includes(':anchor:')))),snapshot);
    await page.setViewportSize(viewport);
    await page.waitForFunction(p=>document.querySelector('#page-number').textContent===p,position);
    await page.locator('.return-map').click();await mapWith(page,1);
    await page.locator('#nodes button .hit').click();await inChapter(page,0);
    assert.equal(await page.locator('#page-number').innerText(),position);

    // A second local reader starts fresh and stays selected in this tab.
    const other=await context.newPage();
    await other.goto(base);await other.locator('#catalog').click();
    await other.locator('.switch-reader').click();await other.locator('#profile-name').fill('读者乙');
    await other.getByRole('button',{name:'建立档案'}).click();
    await other.locator('#close').click();await mapWith(other,1);
    await page.bringToFront();
    const count=await toLastPage(page);await page.locator('#next-page').click();
    await mapWith(page,2);
    assert.equal(await page.locator('#nodes .completed').count(),1);
    await page.locator('#nodes button .hit').nth(1).click();await inChapter(page,1);
    await page.keyboard.press('ArrowRight');
    const second=await page.locator('#page-number').innerText();
    await page.reload();await inChapter(page,1);
    assert.equal(await page.locator('#page-number').innerText(),second);

    await other.bringToFront();await other.reload();await mapWith(other,1);
    await other.goto(base+'#read/02');await other.waitForURL('**/#map');await mapWith(other,1);
    await other.locator('#catalog').click();await other.locator('.switch-reader').click();
    await other.getByRole('button',{name:'读者一',exact:true}).click();
    assert.equal(await other.locator('.chapter-list li').count(),2);
    await other.locator('.chapter-list button').nth(1).click();await inChapter(other,1);
    assert.equal(await other.locator('#page-number').innerText(),second);
    // Simulate reopening from a saved last-page anchor before a completion was committed.
    const snapshotAtEnd=await context.storageState();
    const recovered=await browser.newContext({locale:'zh-CN',viewport,reducedMotion:'reduce',storageState:{
      ...snapshotAtEnd,origins:snapshotAtEnd.origins.map(origin=>({...origin,
        localStorage:origin.localStorage.filter(entry=>!entry.name.includes(':finished:'))}))
    }});
    const restored=await recovered.newPage();
    await restored.goto(base+'#read/01');await inChapter(restored,0);
    assert.equal(await restored.locator('#page-number').innerText(),count+' / '+count);
    await restored.locator('.return-map').click();await mapWith(restored,1);
    await recovered.close();
    console.log(viewport.width+'×'+viewport.height+' — '+count+' pages in chapter one. Unlocked chapter two, restored anchors and isolated reader profiles.');
    await context.close();
  }
  const short=await browser.newPage({locale:'zh-CN',reducedMotion:'reduce'});
  await short.route(url=>/\/chapter-01(?:\.md|-[\w-]+\.js)$/.test(url.pathname),
    route=>route.fulfill({contentType:'text/javascript',body:'export default "# 第一章\\n\\n只有一页的正文。";'}));
  await short.goto(base+'#read/01');
  await short.getByRole('button',{name:'读完本章'}).waitFor();
  assert.equal(await short.locator('#page-number').innerText(),'1 / 1');
  await short.locator('.return-map').click();await mapWith(short,1);
  await short.locator('#nodes button .hit').click();
  await short.getByRole('button',{name:'读完本章'}).click();await mapWith(short,2);
  await short.close();
  const boundary=await browser.newPage({locale:'zh-CN',viewport:{width:320,height:460},reducedMotion:'reduce'});
  await boundary.route(url=>/\/chapter-01(?:\.md|-[\w-]+\.js)$/.test(url.pathname),
    route=>route.fulfill({contentType:'text/javascript',body:'export default '+JSON.stringify('# 第一章\n\n'+'甲乙丙丁'.repeat(45))}));
  await boundary.goto(base+'#read/01');
  await boundary.waitForFunction(()=>!document.querySelector('#next-page').disabled);
  await boundary.evaluate(()=>{
    const next=document.querySelector('#next-page');
    const count=Number(document.querySelector('#page-number').textContent.split('/')[1]);
    if(count<2)throw new Error('Fixture must span multiple pages at this size.');
    for(let i=0;i<count;i++)next.click(); // Includes a repeat click before the final paint.
    document.querySelector('#previous-page').click();
  });
  await boundary.locator('.return-map').click();await mapWith(boundary,1);
  await boundary.locator('#nodes button .hit').click();
  await boundary.waitForFunction(()=>!document.querySelector('#next-page').disabled);
  await boundary.setViewportSize({width:1280,height:720});
  await boundary.waitForFunction(()=>document.querySelector('#page-number').textContent==='1 / 1');
  await boundary.locator('.return-map').click();await mapWith(boundary,1);
  await boundary.close();
  for(const viewport of [{width:1280,height:720},{width:390,height:844}])await checkWholeBook(viewport);
  assert.deepEqual(issues,[]);
}finally{await browser.close();}
