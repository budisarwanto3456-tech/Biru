// A small, account-scoped device preference. Never part of the notes payload.
const key=(accountId:string)=>'biru-profile-photo-v1:'+accountId;
const maxPhoto=96_000;
export function validProfilePhoto(value:unknown):value is string{return typeof value==='string'&&value.length<=maxPhoto&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)}
export function loadProfilePhoto(accountId:string,storage:Pick<Storage,'getItem'>=localStorage):string|null{try{const value=storage.getItem(key(accountId));return validProfilePhoto(value)?value:null}catch{return null}}
export function saveProfilePhoto(accountId:string,value:string|null,storage:Pick<Storage,'setItem'|'removeItem'>=localStorage){if(value===null)storage.removeItem(key(accountId));else{if(!validProfilePhoto(value))throw Error('Foto tidak valid.');storage.setItem(key(accountId),value)}}
export async function prepareProfilePhoto(file:File):Promise<string>{
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size===0||file.size>10*1024*1024)throw Error('Pilih foto JPG, PNG atau WebP maksimal 10 MB.');
 const url=URL.createObjectURL(file);
 try{const img=new Image();img.src=url;await img.decode();const w=img.naturalWidth,h=img.naturalHeight;if(!w||!h||w*h>50_000_000)throw Error('Dimensi foto terlalu besar.');const size=Math.min(w,h),canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Foto tidak dapat diproses.');ctx.fillStyle='#f0f5fa';ctx.fillRect(0,0,256,256);ctx.drawImage(img,(w-size)/2,(h-size)/2,size,size,0,0,256,256);for(const quality of [.85,.72,.55,.4]){const data=canvas.toDataURL('image/jpeg',quality);if(validProfilePhoto(data))return data}throw Error('Foto terlalu besar setelah diproses.')}finally{URL.revokeObjectURL(url)}
}
