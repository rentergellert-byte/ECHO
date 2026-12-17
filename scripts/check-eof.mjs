import assert from 'node:assert/strict';
import {base,browserPath} from './test-environment.mjs';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';

const browser=await chromium.launch({executablePath:browserPath,args:['--enable-unsafe-swiftshader']});
const markdown=await readFile(new URL('../content/zh/eof.md',import.meta.url),'utf8');
const raw=markdown.split('```cpp\n')[1].split('\n```')[0];
const issues=[];
async function shots(page,name){if(process.env.ECHO_FRAMES)await page.screenshot({path:'.local/eof-'+page.viewportSize().width+'-'+name+'.png'});}
async function waitForBook(page){await page.waitForFunction(()=>!document.querySelector('#next-page').disabled && !document.querySelector('#reader').hidden && !document.querySelector('#reader').inert);}
async function revisit(page,stage){
  const star=page.locator('.anomaly-star');
  const box=await star.boundingBox();
  await star.click();
  const source=page.locator('.chapter-light[data-tone=eof][data-stage='+stage+'] .chapter-light-source');
  await source.waitFor({state:'attached'});
  const point=await source.evaluate(el=>el.getBoundingClientRect().toJSON());
  assert.ok(Math.hypot(point.x-box.x-box.width/2,point.y-box.y-box.height/2)<2);
  assert.equal(await page.locator('.signal-film').count(),0);
  await page.waitForURL('**/#read/eof');await waitForBook(page);
}
async function quietStar(page){
  await page.locator('.anomaly-star[data-stage=quiet] .anomaly-seed').waitFor();
  assert.equal(await page.locator('#atlas[data-irradiated]').count(),0);
  assert.equal(await page.locator('.anomaly-rays').isVisible(),false);
}
async function litStar(page){
  await page.waitForFunction(()=>document.querySelector('.anomaly-star[data-stage=radiant]')?.style.getPropertyValue('--unfold')==='1.000');
  assert.equal(await page.locator('#atlas[data-irradiated] .anomaly-rays').isVisible(),true);
  const reflection=await page.locator('.completed').evaluateAll(nodes=>nodes.map(node=>Number(node.style.getPropertyValue('--incident'))));
  assert.ok(reflection.some(level=>level>.55) && reflection.some(level=>level>0 && level<.5) && reflection.includes(0),
    'The radiant star should light nearby chapters with a distance falloff');
}
async function turnToLastPage(page){
  await page.evaluate(()=>{
    const [at,count]=document.querySelector('#page-number').textContent.split('/').map(Number);
    for(let n=at;n<count;n++)document.querySelector('#next-page').click();
  });
}
async function finishBook(page){
  await turnToLastPage(page);
  await page.getByRole('button',{name:'返回星图',exact:true}).click();
}
async function finishPinkExtra(page){
  assert.equal(await page.locator('#atlas[data-pink]').count(),0);
  await page.locator('.extra-star.pink').click();await waitForBook(page);
  await finishBook(page);
  await page.locator('#atlas[data-pink][data-irradiated]').waitFor();
  await page.waitForFunction(()=>{
    const reflections=[...document.querySelectorAll('.completed')].map(node=>Number(node.style.getPropertyValue('--pink-reflection')));
    return Math.max(...reflections)>.4 && Math.max(...reflections)-Math.min(...reflections)>.16;
  });
  await page.reload();await page.locator('#atlas[data-pink] .extra-star.pink').waitFor();
}
try{
  for(const [width,height] of [[1280,720],[390,844]]){
    const ctx=await browser.newContext({locale:'zh-CN',viewport:{width,height},reducedMotion:'reduce'});
    const page=await ctx.newPage();
    page.on('pageerror',e=>issues.push(e.message));
    let loads=0;
    page.on('request',r=>{if(/\/(?:eof\.md|eof-[\w-]+\.js)$/.test(new URL(r.url()).pathname))loads++;});
    await page.goto(base+'#read/eof');await page.waitForURL('**/#map');
    assert.equal(await page.locator('.anomaly-star').count(),0);
    assert.equal(await page.locator('#atlas[data-irradiated]').count(),0);
    await page.evaluate(()=>{for(let i=0;i<16;i++)localStorage.setItem('echo:reader:v1:default:finished:'+i,'1');});
    await page.goto(base+'#read/17');await waitForBook(page);
    await page.locator('.return-map').click();await page.locator('#atlas').waitFor();
    assert.equal(await page.locator('.anomaly-star').count(),0);
    await page.locator('#nodes button .hit').nth(16).click();await waitForBook(page);await finishBook(page);
    const star=page.locator('.anomaly-star');
    await star.waitFor();assert.equal(await star.innerText(),'');assert.equal(await page.locator('#nodes button').count(),17);
    await quietStar(page);await page.reload();await quietStar(page);
    await page.goto(base+'#read/eof');await page.waitForURL('**/#map');assert.equal(loads,0);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await shots(page,'unread-star');
    await star.click();assert.ok(page.url().endsWith('#map'));await page.locator('.signal-fracture').waitFor({state:'detached'});
    await star.click();assert.ok(page.url().endsWith('#map'));await page.waitForTimeout(550);
    await star.click();await page.waitForURL('**/#signal');
    await page.goBack();await page.locator('.signal-film').waitFor({state:'detached'});
    assert.equal(await page.evaluate(()=>localStorage.getItem('echo:reader:v1:default:opened:eof')),null);
    await star.press('Enter');await star.press('Enter');await star.press('Enter');
    await page.waitForURL('**/#signal');
    if(width>600){
      await page.waitForFunction(()=>Number(document.querySelector('.signal-report')?.style.opacity)>.85);
      await page.waitForTimeout(350);await shots(page,'report');
      await page.waitForFunction(()=>Number(document.querySelector('.signal-film canvas')?.style.opacity)>.9);
      await shots(page,'binary');
      await page.locator('.signal-film[data-phase=silence]').waitFor();
    }else{
      await page.waitForFunction(()=>Number(document.querySelector('.signal-film canvas')?.style.opacity)>.9);
      await shots(page,'binary');
      await page.getByRole('button',{name:'跳过转场'}).click();
    }
    await page.waitForURL('**/#read/eof');await waitForBook(page);
    const code=page.locator('#chapter-text pre code');assert.equal(await code.textContent(),raw);
    await page.waitForTimeout(480);await shots(page,'file');
    assert.equal(await page.evaluate(()=>localStorage.getItem('echo:reader:v1:default:finished:eof')),null);
    const total=Number((await page.locator('#page-number').innerText()).split('/')[1]);assert.ok(total>=2);
    await page.locator('.return-map').click();await quietStar(page);
    await page.reload();await quietStar(page);
    await revisit(page,'quiet');
    await page.keyboard.press('ArrowRight');
    const saved=await page.locator('#page-number').innerText();
    await page.reload();await waitForBook(page);assert.equal(await page.locator('#page-number').innerText(),saved);
    if(width>600){
      const other=await ctx.newPage();
      await other.goto(base+'#map');await quietStar(other);
      await page.bringToFront();
      await turnToLastPage(page);await page.getByRole('button',{name:'返回星图',exact:true}).waitFor();
      await other.bringToFront();await litStar(other);await other.close();
      await page.bringToFront();await page.reload();await waitForBook(page);
    }
    await finishBook(page);await star.waitFor();
    assert.equal(await page.evaluate(()=>localStorage.getItem('echo:reader:v1:default:finished:eof')),'1');
    await page.waitForFunction(()=>{
      const rays=document.querySelector('.anomaly-star[data-stage=radiant] .anomaly-rays');
      const light=rays && Number(getComputedStyle(rays).opacity);
      return light>.05 && light<.95;
    });
    await litStar(page);await shots(page,'star');
    await page.reload();await star.waitFor();
    assert.equal(await star.evaluate(el=>el.style.getPropertyValue('--unfold')),'1.000');
    await revisit(page,'radiant');
    await page.locator('.return-map').click();await finishPinkExtra(page);await page.locator('#catalog').click();
    await page.locator('.switch-reader').click();await page.locator('#profile-name').fill('B');
    await page.locator('.new-reader button').click();await page.locator('#close').click();
    assert.equal(await star.count(),0);assert.equal(await page.locator('#chapter-text pre').count(),0);
    assert.equal(await page.locator('#atlas[data-irradiated]').count(),0);
    assert.equal(await page.locator('#atlas[data-pink]').count(),0);
    await page.goto(base+'#read/eof');await page.waitForURL('**/#map');
    console.log(width+'×'+height+' — chapter 17 gate, three encounters, cancellation, first entry, '+total+' file pages, revisit and profile isolation verified.');
    await ctx.close();
  }
  const low=await browser.newPage({locale:'zh-CN',reducedMotion:'reduce'});
  await low.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...opts){return kind==='webgl2'?null:get.call(this,kind,...opts);};
    for(let i=0;i<17;i++)localStorage.setItem('echo:reader:v1:default:finished:'+i,'1');
  });
  await low.goto(base+'#signal');await low.waitForURL('**/#map');
  assert.equal(await low.locator('html').getAttribute('data-render'),'plate');
  await quietStar(low);
  assert.doesNotMatch(await low.locator('#plate').evaluate(el=>getComputedStyle(el).backgroundImage),/-eof\.webp/);
  const center=low.locator('.anomaly-star');
  for(let i=0;i<3;i++)await center.press('Enter');
  await low.waitForURL('**/#signal');await low.reload();await low.waitForURL('**/#map');
  assert.equal(await low.evaluate(()=>localStorage.getItem('echo:reader:v1:default:opened:eof')),null);
  for(let i=0;i<3;i++)await center.press('Enter');
  await low.locator('.signal-film[data-phase=report]').waitFor();
  await low.locator('.signal-film[data-phase=binary]').waitFor();
  await low.waitForURL('**/#read/eof');await waitForBook(low);
  assert.equal(await low.locator('#chapter-text code').innerText(),raw);
  await finishBook(low);await litStar(low);
  assert.match(await low.locator('#plate').evaluate(el=>getComputedStyle(el).backgroundImage),/ribbon-wide-eof\.webp/);
  await finishPinkExtra(low);
  assert.match(await low.locator('#plate').evaluate(el=>getComputedStyle(el).backgroundImage),/ribbon-wide-eof-pink\.webp/);
  await low.close();console.log('Reduced sequence, interrupted refresh and non-WebGL fallback verified.');
  assert.deepEqual(issues,[]);
}finally{await browser.close();}
