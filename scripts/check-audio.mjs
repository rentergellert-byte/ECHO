import assert from 'node:assert/strict';
import {base,browserPath} from './test-environment.mjs';
import {chromium} from 'playwright-core';
import {createServer} from 'vite';

const browser=await chromium.launch({
  executablePath:browserPath,
  args:['--enable-unsafe-swiftshader','--autoplay-policy=user-gesture-required']
});
const issues=[];

// Tap actual Web Audio outputs in the isolated test tab, without replacing playback.
async function reader(mobile=false,unlocked=true){
  const page=await browser.newPage({locale:'zh-CN',viewport:mobile?{width:390,height:844}:{width:1280,height:800},
    hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference'});
  page.on('pageerror',e=>issues.push(e.message));
  page.on('console',m=>{if(m.type()==='error')issues.push(m.text());});
  await page.addInitScript(unlocked=>{
    const prefix='echo:reader:v1:default:';
    for(let i=0;i<17;i++)localStorage.setItem(prefix+'finished:'+i,'1');
    if(unlocked)for(const key of ['opened:eof','finished:eof'])localStorage.setItem(prefix+key,'1');
    const decks=[],cues=[],connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(node,...args){
      const result=connect.call(this,node,...args);
      if(this instanceof MediaElementAudioSourceNode){
        const meter=this.context.createAnalyser();
        connect.call(node,meter);
        decks.push({media:this.mediaElement,gain:node.gain,meter});
      }
      return result;
    };
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      cues.push({duration:args[2],time:this.context.currentTime,route:location.hash});
      return start.apply(this,args);
    };
    window.audioProbe=()=>({cues,decks:decks.map(({media,gain,meter})=>{
      const data=new Float32Array(meter.fftSize);
      meter.getFloatTimeDomainData(data);
      return {name:media.src.split('?')[0].split('/').pop(),time:media.currentTime,loop:media.loop,paused:media.paused,
        volume:gain.value,peak:Math.max(...data.map(Math.abs))};
    })});
    window.mediaDecks=decks;
  },unlocked);
  page.setDefaultTimeout(9500);
  return page;
}
const probe=page=>page.evaluate(()=>window.audioProbe());
async function audible(page,file){
  await page.waitForFunction(file=>{
    const {decks}=window.audioProbe();
    return decks.filter(d=>!d.paused).length===1 &&
      decks.some(d=>d.name===file && d.loop && !d.paused && d.volume>.2 && d.peak>.00001);
  },file);
}
async function chapter(page,n){
  await page.locator('#reader-catalog').click();
  await page.locator('.chapter-list button').nth(n-1).click();
  await page.waitForFunction(n=>document.querySelector('#chapter-number').textContent.endsWith(String(n).padStart(2,'0'))
    && !document.querySelector('#next-page').disabled,n);
}
async function switchEdition(page,scope){
  const before=await probe(page);
  const live=before.decks.find(d=>!d.paused);
  await page.evaluate(()=>{
    window.star=document.querySelector('#nodes .node');
    window.sameTrack=window.mediaDecks.find(d=>!d.media.paused).media;
    window.interrupted=false;
    for(const event of ['pause','emptied','loadstart','seeking']){
      window.sameTrack.addEventListener(event,()=>window.interrupted=true,{once:true});
    }
  });
  for(const lang of ['en','zh']){
    await page.locator(scope+' [data-lang='+lang+']').click();
    if(scope==='#reader')await page.waitForFunction(lang=>document.querySelector('#reader').lang.startsWith(lang)
      && document.querySelector('#chapter-text p'),lang);
    await page.waitForTimeout(180);
    const after=await probe(page);
    assert.equal(after.cues.length,before.cues.length);
    const playing=after.decks.filter(d=>!d.paused);
    assert.equal(playing.length,1);
    assert.equal(playing[0].name,live.name);
    assert.ok(playing[0].time>live.time);
    assert.ok(await page.evaluate(()=>!window.interrupted && !window.sameTrack.paused &&
      window.star===document.querySelector('#nodes .node')));
  }
  console.log(scope,'language toggles kept the same star, audio stream and playback position.');
}
try{
  const page=await reader();
  await page.goto(base,{waitUntil:'networkidle'});
  const button=page.locator('#atlas .music-control');
  await button.hover();
  assert.equal((await probe(page)).decks.length,0);
  await button.press('Enter');
  await audible(page,'home.mp3');
  await switchEdition(page,'#atlas');
  await button.press('Space');
  await page.waitForFunction(()=>window.audioProbe().decks.every(d=>d.paused));
  const paused=(await probe(page)).decks[0].time;
  await button.click();
  await audible(page,'home.mp3');
  assert.ok((await probe(page)).decks[0].time>paused);
  await page.locator('#nodes button .hit').first().click();
  await page.waitForFunction(()=>window.audioProbe().decks.every(d=>!d.paused && d.volume>.04 && d.volume<.23));
  console.log('Real crossfade gains', (await probe(page)).decks.map(d=>[d.name,d.volume]));
  await audible(page,'chapter-01.mp3');
  await switchEdition(page,'#reader');
  const before=(await probe(page)).decks.find(d=>!d.paused).time;
  await chapter(page,4);
  const after=(await probe(page)).decks.find(d=>!d.paused);
  assert.equal(after.name,'chapter-01.mp3');
  assert.ok(after.time>before);
  await page.locator('#next-page').click();
  await page.waitForTimeout(300);
  assert.equal((await probe(page)).decks.find(d=>!d.paused).name,after.name);
  for(const n of [5,10,13,17]){
    await chapter(page,n);
    await audible(page,'chapter-'+String(n).padStart(2,'0')+'.mp3');
  }
  await page.evaluate(()=>{
    const {media}=window.mediaDecks.find(deck=>!deck.media.paused);
    media.currentTime=media.duration-.28;
  });
  await page.waitForFunction(()=>window.audioProbe().decks.some(d=>!d.paused && d.time<1 && d.time>.02));
  await page.locator('.return-map').click();await audible(page,'home.mp3');
  for(const [selector,file] of [['.anomaly-star .hit','eof.mp3'],['.extra-star.silver','extra-01.mp3'],['.extra-star.pink','extra-02.mp3']]){
    await page.locator(selector).click();await audible(page,file);
    await page.locator('.return-map').click();await audible(page,'home.mp3');
  }
  const cues=(await probe(page)).cues;
  assert.deepEqual(cues.map(cue=>cue.duration),[.54,.46,.23,.46,.46,.46,.46,.54,.59,.54,.54,.54,.54,.54]);
  console.log('All nine tracks, same-song continuity, actual loop, keyboard controls and',cues.length,'transition cues verified.');
  await button.click();
  await page.reload({waitUntil:'networkidle'});
  await page.locator('#nodes button .hit').first().click();
  await page.locator('#reader:not([inert]) #reader-catalog').waitFor();
  const silent=await probe(page);
  assert.ok(silent.decks.every(d=>d.paused));
  assert.equal(silent.cues.length,1);
  await page.close();

  const phone=await reader(true,false);
  await phone.goto(base,{waitUntil:'networkidle'});
  await phone.locator('#atlas .music-control').tap();
  await audible(phone,'home.mp3');
  const star=phone.locator('.anomaly-star .hit');
  for(let i=0;i<3;i++)await star.tap();
  await phone.locator('#chapter-text pre').waitFor();
  await audible(phone,'eof.mp3');
  assert.deepEqual((await probe(phone)).cues.map(c=>c.route),['#signal']);
  await phone.locator('.return-map').tap();
  await phone.locator('#nodes button .hit').first().tap();
  await phone.evaluate(()=>{location.hash='#read/05';});
  await phone.waitForURL('**/#read/05');
  await phone.evaluate(()=>{location.hash='#read/13';});
  await audible(phone,'chapter-13.mp3');
  await phone.close();

  const bad=await reader(true);
  await bad.route('**/audio/bgm/home.mp3',route=>route.fulfill({contentType:'audio/mpeg',body:'',status:200}));
  await bad.goto(base);
  await bad.locator('#atlas .music-control').tap();
  await bad.locator('#atlas [data-playback=failed]').waitFor();
  await bad.unroute('**/audio/bgm/home.mp3');
  await bad.locator('#atlas .music-control').tap();
  await audible(bad,'home.mp3');
  await bad.close();
  // Use an empty build manifest without moving any of the author's audio files.
  const empty=await createServer({define:{__ECHO_BGM_FILES__:'[]'},logLevel:'error',
    server:{host:'127.0.0.1',port:0,strictPort:false,hmr:false}});
  try{
    await empty.listen();
    const dry=await reader(true);
    const requests=[];
    dry.on('request',request=>{if(request.url().includes('/audio/bgm/'))requests.push(request.url());});
    await dry.goto(empty.resolvedUrls.local[0],{waitUntil:'networkidle'});
    assert.equal(await dry.locator('#atlas .music-control').getAttribute('aria-label'),'背景音乐尚未添加');
    await dry.locator('#nodes button .hit').first().tap();
    await dry.locator('#chapter-text p').first().waitFor();
    assert.equal((await probe(dry)).cues.length,1);
    assert.deepEqual(requests,[]);
    await dry.close();
  }finally{await empty.close();}
  assert.deepEqual(issues,[]);
  console.log('Saved mute, independent effects, touch, EOF single trigger, rapid navigation, empty library and failed playback recovery verified.');
}finally{await browser.close();}
