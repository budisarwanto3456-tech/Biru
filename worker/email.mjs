// Only called server-side. Never return codes or provider secrets to the browser.
export function generateOTP(){
 const n=new Uint32Array(1);do{crypto.getRandomValues(n)}while(n[0]>=4294000000);
 return String(n[0]%1000000).padStart(6,'0');
}
export async function otpDigest(secret,id,email,purpose,code){
 const enc=new TextEncoder();
 const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const hash=await crypto.subtle.sign('HMAC',key,enc.encode(JSON.stringify(['biru-otp-v1',id,email,purpose,code])));
 return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
}
export async function sendOTP(env,email,code,purpose,id){
 const title=purpose==='reset'?'Atur ulang kata sandi Biru':'Verifikasi email Biru';
 const msg=purpose==='reset'?'Gunakan kode ini untuk mengatur ulang kata sandi akun Biru.':'Gunakan kode ini untuk memverifikasi alamat email akun Biru.';
 const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{authorization:'Bearer '+env.RESEND_API_KEY,'content-type':'application/json','idempotency-key':'biru-'+id},body:JSON.stringify({from:env.RESEND_FROM,to:[email],subject:title,text:msg+'\n\nKode: '+code+'\n\nBerlaku 10 menit. Jangan bagikan kode ini. Jika tidak meminta, abaikan email ini.',html:'<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto;padding:24px;color:#163452"><h1 style="color:#1464bc">biru.</h1><h2>'+title+'</h2><p>'+msg+'</p><div style="font-size:32px;font-weight:bold;letter-spacing:8px;background:#edf6ff;border-radius:16px;padding:24px;text-align:center">'+code+'</div><p>Kode berlaku 10 menit. Jangan bagikan kepada siapa pun. Jika tidak meminta, abaikan email ini.</p></div>'}),signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw Error('Email provider unavailable');
}
