import {neon} from '@neondatabase/serverless';
const MAX_BYTES=12*1024*1024;
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff'}});
const isString=(v,max=1000000)=>typeof v==='string'&&v.length<=max;
const timestamp=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
const optionalTimestamp=v=>v===undefined||v===null||timestamp(v);
const optionalDate=v=>v===undefined||v===null||v===''||(typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v);
const optionalPriority=v=>v===undefined||['low','normal','high'].includes(v);
const validTask=t=>t&&isString(t.id,512)&&isString(t.text,100000)&&typeof t.done==='boolean'&&optionalDate(t.dueDate)&&optionalPriority(t.priority);
const base64=(s,max)=>isString(s,max)&&s.length>0&&s.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(s);
const fileMimes=new Set(['application/pdf','text/plain','text/csv','text/markdown','image/png','image/jpeg','image/webp','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.openxmlformats-officedocument.presentationml.presentation']);
const validAttachment=a=>a&&isString(a.id,512)&&isString(a.name,200)&&fileMimes.has(a.mime)&&Number.isInteger(a.size)&&a.size>0&&a.size<=1048576&&base64(a.data,1398104)&&a.data.length===4*Math.ceil(a.size/3)&&a.size===a.data.length/4*3-(a.data.endsWith('==')?2:a.data.endsWith('=')?1:0);
const validAttachments=a=>a===undefined||Array.isArray(a)&&a.length<=64&&a.every(validAttachment)&&a.reduce((s,v)=>s+v.size,0)<=2097152;
const validVersion=v=>v&&isString(v.id,512)&&timestamp(v.at)&&isString(v.title,10000)&&isString(v.body,350000)&&Array.isArray(v.tags)&&v.tags.length<=1000&&v.tags.every(t=>isString(t,10000))&&Array.isArray(v.tasks)&&v.tasks.length<=10000&&v.tasks.every(validTask);
const validVersions=v=>v===undefined||Array.isArray(v)&&v.length<=8&&v.every(validVersion)&&JSON.stringify(v).length<=350000;
const validLock=l=>l===undefined||l===null||l&&l.v===1&&base64(l.salt,24)&&l.salt.length===24&&base64(l.iv,16)&&l.iv.length===16&&base64(l.cipher,MAX_BYTES);
export function validSettings(s){
  if(s===undefined)return true;
  if(!s||typeof s!=='object'||Array.isArray(s))return false;
  const validators={name:v=>typeof v==='string'&&v.length>=1&&v.length<=50&&v===v.trim()&&!/[\u0000-\u001f\u007f]/.test(v),photo:v=>v===null||(typeof v==='string'&&v.length<=96000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(v)&&base64(v.slice(23),96000)&&v.slice(23).startsWith('/9j/')),dark:v=>typeof v==='boolean',sidebar:v=>typeof v==='boolean',motion:v=>typeof v==='boolean',view:v=>['list','grid'].includes(v),sort:v=>['recent','oldest','title'].includes(v),accent:v=>['blue','teal','violet'].includes(v),font:v=>['system','serif','mono'].includes(v),fontSize:v=>['normal','large','compact'].includes(v)};
  return Object.entries(s).every(([k,v])=>Object.hasOwn(validators,k)&&validators[k](v));
}
export function validWorkspace(w){
  if(!w||!validSettings(w.settings)||!Array.isArray(w.notes)||!Array.isArray(w.folders)||w.notes.length>10000||w.folders.length>2000)return false;
  const noteIds=new Set(),folderIds=new Set();
  for(const n of w.notes){
    if(!n||!isString(n.id,512)||!n.id||noteIds.has(n.id)||!isString(n.title,10000)||!isString(n.body,MAX_BYTES)||!isString(n.folder,512)||!Array.isArray(n.tags)||n.tags.length>1000||!n.tags.every(t=>isString(t,10000))||typeof n.pinned!=='boolean'||!timestamp(n.updated)||!Array.isArray(n.tasks)||n.tasks.length>10000||!n.tasks.every(t=>t&&isString(t.id,512)&&isString(t.text,100000)&&typeof t.done==='boolean'&&optionalDate(t.dueDate)&&optionalPriority(t.priority))||!optionalDate(n.eventDate)||!optionalTimestamp(n.reminderAt)||!optionalTimestamp(n.archivedAt)||!optionalTimestamp(n.trashedAt)||(n.favorite!==undefined&&typeof n.favorite!=='boolean'))return false;
    if(!validAttachments(n.attachments)||!validVersions(n.versions)||!validLock(n.locked))return false;
    if(n.locked&&(n.body||n.tags.length||n.tasks.length||n.attachments?.length||n.versions?.length||n.eventDate||n.reminderAt||!n.title.startsWith('Catatan terkunci')))return false;
    noteIds.add(n.id);
  }
  for(const f of w.folders){if(!f||!isString(f.id,512)||!f.id||folderIds.has(f.id)||!isString(f.name,10000)||!isString(f.color,100)||(f.parent!==undefined&&!isString(f.parent,512)))return false;folderIds.add(f.id)}
  return true;
}
export async function syncApi(request,env,queryFactory=neon,user=null){
  if(request.method!=='POST')return json({error:'Method not allowed'},405);
  if(!user)return json({error:'Silakan masuk ke akun Biru.'},401);
  const origin=request.headers.get('origin');
  if((origin&&origin!==new URL(request.url).origin)||request.headers.get('sec-fetch-site')==='cross-site')return json({error:'Forbidden'},403);
  if(!env.DATABASE_URL)return json({error:'Database belum terhubung.'},503);
  if(!request.headers.get('content-type')?.toLowerCase().includes('application/json'))return json({error:'JSON required'},415);
  if(Number(request.headers.get('content-length')||0)>MAX_BYTES)return json({error:'Ukuran workspace melebihi batas cloud 12 MB.'},413);
  let data;
  try{
    const reader=request.body?.getReader();if(!reader)return json({error:'Body required'},400);
    const decoder=new TextDecoder(),parts=[];let size=0;
    while(true){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.byteLength;if(size>MAX_BYTES){await reader.cancel();return json({error:'Ukuran workspace melebihi batas cloud 12 MB.'},413)}parts.push(decoder.decode(chunk.value,{stream:true}))}
    parts.push(decoder.decode());data=JSON.parse(parts.join(''));
  }catch{return json({error:'Data JSON tidak valid.'},400)}
  if(!data||typeof data!=='object')return json({error:'Data tidak valid.'},400);
  try{
    const sql=queryFactory(env.DATABASE_URL);
    if(data.action==='read'){
      const known=Number.isSafeInteger(data.knownVersion)&&data.knownVersion>=0?data.knownVersion:0;
      const rows=await sql`SELECT version, CASE WHEN version = ${known} THEN NULL ELSE payload END AS payload, updated_at FROM biru_workspaces WHERE owner_id = ${user.id}`;
      if(!rows.length)return json({user,version:0,workspace:null,updatedAt:null});
      return json({user,version:Number(rows[0].version),workspace:rows[0].payload,updatedAt:rows[0].updated_at});
    }
    if(data.action==='write'){
      const v=data.expectedVersion;
      if(!Number.isSafeInteger(v)||v<0||!validWorkspace(data.workspace))return json({error:'Data catatan tidak valid.'},400);
      const payload=JSON.stringify({notes:data.workspace.notes,folders:data.workspace.folders,...(data.workspace.settings!==undefined?{settings:data.workspace.settings}:{})});
      const result=v===0
        ?await sql`INSERT INTO biru_workspaces (owner_id,version,payload) VALUES (${user.id},1,${payload}::jsonb) ON CONFLICT (owner_id) DO NOTHING RETURNING version,updated_at`
        :await sql`UPDATE biru_workspaces SET version=version+1,payload=payload || ${payload}::jsonb,updated_at=now() WHERE owner_id=${user.id} AND version=${v} RETURNING version,updated_at`;
      if(!result.length)return json({error:'Versi cloud berubah. Sinkronisasi ulang diperlukan.'},409);
      return json({user,version:Number(result[0].version),updatedAt:result[0].updated_at});
    }
    return json({error:'Aksi tidak valid.'},400);
  }catch(error){console.error('Biru cloud sync failed',error?.code||error?.name||'unknown');return json({error:'Database sedang tidak tersedia. Perubahan belum tersimpan ke Neon.'},503)}
}
