'use client';
import {useEffect,useRef,useState,type PointerEvent} from 'react';
import {ArrowDown,ArrowDownRight,ArrowLeft,ArrowRight,ArrowUpRight,BookOpen,CalendarDays,Check,CheckCircle2,ChevronLeft,ChevronRight,Cloud,Folder,FolderOpen,House,Layers3,LockKeyhole,Menu,NotebookPen,Plus,Search,ShieldCheck,Sparkles,Type,UserRound,Wifi,X,PanelTop,CalendarCheck2,Smartphone,FileText,CheckSquare,Pin,Paperclip,Image as ImageIcon,Star,MonitorSmartphone} from 'lucide-react';
import {screens,slideOffset,wrapSlide,horizontalDistance} from './landing-model';
import './landing.css';
const notes=[{title:'Rencana minggu ini',desc:'Prioritas, target, dan sedikit ruang untuk diri.',color:'blue',tag:'Rencana'},{title:'Ide yang datang tiba-tiba',desc:'Tidak semua ide perlu langsung jadi kenyataan.',color:'violet',tag:'Ide'},{title:'Daftar bacaan',desc:'Buku dan pelajaran yang ingin kuingat.',color:'green',tag:'Pribadi'}];
const stories=[
 {title:'Tulis tanpa batas pikiran.',desc:'Ruang editor yang bersih untuk catatan singkat, jurnal, checklist, dan ide yang panjang.',icon:NotebookPen,screen:1},
 {title:'Atur ritme harimu.',desc:'Jadwalkan rencana, buat pengingat dan lihat agenda dalam satu ruang yang teratur.',icon:CalendarDays,screen:2},
 {title:'Temukan kembali yang penting.',desc:'Susun catatan dalam folder, tandai favorit, dan temukan lewat pencarian.',icon:FolderOpen,screen:3}
];
const cards=[
 {title:'Catatan untuk segala hal',desc:'Tulis jurnal, daftar belanja, rencana, atau ide dalam editor yang fleksibel.',icon:NotebookPen,kind:'writing'},
 {title:'Agenda yang tidak terlupakan',desc:'Catat jadwal dan pengingat langsung dari catatanmu.',icon:CalendarDays,kind:'calendar'},
 {title:'Lebih rapi, lebih mudah ditemukan',desc:'Folder, tag, favorit, dan pencarian untuk menata semua catatan.',icon:FolderOpen,kind:'folders'},
 {title:'Satu akun, semua perangkat',desc:'Catatan tersimpan di Neon dan tersedia saat masuk dari perangkat lain.',icon:Cloud,kind:'sync'}
];
function Brand(){return <a className="bl-brand" href="/" aria-label="Biru Notes"><img src="/icon-192.png" width="39" height="39" alt=""/><span>biru<span>.</span><small>notes</small></span></a>}
function NoteRows(){return <div className="bl-mini-notes">{notes.map(n=><div className="bl-mini-note" key={n.title}><span className={'bl-mini-icon '+n.color}><NotebookPen size={15}/></span><div><strong>{n.title}</strong><small>{n.desc}</small></div><Pin size={11}/></div>)}</div>}
function CalendarMini(){return <div className="bl-mini-calendar"><div className="bl-cal-heading"><strong>Januari 2027</strong><span><ChevronLeft size={11}/><ChevronRight size={11}/></span></div><div className="bl-calendar-grid">{['S','S','R','K','J','S','M'].map((d,i)=><small key={i}>{d}</small>)}{Array.from({length:31},(_,i)=><span key={i} className={i===6?'picked':i===12||i===19?'marked':''}>{i+1}</span>)}</div></div>}
function Phone({screen=0,compact=false}:{screen?:number;compact?:boolean}){
 const name=screens[screen]||screens[0];
 return <div className={'bl-phone '+(compact?'bl-phone-compact':'')} aria-hidden="true">
  <div className="bl-phone-edge"><div className="bl-phone-screen">
   <div className="bl-phone-status"><strong>9:41</strong><i className="bl-island"/><span><Wifi size={12}/><span className="bl-battery"/></span></div>
   <div className="bl-phone-content">
    <div className="bl-mini-top"><span className="bl-mini-avatar">B</span><span><strong>Ruang Biru</strong><small>Hari ini milikmu.</small></span><span className="bl-mini-circle"><Sparkles size={13}/></span></div>
    {screen===0&&<><h3>Catatan saya</h3><div className="bl-mini-search"><Search size={13}/> Cari catatan...</div><div className="bl-mini-banner"><div><strong>Satu ide,<br/>banyak kemungkinan.</strong><small>Ruang untuk setiap pikiran.</small></div><NotebookPen size={42}/></div><div className="bl-mini-section"><strong>Catatan terbaru</strong><span>3 catatan</span></div><NoteRows/></>}
    {screen===1&&<><div className="bl-mini-section"><span>← Catatan</span><Check size={14}/></div><h3>Rencana minggu ini</h3><small className="bl-mini-date">Pribadi · 7 Januari</small><div className="bl-mini-editor"><div className="bl-toolstrip"><Type size={13}/><strong>B</strong><i>I</i><CheckSquare size={13}/><Paperclip size={13}/><ImageIcon size={13}/></div><strong>Hal yang ingin kulakukan</strong><p>Mulai dari hal sederhana, nikmati setiap prosesnya.</p>{['Tulis rencana harian','Baca 10 halaman','Luangkan waktu untuk keluarga'].map((t,i)=><div className="bl-mini-task" key={t}><span>{i===0?<Check size={10}/>:null}</span>{t}</div>)}<div className="bl-mini-lined"/></div></>}
    {screen===2&&<><h3>Agenda</h3><CalendarMini/><div className="bl-mini-section"><strong>Hari ini</strong><span>2 agenda</span></div><div className="bl-mini-event"><i/><div><b>Rencanakan minggu</b><small>09.00 · Pengingat</small></div><CalendarCheck2 size={16}/></div><div className="bl-mini-event"><i/><div><b>Waktu untuk membaca</b><small>19.00 · Pribadi</small></div><CalendarDays size={16}/></div></>}
    {screen===3&&<><h3>Folder</h3><div className="bl-mini-search"><Search size={13}/> Cari folder...</div><div className="bl-mini-folders">{['Pribadi','Pekerjaan','Ide','Jurnal'].map((f,i)=><div key={f}><Folder color={['#188bea','#8760c9','#1b9b8a','#d99b52'][i]} size={30}/><b>{f}</b><small>{i+2} catatan</small></div>)}</div><div className="bl-mini-section"><strong>Favorit</strong><Star size={13}/></div><NoteRows/></>}
    {screen===4&&<><h3>Akun</h3><div className="bl-mini-profile"><span className="bl-mini-avatar">B</span><strong>Ruang Biru</strong><small>Akun pribadi</small></div><div className="bl-mini-sync"><Cloud size={20}/><div><strong>Tersimpan di Neon</strong><small>Data mengikuti akunmu.</small></div><CheckCircle2 size={14}/></div>{['Personalisasi','Tampilan & penyimpanan','Instal aplikasi'].map(t=><div className="bl-mini-setting" key={t}>{t}<ChevronRight size={13}/></div>)}</>}
   </div>
   <div className="bl-mini-dock"><House size={17}/><Folder size={17}/><span><Plus size={21}/></span><CalendarDays size={17}/><UserRound size={17}/></div><div className="bl-home-indicator"/>
  </div></div><div className="bl-phone-caption">{name}</div>
 </div>
}
function HeroCarousel(){
 const [index,setIndex]=useState(0),[drag,setDrag]=useState(0),[paused,setPaused]=useState(false),[focus,setFocus]=useState(false),[reduce,setReduce]=useState(false),[visible,setVisible]=useState(true);
 const gesture=useRef<{id:number;x:number;y:number;moved:boolean}|null>(null);
 const step=(delta:number)=>setIndex(i=>wrapSlide(i+delta));
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const update=()=>setReduce(media.matches),visibility=()=>setVisible(!document.hidden);update();visibility();media.addEventListener('change',update);document.addEventListener('visibilitychange',visibility);return()=>{media.removeEventListener('change',update);document.removeEventListener('visibilitychange',visibility)}},[]);
 useEffect(()=>{if(paused||focus||reduce||!visible)return;const id=setTimeout(()=>setIndex(i=>wrapSlide(i+1)),6500);return()=>clearTimeout(id)},[index,paused,focus,reduce,visible]);
 function start(e:PointerEvent<HTMLDivElement>){if(e.button!==0||!e.isPrimary)return;gesture.current={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};setPaused(true)}
 function move(e:PointerEvent<HTMLDivElement>){const g=gesture.current;if(!g||g.id!==e.pointerId)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;if(!g.moved&&Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>10){gesture.current=null;setPaused(false);return}if(Math.abs(dx)>8){g.moved=true;e.currentTarget.setPointerCapture(e.pointerId);setDrag(Math.max(-160,Math.min(160,dx)))}}
 function end(e:PointerEvent<HTMLDivElement>,cancel=false){const g=gesture.current;if(!g||g.id!==e.pointerId)return;const dx=e.clientX-g.x;if(!cancel&&g.moved&&Math.abs(dx)>38)step(dx<0?1:-1);gesture.current=null;setDrag(0);setPaused(false);if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)}
 return <div className="bl-carousel" role="region" aria-roledescription="carousel" aria-label="Pratinjau aplikasi Biru" onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>{if(!gesture.current)setPaused(false)}} onFocus={()=>setFocus(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocus(false)}} onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}}}>
  <div className={'bl-phone-stage '+(drag?'dragging':'')} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={e=>end(e,true)} onPointerLeave={e=>{if(gesture.current&&!gesture.current.moved)end(e,true)}} style={{'--drag':drag+'px'} as React.CSSProperties}>
   {screens.map((s,i)=>{const offset=slideOffset(i,index);return <div className={'bl-phone-slide '+(offset===0?'current':'')+(Math.abs(offset)===2?' far':'')} style={{'--slot':offset,'--abs':Math.abs(offset)} as React.CSSProperties} key={s} data-screen={s} aria-hidden={offset!==0}><Phone screen={i}/></div>})}
  </div>
  <div className="bl-carousel-controls"><button onClick={()=>step(-1)} aria-label="Pratinjau sebelumnya"><ChevronLeft size={20}/></button><span aria-live="polite" className="bl-carousel-name">{screens[index]}</span><button onClick={()=>step(1)} aria-label="Pratinjau berikutnya"><ChevronRight size={20}/></button></div>
 </div>
}
function BentoPreview({kind}:{kind:string}){
 if(kind==='writing')return <div className="bl-bento-writing"><div className="bl-floating-editor"><div className="bl-toolstrip"><Type size={16}/><b>B</b><i>I</i><CheckSquare size={16}/><Paperclip size={16}/><ImageIcon size={16}/></div><b>Hal kecil, ide besar.</b><p>Catat apa yang berarti hari ini.</p><div className="bl-line-stack"><i/><i/><i/></div><div className="bl-todo"><span><Check size={13}/></span> Tulis ide pertamamu</div></div><span className="bl-float-icon"><NotebookPen/></span></div>;
 if(kind==='calendar')return <div className="bl-bento-calendar"><CalendarMini/><span className="bl-floating-schedule"><CalendarCheck2 size={17}/><span><b>Agenda hari ini</b><small>Jangan lewatkan rencanamu.</small></span></span></div>;
 if(kind==='folders')return <div className="bl-bento-folders">{['Jurnal','Pekerjaan','Ide'].map((x,i)=><div key={x}><Folder size={25}/><span><b>{x}</b><small>{i+2} catatan</small></span><ChevronRight size={14}/></div>)}</div>;
 return <div className="bl-bento-sync"><div><Smartphone size={48}/></div><span><Cloud size={31}/></span><div><MonitorSmartphone size={48}/></div><small><CheckCircle2 size={16}/> Tersimpan di Neon</small></div>
}
export default function Landing(){
 const root=useRef<HTMLDivElement>(null),[mobileMenu,setMobileMenu]=useState(false),[story,setStory]=useState(0);
 useEffect(()=>{if(window.matchMedia('(display-mode: standalone)').matches||(navigator as Navigator&{standalone?:boolean}).standalone){window.location.replace('/app/'+window.location.search);return}},[]);
 useEffect(()=>{
  if(new URLSearchParams(window.location.search).has('note'))window.location.replace('/app/'+window.location.search);
 },[]);
 useEffect(()=>{
  let cancelled=false,ctx:{revert:()=>void}|undefined,mm:ReturnType<typeof import('gsap').gsap.matchMedia>|undefined;
  // The static layout remains fully usable before GSAP loads or with reduced motion.
  Promise.all([import('gsap'),import('gsap/ScrollTrigger')]).then(([{gsap},{ScrollTrigger}])=>{
   if(cancelled||!root.current)return;gsap.registerPlugin(ScrollTrigger);const el=root.current;
   ctx=gsap.context(()=>{
    mm=gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)',()=>{
     gsap.fromTo('.bl-hero-copy',{y:0},{y:75,ease:'none',scrollTrigger:{trigger:'.bl-hero',start:'top top',end:'bottom top',scrub:1}});
     gsap.to('.bl-hero-glow',{yPercent:26,scale:1.13,ease:'none',scrollTrigger:{trigger:'.bl-hero',start:'top top',end:'bottom top',scrub:1}});
     gsap.fromTo('.bl-carousel-wrap',{y:0},{y:-36,ease:'none',scrollTrigger:{trigger:'.bl-hero',start:'top top',end:'bottom top',scrub:1}});
     gsap.utils.toArray<HTMLElement>('.bl-reveal').forEach(node=>gsap.fromTo(node,{opacity:0,y:26},{opacity:1,y:0,duration:.72,ease:'power2.out',scrollTrigger:{trigger:node,start:'top 90%',once:true}}));
    });
    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)',()=>{
     const storyPin=el.querySelector<HTMLElement>('.bl-story-pin'),storySection=el.querySelector<HTMLElement>('.bl-story-section'),horizontal=el.querySelector<HTMLElement>('.bl-horizontal'),track=el.querySelector<HTMLElement>('.bl-horizontal-track');
     if(storyPin&&storySection){
      const tl=gsap.timeline({scrollTrigger:{trigger:storySection,start:'top top',end:()=>'+='+Math.round(innerHeight*1.65),pin:storyPin,scrub:.6,invalidateOnRefresh:true,onUpdate:s=>setStory(Math.min(stories.length-1,Math.floor(s.progress*stories.length)))}});
      tl.fromTo('.bl-story-orb',{scale:.85,rotation:-7},{scale:1.12,rotation:10,duration:3,ease:'none'});
     }
     if(horizontal&&track){horizontal.classList.add('bl-scroll-pinned');const distance=()=>horizontalDistance(track.scrollWidth,horizontal.clientWidth);
      gsap.to(track,{x:()=>-distance(),ease:'none',scrollTrigger:{trigger:horizontal,start:'top top',pin:true,scrub:.75,end:()=>'+='+Math.max(1,distance()),invalidateOnRefresh:true}});
     return()=>horizontal.classList.remove('bl-scroll-pinned');
     }
    });
   },el);ScrollTrigger.refresh();
  }).catch(()=>{/* Native mobile scroll and static desktop content are the fallback. */});
  return()=>{cancelled=true;mm?.revert();ctx?.revert()};
 },[]);
 return <div ref={root} className="bl-page">
 <header className="bl-header"><div className="bl-nav"><Brand/><nav className={mobileMenu?'open':''} aria-label="Navigasi landing"><a href="#fitur" onClick={()=>setMobileMenu(false)}>Fitur</a><a href="#cara-kerja" onClick={()=>setMobileMenu(false)}>Cara kerja</a><a href="#keamanan" onClick={()=>setMobileMenu(false)}>Keamanan</a></nav><div className="bl-nav-actions"><a className="bl-nav-login" href="/app/">Masuk</a><a className="bl-cta bl-nav-cta" href="/app/">Buka Biru <ArrowUpRight size={16}/></a><button className="bl-menu" aria-label={mobileMenu?'Tutup menu':'Buka menu'} aria-expanded={mobileMenu} onClick={()=>setMobileMenu(v=>!v)}>{mobileMenu?<X/>:<Menu/>}</button></div></div></header>
 <main>
 <section className="bl-hero"><div className="bl-hero-glow"/><div className="bl-hero-copy"><h1>Ruang untuk<br/><span>setiap pikiran.</span></h1><p>Ide, catatan, dan rencana harian. Semua tersusun dalam satu ruang yang tenang, sederhana, dan selalu bersamamu.</p><div className="bl-hero-buttons"><a className="bl-cta" href="/app/">Mulai mencatat <ArrowUpRight size={19}/></a><a className="bl-ghost" href="#fitur">Lihat fitur <ArrowDown size={16}/></a></div><span className="bl-hero-footnote"><CheckCircle2 size={14}/> Satu akun, catatan di seluruh perangkat.</span></div><div className="bl-carousel-wrap"><HeroCarousel/></div></section>
 <section id="fitur" className="bl-features bl-container"><div className="bl-section-heading bl-reveal"><div><h2>Hal kecil.<br/> <span>Kemungkinan besar.</span></h2></div><p>Semua yang kamu butuhkan untuk mencatat, merencanakan, dan menjalani hari dengan lebih terarah.</p></div><div className="bl-bento">{cards.map((card,i)=><article className={'bl-bento-card bl-reveal card-'+card.kind} key={card.kind}><div className="bl-bento-copy"><span className="bl-feature-icon"><card.icon size={22}/></span><h3>{card.title}</h3><p>{card.desc}</p></div><BentoPreview kind={card.kind}/></article>)}</div></section>
 <section id="cara-kerja" className="bl-story-section"><div className="bl-story-pin"><div className="bl-story-inner bl-container"><div className="bl-story-copy"><h2>Hari yang lebih<br/><span>terarah.</span></h2><div className="bl-story-steps">{stories.map((s,i)=><button className={story===i?'active':''} onClick={()=>setStory(i)} key={s.title} aria-pressed={story===i}><span className="bl-story-icon"><s.icon size={21}/></span><span><strong>{s.title}</strong><small>{s.desc}</small></span><ChevronRight size={18}/></button>)}</div></div><div className="bl-story-art"><div className="bl-story-orb"/><div className="bl-story-phone" key={story}><Phone screen={stories[story].screen}/></div><span className="bl-story-tag"><CheckCircle2 size={16}/> {screens[stories[story].screen]}</span></div></div></div></section>
 <section className="bl-horizontal" aria-label="Fitur Biru lainnya"><div className="bl-horizontal-heading bl-container"><h2>Lebih dari catatan.</h2><p>Ruang kecil untuk menjalani hari dengan lebih mudah.</p></div><div className="bl-horizontal-scroll"><div className="bl-horizontal-track">{[{icon:Search,title:'Cari dalam sekejap',body:'Temukan catatan dan tag dengan cepat.',art:'search'},{icon:CheckSquare,title:'Daftar tugas',body:'Ubah rencana menjadi langkah kecil yang bisa diselesaikan.',art:'todo'},{icon:LockKeyhole,title:'Catatan pribadi',body:'Kunci catatan yang ingin kamu jaga lebih pribadi.',art:'lock'},{icon:Paperclip,title:'Lampiran',body:'Tambahkan dokumen, gambar, dan file ke catatan.',art:'file'},{icon:Star,title:'Selalu dalam jangkauan',body:'Sematkan dan tandai catatan favoritmu.',art:'star'}].map(c=><article className={'bl-horizontal-card horizontal-'+c.art} key={c.art}><span className="bl-horizontal-icon"><c.icon size={25}/></span><div className="bl-horizontal-art"><c.icon size={96} strokeWidth={1.1}/><span/><i/></div><h3>{c.title}</h3><p>{c.body}</p></article>)}</div></div><div className="bl-horizontal-hint bl-container"><span>Geser untuk menjelajahi</span><ArrowRight size={17}/></div></section>
 <section id="keamanan" className="bl-privacy bl-container bl-reveal"><div className="bl-privacy-art"><div className="bl-shield"><ShieldCheck size={84} strokeWidth={1.35}/></div><span className="bl-privacy-chip"><Cloud size={19}/> Neon PostgreSQL</span></div><div><h2>Catatanmu.<br/><span>Ruang pribadimu.</span></h2><p>Setiap akun memiliki ruang catatannya sendiri. Masuk dengan email, dan akses data yang tersimpan di Neon dari perangkat yang kamu gunakan.</p><div className="bl-privacy-list"><span><ShieldCheck size={20}/> Data terpisah per akun</span><span><LockKeyhole size={20}/> Autentikasi email</span><span><Cloud size={20}/> Penyimpanan cloud terpusat</span></div></div></section>
 <section className="bl-final bl-reveal"><img src="/icon-192.png" alt="" width="74" height="74"/><h2>Mulai dari satu<br/> <span>halaman.</span></h2><p>Ruang untuk ide dan perjalananmu, setiap hari.</p><a className="bl-cta" href="/app/">Buka Biru Notes <ArrowUpRight size={20}/></a></section>
 </main><footer className="bl-footer bl-container"><Brand/><span>Ruang untuk setiap ide.</span><a href="/app/">Masuk ke aplikasi <ArrowUpRight size={16}/></a></footer>
 </div>
}
