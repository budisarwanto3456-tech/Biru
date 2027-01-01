export const LEGACY_KEY = 'biru-notes-v1';
export type Snapshot<N,F> = { notes:N[]; folders:F[]; dark:boolean; revision?:number };
let dbPromise:Promise<IDBDatabase>|null=null;
function db(){
  if(!dbPromise)dbPromise=new Promise<IDBDatabase>((resolve,reject)=>{
    if(!globalThis.indexedDB){reject(new Error('IndexedDB unavailable'));return}
    const request=indexedDB.open('biru-notes',1);
    request.onupgradeneeded=()=>{request.transaction?.abort()};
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
// Migration only. Never save new user content to browser storage.
export async function clearLegacyWorkspace(accountId:string):Promise<void>{
 let canClear=true;
 try{
   const connection=await db();
   await new Promise<void>((resolve,reject)=>{const tx=connection.transaction('workspace','readwrite');tx.objectStore('workspace').delete('account:'+accountId);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)});
 }catch{ /* Keep the legacy merge metadata if an existing DB cannot be cleared. */
   try{if(globalThis.indexedDB&&typeof indexedDB.databases==='function')canClear=!(await indexedDB.databases()).some(d=>d.name==='biru-notes');else canClear=!globalThis.indexedDB}catch{canClear=false}
 }
 if(!canClear)return;
 for(const key of [LEGACY_KEY,'biru-cloud-sync-v1','biru-ui-v1','biru-profile-name-v1','biru-profile-photo-v1','biru-reminder-seen-v1']){
   try{localStorage.removeItem(key+':'+accountId)}catch{}
 }
}
