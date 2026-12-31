import {neon} from '@neondatabase/serverless';
const cookie='__Host-biru_session', lifetime=30*24*60*60, encoder=new TextEncoder();
const hex=bytes=>Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const digest=async text=>hex(await crypto.subtle.digest('SHA-256',encoder.encode(text)));
export const json=(body,status=200,headers={})=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff',...headers}});
const sessionCookie=(token,age=lifetime)=>cookie+'='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+age;
const tokenFrom=req=>req.headers.get('cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)||'';
const validToken=t=>/^[a-f0-9]{64}$/.test(t);
// Prehash to a fixed 64 ASCII characters before bcrypt (72-byte input limit).
// Expensive password hashing runs in Postgres to avoid Workers CPU/PBKDF2 caps.
const passwordInput=password=>digest('biru-notes-password-v1:'+password);
const account=row=>({id:'biru:'+row.id,email:row.email,name:row.email});
export async function sessionUser(req,env,factory=neon){
 const t=tokenFrom(req);if(!validToken(t))return null;
 const sql=factory(env.DATABASE_URL);
 const rows=await sql`SELECT u.id,u.email FROM biru_sessions s JOIN biru_users u ON u.id=s.user_id WHERE s.token_hash=${await digest(t)} AND s.expires_at>now()`;
 return rows[0]?account(rows[0]):null;
}
function sameOrigin(req){return req.headers.get('origin')===new URL(req.url).origin&&req.headers.get('sec-fetch-site')!=='cross-site'}
async function credentials(req){
 if(!req.headers.get('content-type')?.startsWith('application/json'))return null;
 const reader=req.body?.getReader();if(!reader)return null;
 const decoder=new TextDecoder();let body='',size=0;
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>4096){await reader.cancel();return null}body+=decoder.decode(value,{stream:true})}
 let data;try{data=JSON.parse(body+decoder.decode())}catch{return null}
 const email=typeof data?.email==='string'?data.email.trim().toLowerCase():'',password=data?.password;
 if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||typeof password!=='string'||password.length<12||password.length>128)return null;
 return {email,password};
}
async function allowAttempt(sql,key,limit){
 const rows=await sql`INSERT INTO biru_auth_limits (key,window_start,attempts) VALUES (${key},now(),1)
 ON CONFLICT (key) DO UPDATE SET window_start=CASE WHEN biru_auth_limits.window_start<now()-interval '15 minutes' THEN now() ELSE biru_auth_limits.window_start END,
 attempts=CASE WHEN biru_auth_limits.window_start<now()-interval '15 minutes' THEN 1 ELSE least(biru_auth_limits.attempts+1,1000000) END RETURNING attempts`;
 return Number(rows[0]?.attempts)<=limit;
}
export async function authApi(req,env,factory=neon){
 const path=new URL(req.url).pathname;
 if(!env.DATABASE_URL)return json({error:'Database belum terhubung.'},503);
 try{
  if(path==='/api/auth/session'&&req.method==='GET'){
   const user=await sessionUser(req,env,factory);return user?json({user}):json({error:'Silakan masuk.'},401);
  }
  if(!['/api/auth/login','/api/auth/register','/api/auth/logout'].includes(path))return json({error:'Tidak ditemukan.'},404);
  if(req.method!=='POST')return json({error:'Method not allowed'},405);
  if(!sameOrigin(req))return json({error:'Permintaan tidak diizinkan.'},403);
  const sql=factory(env.DATABASE_URL);
  if(path==='/api/auth/logout'){
   const t=tokenFrom(req);if(validToken(t))await sql`DELETE FROM biru_sessions WHERE token_hash=${await digest(t)}`;
   return json({ok:true},200,{'set-cookie':sessionCookie('',0)});
  }
  const c=await credentials(req);if(!c)return json({error:'Gunakan email valid dan kata sandi 12–128 karakter.'},400);
  const ip=req.headers.get('cf-connecting-ip')||'unknown';
  if(!await allowAttempt(sql,'ip:'+await digest(ip),50)||!await allowAttempt(sql,'email:'+await digest(c.email),10))return json({error:'Terlalu banyak percobaan. Coba lagi dalam 15 menit.'},429);
  let row;
  if(path.endsWith('/register')){
   const input=await passwordInput(c.password);
   const rows=await sql`INSERT INTO biru_users (id,email,password_hash) VALUES (${crypto.randomUUID()},${c.email},crypt(${input},gen_salt('bf',12))) ON CONFLICT (email) DO NOTHING RETURNING id,email`;
   row=rows[0];if(!row)return json({error:'Pendaftaran gagal. Coba masuk dengan akun yang sudah ada.'},409);
  }else{
   const input=await passwordInput(c.password);
   const rows=await sql`SELECT id,email,password_hash=crypt(${input},password_hash) AS valid FROM biru_users WHERE email=${c.email}`;
   row=rows[0];if(!row)await sql`SELECT crypt(${input},gen_salt('bf',12))`;
   if(!row?.valid)return json({error:'Email atau kata sandi salah.'},401);
  }
  const t=random(),old=tokenFrom(req);
  if(validToken(old))await sql`DELETE FROM biru_sessions WHERE token_hash=${await digest(old)}`;
  await sql`INSERT INTO biru_sessions (token_hash,user_id,expires_at) VALUES (${await digest(t)},${row.id},now()+interval '30 days')`;
  return json({user:account(row)},200,{'set-cookie':sessionCookie(t)});
 }catch(e){console.error('Biru auth unavailable',e?.code||e?.name);return json({error:'Layanan akun sedang tidak tersedia. Coba lagi.'},503)}
}
export async function authenticatedSync(req,env,sync,factory=neon){
 if(!env.DATABASE_URL)return json({error:'Database belum terhubung.'},503);
 try{
  const user=await sessionUser(req,env,factory);
  if(!user)return json({error:'Silakan masuk kembali.'},401);
  // Prevent stale tabs from sending one account's notes under another account's cookie.
  if(req.headers.get('x-biru-account')!==user.id)return json({error:'Akun berubah. Buka ulang Biru.'},403);
  return sync(req,env,factory,user);
 }catch{return json({error:'Layanan sinkronisasi sedang tidak tersedia.'},503)}
}
