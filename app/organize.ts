export type Priority="low"|"normal"|"high";
export type Task={id:string;text:string;done:boolean;dueDate?:string;priority?:Priority};
export type Attachment={id:string;name:string;mime:string;size:number;data:string};
export type NoteVersion={id:string;at:number;title:string;body:string;tags:string[];tasks:Task[]};
export type EncryptedNote={v:1;salt:string;iv:string;cipher:string};
export type Note={id:string;title:string;body:string;folder:string;tags:string[];pinned:boolean;updated:number;tasks:Task[];favorite?:boolean;archivedAt?:number|null;trashedAt?:number|null;eventDate?:string;reminderAt?:number|null;attachments?:Attachment[];versions?:NoteVersion[];locked?:EncryptedNote|null};
export type FolderData={id:string;name:string;color:string;parent?:string};
export const isActive=(note:Note)=>!note.trashedAt&&!note.archivedAt;
export const isArchived=(note:Note)=>!note.trashedAt&&!!note.archivedAt;
export const isTrashed=(note:Note)=>!!note.trashedAt;
export function folderAncestors(id:string,folders:FolderData[]):FolderData[]{
  const result:FolderData[]=[],seen=new Set<string>();let current=id;
  while(current&&!seen.has(current)){seen.add(current);const folder=folders.find(f=>f.id===current);if(!folder)break;result.unshift(folder);current=folder.parent||''}
  return result;
}
export function folderPath(id:string,folders:FolderData[]):string{return folderAncestors(id,folders).map(f=>f.name).join(' / ')}
export function flattenFolders(folders:FolderData[]):{folder:FolderData;depth:number}[]{
  const out:{folder:FolderData;depth:number}[]=[],seen=new Set<string>(),ids=new Set(folders.map(f=>f.id));
  function visit(folder:FolderData,depth:number){if(seen.has(folder.id))return;seen.add(folder.id);out.push({folder,depth});folders.filter(f=>f.parent===folder.id).forEach(f=>visit(f,depth+1))}
  folders.filter(f=>!f.parent||!ids.has(f.parent)).forEach(f=>visit(f,0));folders.forEach(f=>visit(f,0));return out;
}
export function canMoveFolder(id:string,parent:string,folders:FolderData[]):boolean{
  if(!parent)return true;
  if(!folders.some(f=>f.id===parent)||id===parent)return false;
  return !folderAncestors(parent,folders).some(f=>f.id===id);
}
export function inFolder(note:Note,id:string,folders:FolderData[]):boolean{return note.folder===id||folderAncestors(note.folder,folders).some(f=>f.id===id)}
export function matchesCategory(note:Note,category:string,folders:FolderData[]):boolean{
  if(category==='trash')return isTrashed(note);
  if(category==='archive')return isArchived(note);
  if(!isActive(note))return false;
  if(category==='all')return true;
  if(category==='pinned')return note.pinned;
  if(category==='favorites')return !!note.favorite;
  if(category.startsWith('tag:'))return note.tags.includes(category.slice(4));
  return inFolder(note,category,folders);
}
export function duplicateNote(note:Note,id:()=>string,now=Date.now()):Note{
  return {...note,id:id(),title:(note.title||'Tanpa judul')+' (salinan)',tags:[...note.tags],tasks:note.tasks.map(t=>({...t,id:id()})),pinned:false,favorite:false,archivedAt:null,trashedAt:null,reminderAt:null,updated:now};
}
export function removeFolder(id:string,folders:FolderData[],notes:Note[],now=Date.now()){
  const folder=folders.find(f=>f.id===id);if(!folder)return {folders,notes};
  const parent=folder.parent&&folders.some(f=>f.id===folder.parent)&&folder.parent!==id?folder.parent:'';
  return {folders:folders.filter(f=>f.id!==id).map(f=>f.parent===id?{...f,parent}:f),notes:notes.map(n=>n.folder===id?{...n,folder:parent,updated:now}:n)};
}
