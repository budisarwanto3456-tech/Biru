export async function smartAI(accountId:string,body:Record<string,unknown>,signal?:AbortSignal){
 const controller=new AbortController(),abort=()=>controller.abort();if(signal?.aborted)controller.abort();else signal?.addEventListener('abort',abort,{once:true});
 const timeout=setTimeout(abort,60000);
 try{const response=await fetch('/api/smart',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'content-type':'application/json','x-biru-account':accountId},body:JSON.stringify(body),signal:controller.signal});
 const data=await response.json().catch(()=>null);
 if(!response.ok||typeof data?.text!=='string')throw new Error(data?.error||'AI Cloudflare belum tersedia.');
 return data.text as string;
 }finally{clearTimeout(timeout);signal?.removeEventListener('abort',abort)}
}
export async function scanImage(file:File){
 const url=URL.createObjectURL(file);
 try{
  const image=new Image();image.src=url;await image.decode();
  const canvas=document.createElement('canvas'),scale=Math.min(1,1800/Math.max(image.width,image.height));
  canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Foto tidak dapat dibuka.');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  for(const quality of [.87,.72,.55,.38]){const data=canvas.toDataURL('image/jpeg',quality).split(',')[1];if(data.length<1050000)return data}
  throw new Error('Foto terlalu besar. Coba potong per halaman.');
 }finally{URL.revokeObjectURL(url)}
}
