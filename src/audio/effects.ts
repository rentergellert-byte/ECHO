export type Cue='enter'|'return'|'chapter'|'eof'|'page';

// Short, tapered partials and a band-limited breath. SFX bypass the music bus.
export function createEffects(context:AudioContext){
  const air=context.createBuffer(1,Math.ceil(context.sampleRate*.6),context.sampleRate);
  const samples=air.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  let last=-1;
  return function play(cue:Cue){
    const now=context.currentTime;
    if(now-last<.17)return;
    last=now;
    const anomaly=cue==='eof',page=cue==='page',back=cue==='return';
    const length=anomaly ? .59 : page ? .23 : cue==='chapter' ? .46 : .54;
    const start=now+(back ? .16 : .01),end=start+length;
    const envelope=context.createGain();
    envelope.gain.setValueAtTime(0,start);
    envelope.gain.linearRampToValueAtTime(page ? .029 : anomaly ? .135 : .084,start+length*.28);
    envelope.gain.exponentialRampToValueAtTime(.0001,end);
    envelope.connect(context.destination);
    const noise=context.createBufferSource(),filter=context.createBiquadFilter();
    noise.buffer=air;
    filter.type='bandpass';filter.Q.value=.91;
    filter.frequency.setValueAtTime(anomaly?310:back?1400:540,start);
    filter.frequency.exponentialRampToValueAtTime(anomaly?90:back?440:1530,end);
    noise.connect(filter).connect(envelope);
    noise.onended=()=>{noise.disconnect();filter.disconnect();envelope.disconnect();};
    noise.start(start,0,length);
    if(page)return;
    const base=anomaly?101:back?392:cue==='chapter'?440:523.25;
    const intervals=anomaly?[1,1.09,2.01]:[1,1.5,2.002];
    intervals.forEach((ratio,i)=>{
      const tone=context.createOscillator(),level=context.createGain();
      const frequency=base*ratio;
      tone.frequency.setValueAtTime(frequency*(anomaly?1.18:back?1.021:.98),start);
      tone.frequency.exponentialRampToValueAtTime(frequency*(anomaly ? .69 : 1),end);
      level.gain.value=(anomaly ? .39 : .19)/(i+1);
      tone.connect(level).connect(envelope);
      tone.onended=()=>{tone.disconnect();level.disconnect();};
      tone.start(start);tone.stop(end);
    });
  };
}
