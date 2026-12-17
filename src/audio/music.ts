import type {ReadingId} from '../progress';

declare const __ECHO_BGM_FILES__:string[];
const available=new Set(__ECHO_BGM_FILES__);

export const musicVolume=.27;
export const crossfadeSeconds=1.15;
// Names are relative to public/audio/bgm. Reuse a filename to continue a track.
export const music:Record<string,string|null>={
  home:'home.mp3',
  '01':'chapter-01.mp3',
  '02':'chapter-01.mp3',
  '03':'chapter-01.mp3',
  '04':'chapter-01.mp3',
  '05':'chapter-05.mp3',
  '06':'chapter-05.mp3',
  '07':'chapter-05.mp3',
  '08':'chapter-05.mp3',
  '09':'chapter-05.mp3',
  '10':'chapter-10.mp3',
  '11':'chapter-10.mp3',
  '12':'chapter-10.mp3',
  '13':'chapter-13.mp3',
  '14':'chapter-13.mp3',
  '15':'chapter-13.mp3',
  '16':'chapter-13.mp3',
  '17':'chapter-17.mp3',
  eof:'eof.mp3',
  extra1:'extra-01.mp3',
  extra2:'extra-02.mp3'
};

export function trackFor(scene:ReadingId){
  const key=typeof scene==='number'?(scene<0?'home':String(scene+1).padStart(2,'0')):scene;
  const file=music[key];
  return file && available.has(file)?new URL('./audio/bgm/'+encodeURIComponent(file),document.baseURI).href:null;
}
