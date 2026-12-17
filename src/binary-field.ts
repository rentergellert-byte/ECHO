// Fixed glyphs on two folded surfaces. Perspective changes their density, size and speed together.
export function binaryField(canvas:HTMLCanvasElement){
  const ctx=canvas.getContext('2d');
  const atlas=document.createElement('canvas');
  atlas.width=64;atlas.height=40;
  const ink=atlas.getContext('2d')!;
  ink.font='30px Consolas, monospace';ink.textAlign='center';ink.textBaseline='middle';
  ink.fillStyle='#a6ffbf';ink.fillText('0',16,21);ink.fillText('1',48,21);
  let w=0,h=0;
  return (time:number)=>{
    if(!ctx)return;
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width||!height)return;
    if(w!==width||h!==height){
      w=width;h=height;
      const ratio=Math.min(devicePixelRatio,1.5);
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    }
    ctx.clearRect(0,0,w,h);
    const focal=Math.min(w*1.05,h*.98),horizon=h*.39;
    const haze=ctx.createRadialGradient(w*.5,horizon,0,w*.5,horizon,Math.max(w,h)*.55);
    haze.addColorStop(0,'rgba(40,113,71,.16)');haze.addColorStop(.48,'rgba(26,74,49,.075)');haze.addColorStop(1,'transparent');
    ctx.fillStyle=haze;ctx.fillRect(0,0,w,h);
    for(let sheet=0;sheet<2;sheet++){
      for(let row=36;row>=0;row--){
        const z=.81+((row*.19+7.03-time*(sheet===0?.56:.27))%7.03+7.03)%7.03;
        const scale=focal/z,step=.16;
        const limit=Math.min(49,Math.ceil(w/(2*step*scale))+3);
        const fade=Math.min(1,(z-.81)*4,(7.84-z)*1.8);
        for(let col=-limit;col<=limit;col++){
          const x=col*step+sheet*.08;
          const crest=Math.sin(x*1.7+z*.73-time*.46);
          const wave=.21*crest+.14*Math.cos(z*1.33-x*.94);
          const y=sheet===0?.61+wave+x*.085:-.52+wave*.83-x*.073;
          const px=w*.50+x*scale,py=horizon+y*scale;
          const size=Math.min(34,scale*(sheet===0?.052:.041));
          if(py< -size||py>h+size)continue;
          const seed=Math.abs((col+61)*37+row*71+sheet*193);
          ctx.globalAlpha=fade*(sheet===0?1:.69)*(.63+(seed%13)/32)*(1-.38*z/7.84)*(.86+.14*crest);
          const bit=((seed*17)^(seed>>>3))&1;
          ctx.drawImage(atlas,bit*32,0,32,40,px-size*.4,py-size*.5,size*.8,size);
        }
      }
    }
    ctx.globalAlpha=1;
  };
}
