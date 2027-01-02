'use client';
import {useEffect,useRef,useState} from 'react';
import {Mic,ScanText,AlignLeft,WandSparkles,Sparkles,Square,Camera,ImagePlus,X,LoaderCircle,Plus,Copy} from './biru-icons';
import {summarizeLocal,tidyLocal} from './smart-model';
import {smartAI,scanImage} from './smart-ai';
import {useCloudVoice} from './use-cloud-voice';
import type {Worker} from 'tesseract.js';
export type SmartMode='voice'|'ocr'|'summary'|'tidy';
const modes=[{id:'voice',label:'Suara',Icon:Mic},{id:'ocr',label:'Scan teks',Icon:ScanText},{id:'summary',label:'Ringkas',Icon:AlignLeft},{id:'tidy',label:'Rapikan',Icon:WandSparkles}] as const;
export default function SmartTools({accountId,getText,onInsert,onNotify}:{accountId:string;getText:()=>string;onInsert:(text:string)=>void;onNotify:(msg:string)=>void}){
 const [mode,setMode]=useState<SmartMode|null>(null),[result,setResult]=useState(''),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[progress,setProgress]=useState<number|null>(null),[lang,setLang]=useState('id-ID'),[ocrLang,setOcrLang]=useState('ind+eng'),[cloudScan,setCloudScan]=useState(true);
 const voice=useCloudVoice(accountId,setResult,setStatus),voiceActive=voice.phase!=='idle',locked=busy||voiceActive;
 const gallery=useRef<HTMLInputElement>(null),camera=useRef<HTMLInputElement>(null),worker=useRef<Worker|null>(null),run=useRef(0),abortAI=useRef<AbortController|null>(null);
 function cancel(){run.current++;if(worker.current){void worker.current.terminate().catch(()=>{});worker.current=null}abortAI.current?.abort();abortAI.current=null;setBusy(false);setProgress(null)}
 useEffect(()=>()=>{run.current++;void worker.current?.terminate().catch(()=>{});abortAI.current?.abort()},[]);
 function change(next:SmartMode|null){if(locked)return;cancel();setMode(next);setResult('');setStatus('')}
 async function scan(file:File){
  if(!/^image\/(jpeg|png|webp|bmp|gif)$/i.test(file.type)||file.size>16*1024*1024){setStatus('Gunakan gambar JPG, PNG, WebP, BMP, atau GIF maksimal 16 MB.');return}
  cancel();const id=++run.current;setResult('');setBusy(true);setProgress(null);
  if(cloudScan){
   const controller=new AbortController();abortAI.current=controller;setStatus('Memindai dokumen dengan Cloudflare AI…');
   try{const image=await scanImage(file);if(run.current!==id)return;const output=await smartAI(accountId,{action:'ocr',image},controller.signal);if(run.current!==id)return;setResult(output);setStatus(output?'Scan AI selesai. Periksa hasil teks sebelum menambahkan.':'Tidak ada teks yang terbaca. Coba foto lebih jelas.')}
   catch(e){if(run.current===id)setStatus((e instanceof Error?e.message:'Scan AI gagal.')+' Matikan Scan AI untuk mencoba OCR lokal.')}
   finally{if(run.current===id){setBusy(false);abortAI.current=null}}return
  }
  setProgress(0);setStatus('Menyiapkan mesin OCR…');let current:Worker|undefined;let timer:ReturnType<typeof setTimeout>|undefined;
  try{
   const {createWorker}=await import('tesseract.js');
   if(run.current!==id)return;
   const pending=createWorker(ocrLang,1,{logger:m=>{if(run.current!==id)return;setProgress(m.status==='recognizing text'?Math.round(m.progress*100):null);setStatus(m.status==='recognizing text'?'Memindai tulisan…':'Menyiapkan model OCR…')},errorHandler:()=>{}});
   pending.then(w=>{if(run.current!==id)void w.terminate().catch(()=>{})}).catch(()=>{});
   current=await Promise.race([pending,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('timeout')),120000)})]);
   if(run.current!==id)return;
   worker.current=current;const {data}=await current.recognize(file);
   if(run.current!==id)return;setResult(data.text.trim());setStatus(data.text.trim()?'Scan selesai. Periksa akurasi teks.':'Tidak ada teks yang terbaca. Coba foto lebih jelas.');setProgress(100);
  }catch{if(run.current===id){run.current++;setStatus('OCR gagal dimuat atau gambar tidak terbaca. Coba koneksi internet dan foto yang lebih jelas.');setBusy(false);setProgress(null)}}
  finally{if(timer)clearTimeout(timer);if(current)void current.terminate().catch(()=>{});if(worker.current===current)worker.current=null;if(run.current===id)setBusy(false)}
 }
 async function transform(useAI:boolean){
  const input=getText().trim();if(!input){setStatus('Tulis isi catatan terlebih dahulu atau pilih teks.');return}
  const kind=mode;const local=()=>kind==='summary'?summarizeLocal(input):tidyLocal(input);
  if(!useAI){setResult(local());setStatus(kind==='summary'?'Ringkasan ekstraktif lokal · kalimat asli dipertahankan.':'Perapian lokal · spasi dan kapitalisasi.');return}
  if(input.length>12000){setStatus('Pilih bagian teks maksimal 12.000 karakter untuk AI.');return}
  const id=++run.current;setBusy(true);setStatus('Mengolah teks dengan Cloudflare AI…');const controller=new AbortController();abortAI.current=controller;
  try{const output=await smartAI(accountId,{action:kind,text:input},controller.signal);if(run.current===id){setResult(output);setStatus(output?'AI Cloudflare · periksa hasil sebelum menyimpan.':'Tidak ada hasil. Coba lagi.')}}
  catch(e){if(run.current===id){setStatus((e instanceof Error?e.message:'AI gagal.')+' Gunakan proses lokal jika diperlukan.')}}
  finally{if(run.current===id){setBusy(false);abortAI.current=null}}
 }
 return <div className="p6-smart" data-voice-active={voiceActive}>
  <div className="p6-smart-title"><Sparkles size={16}/> <strong>Smart Notes</strong>{mode&&<button type="button" aria-label="Tutup Smart Notes" disabled={locked} onClick={()=>change(null)}><X size={17}/></button>}</div>
  <div className="p6-smart-grid">{modes.map(({id,label,Icon})=><button type="button" key={id} className={mode===id?'active':''} aria-expanded={mode===id} disabled={locked} onClick={()=>change(mode===id?null:id)}><Icon size={19}/><span>{label}</span></button>)}</div>
  {mode&&<section className="p6-smart-panel" aria-label="Alat Smart Notes">
   {mode==='voice'&&<><p>Dikte hingga 20 menit per sesi. Biarkan layar dan catatan tetap terbuka. Audio dikirim ke Cloudflare AI per bagian, tidak disimpan di Neon.</p><div className="p6-voice-meter"><span className={voice.phase==='recording'?'voice-bars recording':'voice-bars'} aria-hidden="true">{[0,1,2,3,4,5,6].map(i=><i key={i} style={{animationDelay:i*.08+'s'}}/>)}</span><strong>{String(Math.floor(voice.elapsed/60)).padStart(2,'0')}:{String(voice.elapsed%60).padStart(2,'0')}</strong><span>{voice.count} bagian selesai</span></div><div className="p6-smart-actions"><select value={lang} onChange={e=>setLang(e.target.value)} disabled={voiceActive} aria-label="Bahasa dikte"><option value="id-ID">Indonesia</option><option value="en-US">English</option></select>{voice.phase==='recording'?<button className="primary" type="button" onClick={()=>void voice.stop()}><Square size={15}/> Berhenti</button>:voice.phase==='idle'?<button className="primary" type="button" onClick={()=>void voice.start(result,lang==='id-ID'?'id':'en')}><Mic size={15}/> Mulai dikte</button>:voice.phase==='failed'?<button className="primary" type="button" onClick={voice.retry}>Coba lagi</button>:<button className="secondary" disabled type="button"><LoaderCircle className="spin" size={15}/> {voice.phase==='starting'?'Menyiapkan':'Memproses'}</button>}{voiceActive&&<button type="button" className="secondary" onClick={()=>{if(window.confirm('Hentikan proses? Teks yang sudah selesai tetap ada, bagian audio yang belum diproses akan hilang.')){voice.discard();setStatus('Proses dihentikan. Teks selesai tetap tersedia.')}}}>Batal</button>}</div></>}
   {mode==='ocr'&&<><p>Ambil foto atau pilih gambar dokumen. Scan AI mengirim foto ke Cloudflare untuk membaca teks. Foto tidak disimpan di Neon.</p><div className="p6-smart-actions"><label className="p6-ai-toggle"><input type="checkbox" checked={cloudScan} disabled={busy} onChange={e=>setCloudScan(e.target.checked)}/> Scan AI</label>{!cloudScan&&<select value={ocrLang} disabled={busy} onChange={e=>setOcrLang(e.target.value)} aria-label="Bahasa OCR"><option value="ind+eng">ID + EN</option><option value="ind">Indonesia</option><option value="eng">English</option></select>}<button type="button" disabled={busy} className="primary" onClick={()=>camera.current?.click()}><Camera size={16}/> Kamera</button><button type="button" disabled={busy} className="secondary" onClick={()=>gallery.current?.click()}><ImagePlus size={16}/> Galeri</button></div><input hidden ref={gallery} type="file" accept="image/jpeg,image/png,image/webp,image/bmp,image/gif" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void scan(f)}}/><input hidden ref={camera} type="file" accept="image/*" capture="environment" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void scan(f)}}/></>}
   {(mode==='summary'||mode==='tidy')&&<><p>{mode==='summary'?'Ambil inti dari teks pilihan atau seluruh isi catatan.':'Perbaiki keterbacaan teks pilihan atau seluruh isi catatan.'} Hasil tidak mengganti tulisan asli.</p><div className="p6-smart-actions"><button type="button" className="primary" disabled={busy} onClick={()=>void transform(false)}>{mode==='summary'?<AlignLeft size={16}/>:<WandSparkles size={16}/>} Proses lokal</button><button type="button" className="secondary" disabled={busy} onClick={()=>void transform(true)}><Sparkles size={16}/> AI Cloudflare</button></div></>}
   {busy&&mode!=='voice'&&<div className="p6-smart-busy"><LoaderCircle className="spin" size={16}/>{progress!==null&&<progress value={progress} max={100}/>}<button type="button" onClick={()=>{cancel();setStatus('Proses dibatalkan.')}}>Batal</button></div>}
   {status&&<p className="p6-smart-status" role="status">{status}{progress!==null&&busy?' '+progress+'%':''}</p>}
   <label className="p6-smart-result">Pratinjau hasil<textarea rows={4} placeholder="Hasil akan muncul di sini…" aria-label="Pratinjau hasil Smart Notes" value={result} disabled={locked} onChange={e=>setResult(e.target.value)}/></label>
   <div className="p6-smart-actions p6-end"><button type="button" className="secondary" disabled={!result.trim()||locked} onClick={async()=>{try{await navigator.clipboard.writeText(result);onNotify('Hasil disalin')}catch{onNotify('Tidak dapat menyalin. Pilih teks secara manual.')}}}><Copy size={15}/> Salin</button><button type="button" className="primary" disabled={!result.trim()||locked} onClick={()=>{onInsert(result.trim());change(null)}}><Plus size={16}/> Tambah ke catatan</button></div>
  </section>}
 </div>
}
