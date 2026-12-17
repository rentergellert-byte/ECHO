import './sound.css';
import {preference as readPreference,savePreference} from '../storage';
import {t} from '../language';
import type {ReadingId} from '../progress';
import {trackFor} from './music';
import {createPlayer,type Playback} from './player';
import {createEffects,type Cue} from './effects';

const preference='echo:audio:bgm';
const volumeKey='echo:audio:volume';

function control(scope:string){
  const button=document.createElement('button');
  button.type='button';
  button.className='tool music-control';
  button.innerHTML=`<svg class="stellar-note" viewBox="0 0 36 36" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="${scope}-pearl" x1="86%" y1="0%" x2="20%" y2="100%">
        <stop stop-color="#f3e7ff"/><stop offset=".32" stop-color="#f9fcff"/>
        <stop offset=".62" stop-color="#bbdcff"/><stop offset=".85" stop-color="#e9e6ff"/>
        <stop offset="1" stop-color="#ccbcf4"/>
      </linearGradient>
      <radialGradient id="${scope}-starlight">
        <stop offset=".18" stop-color="#fff"/><stop offset=".6" stop-color="#e1edff"/>
        <stop offset="1" stop-color="#adadf4"/>
      </radialGradient>
      <linearGradient id="${scope}-orbit" x1="38%" y1="0%" x2="54%" y2="100%">
        <stop stop-color="#989ce4" stop-opacity=".28"/>
        <stop offset=".4" stop-color="#c2b4ef" stop-opacity=".72"/>
        <stop offset=".82" stop-color="#b3daff"/><stop offset="1" stop-color="#f1ebff"/>
      </linearGradient>
    </defs>
    <g transform="rotate(-27 18 19.9)" class="note-orbit">
      <ellipse cx="18" cy="19.9" rx="17.3" ry="6.75" stroke="url(#${scope}-orbit)"/>
      <ellipse class="note-current" cx="18" cy="19.9" rx="17.3" ry="6.75" pathLength="100"/>
      <ellipse class="note-sweep" cx="18" cy="19.9" rx="17.3" ry="6.75" pathLength="100"/>
    </g>
    <path class="note-ink" fill="url(#${scope}-pearl)" d="M17.3 20.4 18.55 4.85
      Q18.7 3.45 19.8 4.45C22.6 7.6 30.3 8.55 25.45 17.1
      C26.5 12.35 22.8 11.45 20.15 9.7L19.15 22.1
      C18.7 27.05 10.25 29.35 9.1 25.6C8.05 22.25 13.65 19.05 17.3 20.4Z"/>
    <g class="note-stars">
      <circle cx="29.3" cy="6.6" r=".77"/><circle cx="25.5" cy="28.1" r=".88" fill="#eed7f5"/>
      <circle cx="29.2" cy="25.3" r=".48"/>
    </g>
    <g class="note-flare">
      <path class="note-star" fill="url(#${scope}-starlight)" d="M9.7 3.85
        C10.25 9.2 10.95 10.05 15.25 10.75C10.95 11.45 10.25 12.3 9.7 17.65
        C9.15 12.3 8.45 11.45 4.15 10.75C8.45 10.05 9.15 9.2 9.7 3.85Z"/>
      <circle class="note-pulse" cx="9.7" cy="10.75" r="2.8"/>
    </g>
  </svg><span class="music-tip" aria-hidden="true"></span>`;
  const pulse=button.querySelector('.note-pulse')!;
  button.addEventListener('click',()=>{
    if(button.getAttribute('aria-disabled')==='true' || document.documentElement.dataset.motion==='off'
      || matchMedia('(prefers-reduced-motion: reduce)').matches || !pulse.animate)return;
    pulse.getAnimations().forEach(animation=>animation.cancel());
    pulse.animate([{opacity:0,transform:'scale(.6)'},{opacity:.78,offset:.24},
      {opacity:0,transform:'scale(2.2)'}],{duration:460,easing:'ease-out'});
  });
  return button;
}

