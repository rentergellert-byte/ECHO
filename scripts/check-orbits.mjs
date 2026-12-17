import assert from 'node:assert/strict';
import {base,browserPath} from './test-environment.mjs';
import {chromium} from 'playwright-core';

const browser=await chromium.launch({
  executablePath:browserPath,
  args:['--enable-unsafe-swiftshader']
});
try{
  for(const [width,height] of [[1280,720],[390,844]]){
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference'});
    await page.addInitScript(()=>{
      // Drive the site's real animation callback with precise foreground timestamps.
      const callbacks=new Map();
      let id=0;
      window.requestAnimationFrame=callback=>{callbacks.set(++id,callback);return id;};
      window.cancelAnimationFrame=key=>callbacks.delete(key);
      window.frameAt=time=>{
        const due=Array.from(callbacks.values());callbacks.clear();
        for(const callback of due)callback(time);
      };
    });
    await page.goto(base,{waitUntil:'networkidle'});
    const result=await page.evaluate(async()=>{
      const {visual}=await import('/src/visual.ts');
      const {arcParameter,surface,TAU}=await import('/src/scene/geometry.ts');
      const nodes=Array.from(document.querySelectorAll('.node'));
      const period=visual.chapterOrbitPeriod, checkpoints=new Set([0,period]);
      const lapLength=Array(nodes.length).fill(0);
      let seamStep=0,maxSeamError=0;
      for(let s=0;s<period;s+=5)checkpoints.add(s);
      for(let i=0;i<nodes.length;i++){
        const origin=(visual.orbitOrigin+i/nodes.length)%1;
        const seam=(1-origin)*period;
        for(const dt of [-.10,0,.10])checkpoints.add(seam+dt);
        const p0=surface(0,0),p1=surface(TAU,0);
        maxSeamError=Math.max(maxSeamError,p0.distanceTo(p1));
        let previous;
        for(let j=0;j<=4096;j++){
          const t=arcParameter(origin+j/4096),p=surface(t,.12*Math.sin(t/2));
          if(previous)lapLength[i]+=p.distanceTo(previous);
          previous=p;
        }
      }
      const times=[...checkpoints].sort((a,b)=>a-b);
      const read=()=>nodes.map(node=>{const r=node.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];});
      const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
      const firstLap=new Map();
      let start,previous,previousTime,maxReturnError=0,maxRepeatError=0;
      nodes[0].focus({preventScroll:true});
      for(let lap=0;lap<2;lap++){
        for(const t of times){
          window.frameAt(1000+(lap*period+t)*1000);
          const points=read();
          if(!start)start=points;
          if(t===period)for(let i=0;i<nodes.length;i++)maxReturnError=Math.max(maxReturnError,distance(start[i],points[i]));
          if(lap===0)firstLap.set(t,points);
          else for(let i=0;i<nodes.length;i++)maxRepeatError=Math.max(maxRepeatError,distance(firstLap.get(t)[i],points[i]));
          if(previous && t>previousTime && t-previousTime<.101){
            for(let i=0;i<nodes.length;i++)seamStep=Math.max(seamStep,distance(previous[i],points[i]));
          }
          previous=points;previousTime=t;
        }
      }
      const shortestExcursion=Math.min(...start.map((p,i)=>Math.max(...[...firstLap.values()].map(frame=>distance(p,frame[i])))));
      // Each star follows the next chapter's path, including chapter 17 following chapter 1.
      let priorPositions=read(),maxFollowingError=0;
      for(let slot=1;slot<=nodes.length;slot++){
        window.frameAt(1000+(2*period+slot*period/nodes.length)*1000);
        const positions=read();
        for(let i=0;i<nodes.length;i++){
          const nextChapter=(i+1)%nodes.length;
          maxFollowingError=Math.max(maxFollowingError,distance(positions[i],priorPositions[nextChapter]));
        }
        priorPositions=positions;
      }
      return {stars:nodes.length,period,maxReturnError,maxRepeatError,maxFollowingError,seamStep,maxSeamError,shortestExcursion,
        shortestPath:Math.min(...lapLength),longestPath:Math.max(...lapLength),renderer:document.documentElement.dataset.render};
    });
    console.log(width+'x'+height,result);
    assert.equal(result.stars,17);assert.equal(result.renderer,'webgl');
    assert.ok(result.maxReturnError<=.03 && result.maxRepeatError<=.03);
    // Allow for the slight rotation of the entire ribbon between the two frames.
    assert.ok(result.maxFollowingError<width*.01,'Each star must follow the next chapter along the closed orbit');
    assert.ok(result.shortestExcursion>width*.35);
    assert.ok(result.shortestPath>20 && result.longestPath-result.shortestPath<.001);
    assert.ok(result.maxSeamError<1e-8 && result.seamStep<2);
    await page.close();
  }
}finally{await browser.close();}
