'use client';
import {useCallback,useEffect,useRef,useState,type FormEvent,type ReactNode} from 'react';
import {LoaderCircle,Mail,LockKeyhole,Eye,EyeOff,Check,ArrowRight,RefreshCw,AlertCircle} from './biru-icons';
import AuthMascot,{type MascotMood} from './auth-mascot';
import {emailCaretGaze} from './mascot-gaze';
import type {Account} from './use-cloud-sync';
async function request(path:string,body?:object){
 const r=await fetch('/api/auth/'+path,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:body?{'content-type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(20000)});
 let data;try{data=await r.json()}catch{throw Error('Layanan akun Biru belum tersedia.')}
 if(!r.ok)throw Object.assign(Error(data.error||'Terjadi kesalahan.'),{status:r.status});
 return data;
}
export default function AuthGate({children}:{children:(user:Account,logout:()=>Promise<void>)=>ReactNode}){
 const [user,setUser]=useState<Account|null>(null),[loading,setLoading]=useState(true),[register,setRegister]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState('');
 const [gaze,setGaze]=useState(0);
 const [focused,setFocused]=useState<'email'|'password'|null>(null),[showPassword,setShowPassword]=useState(false),[celebrating,setCelebrating]=useState(false);
 const [flow,setFlow]=useState<'credentials'|'forgot'|'otp'|'reset'>('credentials'),[challenge,setChallenge]=useState(''),[purpose,setPurpose]=useState<'register'|'verify'|'reset'>('register'),[code,setCode]=useState(''),[countdown,setCountdown]=useState(0),[notice,setNotice]=useState('');
 const submitting=useRef(false), celebrationTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const userRef=useRef<Account|null>(null),generation=useRef(0),channel=useRef<BroadcastChannel|null>(null);
 const update=useCallback((next:Account|null)=>{userRef.current=next;setUser(next);if(!next){setCelebrating(false);if(celebrationTimer.current)clearTimeout(celebrationTimer.current)}},[]);
 const verify=useCallback(async()=>{
  const id=++generation.current;
  try{const result=await request('session');if(id===generation.current){update(result.user);setError('')}}
  catch(e){if(id!==generation.current)return;const err=e as Error&{status?:number};if(err.status===401){update(null);setError('')}else if(!userRef.current)setError('Hubungkan internet untuk memeriksa sesi Biru. '+err.message)}
  finally{if(id===generation.current)setLoading(false)}
 },[update]);
 useEffect(()=>{
  void verify();if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
  const check=()=>{if(!document.hidden&&!submitting.current&&userRef.current)void verify()};
  const changed=()=>{update(null);setLoading(true);void verify()};
  if('BroadcastChannel' in window){channel.current=new BroadcastChannel('biru-account');channel.current.onmessage=changed}
  window.addEventListener('focus',check);window.addEventListener('online',check);document.addEventListener('visibilitychange',check);
  const interval=setInterval(check,60000);
  const invalid=()=>{update(null);setLoading(true);void verify()};window.addEventListener('biru-auth-invalid',invalid);
  return()=>{generation.current++;if(celebrationTimer.current)clearTimeout(celebrationTimer.current);clearInterval(interval);channel.current?.close();channel.current=null;window.removeEventListener('focus',check);window.removeEventListener('online',check);document.removeEventListener('visibilitychange',check);window.removeEventListener('biru-auth-invalid',invalid)}
 },[verify,update]);
 useEffect(()=>{if(countdown<=0)return;const t=setTimeout(()=>setCountdown(n=>Math.max(0,n-1)),1000);return()=>clearTimeout(t)},[countdown]);
 function resetFlow(){setFlow('credentials');setCode('');setChallenge('');setNotice('');setError('');setShowPassword(false);setPassword('');setFocused(null)}
 async function submit(e:FormEvent){
  e.preventDefault();if(submitting.current||loading)return;submitting.current=true;setBusy(true);setError('');setFocused(null);setShowPassword(false);generation.current++;
  try{
   const action=flow==='forgot'?'forgot':flow==='otp'?'verify':flow==='reset'?'reset':register?'register':'login';
   const data=await request(action,{email,password,challenge,purpose,code});generation.current++;
   if(data.challenge){setChallenge(data.challenge);setPurpose(data.purpose);setCode('');setCountdown(data.resendAfter||60);setFlow(data.purpose==='reset'?'reset':'otp');if(data.purpose==='reset')setPassword('');return}
   if(action==='reset'){resetFlow();setRegister(false);setNotice('Kata sandi berhasil diubah. Silakan masuk kembali.');return}
   setPassword('');setCode('');setChallenge('');setCelebrating(true);update(data.user);channel.current?.postMessage('changed');
   const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   celebrationTimer.current=setTimeout(()=>setCelebrating(false),reduce?250:1550);
  }catch(e){setError((e as Error).message)}finally{submitting.current=false;setBusy(false);setLoading(false)}
 }
 async function resend(){if(countdown>0||submitting.current)return;
  submitting.current=true;setBusy(true);setError('');setNotice('');
  try{const data=await request(purpose==='reset'?'forgot':purpose==='register'?'register':'login',{email,password});if(data.challenge){setChallenge(data.challenge);setCode('');setCountdown(data.resendAfter||60);setNotice('Kode baru telah diminta. Periksa emailmu.')}}catch(e){setError((e as Error).message)}finally{submitting.current=false;setBusy(false)}
 }
 async function logout(){generation.current++;await request('logout',{});generation.current++;update(null);setPassword('');setShowPassword(false);setFocused(null);setError('');setRegister(false);resetFlow();channel.current?.postMessage('changed')}
 function toggleMode(){setRegister(!register);resetFlow()}
 function finish(){if(celebrationTimer.current)clearTimeout(celebrationTimer.current);setCelebrating(false)}
 if(user&&!celebrating)return children(user,logout);
 const success=Boolean(user&&celebrating);
 const mood:MascotMood=success?'happy':busy||loading?'thinking':focused==='password'?(showPassword?'peek':'privacy'):focused==='email'?'email':error?'error':'idle';
 const validEmail=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
 const validPassword=password.length>=12&&password.length<=128;
 const canSubmit=flow==='forgot'?validEmail:flow==='otp'?code.length===6:flow==='reset'?code.length===6&&validPassword:validEmail&&validPassword;
 const heading=flow==='forgot'?'Lupa kata sandi?':flow==='otp'?'Periksa emailmu':flow==='reset'?'Atur ulang kata sandi':register?'Buat akun baru':'Selamat datang kembali';
 const sub=flow==='forgot'?'Masukkan email akun yang telah diverifikasi.':flow==='otp'?'Masukkan kode 6 digit yang dikirim ke '+email:flow==='reset'?'Jika akun telah diverifikasi, kode akan dikirim ke '+email+'.':register?'Mulai ruang catatan pribadimu.':'Masuk untuk melanjutkan catatanmu.';
 return <main className="biru-auth" data-mode={register?'register':'login'}>
  <div className="biru-auth-shell">
   <section className="biru-auth-stage" aria-label="Biru Notes">
    <i className="biru-auth-cloud a"/><i className="biru-auth-cloud b"/><i className="biru-auth-cloud c"/>
    <h1 className="biru-auth-brand"><img src="/brand/biru-wordmark.webp" alt="Biru Notes" width={150} height={65}/></h1>
    {success&&<div className="biru-auth-confetti" aria-hidden="true">{Array.from({length:22},(_,i)=><i key={i} style={{'--x':`${(i*47)%101}%`,'--c':['#fff','#ffce74','#1e64bf','#79e4d0','#f6a6bd'][i%5],'--d':`${i%7*45}ms`,'--drift':`${i%2?35:-35}px`} as React.CSSProperties}/>)}</div>}
    <AuthMascot mood={mood} gaze={gaze}/>
    <div className="biru-auth-stage-copy"><strong>Tempat ide-ide kecilmu.</strong><p>Catat, simpan, dan temukan kembali hal yang berarti.</p></div>
   </section>
   <section className="biru-auth-card" aria-label={success?'Berhasil masuk':register?'Pendaftaran':'Login'}>
    <div className="biru-auth-handle" aria-hidden="true"/>
    {success?<div className="biru-auth-form-content biru-auth-success" role="status">
      <div className="biru-auth-success-icon" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none"><circle className="success-ring" cx="32" cy="32" r="28"/><path className="success-tick" d="m18 32 9 9 19-20"/></svg></div>
      <h2>{register?'Akunmu siap!':'Senang kamu kembali!'}</h2><p>{register?'Ruang catatan pribadimu sudah tersedia.':'Catatanmu menunggu di beranda.'}</p>
      <button className="biru-auth-submit" onClick={finish}>Buka beranda <ArrowRight size={18}/></button>
     </div>:loading?<div className="biru-auth-form-content"><h2>Sebentar, ya.</h2><div className="biru-auth-status" role="status"><LoaderCircle className="spin" size={19}/> Memeriksa sesi…</div></div>:
     <div className="biru-auth-form-content" key={flow+'-'+(register?'register':'login')}>
      <h2>{heading}</h2>
      <p>{sub}</p>
      <form onSubmit={submit}>
       {(flow==='credentials'||flow==='forgot')&&<div className="biru-auth-input-group"><label htmlFor="biru-auth-email">Email</label><div className="biru-auth-field"><Mail size={19}/><input id="biru-auth-email" type="text" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required pattern="[^\s@]+@[^\s@]+\.[^\s@]+" value={email} onChange={e=>{setEmail(e.target.value);setError('');setGaze(emailCaretGaze(e.currentTarget))}} onFocus={e=>{setFocused('email');setGaze(emailCaretGaze(e.currentTarget))}} onSelect={e=>setGaze(emailCaretGaze(e.currentTarget))} onKeyUp={e=>setGaze(emailCaretGaze(e.currentTarget))} onClick={e=>setGaze(emailCaretGaze(e.currentTarget))} onBlur={()=>setFocused(null)} maxLength={254} placeholder="nama@email.com" disabled={busy}/></div></div>}
       {(flow==='otp'||flow==='reset')&&<div className="biru-auth-input-group"><label htmlFor="biru-auth-code">Kode verifikasi</label><input className="biru-auth-otp" id="biru-auth-code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" required value={code} onChange={e=>{setCode(e.target.value.replace(/[^0-9]/g,'').slice(0,6));setError('')}} placeholder="000000" disabled={busy}/></div>}
       {(flow==='credentials'||flow==='reset')&&<div className="biru-auth-input-group"><label htmlFor="biru-auth-password">{flow==='reset'?'Kata sandi baru':'Kata sandi'}</label><div className="biru-auth-field password"><LockKeyhole size={18}/><input id="biru-auth-password" type={showPassword?'text':'password'} autoComplete={register||flow==='reset'?'new-password':'current-password'} minLength={12} maxLength={128} required value={password} onChange={e=>{setPassword(e.target.value);setError('')}} onFocus={()=>setFocused('password')} onBlur={()=>setFocused(null)} placeholder="Minimal 12 karakter" aria-describedby={register?'biru-password-rule':undefined} disabled={busy}/><button className="biru-auth-eye-toggle" type="button" aria-label={showPassword?'Sembunyikan kata sandi':'Tampilkan kata sandi'} aria-pressed={showPassword} aria-controls="biru-auth-password" onPointerDown={e=>e.preventDefault()} onFocus={()=>setFocused('password')} onBlur={()=>setFocused(null)} onClick={()=>{setShowPassword(!showPassword);setFocused('password')}} disabled={busy}>{showPassword?<EyeOff size={19}/>:<Eye size={19}/>}</button></div></div>}
       {(register&&flow==='credentials'||flow==='reset')&&<div id="biru-password-rule" className="biru-auth-rule" data-valid={validPassword}>{validPassword?<Check size={15}/>:<span aria-hidden="true">○</span>} 12–128 karakter</div>}
       {notice&&<div role="status" className="biru-auth-notice">{notice}</div>}
       {error&&<div role="alert" className="biru-auth-error"><AlertCircle size={15}/>{error}</div>}
       <button className="biru-auth-submit" type="submit" disabled={busy||!canSubmit}>{busy?<><LoaderCircle size={18} className="spin"/> Mohon tunggu…</>:<>{flow==='forgot'?'Kirim kode':flow==='otp'?'Verifikasi':flow==='reset'?'Simpan kata sandi':register?'Daftar':'Masuk'} <ArrowRight size={17}/></>}</button>
      </form>
      {flow==='credentials'?<><button className="biru-auth-switch" type="button" disabled={busy} onClick={toggleMode}>{register?'Sudah punya akun? ':'Belum punya akun? '}<strong>{register?'Masuk':'Daftar'}</strong></button>{!register&&<button className="biru-auth-switch biru-auth-secondary" type="button" disabled={busy} onClick={()=>{resetFlow();setFlow('forgot')}}><strong>Lupa kata sandi?</strong></button>}</>:<>
       {(flow==='otp'||flow==='reset')&&<button className="biru-auth-switch" type="button" disabled={busy||countdown>0} onClick={resend}>{countdown>0?'Kirim ulang dalam '+countdown+' detik':'Kirim ulang kode'}</button>}
       <button className="biru-auth-switch biru-auth-secondary" type="button" disabled={busy} onClick={()=>{resetFlow();setRegister(false)}}><strong>Kembali ke login</strong></button>
      </>}
      {error&&flow==='credentials'&&<button className="biru-auth-switch biru-auth-secondary" onClick={()=>{setLoading(true);void verify()}}><RefreshCw size={13} style={{display:'inline',verticalAlign:'middle'}}/> Periksa sesi kembali</button>}
     </div>}
   </section>
  </div>
 </main>
}