export function mountSound(){
  const map=control('map-note'),reader=control('reader-note');
  document.querySelector('.masthead nav')!.append(map);
  document.querySelector('.reader-bar')!.append(reader);
  let context:AudioContext|undefined;
  let player:ReturnType<typeof createPlayer>|undefined;
  let effect:ReturnType<typeof createEffects>|undefined;
  let enabled=true,track=trackFor(-1),state:Playback='idle';
  let volume=1;
  function loadPreferences(){
    const prior=enabled;
    enabled=readPreference(preference)!=='off';
    const saved=Number(readPreference(volumeKey)??1);
    volume=saved>=0 && saved<=1?saved:1;
    player?.setVolume(volume);
    if(prior!==enabled && player)sync();
  }
  loadPreferences();

  function render(next:Playback){
    state=next;
    const on=next==='playing'||next==='loading';
    const label=!track?t('背景音乐尚未添加','No background music available'):
      state==='failed'?t('音乐暂时无法播放，点击重试','Music unavailable. Try again'):
      on?t('关闭背景音乐','Turn off background music'):t('开启背景音乐','Turn on background music');
    for(const button of [map,reader]){
      button.dataset.playback=next;
      button.setAttribute('aria-label',label);
      button.setAttribute('aria-pressed',String(on));
      button.setAttribute('aria-disabled',String(!track));
      button.querySelector('.music-tip')!.textContent=label;
    }
  }
  function sync(){
    player?.select(enabled?track:null,!enabled);
    render(state);
  }
  function unlock(){
    try{
      if(!player){
        const Context=window.AudioContext??(window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
        if(Context){
          try{
            context=new Context();
            player=createPlayer(context,render,volume);
            effect=createEffects(context);
          }catch{
            void context?.close().catch(()=>{});
            context=undefined;player=undefined;
          }
        }
        player??=createPlayer(undefined,render,volume);
      }
      if(context && context.state!=='running')void context.resume().catch(()=>render('failed'));
      return true;
    }catch{
      render('failed');
      return false;
    }
  }
  function gesture(event:Event){
    if(!event.isTrusted || (event.target as Element)?.closest?.('.music-control'))return;
    if(event instanceof KeyboardEvent && (event.repeat || event.altKey || event.ctrlKey ||
      event.metaKey || !['ArrowLeft','ArrowRight'].includes(event.key)))return;
    if(context?.state==='running')return;
    unlock();
  }
  // Finish in the same user gesture after the target has chosen its route.
  function startIfIdle(){
    if(player && state==='idle' && enabled && !document.hidden)sync();
  }
  document.addEventListener('click',gesture,true);
  document.addEventListener('click',startIfIdle);
  document.addEventListener('keydown',gesture,true);
  document.addEventListener('keydown',startIfIdle);
  const frame=document.querySelector('#page-window')!;
  frame.addEventListener('touchend',gesture,{capture:true,passive:true});
  frame.addEventListener('touchend',startIfIdle,{passive:true});
  for(const button of [map,reader]){
    button.onclick=()=>{
      if(!track || !unlock())return;
      enabled=state!=='playing' && state!=='loading';
      savePreference(preference,enabled?'on':'off');
      sync();
    };
  }
  document.addEventListener('visibilitychange',()=>{
    if(!player)return;
    if(document.hidden)player?.select(null,true);
    else if(state!=='failed')sync();
  });
  render('idle');
  return {
    refreshLabels(){render(state);},
    loadPreferences,
    get enabled(){return enabled;},
    get volume(){return volume;},
    setVolume(value:number){
      volume=value;
      player?.setVolume(volume);
      savePreference(volumeKey,String(volume));
    },
    scene(index:ReadingId,cue?:Cue){
      const next=trackFor(index);
      if(track!==next){
        track=next;
        if(state==='failed')render('idle');
        if(!document.hidden)sync();
      }
      if(cue && !document.hidden)effect?.(cue);
    },
    turn(){if(!document.hidden)effect?.('page');}
  };
}
