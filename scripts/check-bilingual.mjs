import assert from 'node:assert/strict';
import {base,browserPath} from './test-environment.mjs';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';

const browser=await chromium.launch({
  executablePath:browserPath,
  args:['--enable-unsafe-swiftshader']
});
const content=path=>readFile(new URL('../content/'+path,import.meta.url),'utf8');
const edition=JSON.parse(await content('chapters.json'));
const issues=[];
const key='echo:reader:v1:default:';
const number=page=>page.locator('#page-number').innerText();
const clickLanguage=(page,lang)=>page.locator('main:not([hidden]) [data-lang='+lang+']').click();
async function ready(page,heading,lang){
  await page.waitForFunction(({heading,lang})=>document.querySelector('#chapter-heading').textContent===heading
    && document.querySelector('#reader').lang.startsWith(lang) && !!document.querySelector('#chapter-text :is(p,pre)')
    && !document.querySelector('#next-page').disabled,{heading,lang});
}
async function tab(viewport,locale){
  const page=await browser.newPage({viewport,locale,reducedMotion:'reduce',hasTouch:viewport.width<600,isMobile:viewport.width<600});
  page.setDefaultTimeout(9000);
  page.on('pageerror',e=>issues.push(e.message));
  page.on('console',m=>{if(m.type()==='error')issues.push(m.text());});
  page.on('response',r=>{if(r.status()>=400)issues.push(r.url());});
  await page.route('**/*',route=>{
    if(new URL(route.request().url()).origin===new URL(base).origin)return route.continue();
    issues.push(route.request().url());
    return route.abort();
  });
  return page;
}

// Reconstruct Markdown independently from the rendered DOM, including nested emphasis.
function inspect(){
  const text=document.querySelector('#chapter-text');
  const frame=document.querySelector('#page-window').getBoundingClientRect();
  const stride=frame.width+parseFloat(getComputedStyle(text).columnGap);
  const [at,count]=document.querySelector('#page-number').textContent.split('/').map(Number);
  const head=document.querySelector('.chapter-head');
  const prose=!document.querySelector('#reader').classList.contains('system-reader');
  const headingBottom=head.getBoundingClientRect().bottom;
  const firstLines=new Map();
  const range=document.createRange(),columns=new Set(),errors=[];
  if((getComputedStyle(head).visibility==='visible')!==(!prose||at===1))errors.push('heading visibility');
  function visit(node){
    if(node.nodeType===Node.TEXT_NODE){
      for(const match of node.data.matchAll(/\S+/gu)){
        range.setStart(node,match.index);range.setEnd(node,match.index+match[0].length);
        for(const r of range.getClientRects()){
          const column=Math.floor((r.left-frame.left+.5)/stride);
          const page=column+at-1;
          columns.add(page);
          if(!firstLines.has(page))firstLines.set(page,r.top);
          if(prose && !page && r.top<headingBottom-1)errors.push('heading overlaps text');
          if(r.left-column*stride<frame.left-1 || r.right-column*stride>frame.right+1
            || r.top<frame.top-1 || r.bottom>frame.bottom+1)errors.push('clipped '+match[0].slice(0,20));
        }
      }
      return node.data;
    }
    if(node.matches('span.sentence-break[aria-hidden=true]') && !node.hasChildNodes())return '';
    const body=[...node.childNodes].map(visit).join('');
    if(node.nodeName==='PRE')return '```cpp\n'+body+'\n```';
    if(node.nodeName==='CODE' && node.parentElement.nodeName==='PRE')return body;
    const marker={P:'',EM:'*',STRONG:'**',CODE:'`'}[node.nodeName];
    if(marker===undefined)throw Error('Unexpected markup '+node.nodeName);
    return marker+body+marker;
  }
  const blocks=[...text.querySelectorAll(':scope>p,:scope>pre')].map(visit);
  const markdown=['# '+document.querySelector('#chapter-heading').textContent,...blocks].join('\n\n');
  if(columns.size!==count || !columns.has(0)||!columns.has(count-1))errors.push('empty column');
  if(prose){
    const line=parseFloat(getComputedStyle(text).lineHeight);
    for(const [page,top] of firstLines){
      if(page>0 && top-frame.top>=line)errors.push('unused heading space on page '+(page+1));
    }
  }
  if(document.body.scrollWidth>innerWidth || document.body.scrollHeight>innerHeight+1)errors.push('viewport overflow');
  return {count,markdown,errors:errors.slice(0,6)};
}

