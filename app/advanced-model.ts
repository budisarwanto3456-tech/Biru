import type {Note,NoteVersion,EncryptedNote,Attachment,Task} from './organize';
export const MAX_ATTACHMENT=1024*1024,MAX_ATTACHMENTS_TOTAL=2*1024*1024,MAX_HISTORY_BYTES=350_000;
export const ALLOWED_MIME=['application/pdf','text/plain','text/csv','text/markdown','image/png','image/jpeg','image/webp','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.openxmlformats-officedocument.presentationml.presentation'];
export function snapshot(note:Note,now=Date.now()):NoteVersion{return {id:crypto.randomUUID(),at:now,title:note.title,body:note.body,tags:[...note.tags],tasks:note.tasks.map(t=>({...t}))}}
export function addVersion(note:Note,now=Date.now()):NoteVersion[]{
 const current=snapshot(note,now),old=note.versions||[];
 if(note.locked||JSON.stringify(current).length>MAX_HISTORY_BYTES)return old;
 const content=(v:NoteVersion)=>JSON.stringify([v.title,v.body,v.tags,v.tasks]);
 if(old[0]&&content(current)===content(old[0]))return old;
 const out=[current,...old].slice(0,8);while(JSON.stringify(out).length>MAX_HISTORY_BYTES&&out.length>1)out.pop();return out;
}
export function restoreVersion(note:Note,version:NoteVersion){return {title:version.title,body:version.body,tags:[...version.tags],tasks:version.tasks.map(t=>({...t})),versions:addVersion(note)}}
const encode=(bytes:Uint8Array)=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)};
const decode=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function derive(password:string,salt:Uint8Array<ArrayBuffer>){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},key,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
type PrivateContent=Pick<Note,'title'|'body'|'tags'|'tasks'|'attachments'|'versions'|'eventDate'|'reminderAt'>;
export async function lockNote(note:Note,password:string):Promise<Partial<Note>>{
 if(note.locked)throw Error('Catatan sudah terkunci.');
 if(password.length<8)throw Error('Kata sandi minimal 8 karakter.');
 const secret:PrivateContent={title:note.title,body:note.body,tags:note.tags,tasks:note.tasks,attachments:note.attachments,versions:note.versions,eventDate:note.eventDate,reminderAt:note.reminderAt};
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 const key=await derive(password,salt),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(secret)));
 const locked:EncryptedNote={v:1,salt:encode(salt),iv:encode(iv),cipher:encode(new Uint8Array(cipher))};
 return {locked,title:'Catatan terkunci',body:'',tags:[],tasks:[],attachments:[],versions:[],eventDate:'',reminderAt:null};
}
export async function unlockNote(note:Note,password:string):Promise<Partial<Note>>{
 if(!note.locked||note.locked.v!==1)throw Error('Catatan tidak terkunci.');
 const {salt,iv,cipher}=note.locked;
 try{const key=await derive(password,decode(salt));const result=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(iv)},key,decode(cipher));const content=JSON.parse(new TextDecoder().decode(result)) as PrivateContent;
 if(typeof content.title!=='string'||typeof content.body!=='string'||!Array.isArray(content.tags)||!Array.isArray(content.tasks))throw Error();
 return {title:content.title,body:content.body,tags:content.tags,tasks:content.tasks,attachments:content.attachments||[],versions:content.versions||[],eventDate:content.eventDate||'',reminderAt:content.reminderAt??null,locked:null};
 }catch{throw Error('Kata sandi salah atau data tidak dapat dibuka.')}
}
export async function readAttachment(file:File,id:string):Promise<Attachment>{
 const ext=file.name.split('.').pop()?.toLowerCase();const guess:Record<string,string>={pdf:'application/pdf',txt:'text/plain',csv:'text/csv',md:'text/markdown',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',docx:ALLOWED_MIME[7],xlsx:ALLOWED_MIME[8],pptx:ALLOWED_MIME[9]};
 const mime=file.type||guess[ext||'']||'';
 if(!ALLOWED_MIME.includes(mime))throw Error('Format tidak didukung. Gunakan PDF, Office, TXT, CSV, MD, atau gambar.');
 if(file.size>MAX_ATTACHMENT)throw Error('Maksimal 1 MB per lampiran.');
 if(!file.size)throw Error('File kosong.');
 return {id,name:file.name.slice(0,200),mime,size:file.size,data:encode(new Uint8Array(await file.arrayBuffer()))};
}
export function attachmentBlob(a:Attachment){return new Blob([decode(a.data)],{type:a.mime})}
export const fileName=(title:string)=>title.trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g,'-').slice(0,100)||'catatan';
export function taskLines(tasks:Task[]){return tasks.map(t=>'- ['+(t.done?'x':' ')+'] '+t.text+(t.dueDate?' (tenggat '+t.dueDate+')':''))}
export function downloadBlob(blob:Blob,name:string){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)}
