import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeTranscript,wavBase64} from '../app/voice-model.ts';
import {smartApi,validVoice,MODELS} from '../worker/smart.mjs';
import {authenticatedSync} from '../worker/auth.mjs';
const origin='https://biru.test',user={id:'biru:dummy-id'},audio=wavBase64(Float32Array.from({length:16000},(_,i)=>Math.sin(i/12)*.2),16000);
const request=(body,headers={})=>new Request(origin+'/api/smart',{method:'POST',headers:{origin,'content-type':'application/json',...headers},body:JSON.stringify(body)});
test('voice seam merges overlapping words only; intentional repetitions inside chunk remain',()=>{
 assert.equal(mergeTranscript('Hari ini rapat tim.','Rapat tim dilanjutkan besok.'),'Hari ini rapat tim dilanjutkan besok.');
 assert.equal(mergeTranscript('Halo teman','teman teman sedang datang'),'Halo teman teman teman sedang datang');
 assert.equal(mergeTranscript('Satu dua tiga','satu dua tiga'),'Satu dua tiga');
 assert.equal(mergeTranscript('Teks pertama','Teks kedua'),'Teks pertama Teks kedua');
});
test('WAV resampling, format and duration validation',()=>{
 assert.ok(validVoice(audio));assert.ok(validVoice(wavBase64(new Float32Array(48000),48000)));assert.ok(!validVoice('YWJjZA=='));assert.ok(!validVoice(wavBase64(new Float32Array(16000*29),16000)));
});
test('authenticated API rejects anonymous users and stale account headers',async()=>{
 const env={DATABASE_URL:'dummy'};
 assert.equal((await authenticatedSync(request({action:'voice',audio,language:'id'}),env,smartApi,()=>async()=>[])).status,401);
 const sql=()=>async()=>[{id:'dummy-id',email:'qa@example.test'}];
 const res=await authenticatedSync(request({action:'voice',audio,language:'id'},{cookie:'__Host-biru_session='+'a'.repeat(64),'x-biru-account':'biru:other'}),env,smartApi,sql);
 assert.equal(res.status,403);
});
test('voice, OCR and text use expected model and safe parameters; budget reserved before inference',async()=>{
 let calls=[],reservations=[];const env={DATABASE_URL:'dummy',AI:{run:async(model,input)=>{calls.push([model,input]);return model===MODELS.voice?{text:'Halo dunia'}:model===MODELS.ocr?{choices:[{finish_reason:'stop',message:{content:'Baris pertama'}}]}:{response:'Ringkasan'}}}};
 const sql=()=>async(_strings,...args)=>{reservations.push(args);return [{attempts:30}]};
 for(const body of [{action:'voice',audio,language:'id'},{action:'ocr',image:'/9j/AA=='},{action:'summary',text:'Catatan dummy'},{action:'tidy',text:'Catatan dummy'}]){
  const res=await smartApi(request(body),env,sql,user);assert.equal(res.status,200);assert.ok((await res.json()).text)
 }
 assert.equal(calls[0][0],MODELS.voice);assert.equal(calls[0][1].vad_filter,true);assert.equal(calls[1][0],MODELS.ocr);assert.equal(calls[1][1].store,false);assert.equal(calls[2][0],MODELS.text);assert.equal(reservations.length,8);assert.equal(reservations[0][0],'biru-ai:user:biru:dummy-id');assert.equal(reservations[1][0],'biru-ai:global');
});
test('quota, invalid audio, cross origin and unavailable binding fail without running AI',async()=>{
 let calls=0;const env={DATABASE_URL:'dummy',AI:{run:async()=>{calls++;return {text:'test'}}}},sql=()=>async()=>[];
 assert.equal((await smartApi(request({action:'voice',audio,language:'id'}),env,sql,user)).status,429);
 assert.equal((await smartApi(request({action:'voice',audio:'AAAA',language:'id'}),env,sql,user)).status,400);
 assert.equal((await smartApi(request({action:'voice',audio,language:'id'},{origin:'https://other.test'}),env,sql,user)).status,403);
 assert.equal((await smartApi(request({action:'voice',audio,language:'id'}),{},sql,user)).status,503);
 assert.equal(calls,0)
});
test('truncated vision output is not silently accepted',async()=>{
 const env={DATABASE_URL:'dummy',AI:{run:async()=>({choices:[{finish_reason:'length',message:{content:'partial'}}]})}};
 assert.equal((await smartApi(request({action:'ocr',image:'/9j/AA=='}),env,()=>async()=>[{attempts:1}],user)).status,422)
});
