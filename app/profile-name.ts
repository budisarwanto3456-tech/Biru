const key=(id:string)=>'biru-profile-name-v1:'+id;
export function normalizeProfileName(value:unknown):string|null{
 if(typeof value!=='string')return null;
 const name=value.trim().replace(/\s+/g,' ');
 return name.length>=1&&name.length<=50&&!/[\u0000-\u001f\u007f]/.test(name)?name:null;
}
export function loadProfileName(id:string,storage:Pick<Storage,'getItem'>=localStorage):string|null{
 try{return normalizeProfileName(storage.getItem(key(id)))}catch{return null}
}
export function defaultProfileName(name:string,email:string){
 const candidate=(name||email||'').split('@')[0].replace(/[._+-]+/g,' ').trim();
 return normalizeProfileName(candidate.slice(0,50))||'Pengguna Biru';
}
