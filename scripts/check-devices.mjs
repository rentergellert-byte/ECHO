import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium,webkit,devices} from 'playwright-core';
import {base,browserPath} from './test-environment.mjs';

const safari=process.env.ECHO_WEBKIT==='1';
const engine=safari?webkit:chromium;
const browser=await engine.launch(safari?{}:{executablePath:browserPath,args:['--enable-unsafe-swiftshader']});
const issues=[];
async function frame(page,label){
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const result=await page.evaluate(()=>{
    const outside=[];
    const map=!document.querySelector('#atlas').hidden;
    const watch=map?'.node,.masthead button,.atlas-footer button':'.reader-bar button,.return-map,.pager button,#chapter-heading';
    for(const el of document.querySelectorAll(watch)){
      const r=el.getBoundingClientRect();
      const x=r.x+r.width/2,y=r.y+r.height/2;
      if(x<0 || x>innerWidth || y<0 || y>innerHeight || (!el.matches('.node') && (r.left<-.5 || r.right>innerWidth+.5)))outside.push(el.className||el.id);
    }
    if(document.documentElement.scrollWidth>innerWidth)outside.push('scrollWidth');
    const dialog=document.querySelector('#drawer');
    if(dialog.open && dialog.scrollWidth>dialog.clientWidth+1)outside.push('drawer');
    const frame=document.querySelector('#page-window');
    if(!map && frame.clientHeight<80)outside.push('page-window');
    return {outside,mode:document.documentElement.dataset.render,stars:document.querySelectorAll('.node').length};
  });
  assert.equal(result.stars,17);
  assert.deepEqual(result.outside,[],label+' '+JSON.stringify(result));
  if(process.env.ECHO_FRAMES){
    await mkdir('.local',{recursive:true});
    await page.screenshot({path:'.local/'+label+'.png'});
  }
  return result.mode;
}
try{
  const name=safari?'iPhone 13':'Pixel 7';
  const page=await browser.newPage({...devices[name],locale:'zh-CN',reducedMotion:'reduce'});
  page.setDefaultTimeout(8500);
  page.on('pageerror',e=>issues.push(e.message));
  page.on('response',r=>{if(r.status()>=400)issues.push(r.url());});
  const requests=[];
  page.on('request',r=>{if(r.url().includes('/audio/bgm/'))requests.push(r.url());});
  const tag=safari?'webkit':'android';
  await page.goto(base,{waitUntil:'networkidle'});
  await page.waitForSelector('#nodes button.available');
  const view=page.viewportSize();
  assert.equal(requests.length,0);
  const mode=await frame(page,tag+'-home');
  await page.tap('#atlas .music-control');
  await page.waitForSelector('#atlas [data-playback=playing]');
  await page.tap('#atlas [data-lang=en]');
  await page.tap('#nodes button .hit');
  await page.waitForSelector('#chapter-text em');
  await page.tap('#next-page');
  const number=await page.locator('#page-number').innerText();
  assert.match(number,/^2 /);
  await frame(page,tag+'-text');
  await page.setViewportSize({width:view.height,height:view.width});
  await frame(page,tag+'-wide');
  await page.tap('#reader-catalog');await page.tap('.memory-entry');
  await frame(page,tag+'-memory');
  await page.tap('#memory-reset');await page.tap('#memory-cancel');
  await page.tap('#close');
  await page.setViewportSize(view);
  await page.waitForFunction(value=>document.querySelector('#page-number').textContent===value,number);
  await page.tap('#reader [data-lang=zh]');
  await page.waitForSelector('#reader:lang(zh) #chapter-text p');
  await page.reload();
  await page.waitForSelector('#reader:lang(zh) #chapter-text p');
  await page.tap('.return-map');
  await page.waitForSelector('#atlas:not([hidden])');
  await page.setViewportSize({width:view.height,height:view.width});
  await frame(page,tag+'-map-wide');
  assert.deepEqual(issues,[]);
  console.log(engine.name(),browser.version(),name,view,mode,'touch, audio, navigation, language, dialogs and rotation OK');
}finally{await browser.close()}