async function checkAll(viewport){
  const page=await tab(viewport,'en-US');
  await page.goto(base);
  await page.waitForSelector('html[lang=en] #nodes .available');
  assert.equal(await page.locator('.book p').textContent(),edition.intro.en);
  assert.equal(await page.locator('#nodes .locked').count(),16);
  await page.evaluate(()=>{window.originalNode=document.querySelector('.node');});
  await clickLanguage(page,'zh');
  assert.equal(await page.locator('.book p').textContent(),edition.intro.zh);
  assert.equal(await page.evaluate(()=>window.originalNode===document.querySelector('.node')),true);
  await page.reload();
  await page.waitForSelector('html[lang=zh-CN] #nodes .available');
  const pages={zh:0,en:0};
  for(const item of edition.chapters){
    const {id}=item;
    if(typeof id==='number'){
      assert.equal(await page.locator('#nodes button').count(),id+1);
      await page.locator('#nodes button').nth(id).press('Enter');
    }else if(id==='eof'){
      assert.equal(await page.locator('.extra-star').count(),0);
      const star=page.locator('.anomaly-star[data-stage=quiet]');
      await star.press('Enter');await clickLanguage(page,'en');await star.press('Enter');
      await clickLanguage(page,'zh');await star.press('Enter');
      await page.waitForURL('**/#read/eof');
    }else{
      assert.equal(await page.locator('.extra-star').count(),2);
      await page.locator('.extra-star[data-extra="'+id.at(-1)+'"]').press('Enter');
    }
    for(const lang of ['zh','en']){
      if(lang==='en')await clickLanguage(page,lang);
      await ready(page,item[lang],lang);
      const source=(await content(lang+'/'+item.file+'.md')).replaceAll('\r\n','\n').trimEnd();
      const result=await page.evaluate(inspect);
      assert.deepEqual(result.errors,[],lang+' '+item.file+' '+viewport.width);
      assert.ok(result.markdown===source,'Source mismatch in '+lang+' '+item.file);
      assert.equal(await page.evaluate(k=>localStorage.getItem(k),key+'finished:'+id),null);
      pages[lang]+=result.count;
    }
    await page.evaluate(()=>{
      const count=Number(document.querySelector('#page-number').textContent.split('/')[1]);
      for(let i=1;i<count;i++)document.querySelector('#next-page').click();
    });
    await page.locator('#next-page:enabled').click();
    await page.waitForSelector('#atlas:not([hidden])');
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),key+'finished:'+id),'1');
    await clickLanguage(page,'zh');
  }
  await page.waitForSelector('#atlas[data-irradiated][data-pink]');
  await page.reload();
  await page.waitForSelector('#atlas[data-irradiated][data-pink] .extra-star.pink');
  console.log(viewport.width+'x'+viewport.height,'40 Markdown round trips, no clipping, English unlocks, saved bilingual state',pages);
  await page.close();
}

async function positions(){
  const page=await tab({width:390,height:844},'zh-CN');
  await page.goto(base+'#read/01');
  const first=edition.chapters[0];
  await ready(page,first.zh,'zh');
  const heading=page.locator('.chapter-head');
  assert.ok(await heading.isVisible());
  await page.keyboard.press('ArrowRight');
  assert.ok(await heading.isHidden());
  await page.keyboard.press('ArrowLeft');
  assert.ok(await heading.isVisible());
  for(let i=0;i<9;i++)await page.keyboard.press('ArrowRight');
  const original=await number(page);
  await clickLanguage(page,'en');await ready(page,first.en,'en');
  const translated=await number(page);
  const fraction=s=>{const [n,total]=s.split('/').map(Number);return (n-1)/total;};
  assert.ok(Math.abs(fraction(original)-fraction(translated))<.12);
  await page.reload();await ready(page,first.en,'en');
  assert.equal(await number(page),translated);
  assert.ok(await heading.isHidden());
  await clickLanguage(page,'zh');await ready(page,first.zh,'zh');
  assert.equal(await number(page),original);
  await clickLanguage(page,'en');await ready(page,first.en,'en');
  await page.keyboard.press('ArrowRight');
  const next=await number(page);
  assert.notEqual(next,translated);
  await page.setViewportSize({width:844,height:390});
  await page.waitForFunction(old=>document.querySelector('#page-number').textContent!==old,next);
  assert.deepEqual((await page.evaluate(inspect)).errors,[]);
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(old=>document.querySelector('#page-number').textContent===old,next);
  await clickLanguage(page,'zh');await ready(page,first.zh,'zh');
  assert.ok(Math.abs(fraction(await number(page))-fraction(next))<.12);
  await clickLanguage(page,'en');await ready(page,first.en,'en');
  assert.equal(await number(page),next);
  await page.locator('#reader-catalog').click();
  assert.equal(await page.locator('#drawer-title').textContent(),'Chapters');
  await page.locator('.music-volume input').fill('37');
  await page.reload();await ready(page,first.en,'en');
  await page.locator('#reader-catalog').click();
  assert.equal(await page.locator('.music-volume input').inputValue(),'37');
  await page.locator('#close').click();
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),key+'finished:0'),null);
  console.log('Switch, refresh, rotation, return and volume persistence',original,translated,next);
  await page.close();
}
async function sentenceBreaks(){
  const page=await tab({width:390,height:844},'zh-CN');
  const sentence='“这句话有结尾。”',paragraph=sentence.repeat(180);
  const source='# 分页测试\n\n'+paragraph;
  await page.route(url=>/\/chapter-01(?:\.md|-[\w-]+\.js)$/.test(url.pathname),
    route=>route.fulfill({contentType:'text/javascript',body:'export default '+JSON.stringify(source)}));
  await page.goto(base+'#read/01');
  await ready(page,'分页测试','zh');
  const {count,markdown,errors}=await page.evaluate(inspect);
  assert.deepEqual(errors,[]);
  assert.equal(markdown,source);
  assert.ok(count>=4);
  let previous=0;
  for(let n=1;n<count;n++){
    await page.keyboard.press('ArrowRight');
    const {offset}=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key+'anchor:0');
    assert.ok(offset>previous && offset<paragraph.length);
    assert.equal(offset%sentence.length,0,'Keep each closing quote with its sentence');
    previous=offset;
  }
  await page.close();
}
try{
  await sentenceBreaks();
  await positions();
  for(const viewport of [{width:1280,height:800},{width:390,height:844},{width:320,height:568}])await checkAll(viewport);
  assert.deepEqual(issues,[]);
}finally{await browser.close();}
