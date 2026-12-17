import './archive.css';
import {t} from './language';
import {parseMemory,type Memory,type Settings} from './memory';
import type {ReadingProgress} from './progress';
import {sessionOnly} from './storage';

export const archiveTitle=()=>t('记忆管理','Memory Archive');
type Panel=(kicker:string,title:string)=>void;

export function showArchive(panel:Panel,progress:ReadingProgress,settings:()=>Settings,
  back:()=>void,applied:()=>void){
  const dialog=document.querySelector<HTMLDialogElement>('#drawer')!;
  const body=document.getElementById('drawer-body')!;
  const owner=progress.profile.id;
  let section:HTMLElement;
  function message(value:string){
    const text=document.createElement('p');
    text.textContent=value;section.append(text);
    return text;
  }
  function button(title:string,id:string,action:()=>void){
    const control=document.createElement('button');
    control.type='button';control.id=id;control.textContent=title;
    control.onclick=action;section.append(control);
    return control;
  }
  function page(title:string){
    panel('ECHO  /  MEMORY',title);
    section=document.createElement('section');section.className='memory';
    body.append(section);
  }
  function confirm(memory:Memory|null,final=false){
    page(memory?t('导入记忆','Import Memory'):t('重启轮回','Reset Progress'));
    if(memory)message(t('导入会覆盖当前读者的阅读进度和偏好设置。建议先导出备份。','Importing replaces this reader’s progress and preferences. Export a backup first if you wish to keep them.'));
    else message(final?t('最后确认：当前读者的进度将被清除，无法撤销。','Final check. This reader’s progress will be permanently erased.'):
      t('要重新开始吗？只清除当前读者的阅读进度，保留偏好设置和其他读者的记忆。','Start over? Only this reader’s progress will be cleared. Preferences and other readers’ memories will stay intact.'));
    const cancel=button(t('取消','Cancel'),'memory-cancel',()=>home());
    const error=message('');error.setAttribute('role','alert');
    const accept=button(memory?t('确认覆盖','Replace memory'):final?t('确定清除进度','Erase progress'):t('继续','Continue'),
      'memory-confirm',()=>{
        if(!memory&&!final){confirm(null,true);return;}
        if(!dialog.open || owner!==progress.profile.id)return;
        try{progress.replace(memory);}catch{
          error.textContent=t('无法保存，请检查浏览器存储空间后重试。','Could not save. Check available browser storage and try again.');return;
        }
        applied();
        home(memory?t('记忆已导入。可从章节索引继续阅读。','Memory imported. Resume from Chapters.'):t('进度已重置。','Progress reset.'));
      });
    if(final)accept.className='danger';
    cancel.focus();
  }
  function home(status=''){
    page(archiveTitle());
    if(sessionOnly)message(t('浏览器存储不可用。关闭页面前请导出记忆。','Browser storage is unavailable. Export before closing this tab.')).className='warning';
    message(t('记忆保存在此浏览器中。换设备、浏览器或网址前，请导出当前读者的记忆。','Memories stay in this browser. Export this reader’s memory before changing devices, browsers or sites.'));
    const note=message(status);note.setAttribute('role','status');
    const picker=document.createElement('input');
    picker.type='file';picker.accept='.json,application/json';picker.hidden=true;picker.id='memory-file';
    section.append(picker);
    button(t('导出记忆','Export Memory'),'memory-export',()=>{
      const json=JSON.stringify(progress.snapshot(settings()),null,2);
      const link=document.createElement('a');
      link.download='ECHO-memory-'+new Date().toISOString().slice(0,10)+'.json';
      link.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));
      section.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    });
    button(t('导入记忆','Import Memory'),'memory-import',()=>picker.click());
    picker.onchange=async()=>{
      const file=picker.files?.[0];picker.value='';
      if(!file)return;
      const data=await parseMemory(file);
      if(!dialog.open || !picker.isConnected || owner!==progress.profile.id)return;
      if(!data){
        note.setAttribute('role','alert');
        note.textContent=t('存档无效或版本不受支持。请使用本站导出的 JSON 文件。','Invalid or unsupported memory. Choose a JSON file exported by ECHO.');
        return;
      }
      confirm(data);
    };
    button(t('重启轮回','Reset Progress'),'memory-reset',()=>confirm(null)).className='danger';
    button(t('返回章节索引','Back to Chapters'),'memory-back',back);
  }
  home();
}
