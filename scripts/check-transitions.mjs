import assert from 'node:assert/strict';
import {base,browserPath} from './test-environment.mjs';
import {chromium} from 'playwright-core';

const browser=await chromium.launch({
  executablePath:browserPath,
  args:['--enable-unsafe-swiftshader']
});
async function sample(page,fraction){
  return page.evaluate(fraction=>{
    const map=document.querySelector('#atlas');
    const timing=map.getAnimations()[0].effect.getTiming();
    for(const animation of document.getAnimations()){
      if(animation.effect?.getTiming().duration!==timing.duration)continue;
      animation.pause();animation.currentTime=Number(timing.duration)*fraction;
    }
    const opacity=selector=>Number(getComputedStyle(document.querySelector(selector)).opacity);
    const point=document.querySelector('.chapter-light-source').getBoundingClientRect();
    const star=document.querySelector('#nodes button').getBoundingClientRect();
    return {core:opacity('.chapter-core'),halo:opacity('.chapter-halo'),map:opacity('#atlas'),
      title:opacity('.chapter-head'),ink:opacity('#page-window'),direction:timing.direction,
      x:point.x,y:point.y,anchorError:Math.hypot(point.x-star.x-star.width/2,point.y-star.y-star.height/2)};
  },fraction);
}
async function resume(page){
  await page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='paused').forEach(a=>a.play()));
  await page.locator('.chapter-light').waitFor({state:'detached'});
}
async function clickStar(page){
  const rect=await page.locator('#nodes button').first().boundingBox();
  await page.mouse.click(rect.x+rect.width/2,rect.y+rect.height/2);
  await page.locator('.chapter-light').waitFor();
}
try{
  for(const [width,height] of [[1280,720],[390,844]]){
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base,{waitUntil:'networkidle'});
    await clickStar(page);
    const early=await sample(page,.24);
    assert.equal(early.direction,'normal');assert.ok(early.core>.8 && early.map>.4 && early.title===0 && early.anchorError<1);
    // Seeking the animation clock does not fast-forward the chapter import.
    await page.locator('#chapter-text p').first().waitFor({state:'attached'});
    if(process.env.ECHO_FRAMES)await page.screenshot({path:'.local/passage-'+width+'-star.png'});
    const middle=await sample(page,.46);assert.ok(middle.halo>.75 && middle.map<early.map);
    if(process.env.ECHO_FRAMES)await page.screenshot({path:'.local/passage-'+width+'-halo.png'});
    const late=await sample(page,.68);assert.ok(late.title>late.ink && late.title>.6);
    if(process.env.ECHO_FRAMES)await page.screenshot({path:'.local/passage-'+width+'-text.png'});
    await page.keyboard.press('ArrowRight');
    assert.match(await page.locator('#page-number').innerText(),/^1 \//);
    await resume(page);assert.equal(await page.locator('#chapter-heading').evaluate(e=>e===document.activeElement),true);
    await page.keyboard.press('ArrowRight');assert.match(await page.locator('#page-number').innerText(),/^2 \//);
    await page.locator('.return-map').click();await page.locator('.chapter-light').waitFor();
    const back=await sample(page,.54);assert.equal(back.direction,'reverse');
    assert.ok(back.anchorError<1 && Math.hypot(back.x-early.x,back.y-early.y)<1);
    await resume(page);assert.equal(await page.locator('#nodes button').count(),1);
    await page.locator('#catalog').click();
    await page.locator('.chapter-list button').first().press('Enter');
    await page.locator('.chapter-light').waitFor();
    await sample(page,.42);
    await page.goBack();await page.waitForFunction(()=>!document.querySelector('.chapter-light'));
    await page.waitForFunction(()=>document.activeElement?.id==='catalog');
    await page.goForward();await page.locator('.chapter-light').waitFor();
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.locator('.chapter-light').waitFor({state:'detached'});
    assert.match(await page.locator('#page-number').innerText(),/^2 \//);
    await page.locator('.return-map').click();await page.locator('#atlas').waitFor();
    assert.equal(await page.locator('.chapter-light').count(),0);
    assert.deepEqual(errors,[]);await page.close();
    console.log(width+'×'+height+' — star origin, staged reveal, reverse, history interruption, reduced motion and focus verified.');
  }
}finally{await browser.close();}
