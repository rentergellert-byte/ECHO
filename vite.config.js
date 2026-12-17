import {readdirSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

// Only reference files that exist. An empty music directory makes no requests.
const folder=fileURLToPath(new URL('./public/audio/bgm/',import.meta.url));
const music=existsSync(folder)?readdirSync(folder,{withFileTypes:true})
  .filter(entry=>entry.isFile() && /\.(mp3|m4a|ogg|aac|wav|opus|flac)$/i.test(entry.name))
  .map(entry=>entry.name).sort():[];

export default {
  base:'./',
  define:{__ECHO_BGM_FILES__:JSON.stringify(music)},
  server:{host:'127.0.0.1',port:4177,strictPort:true,fs:{deny:['.env','.env.*','**/.git/**','**/.codex-attachments/**','**/.local/**']}},
  build:{outDir:'dist',chunkSizeWarningLimit:700}
};
