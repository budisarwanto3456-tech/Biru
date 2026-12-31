'use client';
import {useCallback,useEffect,useRef,useState,type FormEvent,type ReactNode} from 'react';
import {NotebookPen,LoaderCircle} from 'lucide-react';
import type {Account} from './use-cloud-sync';
async function request(path:string,body?:object){
 const r=await fetch('/api/auth/'+path,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:body?{'content-type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(20000)});
 let data;try{data=await r.json()}catch{throw Error('Layanan akun Biru belum tersedia.')}
 if(!r.ok)throw Object.assign(Error(data.error||'Terjadi kesalahan.'),{status:r.status});
 return data;
}
export default function AuthGate({children}:{children:(user:Account,logout:()=>Promise<void>)=>ReactNode}){
 const [user,setUser]=useState<Account|null>(null),[loading,setLoading]=useState(true),[register,setRegister]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState('');
 const userRef=useRef<Account|null>(null),generation=useRef(0),channel=useRef<BroadcastChannel|null>(null);
 const update=useCallback((next:Account|null)=>{userRef.current=next;setUser(next)},[]);
 const verify=useCallback(async()=>{
  const id=++generation.current;
  try{const result=await request('session');if(id===generation.current){update(result.user);setError('')}}
  catch(e){if(id!==generation.current)return;const err=e as Error&{status?:number};if(err.status===401){update(null);setError('')}else if(!userRef.current)setError('Hubungkan internet untuk memeriksa sesi Biru. '+err.message)}
  finally{if(id===generation.current)setLoading(false)}
 },[update]);
 useEffect(()=>{
  void verify();if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
  const check=()=>{if(!document.hidden)void verify()};
  const changed=()=>{update(null);setLoading(true);void verify()};
  if('BroadcastChannel' in window){channel.current=new BroadcastChannel('biru-account');channel.current.onmessage=changed}
  window.addEventListener('focus',check);window.addEventListener('online',check);document.addEventListener('visibilitychange',check);
  const interval=setInterval(check,60000);
  const invalid=()=>{update(null);setLoading(true);void verify()};window.addEventListener('biru-auth-invalid',invalid);
  return()=>{generation.current++;clearInterval(interval);channel.current?.close();channel.current=null;window.removeEventListener('focus',check);window.removeEventListener('online',check);document.removeEventListener('visibilitychange',check);window.removeEventListener('biru-auth-invalid',invalid)}
 },[verify,update]);
 async function submit(e:FormEvent){e.preventDefault();if(busy)return;setBusy(true);setError('');generation.current++;try{const data=await request(register?'register':'login',{email,password});generation.current++;setPassword('');update(data.user);channel.current?.postMessage('changed')}catch(e){setError((e as Error).message)}finally{setBusy(false);setLoading(false)}}
 async function logout(){generation.current++;await request('logout',{});generation.current++;update(null);setPassword('');setError('');setRegister(false);channel.current?.postMessage('changed')}
 if(user)return children(user,logout);
 return <main className="biru-auth"><section className="biru-auth-card"><div className="biru-auth-logo"><NotebookPen size={31}/></div><h1>Biru Notes</h1>{loading?<p role="status"><LoaderCircle className="spin" size={18}/> Memeriksa sesi…</p>:<><h2>{register?'Buat akun':'Selamat datang kembali'}</h2><p>{register?'Simpan catatanmu di akun pribadi.':'Masuk untuk membuka catatanmu.'}</p><form onSubmit={submit}><label>Email<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} maxLength={254} placeholder="nama@email.com"/></label><label>Kata sandi<input type="password" autoComplete={register?'new-password':'current-password'} minLength={12} maxLength={128} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Minimal 12 karakter"/></label>{error&&<div role="alert" className="biru-auth-error">{error}</div>}<button className="biru-auth-submit" type="submit" disabled={busy}>{busy?'Mohon tunggu…':register?'Daftar':'Masuk'}</button></form><button className="biru-auth-switch" type="button" disabled={busy} onClick={()=>{setRegister(!register);setPassword('');setError('')}}>{register?'Sudah punya akun? Masuk':'Belum punya akun? Daftar'}</button>{error&&<button className="biru-auth-switch" onClick={()=>{setLoading(true);void verify()}}>Periksa sesi kembali</button>}</>}</section></main>
}
