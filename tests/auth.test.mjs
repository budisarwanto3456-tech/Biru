import test from 'node:test';
import assert from 'node:assert/strict';
import {authApi,sessionUser,authenticatedSync} from '../worker/auth.mjs';
import {syncApi} from '../worker/api.mjs';
const env={DATABASE_URL:'mock',RESEND_API_KEY:'test-hmac-secret',RESEND_FROM:'biru@example.invalid'};
const challenges=new Map(),sent=new Map();
const mail=async (_env,email,code,purpose,id)=>{sent.set(id,{email,code,purpose})};
const base='https://biru.example';
const users=new Map(),sessions=new Map(),limits=new Map(),workspaces=new Map();
const factory=()=>async (parts,...args)=>{
 const sql=parts.join('?').trim();
 if(sql.startsWith('INSERT INTO biru_auth_limits')){const n=(limits.get(args[0])||0)+1;limits.set(args[0],n);return [{attempts:n}]}
 if(sql.startsWith('SELECT id FROM biru_users')){const row=users.get(args[0]);return row&&(!sql.includes('email_verified_at')||row.email_verified_at)?[{id:row.id}]:[]}
 if(sql.startsWith('INSERT INTO biru_email_challenges')){const [id,email,purpose,code_hash,password_hash]=args;if([...challenges.values()].some(c=>c.email===email&&c.purpose===purpose))return [];challenges.set(id,{id,email,purpose,code_hash,password_hash,attempts:0});return [{id}]}
 if(sql.startsWith('UPDATE biru_email_challenges')){const [id,email,purpose,hash]=args;const c=challenges.get(id);if(!c||c.email!==email||c.purpose!==purpose||c.attempts>=5)return [];c.attempts++;return [{valid:c.code_hash===hash,password_hash:c.password_hash}]}
 if(sql.startsWith('DELETE FROM biru_email_challenges')){const c=challenges.get(args[0]);if(!c)return [];if(args.length>1&&(c.email!==args[1]||c.purpose!==args[2]||c.code_hash!==args[3]))return [];challenges.delete(args[0]);return [{password_hash:c.password_hash}]}
 if(sql.startsWith('WITH changed AS')){const row=users.get(args[1]);if(!row?.email_verified_at)return [];row.password_hash=args[0];for(const [k,v] of sessions)if(v===row.id)sessions.delete(k);return [{id:row.id}]}
 if(sql.startsWith('UPDATE biru_users SET email_verified_at')){const row=users.get(args[0]);if(!row||row.password_hash!==args[1])return [];row.email_verified_at=true;return [row]}
 if(sql.startsWith('INSERT INTO biru_users')){let [id,email,password_hash]=args;if(users.has(email))return [];const row={id,email,password_hash,email_verified_at:true};users.set(email,row);return [row]}
 if(sql.startsWith('SELECT id,email,password_hash,email_verified_at,')){const row=users.get(args[1]);return row?[{...row,valid:row.password_hash===args[0]}]:[]}
 if(sql.startsWith('SELECT crypt'))return [{password_hash:args[0]}];
 if(sql.startsWith('INSERT INTO biru_sessions')){sessions.set(args[0],args[1]);return []}
 if(sql.startsWith('DELETE FROM biru_sessions')){sessions.delete(args[0]);return []}
 if(sql.startsWith('SELECT u.id,u.email')){const id=sessions.get(args[0]);return [...users.values()].filter(u=>u.id===id)}
 if(sql.startsWith('INSERT INTO biru_workspaces')){const [owner,payload]=args;if(workspaces.has(owner))return [];workspaces.set(owner,JSON.parse(payload));return [{version:1,updated_at:'2026-12-31'}]}
 if(sql.startsWith('SELECT version,')){const ws=workspaces.get(args[1]);return ws?[{version:1,payload:ws,updated_at:'2026-12-31'}]:[]}
 throw Error('unhandled query: '+sql);
};
const req=(path,body,cookie,origin=base,extra={})=>new Request(base+path,{method:body?'POST':'GET',headers:{origin,'content-type':'application/json',...(cookie?{cookie}:{}),...extra},body:body?JSON.stringify(body):undefined});
const auth=(path,body,cookie,origin)=>authApi(req('/api/auth/'+path,body,cookie,origin),env,factory,mail);
const password='a strong dummy password';
async function register(email,password){const pending=await auth('register',{email,password});assert.equal(pending.status,202);assert.equal(pending.headers.get('set-cookie'),null);const {challenge,purpose}=await pending.json();assert.equal(users.has(email.toLowerCase()),false);const code=sent.get(challenge).code;const result=await auth('verify',{email,challenge,purpose,code});assert.equal(result.status,200);return result}
const getCookie=r=>r.headers.get('set-cookie').split(';')[0];
test('register, login, persistence, logout, cross-account isolation, forged headers and stale tabs',async()=>{
 const ra=await register('ALICE@example.com',password);
 assert.equal(ra.status,200);assert.match(ra.headers.get('set-cookie'),/HttpOnly; Secure; SameSite=Strict; Max-Age=2592000/);
 const a=(await ra.json()).user,ca=getCookie(ra);assert.equal(a.email,'alice@example.com');
 assert.equal((await auth('register',{email:a.email,password})).status,409);
 assert.equal((await auth('login',{email:a.email,password:'another incorrect password'})).status,401);
 assert.equal((await auth('session',undefined,ca)).status,200);
 assert.equal((await auth('logout',{},ca,'https://evil.test')).status,403);
 const rb=await register('bob@example.com',password), b=(await rb.json()).user,cb=getCookie(rb);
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

test('OTP rejects wrong codes and replay; password recovery revokes sessions',async()=>{
 const email='reset@example.com',first=await register(email,password),old=getCookie(first);
 const pending=await auth('forgot',{email}),{challenge,purpose}=await pending.json();
 assert.equal(pending.status,202);assert.equal(purpose,'reset');
 const code=sent.get(challenge).code,wrong=code==='000000'?'000001':'000000';
 assert.equal((await auth('reset',{email,challenge,code:wrong,password:'new strong password'})).status,400);
 assert.equal((await auth('reset',{email,challenge,code,password:'new strong password'})).status,200);
 assert.equal((await auth('session',undefined,old)).status,401);
 assert.equal((await auth('reset',{email,challenge,code,password:'new strong password'})).status,400);
 assert.equal((await auth('login',{email,password})).status,401);
 assert.equal((await auth('login',{email,password:'new strong password'})).status,200);
});
