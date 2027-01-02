'use strict';
if (matchMedia('(display-mode: standalone)').matches || navigator.standalone || new URLSearchParams(location.search).has('note')) location.replace('/app/'+location.search);
const $=(q)=>document.querySelector(q);
const $$=(q)=>Array.from(document.querySelectorAll(q));
const menu=$('#menu-button'),panel=$('#menu-panel');
function toggleMenu(open){menu.setAttribute('aria-expanded',String(open));panel.hidden=!open}
menu.addEventListener('click',()=>toggleMenu(panel.hidden));
panel.addEventListener('click',e=>{if(e.target.closest('a'))toggleMenu(false)});
document.addEventListener('click',e=>{if(!e.target.closest('.menu-wrap'))toggleMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){toggleMenu(false);menu.focus()}});
const cases={
 pribadi:{title:'Ruang untuk dirimu sendiri',text:'Tulis refleksi, simpan jurnal, dan kumpulkan ide yang ingin kamu ingat.',icon:'◎',className:'personal',chips:['Jurnal','Favorit','Tag'],count:'Catatan pribadi',left:['Catatan belajar','Rangkuman dan ide baru agar mudah dipelajari kembali.','#Belajar'],right:['Pekerjaan','Kelola catatan proyek dan daftar tugas harian.','#Pekerjaan']},
 kerja:{title:'Pekerjaan lebih terarah',text:'Rangkuman meeting, daftar tugas, dan catatan proyek dalam satu tempat.',icon:'▣',className:'',chips:['Folder','Checklist','Pengingat'],count:'Catatan pekerjaan',left:['Jurnal pribadi','Simpan momen dan refleksi yang ingin kamu ingat.','#Jurnal'],right:['Catatan belajar','Kumpulkan rangkuman, ide, dan referensi untuk dipelajari kembali.','#Belajar']},
 belajar:{title:'Belajar dengan lebih fokus',text:'Rangkum materi, susun referensi, dan jadwalkan waktu belajar dalam satu ruang.',icon:'✎',className:'study',chips:['Rangkuman','Pencarian','Agenda'],count:'Catatan belajar',left:['Pekerjaan','Susun prioritas dan simpan hasil diskusi.','#Pekerjaan'],right:['Jurnal pribadi','Catat perkembangan dan refleksi keseharian.','#Jurnal']}
};
function activateTab(button,group){group.forEach(b=>{b.setAttribute('aria-selected',String(b===button));b.tabIndex=b===button?0:-1})}
function wireTabs(group,select){group.forEach((btn,i)=>{btn.addEventListener('click',()=>{activateTab(btn,group);select(btn)});btn.addEventListener('keydown',e=>{let k;if(e.key==='ArrowRight')k=(i+1)%group.length;else if(e.key==='ArrowLeft')k=(i+group.length-1)%group.length;else if(e.key==='Home')k=0;else if(e.key==='End')k=group.length-1;else return;e.preventDefault();group[k].click();group[k].focus()})})}
wireTabs($$('[data-case]'),btn=>{
 const c=cases[btn.dataset.case];$('#case-gradient').className='case-gradient '+c.className;$('#case-icon').replaceChildren(btn.querySelector('svg').cloneNode(true));$('#case-title').textContent=c.title;$('#case-text').textContent=c.text;$('#case-count').textContent=c.count;
 $('#case-chips').replaceChildren(...c.chips.map(v=>{const n=document.createElement('span');n.textContent=v;return n}));
 ['title','text','tag'].forEach((v,i)=>{$('#left-'+v).textContent=c.left[i];$('#right-'+v).textContent=c.right[i]})
});
const checks=$$('.demo-task-list input');
function updateProgress(){const n=checks.filter(el=>el.checked).length;$('#progress-label').textContent=n+' dari '+checks.length+' selesai';$('#progress-bar').style.width=(100*n/checks.length)+'%'}
checks.forEach(c=>c.addEventListener('change',updateProgress));
const editor=$('.editable-text');
$$('[data-cmd]').forEach(b=>{b.addEventListener('mousedown',e=>e.preventDefault());b.addEventListener('click',()=>{editor.focus();document.execCommand(b.dataset.cmd,false,null)})});
const events={'4':[['Rencana mingguan','08.30']],'5':[['Tulis jurnal','19.00']],'6':[['Meeting proyek','09.00'],['Review to-do','14.00']],'7':[['Review catatan','11.00']],'8':[['Rangkuman minggu ini','16.00']],'9':[],'10':[]};
const days=['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'];
$$('[data-day]').forEach(b=>{b.setAttribute('aria-pressed',String(b.classList.contains('day-active')));b.addEventListener('click',()=>{const d=b.dataset.day;$$('[data-day]').forEach(x=>{x.classList.toggle('day-active',x===b);x.setAttribute('aria-pressed',String(x===b))});$('#day-label').textContent=days[Number(d)-4]+', '+d+' Januari';const list=events[d];$('#day-count').textContent=list.length+' agenda';const rows=list.map(([title,time],i)=>{const row=document.createElement('div'),dot=document.createElement('span'),name=document.createElement('b'),t=document.createElement('span');dot.className='event-dot'+(i?' alt':'');name.textContent=title;t.textContent=time;row.append(dot,name,t);return row});if(!rows.length){const row=document.createElement('div');row.className='empty-day';row.textContent='Tidak ada agenda terjadwal.';rows.push(row)}$('#day-list').replaceChildren(...rows)})});
const platforms={android:['Buka Biru Notes melalui Chrome.','Ketuk menu tiga titik, pilih Tambahkan ke layar utama atau Instal aplikasi.','Buka Biru melalui icon di layar utama.'],ios:['Buka Biru Notes melalui Safari.','Ketuk ikon Bagikan, lalu pilih Tambah ke Layar Utama.','Ketuk Tambah dan buka Biru melalui icon aplikasi.'],desktop:['Buka Biru Notes melalui browser yang mendukung PWA.','Cari opsi Instal aplikasi pada bilah alamat atau menu browser.','Buka Biru melalui daftar aplikasi atau shortcut.']};
wireTabs($$('[data-platform]'),b=>{$('#install-steps').replaceChildren(...platforms[b.dataset.platform].map(v=>{const li=document.createElement('li');li.textContent=v;return li}))});


