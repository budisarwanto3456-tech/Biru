import test from 'node:test';
import assert from 'node:assert/strict';
import {authApi,sessionUser,authenticatedSync} from '../worker/auth.mjs';
import {syncApi} from '../worker/api.mjs';
const env={DATABASE_URL:'mock'};
const base='https://biru.example';
const users=new Map(),sessions=new Map(),limits=new Map(),workspaces=new Map();
const factory=()=>async (parts,...args)=>{
 const sql=parts.join('?').trim();
 if(sql.startsWith('INSERT INTO biru_auth_limits')){const n=(limits.get(args[0])||0)+1;limits.set(args[0],n);return [{attempts:n}]}
 if(sql.startsWith('INSERT INTO biru_users')){let [id,email,password_hash]=args;if(users.has(email))return [];const row={id,email,password_hash};users.set(email,row);return [row]}
 if(sql.startsWith('SELECT id,email,password_hash=')){const row=users.get(args[1]);return row?[{...row,valid:row.password_hash===args[0]}]:[]}
 if(sql.startsWith('SELECT crypt'))return [];
 if(sql.startsWith('INSERT INTO biru_sessions')){sessions.set(args[0],args[1]);return []}
 if(sql.startsWith('DELETE FROM biru_sessions')){sessions.delete(args[0]);return []}
 if(sql.startsWith('SELECT u.id,u.email')){const id=sessions.get(args[0]);return [...users.values()].filter(u=>u.id===id)}
 if(sql.startsWith('INSERT INTO biru_workspaces')){const [owner,payload]=args;if(workspaces.has(owner))return [];workspaces.set(owner,JSON.parse(payload));return [{version:1,updated_at:'2026-12-31'}]}
 if(sql.startsWith('SELECT version,')){const ws=workspaces.get(args[1]);return ws?[{version:1,payload:ws,updated_at:'2026-12-31'}]:[]}
 throw Error('unhandled query: '+sql);
};
const req=(path,body,cookie,origin=base,extra={})=>new Request(base+path,{method:body?'POST':'GET',headers:{origin,'content-type':'application/json',...(cookie?{cookie}:{}),...extra},body:body?JSON.stringify(body):undefined});
const auth=(path,body,cookie,origin)=>authApi(req('/api/auth/'+path,body,cookie,origin),env,factory);
const password='a strong dummy password';
const getCookie=r=>r.headers.get('set-cookie').split(';')[0];
test('register, login, persistence, logout, cross-account isolation, forged headers and stale tabs',async()=>{
 const ra=await auth('register',{email:'ALICE@example.com',password});
 assert.equal(ra.status,200);assert.match(ra.headers.get('set-cookie'),/HttpOnly; Secure; SameSite=Strict; Max-Age=2592000/);
 const a=(await ra.json()).user,ca=getCookie(ra);assert.equal(a.email,'alice@example.com');
 assert.equal((await auth('register',{email:a.email,password})).status,409);
 assert.equal((await auth('login',{email:a.email,password:'another incorrect password'})).status,401);
 assert.equal((await auth('session',undefined,ca)).status,200);
 assert.equal((await auth('logout',{},ca,'https://evil.test')).status,403);
 const rb=await auth('register',{email:'bob@example.com',password}), b=(await rb.json()).user,cb=getCookie(rb);
 assert.notEqual(a.id,b.id);
 const note={id:'n1',title:'Alice only',body:'',folder:'',tags:[],pinned:false,updated:1,tasks:[]};
 const ws={notes:[note],folders:[]};
 const call=(body,cookie,id)=>authenticatedSync(req('/api/sync',body,cookie,base,{'x-biru-account':id,'oai-authenticated-user-id':a.id}),env,syncApi,factory);
 assert.equal((await call({action:'read'},undefined,a.id)).status,401);
 assert.equal((await call({action:'write',workspace:ws,expectedVersion:0},cb,a.id)).status,403);
 assert.equal((await call({action:'write',workspace:ws,expectedVersion:0},ca,a.id)).status,200);
 assert.equal((await (await call({action:'read'},cb,b.id)).json()).workspace,null);
 assert.deepEqual((await (await call({action:'read'},ca,a.id)).json()).workspace,ws);
 const login=await auth('login',{email:a.email,password},ca);assert.equal(login.status,200);
 assert.equal(await sessionUser(req('/api/auth/session',undefined,ca),env,factory),null);
 const fresh=getCookie(login);
 assert.equal((await auth('logout',{},fresh)).status,200);
 assert.equal((await auth('session',undefined,fresh)).status,401);
});
test('auth rate limits and rejects cross-origin registration',async()=>{
 assert.equal((await auth('register',{email:'evil@example.com',password},undefined,'https://evil.test')).status,403);
 const key='limit@example.com';
 for(let i=0;i<10;i++)assert.equal((await auth('login',{email:key,password})).status,401);
 assert.equal((await auth('login',{email:key,password})).status,429);
});
