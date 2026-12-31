export const LEGACY_KEY = 'biru-notes-v1';
export type Snapshot<N,F> = { notes:N[]; folders:F[]; dark:boolean; revision?:number };
let dbPromise:Promise<IDBDatabase>|null=null;
function db(){
  if(!dbPromise)dbPromise=new Promise<IDBDatabase>((resolve,reject)=>{
    if(!globalThis.indexedDB){reject(new Error('IndexedDB unavailable'));return}
    const request=indexedDB.open('biru-notes',1);
    request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('workspace'))request.result.createObjectStore('workspace')};
    request.onsuccess=()=>{const instance=request.result;instance.onversionchange=()=>{instance.close();dbPromise=null};resolve(instance)};
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(new Error('Storage upgrade blocked'));
  }).catch(e=>{dbPromise=null;throw e});
  return dbPromise;
}
function valid<N,F>(s:unknown):s is Snapshot<N,F>{return !!s&&typeof s==='object'&&Array.isArray((s as Snapshot<N,F>).notes)&&Array.isArray((s as Snapshot<N,F>).folders)}
export async function loadWorkspace<N,F>(accountId:string):Promise<Snapshot<N,F>|null>{
  let legacy:Snapshot<N,F>|null=null;
  try{const item=JSON.parse(localStorage.getItem(LEGACY_KEY+':'+accountId)||'null');if(valid<N,F>(item))legacy=item}catch{}
  try{
    const connection=await db();
    const stored=await new Promise<unknown>((resolve,reject)=>{const req=connection.transaction('workspace','readonly').objectStore('workspace').get('account:'+accountId);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
    if(valid<N,F>(stored)&&(!legacy||(stored.revision||0)>=(legacy.revision||0)))return stored;
  }catch{}
  return legacy;
}
// Mirror small workspaces through the original key for compatibility. Larger
// workspaces are held in IndexedDB; no previous data is deleted during migration.
export async function persistWorkspace<N,F>(accountId:string,snapshot:Snapshot<N,F>):Promise<void>{
  let mirrored=false;
  try{const json=JSON.stringify(snapshot);if(json.length<1_500_000){localStorage.setItem(LEGACY_KEY+':'+accountId,json);mirrored=true}}catch{}
  try{
    const connection=await db();
    await new Promise<void>((resolve,reject)=>{const tx=connection.transaction('workspace','readwrite');tx.objectStore('workspace').put(snapshot,'account:'+accountId);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Storage aborted'))});
    if(!mirrored){try{localStorage.removeItem(LEGACY_KEY+':'+accountId)}catch{}}
  }catch(error){
    if(!mirrored){try{localStorage.setItem(LEGACY_KEY+':'+accountId,JSON.stringify(snapshot));mirrored=true}catch{}}
    if(!mirrored)throw error;
  }
}
