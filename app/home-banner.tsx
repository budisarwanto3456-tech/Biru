'use client';
import {useEffect,useRef,useState} from 'react';

export const HOME_SLIDES=[
 {title:'Satu ide, banyak kemungkinan.',body:'Simpan hal kecil yang berarti sebelum terlupakan.',theme:'ocean',art:'/banner-art/ocean.webp'},
 {title:'Mulai dari satu halaman.',body:'Tuliskan rencana, pikiran, dan inspirasi hari ini.',theme:'indigo',art:'/banner-art/indigo.webp'},
 {title:'Hari ini lebih terarah.',body:'Atur tugas dan agenda di satu tempat.',theme:'teal',art:'/banner-art/teal.webp'},
 {title:'Simpan yang berharga.',body:'Catatan favoritmu selalu mudah ditemukan.',theme:'plum',art:'/banner-art/plum.webp'},
 {title:'Ruang untuk tumbuh.',body:'Refleksikan perjalananmu, satu catatan setiap hari.',theme:'sky',art:'/banner-art/sky.webp'},
] as const;
export function nextSlide(index:number,delta=1){return (index+delta+HOME_SLIDES.length)%HOME_SLIDES.length}
export default function HomeBanner({motion}:{motion:boolean}){
 const [index,setIndex]=useState(0),[paused,setPaused]=useState(false),[hidden,setHidden]=useState(false),[reduced,setReduced]=useState(false);
 const touch=useRef<{x:number;y:number}|null>(null);
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const update=()=>setReduced(media.matches),visibility=()=>setHidden(document.hidden);update();visibility();media.addEventListener('change',update);document.addEventListener('visibilitychange',visibility);return()=>{media.removeEventListener('change',update);document.removeEventListener('visibilitychange',visibility)}},[]);
 useEffect(()=>{if(!motion||paused||hidden||reduced)return;const timer=window.setTimeout(()=>setIndex(i=>nextSlide(i)),5000);return()=>window.clearTimeout(timer)},[index,motion,paused,hidden,reduced]);
 return <section className="home-banner" aria-roledescription="carousel" aria-label="Inspirasi harian" tabIndex={0} onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)} onFocus={()=>setPaused(true)} onBlur={()=>setPaused(false)} onKeyDown={e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();setIndex(i=>nextSlide(i,e.key==='ArrowRight'?1:-1))}}} onTouchStart={e=>{const t=e.touches[0];touch.current={x:t.clientX,y:t.clientY};setPaused(true)}} onTouchEnd={e=>{const start=touch.current;touch.current=null;setPaused(false);if(!start)return;const t=e.changedTouches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy)*1.4)setIndex(i=>nextSlide(i,dx<0?1:-1))}} onTouchCancel={()=>{touch.current=null;setPaused(false)}}>
 {HOME_SLIDES.map((slide,i)=><article key={slide.theme} className={`home-banner-slide ${slide.theme} ${i===index?'active':''}`} aria-hidden={i!==index} aria-label={`${i+1} dari ${HOME_SLIDES.length}`}><div className="home-banner-copy"><h2>{slide.title}</h2><p>{slide.body}</p></div><div className="home-banner-haze" aria-hidden="true"/><div className="home-banner-art" aria-hidden="true"><img src={slide.art} alt="" width={384} height={384} decoding="async" draggable={false}/></div></article>)}
 </section>
}
