'use client';
import {useEffect,useRef,useState} from 'react';
import {Mic,ScanText,AlignLeft,WandSparkles,Sparkles,Square,Camera,ImagePlus,X,LoaderCircle,Plus,Copy} from './biru-icons';
import {summarizeLocal,tidyLocal} from './smart-model';
import type {Worker} from 'tesseract.js';
export type SmartMode='voice'|'ocr'|'summary'|'tidy';
const modes=[{id:'voice',label:'Suara',Icon:Mic},{id:'ocr',label:'Scan teks',Icon:ScanText},{id:'summary',label:'Ringkas',Icon:AlignLeft},{id:'tidy',label:'Rapikan',Icon:WandSparkles}] as const;
type VoiceResult={isFinal:boolean;[index:number]:{transcript:string}};
type Recognition={lang:string;continuous:boolean;interimResults:boolean;start:()=>void;stop:()=>void;abort:()=>void;onresult:((e:{results:ArrayLike<VoiceResult>})=>void)|null;onend:(()=>void)|null;onerror:((e:{error:string})=>void)|null};
type NativeAI={availability:(options?:object)=>Promise<string>;create:(options?:object)=>Promise<{prompt:(prompt:string,options?:{signal:AbortSignal})=>Promise<string>;destroy:()=>void}>};
export default function SmartTools({getText,onInsert,onNotify}:{getText:()=>string;onInsert:(text:string)=>void;onNotify:(msg:string)=>void}){
 const [mode,setMode]=useState<SmartMode|null>(null),[result,setResult]=useState(''),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[progress,setProgress]=useState<number|null>(null),[lang,setLang]=useState('id-ID'),[ocrLang,setOcrLang]=useState('ind+eng');
 const gallery=useRef<HTMLInputElement>(null),camera=useRef<HTMLInputElement>(null),recognition=useRef<Recognition|null>(null),worker=useRef<Worker|null>(null),run=useRef(0),abortAI=useRef<AbortController|null>(null);
 function cancel(){run.current++;const r=recognition.current;recognition.current=null;if(r){r.onend=null;r.onresult=null;r.onerror=null;try{r.abort()}catch{}}if(worker.current){void worker.current.terminate().catch(()=>{});worker.current=null}abortAI.current?.abort();abortAI.current=null;setBusy(false);setProgress(null)}
 useEffect(()=>()=>{run.current++;try{recognition.current?.abort()}catch{}void worker.current?.terminate().catch(()=>{});abortAI.current?.abort()},[]);
 function change(next:SmartMode|null){cancel();setMode(next);setResult('');setStatus('')}
 function record(){
  const w=window as unknown as {SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition};
  const R=w.SpeechRecognition||w.webkitSpeechRecognition;if(!R){setStatus('Dikte tidak didukung browser ini. Coba Chrome atau Edge.');return}
  const id=++run.current;const rec=new R();recognition.current=rec;rec.lang=lang;rec.continuous=true;rec.interimResults=true;
  const base=result.trim();let final='',interim='';
  rec.onresult=e=>{if(run.current!==id)return;final='';interim='';for(const item of Array.from(e.results)){if(item.isFinal)final+=item[0].transcript+' ';else interim+=item[0].transcript+' '}setResult([base,final.trim(),interim.trim()].filter(Boolean).join(' '))};
  rec.onend=()=>{if(run.current!==id)return;recognition.current=null;setBusy(false);setResult([base,final.trim(),interim.trim()].filter(Boolean).join(' '));setStatus(s=>s==='Mendengarkan…'?'Dikte selesai. Periksa transkripsi.':s)};
  rec.onerror=e=>{if(run.current!==id)return;setStatus(e.error==='not-allowed'?'Izin mikrofon ditolak. Aktifkan di pengaturan browser.':e.error==='no-speech'?'Suara belum terdeteksi. Coba lagi.':'Dikte tidak berhasil. Periksa koneksi dan mikrofon.');setBusy(false)};
  try{rec.start();setBusy(true);setStatus('Mendengarkan…')}catch{recognition.current=null;setBusy(false);setStatus('Mikrofon belum dapat digunakan.')}
 }
 async function scan(file:File){
  if(!/^image\/(jpeg|png|webp|bmp|gif)$/i.test(file.type)||file.size>16*1024*1024){setStatus('Gunakan gambar JPG, PNG, WebP, BMP, atau GIF maksimal 16 MB.');return}
  cancel();const id=++run.current;setBusy(true);setProgress(0);setStatus('Menyiapkan mesin OCR…');let current:Worker|undefined;let timer:ReturnType<typeof setTimeout>|undefined;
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
  const id=++run.current;setBusy(true);setStatus('Memeriksa AI perangkat…');const controller=new AbortController();abortAI.current=controller;let session:Awaited<ReturnType<NativeAI['create']>>|undefined;
  try{
   const model=(globalThis as unknown as {LanguageModel?:NativeAI}).LanguageModel;if(!model)throw new Error('unavailable');
   const options={expectedInputs:[{type:'text',languages:['id','en']}],expectedOutputs:[{type:'text',languages:['id','en']}]};
   const availability=await model.availability(options);if(availability==='unavailable'||run.current!==id)throw new Error('unavailable');
   setStatus(availability==='available'?'Mengolah teks di perangkat…':'Menyiapkan model AI di perangkat…');
   session=await model.create({...options,signal:controller.signal});if(run.current!==id)return;
   const instruction=kind==='summary'?'Ringkas catatan berikut menjadi poin utama singkat.':'Rapikan tata bahasa dan susunan catatan berikut tanpa mengubah informasi.';
   const output=await session.prompt(instruction+' Pertahankan bahasa asli dan jangan menambah fakta. Kembalikan hanya hasil teks.\n\n'+input.slice(0,24000),{signal:controller.signal});
   if(run.current!==id)return;if(!output.trim())throw new Error('empty');setResult(output.trim());setStatus('AI perangkat · periksa hasil sebelum menyimpan.'+(input.length>24000?' Masukan dibatasi 24.000 karakter.':''));
  }catch{if(run.current===id){setResult(local());setStatus('AI perangkat belum tersedia; hasil menggunakan pemrosesan lokal non-generatif.')}}
  finally{session?.destroy();if(run.current===id){setBusy(false);abortAI.current=null}}
 }
 return <div className="p6-smart">
  <div className="p6-smart-title"><Sparkles size={16}/> <strong>Smart Notes</strong>{mode&&<button type="button" aria-label="Tutup Smart Notes" onClick={()=>change(null)}><X size={17}/></button>}</div>
  <div className="p6-smart-grid">{modes.map(({id,label,Icon})=><button type="button" key={id} className={mode===id?'active':''} aria-expanded={mode===id} onClick={()=>change(mode===id?null:id)}><Icon size={19}/><span>{label}</span></button>)}</div>
  {mode&&<section className="p6-smart-panel" aria-label="Alat Smart Notes">
   {mode==='voice'&&<><p>Ubah ucapan menjadi teks. Pemrosesan suara dapat menggunakan layanan browser.</p><div className="p6-smart-actions"><select value={lang} onChange={e=>setLang(e.target.value)} disabled={busy} aria-label="Bahasa dikte"><option value="id-ID">Indonesia</option><option value="en-US">English</option></select><button type="button" className="primary" onClick={()=>busy?recognition.current?.stop():record()}>{busy?<Square size={15}/>:<Mic size={15}/>} {busy?'Berhenti':'Mulai dikte'}</button></div></>}
   {mode==='ocr'&&<><p>Ambil foto atau pilih gambar dokumen. Teks diproses di perangkat; unduhan model pertama membutuhkan internet.</p><div className="p6-smart-actions"><select value={ocrLang} disabled={busy} onChange={e=>setOcrLang(e.target.value)} aria-label="Bahasa OCR"><option value="ind+eng">ID + EN</option><option value="ind">Indonesia</option><option value="eng">English</option></select><button type="button" disabled={busy} className="primary" onClick={()=>camera.current?.click()}><Camera size={16}/> Kamera</button><button type="button" disabled={busy} className="secondary" onClick={()=>gallery.current?.click()}><ImagePlus size={16}/> Galeri</button></div><input hidden ref={gallery} type="file" accept="image/jpeg,image/png,image/webp,image/bmp,image/gif" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void scan(f)}}/><input hidden ref={camera} type="file" accept="image/*" capture="environment" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void scan(f)}}/></>}
   {(mode==='summary'||mode==='tidy')&&<><p>{mode==='summary'?'Ambil inti dari teks pilihan atau seluruh isi catatan.':'Perbaiki keterbacaan teks pilihan atau seluruh isi catatan.'} Hasil tidak mengganti tulisan asli.</p><div className="p6-smart-actions"><button type="button" className="primary" disabled={busy} onClick={()=>void transform(false)}>{mode==='summary'?<AlignLeft size={16}/>:<WandSparkles size={16}/>} Proses lokal</button><button type="button" className="secondary" disabled={busy} onClick={()=>void transform(true)}><Sparkles size={16}/> AI perangkat</button></div></>}
   {busy&&mode!=='voice'&&<div className="p6-smart-busy"><LoaderCircle className="spin" size={16}/>{progress!==null&&<progress value={progress} max={100}/>}<button type="button" onClick={()=>{cancel();setStatus('Proses dibatalkan.')}}>Batal</button></div>}
   {status&&<p className="p6-smart-status" role="status">{status}{progress!==null&&busy?' '+progress+'%':''}</p>}
   <label className="p6-smart-result">Pratinjau hasil<textarea rows={4} placeholder="Hasil akan muncul di sini…" aria-label="Pratinjau hasil Smart Notes" value={result} disabled={busy} onChange={e=>setResult(e.target.value)}/></label>
   <div className="p6-smart-actions p6-end"><button type="button" className="secondary" disabled={!result.trim()||busy} onClick={async()=>{try{await navigator.clipboard.writeText(result);onNotify('Hasil disalin')}catch{onNotify('Tidak dapat menyalin. Pilih teks secara manual.')}}}><Copy size={15}/> Salin</button><button type="button" className="primary" disabled={!result.trim()||busy} onClick={()=>{onInsert(result.trim());change(null)}}><Plus size={16}/> Tambah ke catatan</button></div>
  </section>}
 </div>
}
