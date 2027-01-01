import type {Note,FolderData} from './organize';
import type {AccountSettings} from './account-settings';
export type Workspace={notes:Note[];folders:FolderData[];settings?:Partial<AccountSettings>};
export type Digests={notes:Record<string,string>;folders:Record<string,string>;settings?:Record<string,string>};
export const emptyDigests=():Digests=>({notes:{},folders:{}});
function canonical(v:unknown):string{
  if(v===null||typeof v!=='object')return JSON.stringify(v)??'null';
  if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';
  return '{'+Object.keys(v as object).sort().filter(k=>(v as Record<string,unknown>)[k]!==undefined).map(k=>JSON.stringify(k)+':'+canonical((v as Record<string,unknown>)[k])).join(',')+'}';
}
export function sig(item:unknown):string{
  const s=canonical(item);let a=2166136261,b=0x9e3779b9;
  for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822519)}
  return (a>>>0).toString(36)+'-'+(b>>>0).toString(36)+'-'+s.length;
}
export function digests(w:Workspace):Digests{return {notes:Object.fromEntries(w.notes.map(n=>[n.id,sig(n)])),folders:Object.fromEntries(w.folders.map(f=>[f.id,sig(f)])),settings:Object.fromEntries(Object.entries(w.settings||{}).map(([k,v])=>[k,sig(v)]))}}
export function same(a:Digests,b:Digests){return (['notes','folders','settings'] as const).every(k=>{const x=a[k]||{},y=b[k]||{};return Object.keys(x).length===Object.keys(y).length&&Object.keys(x).every(id=>x[id]===y[id])})}
function normalize(w:Workspace):Workspace{
  const ids=new Set(w.folders.map(f=>f.id));
  const byId=new Map(w.folders.map(f=>[f.id,f]));
  const folders=w.folders.map(f=>{
    const seen=new Set([f.id]);let current=f.parent||'';
    while(current){if(seen.has(current)||!ids.has(current))return {...f,parent:''};seen.add(current);current=byId.get(current)?.parent||''}
    return f;
  });
  return {...w,folders,notes:w.notes.map(n=>n.folder&&!ids.has(n.folder)?{...n,folder:''}:n)};
}
export function mergeSettings(local:Partial<AccountSettings>,remote:Partial<AccountSettings>,base:Record<string,string>,sig:(v:unknown)=>string):Partial<AccountSettings>{
 const result:Record<string,unknown>={};
 for(const key of new Set([...Object.keys(local),...Object.keys(remote)])){
  const l=local[key as keyof AccountSettings],r=remote[key as keyof AccountSettings],old=base[key];
  if(r===undefined){if(l!==undefined)result[key]=l;continue}
  if(l===undefined){result[key]=r;continue}
  result[key]=sig(r)===old&&sig(l)!==old?l:r;
 }
 return result;
}

export function mergeWorkspaces(local:Workspace,remote:Workspace,base:Digests):{workspace:Workspace;conflicts:number}{
  let conflicts=0;
  function merge<T extends {id:string}>(kind:'notes'|'folders',l:T[],r:T[]):T[]{
    const lm=new Map(l.map(x=>[x.id,x])),rm=new Map(r.map(x=>[x.id,x])),out=new Map<string,T>();
    const ids=new Set([...lm.keys(),...rm.keys()]);
    for(const id of ids){
      const localItem=lm.get(id),remoteItem=rm.get(id),lhash=localItem?sig(localItem):undefined,rhash=remoteItem?sig(remoteItem):undefined,old=Object.hasOwn(base[kind],id)?base[kind][id]:undefined;
      if(lhash===rhash){if(localItem)out.set(id,localItem);continue}
      if(lhash===old){if(remoteItem)out.set(id,remoteItem);continue}
      if(rhash===old){if(localItem)out.set(id,localItem);continue}
      // Both sides changed. Keep both note contents rather than overwrite.
      if(kind==='notes'){
        if(remoteItem)out.set(id,remoteItem);
        if(localItem){const n=localItem as unknown as Note;const conflictId='conflict-'+sig(id+'|'+lhash);const backup={...n,id:conflictId,title:(n.title||'Tanpa judul')+' (salinan konflik)',pinned:false} as unknown as T;if(!lm.has(conflictId)&&!rm.has(conflictId))out.set(conflictId,backup)}
        conflicts++;
      }else{
        // A simultaneous folder rename/move keeps the remote folder when present.
        // Notes are never discarded if the folder was removed.
        const item=remoteItem||localItem;if(item)out.set(id,item);conflicts++;
      }
    }
    return [...out.values()];
  }
  return {workspace:normalize({notes:merge('notes',local.notes,remote.notes),folders:merge('folders',local.folders,remote.folders),...(local.settings||remote.settings?{settings:mergeSettings(local.settings||{},remote.settings||{},base.settings||{},sig)}:{})}),conflicts};
}

// On the first cloud-only login, keep uncommitted legacy changes and honor cloud
// deletions when the old client has a matching sync base. Remote profile fields
// win over stale device preferences, including an explicitly removed photo.
export function migrateWorkspace(old:Workspace|null,remote:Workspace|null,base:Digests,defaults:AccountSettings,prefs:Partial<AccountSettings>){
 const cloud=remote||{notes:[],folders:[]};
 const result=old?(remote?mergeWorkspaces(old,cloud,base):{workspace:old,conflicts:0}):{workspace:cloud,conflicts:0};
 return {...result,workspace:{...result.workspace,settings:{...defaults,...prefs,...cloud.settings}}};
}
