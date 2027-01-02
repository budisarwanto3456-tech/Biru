'use client';
import {useEffect,useRef,useState} from 'react';
import {mergeTranscript,rms,wavBase64} from './voice-model';
import {smartAI} from './smart-ai';
type Phase='idle'|'starting'|'recording'|'processing'|'failed';
type Part={audio:string;text?:string};
type Run={parts:Part[];base:string;language:string;controller:AbortController;active:boolean;recording:boolean;stopping?:boolean;working:boolean;error:string;context?:AudioContext;stream?:MediaStream;node?:AudioWorkletNode|ScriptProcessorNode;source?:MediaStreamAudioSourceNode;gain?:GainNode;buffer?:Float32Array;used:number;rate:number;total:number;timer?:ReturnType<typeof setInterval>;started:number;flush?:()=>void};
const LIMIT=20*60;
export function useCloudVoice(accountId:string,setResult:(s:string)=>void,setStatus:(s:string)=>void){
 const current=useRef<Run|null>(null),[phase,setPhase]=useState<Phase>('idle'),[elapsed,setElapsed]=useState(0),[count,setCount]=useState(0);
 const live=(r:Run)=>r.active&&current.current===r;
 function release(r:Run){
  clearInterval(r.timer);r.stream?.getTracks().forEach(t=>t.stop());r.node?.disconnect();r.source?.disconnect();r.gain?.disconnect();void r.context?.close().catch(()=>{});r.stream=undefined;r.node=undefined;r.context=undefined;
 }
 function discard(){
  const r=current.current;if(r){r.active=false;r.controller.abort();release(r);r.parts=[];current.current=null}setPhase('idle');setElapsed(0);setCount(0)
 }
 useEffect(()=>()=>{const r=current.current;if(r){r.active=false;r.controller.abort();release(r);current.current=null}},[]);
 useEffect(()=>{if(phase==='idle')return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn)},[phase]);
 function render(r:Run){
  let text='';for(const part of r.parts){if(part.text===undefined)break;text=mergeTranscript(text,part.text)}
  setResult([r.base,text].filter(Boolean).join('\n'));setCount(r.parts.filter(p=>p.text!==undefined).length);
 }
 async function pump(r:Run){
  if(!live(r)||r.working||r.error)return;r.working=true;
  try{
   for(const part of r.parts){if(!live(r))return;if(part.text!==undefined)continue;
    part.text=await smartAI(accountId,{action:'voice',audio:part.audio,language:r.language},r.controller.signal);
    if(!live(r))return;part.audio='';render(r)
   }
  }catch(e){if(live(r)){r.error=e instanceof Error?e.message:'Transkripsi gagal.';setStatus(r.error+' Rekaman yang belum diproses tetap tersedia di sesi ini.');if(!r.recording)setPhase('failed')}}
  finally{r.working=false;if(live(r)&&!r.recording&&!r.error){if(r.parts.some(p=>p.text===undefined)){void pump(r);return}setPhase('idle');setStatus('Dikte selesai. Periksa dan edit transkripsi sebelum menyimpan.');current.current=null}}
 }
 function queue(r:Run,samples:Float32Array){
  if(samples.length<r.rate*.25||rms(samples)<.001)return;
  r.parts.push({audio:wavBase64(samples,r.rate)});void pump(r)
 }
 function feed(r:Run,samples:Float32Array){
  if(!live(r)||!r.recording||!r.buffer)return;
  let pos=0;r.total+=samples.length;
  while(pos<samples.length){const take=Math.min(samples.length-pos,r.buffer.length-r.used);r.buffer.set(samples.subarray(pos,pos+take),r.used);r.used+=take;pos+=take;
   if(r.used===r.buffer.length){queue(r,r.buffer);const overlap=Math.round(r.rate*1.2);r.buffer.copyWithin(0,r.used-overlap,r.used);r.used=overlap}
  }
 }
 async function stop(){
  const r=current.current;if(!r||!live(r)||!r.recording||r.stopping)return;r.stopping=true;
  if(r.flush){await new Promise<void>(resolve=>{const finish=()=>{resolve()};r.flush=finish;(r.node as AudioWorkletNode).port.postMessage('flush');setTimeout(finish,350)})}
  if(!live(r))return;r.recording=false;release(r);setPhase('processing');
  if(r.buffer&&r.used>Math.round(r.rate*1.2))queue(r,r.buffer.slice(0,r.used));
  else if(r.buffer&&r.parts.length===0&&r.used)queue(r,r.buffer.slice(0,r.used));
  r.buffer=undefined;
  if(r.error){setPhase('failed');return}setStatus('Menyelesaikan transkripsi…');void pump(r)
 }
 async function start(base:string,language:string){
  if(current.current||!navigator.mediaDevices?.getUserMedia){setStatus('Mikrofon tidak tersedia. Gunakan browser dengan akses mikrofon.');return}
  const r:Run={parts:[],base:base.trim(),language,controller:new AbortController(),active:true,recording:false,working:false,error:'',used:0,rate:0,total:0,started:0};
  current.current=r;setPhase('starting');setElapsed(0);setCount(0);setStatus('Meminta izin mikrofon…');
  try{
   const Context=window.AudioContext||(window as unknown as {webkitAudioContext:typeof AudioContext}).webkitAudioContext;if(!Context)throw new Error('Browser belum mendukung rekaman audio.');
   r.context=new Context();await r.context.resume();
   const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});if(!live(r)){stream.getTracks().forEach(t=>t.stop());return}
   r.stream=stream;const context=r.context;r.rate=context.sampleRate;r.buffer=new Float32Array(Math.round(r.rate*25));r.source=context.createMediaStreamSource(stream);r.gain=context.createGain();r.gain.gain.value=0;r.gain.connect(context.destination);
   try{
    await context.audioWorklet.addModule('/voice-processor.js');if(!live(r))return;
    const node=new AudioWorkletNode(context,'biru-voice');r.node=node;r.flush=()=>{};
    node.port.onmessage=e=>{if(e.data.done){r.flush?.();return}if(e.data.samples)feed(r,e.data.samples)}
   }catch{
    if(!live(r))return;const node=context.createScriptProcessor(4096,1,1);r.node=node;node.onaudioprocess=e=>feed(r,e.inputBuffer.getChannelData(0))
   }
   if(!live(r))return;r.source.connect(r.node);r.node.connect(r.gain);r.recording=true;r.started=Date.now();setPhase('recording');setStatus('Mendengarkan… teks diproses setiap ±25 detik.');
   r.timer=setInterval(()=>{const seconds=Math.floor((Date.now()-r.started)/1000);setElapsed(seconds);if(seconds>=LIMIT){clearInterval(r.timer);void stop()}},500);
   stream.getAudioTracks().forEach(track=>track.addEventListener('ended',()=>{if(live(r)&&r.recording)void stop()},{once:true}));
  }catch(e){if(live(r)){discard();setStatus(e instanceof DOMException&&e.name==='NotAllowedError'?'Izin mikrofon ditolak. Aktifkan di pengaturan browser.':'Mikrofon belum dapat digunakan. Coba lagi.')}}
 }
 function retry(){const r=current.current;if(!r||!live(r)||!r.error)return;r.error='';setPhase(r.recording?'recording':'processing');setStatus('Mencoba bagian yang belum berhasil…');void pump(r)}
 return {phase,elapsed,count,start,stop,retry,discard};
}
