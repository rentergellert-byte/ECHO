import {crossfadeSeconds,musicVolume} from './music';

// Stream long tracks instead of keeping entire decoded albums in memory.
class Channel {
  readonly media=new Audio();
  private gain?:GainNode;
  private nativeLevel=0;
  private fadeTimer=0;
  get level(){return this.gain?.gain.value??this.nativeLevel;}
  track:string|null=null;
  private timer=0;

  constructor(output:GainNode|undefined,private volume:number){
    this.media.loop=true;
    this.media.preload='none';
    if(output){
      const context=output.context as AudioContext;
      this.gain=context.createGain();
      this.gain.gain.value=0;
      context.createMediaElementSource(this.media).connect(this.gain).connect(output);
    }else this.media.volume=0;
  }

  setNativeVolume(value:number){
    this.volume=value;
    this.media.volume=this.nativeLevel*value;
  }

  // Some WebKit builds decode MP3 but expose no Web Audio nodes. Use the
  // same two channels and timing, scheduling steps only during a fade.
  private nativeFade(target:number,seconds:number){
    clearTimeout(this.fadeTimer);
    const from=this.nativeLevel,start=performance.now();
    const step=()=>{
      const ratio=seconds===0||from===target?1:Math.min(1,(performance.now()-start)/(seconds*1000));
      this.nativeLevel=from+(target-from)*ratio;
      this.media.volume=this.nativeLevel*this.volume;
      if(ratio<1)this.fadeTimer=window.setTimeout(step,25);
    };
    step();
  }

  fade(target:number,seconds:number,done?:()=>void){
    window.clearTimeout(this.timer);
    if(done)this.timer=window.setTimeout(done,seconds*1000+20);
    if(!this.gain){this.nativeFade(target,seconds);return;}
    const now=this.gain.context.currentTime,param=this.gain.gain;
    const current=param.value;
    param.cancelScheduledValues(now);
    param.setValueAtTime(current,now);
    if(seconds===0)param.setValueAtTime(target,now);
    else param.linearRampToValueAtTime(target,now+seconds);
  }

  pause(seconds:number){
    this.media.onerror=null;
    this.fade(0,seconds,()=>this.media.pause());
  }

  reset(){
    this.track=null;
    this.fade(0,0);
    this.media.onerror=null;
    this.media.pause();
    this.media.removeAttribute('src');
    this.media.load();
  }
}

export type Playback='idle'|'loading'|'playing'|'failed';

export function createPlayer(context:AudioContext|undefined,report:(state:Playback)=>void,volume:number){
  const master=context?.createGain();
  if(context && master){
    master.gain.value=volume;
    master.connect(context.destination);
  }
  const channels=[new Channel(master,volume),new Channel(master,volume)];
  const failedUrls=new Set<string>();
  let active:Channel|undefined;
  let requested:string|null=null;
  let revision=0,timeout=0;

  function select(url:string|null,paused=false){
    if(url===requested)return;
    requested=url;
    const id=++revision;
    window.clearTimeout(timeout);
    if(!url){
      for(const ch of channels)ch.pause(paused ? .28 : crossfadeSeconds);
      report('idle');
      return;
    }
    const incoming=channels.find(ch=>ch.track===url && !ch.media.error)
      ??channels.find(ch=>ch!==active)!;
    const outgoing=channels.find(ch=>ch!==incoming)!;
    const media=incoming.media;
    report('loading');
    function fail(){
      if(id!==revision)return;
      ++revision;
      window.clearTimeout(timeout);
      if(url)failedUrls.add(url);
      requested=null;
      incoming.reset();
      outgoing.pause(.48);
      active=undefined;
      report('failed');
    }
    function start(){
      if(id!==revision || !url)return;
      const resume=incoming.track===url && !media.error;
      if(resume){
        // Cancel any pending fade-out pause before reusing a fading channel.
        incoming.fade(incoming.level,0);
      }else{
        incoming.reset();
        incoming.track=url;
        // A browser may cache a failed or truncated response across media.load().
        media.src=failedUrls.has(url)?url+'?retry='+Date.now():url;
      }
      media.onerror=fail;
      timeout=window.setTimeout(fail,15000);
      void media.play().then(()=>{
        if(id!==revision)return;
        window.clearTimeout(timeout);
        failedUrls.delete(url);
        const seconds=active===incoming ? .42 : crossfadeSeconds;
        outgoing.pause(seconds);
        incoming.fade(musicVolume,seconds);
        active=incoming;
        report('playing');
      }).catch(fail);
    }
    // A third route may arrive while both decks are still audible.
    if(incoming.track!==url && incoming.level>.001)incoming.fade(0,.08,start);
    else start();
  }
  return {select,setVolume(value:number){
    if(master)master.gain.setTargetAtTime(value,master.context.currentTime,.035);
    else for(const channel of channels)channel.setNativeVolume(value);
  }};
}
