// Match only neighbouring segment seams. Keep repeats inside a segment and separate recordings.
export function mergeTranscript(previous:string,next:string){
 if(!previous.trim())return next.trim();if(!next.trim())return previous.trim();
 const a=previous.trim().split(/\s+/),b=next.trim().split(/\s+/);
 const key=(s:string)=>s.toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 for(let n=Math.min(12,a.length,b.length);n>=2;n--){
  if(a.slice(-n).every((word,i)=>key(word)&&key(word)===key(b[i]))){const last=a.length-1;const ending=b[n-1].match(/[^\p{L}\p{N}]+$/u)?.[0]||'';a[last]=a[last].replace(/[^\p{L}\p{N}]+$/u,'')+ending;return [...a,...b.slice(n)].join(' ')}
 }
 return [...a,...b].join(' ');
}
export function rms(samples:Float32Array){let sum=0;for(const s of samples)sum+=s*s;return Math.sqrt(sum/Math.max(1,samples.length))}
export function wavBase64(samples:Float32Array,rate:number){
 const length=Math.floor(samples.length*16000/rate),buffer=new ArrayBuffer(44+length*2),v=new DataView(buffer);
 const string=(offset:number,s:string)=>{for(let i=0;i<s.length;i++)v.setUint8(offset+i,s.charCodeAt(i))};
 string(0,'RIFF');v.setUint32(4,buffer.byteLength-8,true);string(8,'WAVE');string(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);string(36,'data');v.setUint32(40,length*2,true);
 for(let i=0;i<length;i++){const x=i*rate/16000,j=Math.floor(x),f=x-j;const sample=Math.max(-1,Math.min(1,samples[j]*(1-f)+(samples[Math.min(j+1,samples.length-1)]||0)*f));v.setInt16(44+i*2,sample<0?sample*32768:sample*32767,true)}
 const bytes=new Uint8Array(buffer);let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(binary);
}