// Duplicate the three existing previews only for a seamless, hidden wraparound.
const scene=$('.hero-scene'),originals=[...scene.querySelectorAll(':scope > .device-card')];
const fade=scene.querySelector('.hero-bottom-fade'),cards=[...originals];
for(const original of originals){const clone=original.cloneNode(true);clone.dataset.clone='true';clone.setAttribute('aria-hidden','true');scene.insertBefore(clone,fade);cards.push(clone)}
let current=1,gesture=null,hovered=false,focusPaused=false,userPaused=false,visible=true,timer=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),controls=$('.hero-controls'),auto=$('.hero-auto');
const AUTOPLAY_MS=5500;
function showSlide(next){current=((next%cards.length)+cards.length)%cards.length;cards.forEach((card,index)=>{let slot=(index-current+cards.length)%cards.length;if(slot>2)slot-=cards.length;card.dataset.slot=slot;card.style.setProperty('--slot',slot);card.style.setProperty('--center',slot===0?1:0);card.setAttribute('aria-hidden',String(slot!==0))})}
function schedule(){clearTimeout(timer);if(userPaused||reduced.matches||document.hidden||hovered||focusPaused||!visible||gesture)return;timer=setTimeout(()=>{showSlide(current+1);schedule()},AUTOPLAY_MS)}
function advance(delta){showSlide(current+delta);schedule()}
showSlide(current);
scene.classList.add('hero-carousel-ready');
const arrows=$$('.hero-arrow');arrows[0].addEventListener('click',()=>advance(-1));arrows[1].addEventListener('click',()=>advance(1));
auto.addEventListener('click',()=>{userPaused=!userPaused;auto.setAttribute('aria-pressed',String(userPaused));auto.setAttribute('aria-label',userPaused?'Lanjutkan slide otomatis':'Jeda slide otomatis');schedule()});
function refreshReduced(){auto.hidden=reduced.matches;schedule()}
reduced.addEventListener('change',refreshReduced);refreshReduced();
for(const region of [scene,controls]){
 region.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hovered=true;schedule()}});
 region.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hovered=false;schedule()}});
 region.addEventListener('focusin',()=>{focusPaused=!!document.activeElement?.matches(':focus-visible');schedule()});
 region.addEventListener('focusout',()=>{focusPaused=false;schedule()});
}
document.addEventListener('visibilitychange',schedule);
if('IntersectionObserver' in window){new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()},{threshold:.15}).observe(scene)}
scene.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();advance(e.key==='ArrowRight'?1:-1)}});
scene.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;gesture={x:e.clientX,y:e.clientY,id:e.pointerId};scene.setPointerCapture(e.pointerId);schedule()});
scene.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)){scene.classList.add('is-dragging');scene.style.setProperty('--drag-x',Math.max(-120,Math.min(120,dx))+'px')}});
function finishGesture(e,cancel=false){if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;scene.classList.remove('is-dragging');scene.style.setProperty('--drag-x','0px');if(!cancel&&Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy)*1.2)advance(dx<0?1:-1);else schedule()}
scene.addEventListener('pointerup',e=>finishGesture(e));scene.addEventListener('pointercancel',e=>finishGesture(e,true));scene.addEventListener('lostpointercapture',e=>finishGesture(e,true));
schedule();
// Motion stays on the original layout, and does not affect the editor, calendar or account.
if(window.gsap&&window.ScrollTrigger){
 gsap.registerPlugin(ScrollTrigger);
 const media=gsap.matchMedia();
 media.add('(prefers-reduced-motion: no-preference)',()=>{
  gsap.to('.hero-copy',{y:36,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:.8}});
  gsap.to('.hero-scene',{y:-22,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:.8}});
  gsap.utils.toArray('.section-head,.showcase,.privacy-scene,.install-copy,.phone-stage,.final-cta').forEach(el=>gsap.fromTo(el,{opacity:0,y:16},{opacity:1,y:0,duration:.65,ease:'power2.out',scrollTrigger:{trigger:el,start:'top 94%',once:true}}));
 });
 media.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)',()=>{
  // Pin the original editor/agenda showcase only briefly, without introducing new content.
  gsap.to('.editor-showcase .fine-grid',{opacity:.65,scrollTrigger:{trigger:'.editor-showcase',start:'top 20%',end:'+=160',pin:'.editor-showcase',scrub:.5}});
  gsap.to('.phone-stage .phone',{rotation:0,scrollTrigger:{trigger:'.install-section',start:'top 65%',end:'bottom 70%',scrub:.75}});
 });
}
