import {generateOTP,otpDigest,sendOTP} from './email.mjs';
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
async function readBody(req){
 if(!req.headers.get('content-type')?.startsWith('application/json'))return null;
 const reader=req.body?.getReader();if(!reader)return null;
 const decoder=new TextDecoder();let body='',size=0;
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>4096){await reader.cancel();return null}body+=decoder.decode(value,{stream:true})}
 let data;try{data=JSON.parse(body+decoder.decode())}catch{return null}
 return data;
}
function credentials(data){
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
const validEmail=email=>typeof email==='string'&&email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const uuid=id=>typeof id==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id);
const mailReady=env=>Boolean(env.RESEND_API_KEY&&env.RESEND_FROM);
async function issueChallenge(sql,env,email,purpose,passwordHash,mail){
 const id=crypto.randomUUID(),code=generateOTP(),hash=await otpDigest(env.RESEND_API_KEY,id,email,purpose,code);
 const rows=await sql`INSERT INTO biru_email_challenges(id,email,purpose,code_hash,password_hash,expires_at) VALUES (${id},${email},${purpose},${hash},${passwordHash},now()+interval '10 minutes')
 ON CONFLICT(email,purpose) DO UPDATE SET id=excluded.id,code_hash=excluded.code_hash,password_hash=excluded.password_hash,expires_at=excluded.expires_at,attempts=0,created_at=now()
 WHERE biru_email_challenges.created_at<now()-interval '60 seconds' RETURNING id`;
 if(!rows[0])return json({error:'Tunggu 60 detik sebelum meminta kode baru.'},429);
 try{await mail(env,email,code,purpose,id)}catch(e){await sql`DELETE FROM biru_email_challenges WHERE id=${id}`;throw e}
 return json({challenge:id,purpose,resendAfter:60},202);
}
async function newSession(req,sql,row){
 const t=random(),old=tokenFrom(req);
 if(validToken(old))await sql`DELETE FROM biru_sessions WHERE token_hash=${await digest(old)}`;
 await sql`INSERT INTO biru_sessions (token_hash,user_id,expires_at) VALUES (${await digest(t)},${row.id},now()+interval '30 days')`;
 return json({user:account(row)},200,{'set-cookie':sessionCookie(t)});
}
export async function authApi(req,env,factory=neon,mail=sendOTP){
 const path=new URL(req.url).pathname,action=path.split('/').pop();
 if(!env.DATABASE_URL)return json({error:'Database belum terhubung.'},503);
 try{
  if(path==='/api/auth/session'&&req.method==='GET'){
   const user=await sessionUser(req,env,factory);return user?json({user}):json({error:'Silakan masuk.'},401);
  }
  if(!['login','register','logout','forgot','verify','reset'].includes(action)||path!=='/api/auth/'+action)return json({error:'Tidak ditemukan.'},404);
  if(req.method!=='POST')return json({error:'Method not allowed'},405);
  if(!sameOrigin(req))return json({error:'Permintaan tidak diizinkan.'},403);
  const sql=factory(env.DATABASE_URL);
  if(action==='logout'){
   const t=tokenFrom(req);if(validToken(t))await sql`DELETE FROM biru_sessions WHERE token_hash=${await digest(t)}`;
   return json({ok:true},200,{'set-cookie':sessionCookie('',0)});
  }
  const data=await readBody(req),email=typeof data?.email==='string'?data.email.trim().toLowerCase():'';
  if(!validEmail(email))return json({error:'Gunakan email yang valid.'},400);
  const ip=req.headers.get('cf-connecting-ip')||'unknown',emailKey=await digest(email),ipKey=await digest(ip);
  if(!await allowAttempt(sql,'ip:'+ipKey,50)||!await allowAttempt(sql,'email:'+emailKey,10))return json({error:'Terlalu banyak percobaan. Coba lagi dalam 15 menit.'},429);
  if(action==='verify'||action==='reset'){
   if(!mailReady(env))return json({error:'Layanan email belum tersedia.'},503);
   const purpose=action==='reset'?'reset':data.purpose;
   if(!uuid(data.challenge)||!['register','verify','reset'].includes(purpose)||action==='verify'&&purpose==='reset'||typeof data.code!=='string'||!/^\d{6}$/.test(data.code))return json({error:'Kode tidak valid.'},400);
   if(action==='reset'&&!credentials(data))return json({error:'Kata sandi harus 12–128 karakter.'},400);
   const hash=await otpDigest(env.RESEND_API_KEY,data.challenge,email,purpose,data.code);
   // Count each attempt atomically; successful code is consumed in the same statement.
   const rows=await sql`UPDATE biru_email_challenges SET attempts=attempts+1 WHERE id=${data.challenge} AND email=${email} AND purpose=${purpose} AND expires_at>now() AND attempts<5 RETURNING code_hash=${hash} AS valid,password_hash`;
   if(!rows[0]?.valid)return json({error:'Kode salah, kedaluwarsa, atau sudah dipakai.'},400);
   const consumed=await sql`DELETE FROM biru_email_challenges WHERE id=${data.challenge} AND email=${email} AND purpose=${purpose} AND code_hash=${hash} AND expires_at>now() RETURNING password_hash`;
   if(!consumed[0])return json({error:'Kode sudah digunakan.'},400);
   let row;
   if(purpose==='register'){
    const r=await sql`INSERT INTO biru_users(id,email,password_hash,email_verified_at) VALUES(${crypto.randomUUID()},${email},${consumed[0].password_hash},now()) ON CONFLICT(email) DO NOTHING RETURNING id,email`;
    row=r[0];if(!row)return json({error:'Akun sudah ada. Silakan masuk.'},409);
   }else if(purpose==='verify'){
    const r=await sql`UPDATE biru_users SET email_verified_at=now() WHERE email=${email} AND password_hash=${consumed[0].password_hash} RETURNING id,email`;
    row=r[0];if(!row)return json({error:'Akun telah berubah. Silakan masuk lagi.'},400);
   }else{
    const input=await passwordInput(data.password);
    const r=await sql`WITH changed AS (UPDATE biru_users SET password_hash=crypt(${input},gen_salt('bf',12)) WHERE email=${email} AND email_verified_at IS NOT NULL RETURNING id), revoked AS (DELETE FROM biru_sessions WHERE user_id IN (SELECT id FROM changed)) SELECT id FROM changed`;
    if(!r[0])return json({error:'Kode tidak valid.'},400);
    return json({ok:true},200,{'set-cookie':sessionCookie('',0)});
   }
   return newSession(req,sql,row);
  }
  if(action==='forgot'){
   if(!mailReady(env))return json({error:'Layanan email belum tersedia.'},503);
   if(!await allowAttempt(sql,'mail:'+emailKey,3)||!await allowAttempt(sql,'mail-ip:'+ipKey,12))return json({error:'Terlalu banyak permintaan kode. Coba lagi nanti.'},429);
   const rows=await sql`SELECT id FROM biru_users WHERE email=${email} AND email_verified_at IS NOT NULL`;
   // The outward acknowledgement is indistinguishable for nonexistent/unverified accounts.
   if(!rows[0])return json({challenge:crypto.randomUUID(),purpose:'reset',resendAfter:60},202);
   return issueChallenge(sql,env,email,'reset',null,mail);
  }
  const c=credentials(data);if(!c)return json({error:'Gunakan email valid dan kata sandi 12–128 karakter.'},400);
  if(action==='register'){
   if(!mailReady(env))return json({error:'Layanan email belum tersedia.'},503);
   if(!await allowAttempt(sql,'mail:'+emailKey,3)||!await allowAttempt(sql,'mail-ip:'+ipKey,12))return json({error:'Terlalu banyak permintaan kode. Coba lagi nanti.'},429);
   const existing=await sql`SELECT id FROM biru_users WHERE email=${email}`;
   if(existing[0])return json({error:'Akun sudah ada. Silakan masuk.'},409);
   const input=await passwordInput(c.password),hashed=await sql`SELECT crypt(${input},gen_salt('bf',12)) AS password_hash`;
   return issueChallenge(sql,env,email,'register',hashed[0].password_hash,mail);
  }
  const input=await passwordInput(c.password);
  const rows=await sql`SELECT id,email,password_hash,email_verified_at,password_hash=crypt(${input},password_hash) AS valid FROM biru_users WHERE email=${email}`;
  const row=rows[0];if(!row)await sql`SELECT crypt(${input},gen_salt('bf',12))`;
  if(!row?.valid)return json({error:'Email atau kata sandi salah.'},401);
  // Existing sessions remain valid. Legacy accounts verify ownership on their next password login.
  if(!row.email_verified_at){
   if(!mailReady(env))return json({error:'Layanan email belum tersedia.'},503);
   if(!await allowAttempt(sql,'mail:'+emailKey,3)||!await allowAttempt(sql,'mail-ip:'+ipKey,12))return json({error:'Terlalu banyak permintaan kode. Coba lagi nanti.'},429);
   return issueChallenge(sql,env,email,'verify',row.password_hash,mail);
  }
  return newSession(req,sql,row);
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
