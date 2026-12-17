// Run against the local Vite dev server after changing the ribbon art direction.
import {chromium} from 'playwright-core';
import {writeFile} from 'node:fs/promises';
import {base,browserPath} from './test-environment.mjs';
const pink=process.argv.includes('--pink'),anomaly=pink || process.argv.includes('--anomaly');
const signalMask=process.argv.includes('--signal-mask');
const browser=await chromium.launch({executablePath:browserPath,headless:true,args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({reducedMotion:'reduce'});
  await page.goto(base);
  for(const portrait of [false,true]){
    const url=await page.evaluate(async flags=>(await import('/scripts/bake-plate.ts')).bakePlate(flags.portrait,flags.anomaly,flags.pink,flags.signalMask),{portrait,anomaly,pink,signalMask});
    if(!url.startsWith('data:image/webp;base64,'))throw new Error('WebP export failed');
    const suffix=signalMask?'-signal':pink?'-eof-pink':anomaly?'-eof':'';
    const destination=new URL('../public/art/ribbon-'+(portrait?'portrait':'wide')+suffix+'.webp',import.meta.url);
    await writeFile(destination,Buffer.from(url.split(',')[1],'base64'));
  }
}finally{await browser.close();}

