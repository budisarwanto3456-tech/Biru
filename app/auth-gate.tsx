'use client';
import {useCallback,useEffect,useRef,useState,type FormEvent,type ReactNode} from 'react';
import {NotebookPen,LoaderCircle,Mail,LockKeyhole,Eye,EyeOff,Check,ArrowRight,RefreshCw,AlertCircle,Shuffle} from 'lucide-react';
import AuthMascot,{type MascotKind,type MascotMood} from './auth-mascot';
import type {Account} from './use-cloud-sync';
async function request(path:string,body?:object){
 const r=await fetch('/api/auth/'+path,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:body?{'content-type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(20000)});
 let data;try{data=await r.json()}catch{throw Error('Layanan akun Biru belum tersedia.')}
 if(!r.ok)throw Object.assign(Error(data.error||'Terjadi kesalahan.'),{status:r.status});
 return data;
}
export default function AuthGate({children}:{children:(user:Account,logout:()=>Promise<void>)=>ReactNode}){
 const [user,setUser]=useState<Account|null>(null),[loading,setLoading]=useState(true),[register,setRegister]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState('');
 const [mascot,setMascot]=useState<MascotKind>('notebook'),[focused,setFocused]=useState<'email'|'password'|null>(null),[showPassword,setShowPassword]=useState(false),[celebrating,setCelebrating]=useState(false);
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
  try{if(localStorage.getItem('biru-auth-mascot')==='drop')setMascot('drop')}catch{}
  void verify();if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
  const check=()=>{if(!document.hidden&&!submitting.current)void verify()};
  const changed=()=>{update(null);setLoading(true);void verify()};
  if('BroadcastChannel' in window){channel.current=new BroadcastChannel('biru-account');channel.current.onmessage=changed}
  window.addEventListener('focus',check);window.addEventListener('online',check);document.addEventListener('visibilitychange',check);
  const interval=setInterval(check,60000);
  const invalid=()=>{update(null);setLoading(true);void verify()};window.addEventListener('biru-auth-invalid',invalid);
  return()=>{generation.current++;if(celebrationTimer.current)clearTimeout(celebrationTimer.current);clearInterval(interval);channel.current?.close();channel.current=null;window.removeEventListener('focus',check);window.removeEventListener('online',check);document.removeEventListener('visibilitychange',check);window.removeEventListener('biru-auth-invalid',invalid)}
 },[verify,update]);
 async function submit(e:FormEvent){
  e.preventDefault();if(submitting.current||loading)return;submitting.current=true;setBusy(true);setError('');setFocused(null);setShowPassword(false);generation.current++;
  try{
   const data=await request(register?'register':'login',{email,password});generation.current++;setPassword('');setCelebrating(true);update(data.user);channel.current?.postMessage('changed');
   const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   celebrationTimer.current=setTimeout(()=>setCelebrating(false),reduce?250:1550);
  }catch(e){setError((e as Error).message)}finally{submitting.current=false;setBusy(false);setLoading(false)}
 }
 async function logout(){generation.current++;await request('logout',{});generation.current++;update(null);setPassword('');setShowPassword(false);setFocused(null);setError('');setRegister(false);channel.current?.postMessage('changed')}
 function toggleMascot(){const next=mascot==='notebook'?'drop':'notebook';setMascot(next);try{localStorage.setItem('biru-auth-mascot',next)}catch{}}
 function toggleMode(){setRegister(!register);setPassword('');setShowPassword(false);setFocused(null);setError('')}
 function finish(){if(celebrationTimer.current)clearTimeout(celebrationTimer.current);setCelebrating(false)}
 if(user&&!celebrating)return children(user,logout);
 const success=Boolean(user&&celebrating);
 const mood:MascotMood=success?'happy':busy||loading?'thinking':focused==='password'?(showPassword?'peek':'privacy'):error?'error':focused==='email'?'email':'idle';
 const validEmail=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
 const validPassword=password.length>=12&&password.length<=128;
 return <main className="biru-auth" data-mode={register?'register':'login'}>
  <div className="biru-auth-shell">
   <section className="biru-auth-stage" aria-label="Biru Notes">
    <i className="biru-auth-cloud a"/><i className="biru-auth-cloud b"/><i className="biru-auth-cloud c"/>
    <h1 className="biru-auth-brand"><NotebookPen/><span>biru.</span></h1>
    <button type="button" className="biru-auth-mascot-switch" onClick={toggleMascot} aria-label="Ganti maskot" title="Ganti maskot" disabled={success}><Shuffle size={19}/></button>
    {success&&<div className="biru-auth-confetti" aria-hidden="true">{Array.from({length:22},(_,i)=><i key={i} style={{'--x':`${(i*47)%101}%`,'--c':['#fff','#ffce74','#1e64bf','#79e4d0','#f6a6bd'][i%5],'--d':`${i%7*45}ms`,'--drift':`${i%2?35:-35}px`} as React.CSSProperties}/>)}</div>}
    <AuthMascot kind={mascot} mood={mood} look={focused==='email'?Math.min(5,Math.max(-4,email.length/5-3)):0}/>
    <div className="biru-auth-stage-copy"><strong>Tempat ide-ide kecilmu.</strong><p>Catat, simpan, dan temukan kembali hal yang berarti.</p></div>
   </section>
   <section className="biru-auth-card" aria-label={success?'Berhasil masuk':register?'Pendaftaran':'Login'}>
    <div className="biru-auth-handle" aria-hidden="true"/>
    {success?<div className="biru-auth-form-content biru-auth-success" role="status">
      <div className="biru-auth-success-icon"><Check size={34}/></div>
      <h2>{register?'Akunmu siap!':'Senang kamu kembali!'}</h2><p>{register?'Ruang catatan pribadimu sudah tersedia.':'Catatanmu menunggu di beranda.'}</p>
      <button className="biru-auth-submit" onClick={finish}>Buka beranda <ArrowRight size={18}/></button>
     </div>:loading?<div className="biru-auth-form-content"><h2>Sebentar, ya.</h2><div className="biru-auth-status" role="status"><LoaderCircle className="spin" size={19}/> Memeriksa sesi…</div></div>:
     <div className="biru-auth-form-content" key={register?'register':'login'}>
      <h2>{register?'Buat akun baru':'Selamat datang kembali'}</h2>
      <p>{register?'Mulai ruang catatan pribadimu.':'Masuk untuk melanjutkan catatanmu.'}</p>
      <form onSubmit={submit}>
       <div className="biru-auth-input-group"><label htmlFor="biru-auth-email">Email</label><div className="biru-auth-field"><Mail size={19}/><input id="biru-auth-email" type="email" autoComplete="email" required value={email} onChange={e=>{setEmail(e.target.value);setError('')}} onFocus={()=>setFocused('email')} onBlur={()=>setFocused(null)} maxLength={254} placeholder="nama@email.com" disabled={busy}/></div></div>
       <div className="biru-auth-input-group"><label htmlFor="biru-auth-password">Kata sandi</label><div className="biru-auth-field password"><LockKeyhole size={18}/><input id="biru-auth-password" type={showPassword?'text':'password'} autoComplete={register?'new-password':'current-password'} minLength={12} maxLength={128} required value={password} onChange={e=>{setPassword(e.target.value);setError('')}} onFocus={()=>setFocused('password')} onBlur={()=>setFocused(null)} placeholder="Minimal 12 karakter" aria-describedby={register?'biru-password-rule':undefined} disabled={busy}/><button className="biru-auth-eye-toggle" type="button" aria-label={showPassword?'Sembunyikan kata sandi':'Tampilkan kata sandi'} aria-pressed={showPassword} aria-controls="biru-auth-password" onPointerDown={e=>e.preventDefault()} onFocus={()=>setFocused('password')} onBlur={()=>setFocused(null)} onClick={()=>{setShowPassword(!showPassword);setFocused('password')}} disabled={busy}>{showPassword?<EyeOff size={19}/>:<Eye size={19}/>}</button></div></div>
       {register&&<div id="biru-password-rule" className="biru-auth-rule" data-valid={validPassword}>{validPassword?<Check size={15}/>:<span aria-hidden="true">○</span>} 12–128 karakter</div>}
       {error&&<div role="alert" className="biru-auth-error"><AlertCircle size={15}/>{error}</div>}
       <button className="biru-auth-submit" type="submit" disabled={busy||!validEmail||!validPassword}>{busy?<><LoaderCircle size={18} className="spin"/> Mohon tunggu…</>:<>{register?'Daftar':'Masuk'} <ArrowRight size={17}/></>}</button>
      </form>
      <button className="biru-auth-switch" type="button" disabled={busy} onClick={toggleMode}>{register?'Sudah punya akun? ':'Belum punya akun? '}<strong>{register?'Masuk':'Daftar'}</strong></button>
      {error&&<button className="biru-auth-switch" onClick={()=>{setLoading(true);void verify()}}><RefreshCw size={13} style={{display:'inline',verticalAlign:'middle'}}/> Periksa sesi kembali</button>}
     </div>}
   </section>
  </div>
 </main>
}
