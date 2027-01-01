'use client';
import {useEffect,useRef,useState,useCallback,useMemo} from 'react';
import {digests,emptyDigests,same,mergeWorkspaces,migrateWorkspace,type Workspace,type Digests} from './cloud-model';
import {defaultSettings,type AccountSettings} from './account-settings';
import {defaultProfileName,loadProfileName} from './profile-name';
import {loadProfilePhoto} from './profile-photo';
import {loadWorkspace,clearLegacyWorkspace} from './storage';
import type {Note,FolderData} from './organize';
export type Account={id:string;name:string;email:string};
type Meta={accountId:string;version:number;base:Digests;updatedAt:string|null};
type CloudResponse={user:Account;version:number;workspace?:Workspace|null;updatedAt:string|null;error?:string};
type Status='connecting'|'syncing'|'synced'|'offline'|'error'|'pending';
const KEY='biru-cloud-sync-v1';
function loadMeta(id:string):Meta|null{try{const m=JSON.parse(localStorage.getItem(KEY+':'+id)||'null');if(m&&m.accountId===id&&Number.isSafeInteger(m.version)&&m.base?.notes&&m.base?.folders)return m}catch{}return null}
function legacySettings(id:string):Partial<AccountSettings>{
 const s:Partial<AccountSettings>={};const name=loadProfileName(id),photo=loadProfilePhoto(id);
 if(name)s.name=name;if(photo)s.photo=photo;
 try{const p=JSON.parse(localStorage.getItem('biru-ui-v1:'+id)||'{}');
 for(const key of ['sidebar','motion'] as const)if(typeof p[key]==='boolean')s[key]=p[key];
 const values={view:['list','grid'],sort:['recent','oldest','title'],accent:['blue','teal','violet'],font:['system','serif','mono'],fontSize:['normal','large','compact']};
 for(const k of Object.keys(values) as (keyof typeof values)[])if(values[k].includes(p[k]))s[k]=p[k];
 }catch{}
 return s;
}
async function call(body:object,accountId:string){
 const r=await fetch('/api/sync',{method:'POST',headers:{'content-type':'application/json','x-biru-account':accountId},credentials:'same-origin',cache:'no-store',body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
 let data:CloudResponse;try{data=await r.json()}catch{throw new Error('Koneksi Neon belum tersedia.')}
 if(!r.ok){if(r.status===401||r.status===403)window.dispatchEvent(new Event('biru-auth-invalid'));throw Object.assign(new Error(data.error||'Penyimpanan gagal.'),{status:r.status})}
 if(data.user?.id!==accountId)throw Error('Akun berubah. Silakan masuk kembali.');
 return data;
}
export function useCloudSync({account,workspace,editing,apply,notify}:{account:Account;workspace:Workspace;editing:boolean;apply:(w:Workspace)=>void;notify:(text:string)=>void}){
 const [status,setStatus]=useState<Status>('connecting'),[lastSync,setLastSync]=useState<string|null>(null),[message,setMessage]=useState(''),[ready,setReady]=useState(false),[confirmed,setConfirmed]=useState<Digests|null>(null);
 const refs=useRef({workspace,editing,apply,notify});refs.current={workspace,editing,apply,notify};
 const meta=useRef<Meta|null>(null),running=useRef(false),queued=useRef(false),initialized=useRef(false),alive=useRef(true),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const currentDigest=useMemo(()=>digests(workspace),[workspace.notes,workspace.folders,workspace.settings]);
 const saved=!!confirmed&&same(currentDigest,confirmed);
 const sync=useCallback(async()=>{
  if(!alive.current)return;
  if(running.current){queued.current=true;return}
  if(!navigator.onLine){setStatus('offline');setMessage('Internet diperlukan untuk menyimpan ke Neon. Jangan tutup halaman jika ada perubahan.');return}
  running.current=true;queued.current=false;setStatus('syncing');setMessage('');
  try{
   if(!initialized.current){
    // Read legacy content once, never expose it until the authenticated server has been read.
    const old=await loadWorkspace<Note,FolderData>(account.id),oldMeta=loadMeta(account.id),prefs=legacySettings(account.id);
    if(old)prefs.dark=!!old.dark;
    const remote=await call({action:'read',knownVersion:0},account.id);
    const cloud=remote.workspace||{notes:[],folders:[]};
    const migration=migrateWorkspace(old?{notes:old.notes,folders:old.folders}:null,remote.workspace||null,oldMeta?.base||emptyDigests(),defaultSettings(defaultProfileName(account.name,account.email)),prefs);
    const migrated=migration.workspace;
    if(migration.conflicts)refs.current.notify('Data lama berbeda. Salinan konflik dipertahankan.');
    const digest=digests(migrated);
    const result=remote.version===0||!same(digest,digests(cloud))?await call({action:'write',expectedVersion:remote.version,workspace:migrated},account.id):remote;
    if(!alive.current)return;
    meta.current={accountId:account.id,version:result.version,base:digest,updatedAt:result.updatedAt};
    refs.current.workspace=migrated;refs.current.apply(migrated);setConfirmed(digest);setLastSync(result.updatedAt);initialized.current=true;setReady(true);setStatus('synced');
    // Only clear old data after every migrated change has been confirmed by Neon.
    void clearLegacyWorkspace(account.id);
    return;
   }
   let m=meta.current!;
   let remote=await call({action:'read',knownVersion:m.version},account.id);
   if(!alive.current)return;
   let local=refs.current.workspace;
   if(remote.version!==m.version){
    if(!remote.workspace)remote=await call({action:'read',knownVersion:0},account.id);
    if(!alive.current)return;
    const cloud=remote.workspace||{notes:[],folders:[]};
    local=refs.current.workspace;
    const merged=mergeWorkspaces(local,cloud,m.base);
    if(!same(digests(local),digests(merged.workspace))){
     if(refs.current.editing){setStatus('pending');setMessage('Ada perubahan dari perangkat lain. Tutup editor untuk menyatukan catatan.');return}
     local=merged.workspace;refs.current.workspace=local;refs.current.apply(local);
     if(merged.conflicts)refs.current.notify('Perubahan bersamaan ditemukan. Salinan catatan dipertahankan.');
    }
    m={accountId:account.id,version:remote.version,base:digests(cloud),updatedAt:remote.updatedAt};meta.current=m;
   }
   const localDigest=digests(local);
   if(!same(localDigest,m.base)||m.version===0){
    const result=await call({action:'write',expectedVersion:m.version,workspace:local},account.id);
    if(!alive.current)return;
    m={accountId:account.id,version:result.version,base:localDigest,updatedAt:result.updatedAt};meta.current=m;
   }
   setConfirmed(m.base);setLastSync(m.updatedAt);setStatus('synced');
   if(!same(digests(refs.current.workspace),m.base))queued.current=true;
  }catch(error){
   if(!alive.current)return;
   const e=error as Error&{status?:number};
   if(e.status===409){queued.current=true;setStatus('pending')}
   else{setStatus(navigator.onLine?'error':'offline');setMessage(e.message||'Penyimpanan ke Neon gagal.')}
  }finally{
   running.current=false;
   if(queued.current&&alive.current){if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>void sync(),750)}
  }
 },[account.id,account.name,account.email]);
 useEffect(()=>{alive.current=true;void sync();return()=>{alive.current=false;if(timer.current)clearTimeout(timer.current)}},[sync]);
 useEffect(()=>{if(!ready)return;if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>void sync(),450);return()=>{if(timer.current)clearTimeout(timer.current)}},[ready,currentDigest,editing,sync]);
 useEffect(()=>{
  const online=()=>void sync(),offline=()=>{setStatus('offline');setMessage('Internet diperlukan untuk menyimpan ke Neon.')},focus=()=>{if(!document.hidden)void sync()};
  window.addEventListener('online',online);window.addEventListener('offline',offline);window.addEventListener('focus',focus);document.addEventListener('visibilitychange',focus);
  const interval=setInterval(()=>{if(!document.hidden)void sync()},15000);
  return()=>{window.removeEventListener('online',online);window.removeEventListener('offline',offline);window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',focus);clearInterval(interval)};
 },[sync]);
 return {status,account,lastSync,message,sync,ready,saved};
}
