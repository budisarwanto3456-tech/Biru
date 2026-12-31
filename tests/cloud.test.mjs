import test from 'node:test';
import assert from 'node:assert/strict';
import {syncApi as rawSyncApi,validWorkspace} from '../worker/api.mjs';
import {digests,mergeWorkspaces,same} from '../app/cloud-model.ts';
const n={id:'note1',title:'Old',body:'<p>Old</p>',folder:'',tags:[],pinned:false,updated:1,tasks:[]};
const base={notes:[n],folders:[]};
const edit=(title)=>({notes:[{...n,title,updated:2}],folders:[]});
const makeRequest=(body,id,origin='https://example.test')=>new Request('https://example.test/api/sync',{method:'POST',headers:{'content-type':'application/json',origin,...(id?{'oai-authenticated-user-id':id,'oai-authenticated-user-email':id+'@example.test'}:{})},body:JSON.stringify(body)});
const fakeDatabase=()=>{
 const rows=new Map();
 return ()=>async (strings,...values)=>{
  const sql=strings.join('?');
  if(sql.startsWith('SELECT')){const [known,id]=values;const x=rows.get(id);return x?[{version:x.version,payload:x.version===known?null:x.payload,updated_at:'2026-12-31T00:00:00Z'}]:[]}
  if(sql.startsWith('INSERT')){const [id,payload]=values;if(rows.has(id))return [];rows.set(id,{version:1,payload:JSON.parse(payload)});return [{version:1,updated_at:'2026-12-31T00:00:00Z'}]}
  if(sql.startsWith('UPDATE')){const [payload,id,v]=values;const x=rows.get(id);if(!x||x.version!==v)return [];rows.set(id,{version:v+1,payload:JSON.parse(payload)});return [{version:v+1,updated_at:'2026-12-31T00:00:00Z'}]}
  throw new Error('unexpected query');
 };
};
const env={DATABASE_URL:'mock'};
// Fixture injects a verified identity directly, never via HTTP headers.
const syncApi=(req,env,db)=>{const id=req.headers.get('oai-authenticated-user-id');return rawSyncApi(req,env,db,id?{id,email:id+'@example.test',name:id}:null)};
test('raw identity headers are not authentication',async()=>{assert.equal((await rawSyncApi(makeRequest({action:'read'},'alice'),env,fakeDatabase())).status,401)});
test('deny missing identity and cross-origin mutation',async()=>{const db=fakeDatabase();assert.equal((await syncApi(makeRequest({action:'read'}),env,db)).status,401);assert.equal((await syncApi(makeRequest({action:'write',expectedVersion:0,workspace:base},'alice','https://untrusted.test'),env,db)).status,403)});
test('cloud data isolated by authenticated user, stale version rejected',async()=>{const db=fakeDatabase();const write=await syncApi(makeRequest({action:'write',expectedVersion:0,workspace:base},'alice'),env,db);assert.equal(write.status,200);assert.equal((await write.json()).version,1);const other=await syncApi(makeRequest({action:'read',knownVersion:0},'bob'),env,db);assert.equal((await other.json()).version,0);const read=await syncApi(makeRequest({action:'read',knownVersion:0},'alice'),env,db);assert.deepEqual((await read.json()).workspace,base);assert.equal((await syncApi(makeRequest({action:'write',expectedVersion:0,workspace:edit('stale')},'alice'),env,db)).status,409);const update=await syncApi(makeRequest({action:'write',expectedVersion:1,workspace:edit('updated')},'alice'),env,db);assert.equal((await update.json()).version,2);const unchanged=await syncApi(makeRequest({action:'read',knownVersion:2},'alice'),env,db);assert.equal((await unchanged.json()).workspace,null)});
test('malformed records rejected',async()=>{assert.ok(validWorkspace(base));assert.equal(validWorkspace({notes:[n,n],folders:[]}),false);assert.equal((await syncApi(makeRequest({action:'write',expectedVersion:0,workspace:{notes:[{id:'bad'}],folders:[]}},'alice'),env,fakeDatabase())).status,400)});
test('merge keeps neither unchanged local nor old deleted data',()=>{const b=digests(base);const result=mergeWorkspaces(base,{notes:[],folders:[]},b);assert.equal(result.workspace.notes.length,0);assert.equal(result.conflicts,0)});
test('merge keeps remote and local when both edit same note',()=>{const result=mergeWorkspaces(edit('Local'),edit('Remote'),digests(base));assert.equal(result.conflicts,1);assert.equal(result.workspace.notes.length,2);assert.ok(result.workspace.notes.some(n=>n.title==='Remote'));assert.ok(result.workspace.notes.some(n=>n.title==='Local (salinan konflik)'))});
test('local-only edits and cloud-only edits merge across notes',()=>{const n2={...n,id:'note2',title:'Other'};const b={notes:[n,n2],folders:[]};const local={notes:[{...n,title:'Local'},n2],folders:[]};const remote={notes:[n,{...n2,title:'Remote'}],folders:[]};const merged=mergeWorkspaces(local,remote,digests(b));assert.equal(merged.conflicts,0);assert.deepEqual(merged.workspace.notes.map(n=>n.title),['Local','Remote']);assert.ok(same(digests(merged.workspace),digests({notes:[...merged.workspace.notes].reverse(),folders:[]})))});
