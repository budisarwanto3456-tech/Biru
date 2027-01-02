// Batch frames so the UI receives at most ten messages per second.
class BiruVoiceProcessor extends AudioWorkletProcessor{
 constructor(){super();this.frames=new Float32Array(Math.round(sampleRate/10));this.offset=0;this.port.onmessage=e=>{if(e.data==='flush'){this.emit();this.port.postMessage({done:true})}}}
 emit(){if(!this.offset)return;const frame=this.frames.slice(0,this.offset);this.port.postMessage({samples:frame},[frame.buffer]);this.offset=0}
 process(inputs){const input=inputs[0]?.[0];if(input){for(const s of input){this.frames[this.offset++]=s;if(this.offset===this.frames.length)this.emit()}}return true}
}
registerProcessor('biru-voice',BiruVoiceProcessor);
