// Animate the wrapper only. Column offsets and saved text anchors stay in the reader.
export function textMotion(article:HTMLElement,frame:HTMLElement,reduced:()=>boolean){
  let current:Animation|undefined;
  function stop(){
    current?.cancel();
    current=undefined;
  }
  function reveal(target:HTMLElement,duration:number,opacity:number,shift:number){
    stop();
    if(reduced() || document.hidden)return;
    current=target.animate([{opacity,transform:'translateY('+shift+'px)'},{opacity:1,transform:'none'}],
      {duration,easing:'cubic-bezier(.18,.62,.2,1)'});
  }
  return {
    stop,
    async leave(){
      stop();
      if(reduced() || document.hidden)return;
      current=article.animate([{opacity:1},{opacity:.06,transform:'translateY(-4px)'}],
        {duration:175,fill:'forwards',easing:'ease-in'});
      await current.finished.catch(()=>{ /* Navigation superseded this chapter. */ });
    },
    enter(){reveal(article,355,.06,5);},
    page(direction:number){reveal(frame,205,.67,direction*2);}
  };
}
