export const screens=['Beranda','Catatan','Agenda','Folder','Akun'] as const;
export function wrapSlide(index:number,length=screens.length){return ((index%length)+length)%length}
export function slideOffset(index:number,current:number,length=screens.length){
 let delta=wrapSlide(index-current,length);if(delta>Math.floor(length/2))delta-=length;return delta;
}
export function horizontalDistance(scrollWidth:number,clientWidth:number){return Math.max(0,scrollWidth-clientWidth)}
