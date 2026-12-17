import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {mkdir} from 'node:fs/promises';
import {browserPath,base} from './test-environment.mjs';

const browser=await chromium.launch({executablePath:browserPath,args:['--enable-unsafe-swiftshader']});
const problems=[],prefix='echo:reader:v1:default:';
async function tab(options={}){
  const page=await browser.newPage({viewport:{width:390,height:844},locale:'zh-CN',isMobile:true,
    hasTouch:true,reducedMotion:'reduce',...options});
  page.setDefaultTimeout(6500);
  page.on('pageerror',e=>problems.push(e.message));
  page.on('console',m=>{if(m.type()==='error')problems.push(m.text());});
  return page;
}
const click=(page,selector)=>page.locator(selector).click();
const pageNo=page=>page.locator('#page-number').textContent();
const stored=page=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
async function open(page){
  await click(page,await page.locator('#reader').isVisible()?'#reader-catalog':'#catalog');
  await click(page,'.memory-entry');
  await page.locator('#memory-export').waitFor();
}
async function exportData(page){
  const downloading=page.waitForEvent('download');
  await click(page,'#memory-export');
  const file=await downloading;
  assert.match(file.suggestedFilename(),/^ECHO-memory-.*\.json$/);
  const chunks=[];
  for await(const chunk of await file.createReadStream())chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
async function upload(page,value){
  await page.locator('#memory-file').setInputFiles({name:'echo.json',mimeType:'application/json',
    buffer:Buffer.from(typeof value==='string'?value:JSON.stringify(value))});
}
async function ready(page){
  await page.locator('#reader:not([hidden]) #chapter-text :is(p,pre)').first().waitFor();
  await page.waitForFunction(()=>!!document.querySelector('#page-number').textContent);
}
async function finish(page){
  await page.evaluate(()=>{
    const [at,end]=document.querySelector('#page-number').textContent.split('/').map(Number);
    for(let n=at;n<end;n++)document.querySelector('#next-page').click();
  });
  await page.waitForFunction(()=>!document.querySelector('#next-page').disabled);
}
try{
  const source=await tab();
  await source.goto(base);
  await source.waitForSelector('#nodes button');
  assert.deepEqual(await source.evaluate(()=>performance.getEntriesByType('resource').filter(e=>e.name.includes('/audio/bgm/')).map(e=>e.name)),[]);
  await click(source,'#atlas [data-lang=en]');
  await click(source,'#labels');
  await click(source,'#atlas .music-control');
  await click(source,'#nodes button .hit');await ready(source);
  await source.keyboard.press('ArrowRight');await source.keyboard.press('ArrowRight');
  const start=await pageNo(source);
  await click(source,'#reader-catalog');
  await source.locator('.music-volume input').fill('32');await click(source,'.memory-entry');
  const saved=await exportData(source);
  assert.equal(saved.current,'chapter-01');assert.equal(saved.anchors[saved.current].page,3);
  assert.ok(saved.visited && !saved.settings.music && !saved.settings.labels);
  assert.equal(saved.settings.volume,.32);assert.equal(saved.settings.language,'en');
  assert.doesNotMatch(JSON.stringify(saved),/eof|extra|profile|name|user/i);
  if(process.env.ECHO_FRAMES){
    await mkdir('.local',{recursive:true});
    await source.screenshot({path:'.local/memory-en.png'});
  }
  const target=await tab();
  const alt=process.env.ECHO_SECOND_URL||base;
  await target.goto(alt);await open(target);
  assert.equal((await exportData(target)).current,null);
  const old=await stored(target);
  for(const invalid of ['{','null','a'.repeat(66000),{...saved,version:99},{...saved,current:'extra-02'},
    {...saved,opened:['eof']},{...saved,completed:['chapter-02']},{...saved,format:'other'},
    {...saved,settings:{...saved.settings,volume:2}},{...saved,visited:1},
    {...saved,anchors:{'chapter-01':{paragraph:-1,offset:0}}},
    {...saved,anchors:{'chapter-01':{paragraph:1,offset:0,page:'9'}}},
    {...saved,anchors:JSON.parse('{"__proto__":{"paragraph":0,"offset":0}}')}]){
    await upload(target,invalid);
    await target.locator('.memory [role=alert]').waitFor();
    assert.equal(await target.locator('#memory-confirm').count(),0);
    assert.deepEqual(await stored(target),old);
    await click(target,'#memory-back');await click(target,'.memory-entry');
  }
  await upload(target,saved);await target.locator('#memory-confirm').waitFor();
  assert.deepEqual(await stored(target),old);
  await click(target,'#memory-cancel');assert.deepEqual(await stored(target),old);
  // Simulate quota exhaustion in the middle of a confirmed import.
  await target.evaluate(()=>{
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(k==='echo:audio:bgm'){Storage.prototype.setItem=set;throw new DOMException('Quota','QuotaExceededError');}
      return set.call(this,k,v);
    };
  });
  await upload(target,saved);await click(target,'#memory-confirm');
  await target.locator('.memory [role=alert]').waitFor();assert.deepEqual(await stored(target),old);
  await click(target,'#memory-confirm');
  await target.locator('html[lang=en] #memory-back').waitFor();
  assert.deepEqual(await exportData(target),saved);
  await click(target,'#memory-back');await click(target,'.resume-reading');await ready(target);
  assert.equal(await pageNo(target),start);
  await target.reload();await ready(target);assert.equal(await pageNo(target),start);
  await open(target);await click(target,'#memory-reset');await click(target,'#memory-confirm');
  await click(target,'#memory-cancel');assert.deepEqual(await exportData(target),saved);
  await click(target,'#memory-reset');await click(target,'#memory-confirm');await click(target,'#memory-confirm');
  await target.locator('#memory-back').waitFor();
  const reset=await exportData(target);
  assert.equal(reset.current,null);assert.deepEqual(reset.anchors,{});assert.deepEqual(reset.settings,saved.settings);
  await click(target,'#close');await target.reload();await target.waitForSelector('#nodes .available');
  assert.equal(await target.locator('#nodes .available').count(),1);
  assert.deepEqual(await exportData(source),saved);
  await target.close();await source.close();
  console.log('Isolated contexts, cold audio, bilingual export/import, 13 malformed inputs, cancellation, rollback, reset and reload passed.');

  const oldReader=await tab({viewport:{width:1280,height:800},isMobile:false,hasTouch:false});
  await oldReader.goto(base);await oldReader.waitForSelector('#nodes .available');
  await oldReader.evaluate(prefix=>{
    localStorage.setItem(prefix+'recent','1');
    localStorage.setItem(prefix+'anchor:1',JSON.stringify({paragraph:39,offset:2}));
    localStorage.setItem(prefix+'finished:0','1');
    localStorage.setItem(prefix+'anchor:0','{broken');
    localStorage.setItem('another-site','untouched');
  },prefix);
  await oldReader.reload();await click(oldReader,'#catalog');await click(oldReader,'.resume-reading');
  await ready(oldReader);assert.ok(oldReader.url().endsWith('#read/02'));
  assert.ok(parseInt(await pageNo(oldReader))>1);
  await click(oldReader,'.return-map');
  await click(oldReader,'#catalog');await click(oldReader,'.switch-reader');
  await oldReader.locator('#profile-name').fill('Second reader');
  await click(oldReader,'.new-reader button');await click(oldReader,'.memory-entry');
  assert.deepEqual((await exportData(oldReader)).completed,[]);
  await upload(oldReader,saved);await click(oldReader,'#memory-confirm');
  await click(oldReader,'#memory-back');await click(oldReader,'.switch-reader');
  await oldReader.locator('.chapter-list button').filter({hasText:'Reader 1'}).click();
  assert.equal(await oldReader.locator('html').getAttribute('lang'),'zh-CN');
  assert.equal(await oldReader.locator('.chapter-list li').count(),2);
  await click(oldReader,'.memory-entry');await click(oldReader,'#memory-reset');
  await click(oldReader,'#memory-confirm');await click(oldReader,'#memory-confirm');
  assert.equal((await stored(oldReader))['another-site'],'untouched');
  await click(oldReader,'#memory-back');await click(oldReader,'.switch-reader');
  await oldReader.locator('.chapter-list button').filter({hasText:'Second reader'}).click();
  await click(oldReader,'.memory-entry');assert.deepEqual(await exportData(oldReader),saved);
  await oldReader.close();
  console.log('Legacy anchors, new readers, preferences and unrelated local storage isolated.');

  const blocked=await tab();
  await blocked.addInitScript(()=>{for(const key of ['localStorage','sessionStorage']){
    Object.defineProperty(window,key,{get(){throw new DOMException('Blocked','SecurityError');}});
  }});
  await blocked.goto(base+'#read/01');await ready(blocked);
  await blocked.keyboard.press('ArrowRight');await open(blocked);
  assert.ok(await blocked.locator('.memory .warning').isVisible());
  assert.equal((await exportData(blocked)).anchors['chapter-01'].page,2);
  await upload(blocked,saved);await click(blocked,'#memory-confirm');
  await click(blocked,'#memory-back');await click(blocked,'.resume-reading');await ready(blocked);
  assert.equal(await pageNo(blocked),start);
  await blocked.close();

  const end=await tab();
  await end.goto(base);await end.waitForSelector('#nodes button');
  await end.evaluate(prefix=>{
    for(let i=0;i<17;i++)localStorage.setItem(prefix+'finished:'+i,'1');
    localStorage.setItem(prefix+'opened:eof','1');
  },prefix);
  await end.goto(base+'#read/eof');await ready(end);await end.keyboard.press('ArrowRight');
  await open(end);const special=await exportData(end);
  assert.equal(special.current,'eof');assert.equal(special.anchors.eof.page,2);
  await click(end,'#close');await finish(end);await click(end,'#next-page');
  await click(end,'.extra-star.pink');await ready(end);await end.keyboard.press('ArrowRight');
  await open(end);const side=await exportData(end);assert.equal(side.current,'extra-02');
  assert.equal(side.anchors['extra-02'].page,2);
  await upload(end,special);await click(end,'#memory-confirm');await click(end,'#memory-back');
  assert.equal(await end.locator('.extra-star').count(),0);
  await click(end,'.resume-reading');await ready(end);assert.match(await pageNo(end),/^2 /);
  await open(end);await upload(end,side);await click(end,'#memory-confirm');await click(end,'#memory-back');
  await click(end,'.resume-reading');await ready(end);assert.match(await pageNo(end),/^2 /);
  assert.ok(end.url().endsWith('#read/extra2'));
  await end.close();
  assert.deepEqual(problems,[]);
  console.log('Unavailable storage, special routes, side-story restoration and page anchors passed.');
}finally{await browser.close()}
