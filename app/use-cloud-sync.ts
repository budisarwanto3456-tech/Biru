'use client';
import {useEffect,useRef,useState,useCallback} from 'react';
import {digests,emptyDigests,same,mergeWorkspaces,type Workspace,type Digests} from './cloud-model';
export type Account={id:string;name:string;email:string};
type Meta={accountId:string;version:number;base:Digests;updatedAt:string|null};
type CloudResponse={user:Account;version:number;workspace?:Workspace|null;updatedAt:string|null;error?:string};
const KEY='biru-cloud-sync-v1';
function loadMeta(accountId:string):Meta|null{try{const m=JSON.parse(localStorage.getItem(KEY+':'+accountId)||'null');if(m&&typeof m.accountId==='string'&&Number.isSafeInteger(m.version)&&m.base?.notes&&m.base?.folders)return m}catch{}return null}
function saveMeta(meta:Meta){try{localStorage.setItem(KEY+':'+meta.accountId,JSON.stringify(meta))}catch{}}
async function call(body:object,accountId:string){
  const r=await fetch('/api/sync',{method:'POST',headers:{'content-type':'application/json','x-biru-account':accountId},credentials:'same-origin',cache:'no-store',body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
  let data:CloudResponse;try{data=await r.json()}catch{throw new Error('Koneksi cloud belum tersedia.')}
  if(!r.ok){if(r.status===401||r.status===403)window.dispatchEvent(new Event('biru-auth-invalid'));const e=new Error(data.error||'Sinkronisasi gagal.');Object.assign(e,{status:r.status});throw e}
  return data;
}
export function useCloudSync({account,ready,workspace,hasLocal,editing,apply,notify}:{account:Account;ready:boolean;workspace:Workspace;hasLocal:boolean;editing:boolean;apply:(w:Workspace)=>void;notify:(text:string)=>void}){
  const [status,setStatus]=useState<'connecting'|'syncing'|'synced'|'offline'|'error'|'pending'>('connecting'),[lastSync,setLastSync]=useState<string|null>(null),[message,setMessage]=useState('');
  const refs=useRef({workspace,hasLocal,editing,apply,notify,ready});
  refs.current={workspace,hasLocal,editing,apply,notify,ready};
  const meta=useRef<Meta|null>(null),started=useRef(false),running=useRef(false),queued=useRef(false),initial=useRef<Digests|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const sync:()=>Promise<void>=useCallback(async()=>{
    if(!refs.current.ready)return;
    if(running.current){queued.current=true;return}
    running.current=true;queued.current=false;
    if(!started.current){started.current=true;meta.current=refs.current.hasLocal?loadMeta(account.id):null;initial.current=digests(refs.current.workspace)}
    if(!navigator.onLine){setStatus('offline');running.current=false;return}
    setStatus('syncing');setMessage('');
    try{
      let m=meta.current;let result=await call({action:'read',knownVersion:m?.version||0},account.id);
      setLastSync(result.updatedAt);
      const accountChanged=!!m&&m.accountId!==result.user.id;
      if(accountChanged){m=null;meta.current=null;result=await call({action:'read',knownVersion:0},account.id)}
      let local=refs.current.workspace;
      let cloudBase=m?.base||emptyDigests();
      if(!m&&!refs.current.hasLocal&&!accountChanged&&initial.current)cloudBase=initial.current;
      if(result.version!==m?.version||accountChanged){
        if(result.version>0&&!result.workspace){result=await call({action:'read',knownVersion:0},account.id)}
        if(result.workspace){
          const freshDevice=!m&&!refs.current.hasLocal&&initial.current&&same(digests(local),initial.current);
          const merged=accountChanged||freshDevice?{workspace:result.workspace,conflicts:0}:mergeWorkspaces(local,result.workspace,cloudBase);
          if(!same(digests(local),digests(merged.workspace))){
            if(refs.current.editing){setStatus('pending');setMessage('Perubahan dari perangkat lain akan diterapkan setelah editor ditutup.');return}
            local=merged.workspace;refs.current.workspace=local;refs.current.apply(local);
            if(merged.conflicts)refs.current.notify('Perubahan bersamaan ditemukan. Salinan catatan dipertahankan.');
          }
          cloudBase=digests(result.workspace);
        }else if(accountChanged){
          if(refs.current.editing){setStatus('pending');return}
          local={notes:[],folders:[]};refs.current.workspace=local;refs.current.apply(local);cloudBase=emptyDigests();
        }else cloudBase=emptyDigests();
      }
      const localDigest=digests(local);
      if(result.version===0||!same(localDigest,cloudBase)){
        const saved=await call({action:'write',expectedVersion:result.version,workspace:local},account.id);
        m={accountId:saved.user.id,version:saved.version,base:localDigest,updatedAt:saved.updatedAt};
      }else m={accountId:result.user.id,version:result.version,base:cloudBase,updatedAt:result.updatedAt};
      meta.current=m;saveMeta(m);setLastSync(m.updatedAt);setStatus('synced');
      if(!same(digests(refs.current.workspace),m.base))queued.current=true;
    }catch(error){
      const e=error as Error&{status?:number};
      if(e.status===409){queued.current=true;setStatus('pending')}
      else{setStatus(navigator.onLine?'error':'offline');setMessage(e.message||'Sinkronisasi gagal. Data lokal tetap tersedia.')}
    }finally{
      running.current=false;
      if(queued.current){if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>void sync(),1100)}
    }
  },[account.id]);
  useEffect(()=>{if(!ready)return;const handle=setTimeout(()=>void sync(),500);return()=>clearTimeout(handle)},[ready,sync]);
  useEffect(()=>{if(!ready||!started.current)return;if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>void sync(),1800);return()=>{if(timer.current)clearTimeout(timer.current)}},[ready,workspace.notes,workspace.folders,editing,sync]);
  useEffect(()=>{if(!ready)return;const online=()=>void sync(),offline=()=>setStatus('offline'),focus=()=>{if(!document.hidden)void sync()};window.addEventListener('online',online);window.addEventListener('offline',offline);window.addEventListener('focus',focus);document.addEventListener('visibilitychange',focus);const interval=setInterval(()=>{if(!document.hidden&&!refs.current.editing)void sync()},60000);return()=>{window.removeEventListener('online',online);window.removeEventListener('offline',offline);window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',focus);clearInterval(interval);if(timer.current)clearTimeout(timer.current)}},[ready,sync]);
  return {status,account,lastSync,message,sync};
}
