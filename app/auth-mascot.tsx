'use client';
import {useEffect,useId,useRef,useState,type CSSProperties} from 'react';

export type MascotMood='idle'|'email'|'privacy'|'peek'|'thinking'|'error'|'happy';

/** One articulated Biru character: the supplied body texture stays mounted.
 * Each limb and eye has its own transform. Gaze is a normalized caret coordinate,
 * never an email or password. No sprite swapping, canvas loop or animation library.
 */
export default function AuthMascot({mood,gaze=0}:{mood:MascotMood;gaze?:number}){
 const uid=useId().replace(/:/g,'');
 const ids=(name:string)=>uid+'-'+name;
 const url=(name:string)=>'url(#'+ids(name)+')';
 const [wave,setWave]=useState(false);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const scene=useRef<HTMLDivElement>(null);
 const waving=mood==='idle'&&wave;
 useEffect(()=>{if(mood!=='idle'){setWave(false);if(timer.current)clearTimeout(timer.current)}},[mood]);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current)},[]);
 function greet(){
  if(mood!=='idle')return;
  if(timer.current)clearTimeout(timer.current);
  setWave(true);
  timer.current=setTimeout(()=>setWave(false),1350);
 }
 // Pointer updates change only CSS variables (no React rerender or continuous loop).
 useEffect(()=>{
  if(mood==='privacy'||mood==='happy'||mood==='thinking'||mood==='email'||mood==='peek')return;
  let frame=0,reset=0;
  const center=()=>{const el=scene.current;if(el){el.style.setProperty('--pointer-x','0px');el.style.setProperty('--pointer-y','0px');el.style.setProperty('--pointer-tilt','0deg')}};
  const follow=(e:PointerEvent)=>{
   if(e.pointerType==='touch'&&e.type==='pointermove'&&!e.isPrimary)return;
   cancelAnimationFrame(frame);clearTimeout(reset);
   const x=e.clientX,y=e.clientY;
   frame=requestAnimationFrame(()=>{const el=scene.current;if(!el)return;const r=(el.querySelector('.biru-mascot-character')??el).getBoundingClientRect();const dx=x-(r.left+r.width*.53),dy=y-(r.top+r.height*.57);const distance=Math.max(r.width*.48,Math.hypot(dx,dy));el.style.setProperty('--pointer-x',(dx/distance*12).toFixed(2)+'px');el.style.setProperty('--pointer-y',(dy/distance*10).toFixed(2)+'px');el.style.setProperty('--pointer-tilt',(dx/distance*2.1).toFixed(2)+'deg')});
  };
  const end=(e:PointerEvent)=>{if(e.pointerType!=='mouse'){clearTimeout(reset);reset=window.setTimeout(center,1500)}};
  const leave=(e:Event)=>{if(e instanceof PointerEvent&&e.pointerType!=='mouse')return;cancelAnimationFrame(frame);center()};
  window.addEventListener('pointermove',follow,{passive:true});window.addEventListener('pointerdown',follow,{passive:true});window.addEventListener('pointerup',end,{passive:true});window.addEventListener('pointercancel',end,{passive:true});document.documentElement.addEventListener('pointerleave',leave);window.addEventListener('blur',leave);
  return()=>{cancelAnimationFrame(frame);clearTimeout(reset);center();window.removeEventListener('pointermove',follow);window.removeEventListener('pointerdown',follow);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);document.documentElement.removeEventListener('pointerleave',leave);window.removeEventListener('blur',leave)};
 },[mood]);
 const x=mood==='email'?Math.max(-1,Math.min(1,gaze))*13+'px':mood==='peek'?'6px':mood==='idle'||mood==='error'?'var(--pointer-x,0px)':'0px';
 const y=mood==='email'?'10px':mood==='thinking'?'-5px':mood==='peek'?'3px':mood==='idle'||mood==='error'?'var(--pointer-y,0px)':'0px';
 return <div ref={scene} className="biru-mascot-scene" data-mood={mood} data-wave={waving} style={{'--gaze-x':x,'--gaze-y':y,'--head-angle':mood==='email'?gaze*2.2+'deg':mood==='idle'||mood==='error'?'var(--pointer-tilt,0deg)':'0deg'} as CSSProperties}>
  <div className="biru-mascot-shadow" aria-hidden="true"/>
  <button type="button" className="biru-mascot-character" aria-label="Sapa maskot Biru" onClick={greet} aria-disabled={mood!=='idle'} onPointerEnter={e=>{if(e.pointerType==='mouse')greet()}}>
   <svg className="biru-mascot-rig" viewBox="0 42 420 254" aria-hidden="true" focusable="false">
    <defs>
     <clipPath id={ids('body')}><path d="M0 0H420V210H350C349 235 343 261 337 280C325 309 302 319 269 319H157C133 318 114 304 102 285C93 268 90 244 88 210H0Z"/></clipPath>
     <linearGradient id={ids('face-left')} x1="0" y1="0" x2=".12" y2="1"><stop stopColor="#76bbfc"/><stop offset=".5" stopColor="#6aaff9"/><stop offset="1" stopColor="#5290ea"/></linearGradient>
     <linearGradient id={ids('face-right')} x1="0" y1="0" x2=".1" y2="1"><stop stopColor="#7dc0fc"/><stop offset=".5" stopColor="#72b5f9"/><stop offset="1" stopColor="#5897ee"/></linearGradient>
     <linearGradient id={ids('face-mouth')} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#72b3f9"/><stop offset="1" stopColor="#5c9bf2"/></linearGradient>
     <radialGradient id={ids('feather')}><stop offset=".70" stopColor="white"/><stop offset="1" stopColor="white" stopOpacity="0"/></radialGradient>
     <mask id={ids('left-mask')} maskUnits="userSpaceOnUse" x="145" y="143" width="72" height="80"><ellipse cx="181" cy="182" rx="29" ry="38" fill={url('feather')}/></mask>
     <mask id={ids('right-mask')} maskUnits="userSpaceOnUse" x="228" y="143" width="76" height="80"><ellipse cx="264" cy="182" rx="29" ry="38" fill={url('feather')}/></mask>
     <mask id={ids('mouth-mask')} maskUnits="userSpaceOnUse" x="195" y="184" width="55" height="34"><ellipse cx="223" cy="200" rx="25" ry="16" fill={url('feather')}/></mask>
     <radialGradient id={ids('arm')} cx="28%" cy="26%" r="90%"><stop stopColor="#86c4ff"/><stop offset=".45" stopColor="#5ba1f6"/><stop offset=".8" stopColor="#3676da"/><stop offset="1" stopColor="#245bc3"/></radialGradient>
     <linearGradient id={ids('iris')} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#172d63"/><stop offset="1" stopColor="#112350"/></linearGradient>
    </defs>
    
    <g className="biru-rig-body">
     <image href="/mascot/idle.webp" width="420" height="420" clipPath={url('body')}/>
     {/* Replace only the baked-in facial details, preserving the exact paper texture. */}
     <rect x="152" y="144" width="58" height="76" fill={url('face-left')} mask={url('left-mask')}/>
     <rect x="235" y="144" width="58" height="76" fill={url('face-right')} mask={url('right-mask')}/>
     <rect x="198" y="184" width="50" height="32" fill={url('face-mouth')} mask={url('mouth-mask')}/>
     {[181,264].map((cx,i)=><g key={cx} className={'biru-rig-eye eye-'+i} transform={'translate('+cx+' 182)'}>
       <g className="biru-rig-gaze"><g className="biru-rig-blink">
        <ellipse className="biru-rig-pupil" rx="13.5" ry="21.5" fill={url('iris')}/>
        <ellipse cx="1.5" cy="-12" rx="4.2" ry="5" fill="#fff" opacity=".95"/>
       </g><path className="biru-rig-closed-eye" d="M-11 2 Q0-10 11 2" fill="none" stroke="#173266" strokeWidth="4.8" strokeLinecap="round"/></g>
      </g>)}
     <g className="biru-rig-mouth" transform="translate(223 199)"><path className="biru-rig-smile" d="M-10-2Q0 7 10-2" stroke="#173266" strokeWidth="4.8" strokeLinecap="round" fill="none"/><path className="biru-rig-joy" d="M-15-5Q0 1 15-5Q12 17 0 17Q-12 17-15-5Z" fill="#173266"/></g>
    </g>
   </svg>
  </button>
  {/* The card is physically stacked between the body and this transparent
      foreground. Both rigs use exactly the same pose and animation clocks. */}
  <div className="biru-mascot-front" aria-hidden="true">
   <svg className="biru-mascot-rig" viewBox="0 42 420 254" aria-hidden="true" focusable="false">
    <g className="biru-rig-body">
     {mood==='happy'&&<g className="biru-mascot-medal"><circle cx="221" cy="251" r="45" fill="#edfdf5" stroke="#fff" strokeWidth="3"/><circle className="success-ring" cx="221" cy="251" r="36" fill="#e4f9ed" stroke="#7fd8a4" strokeWidth="2.5"/><path className="success-tick" d="m203 250 12 12 24-26" fill="none" stroke="#13854c" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></g>}
     {/* Two independently animated arms. The rounded tip is the hand. */}
     <g transform="translate(101 228)"><g className="biru-rig-arm arm-left"><path d="M-16-4C-27 12-26 37-25 54C-27 65-29 82-24 93C-21 101-14 106-8 103C-4 110 5 111 10 105C18 108 24 101 25 94C31 87 29 77 26 69C24 48 20 29 17 8C15-7-4-14-16-4Z" fill={url('arm')}/><g className="biru-rig-fingers" fill="none" stroke="#245bc3" strokeOpacity=".38" strokeWidth="1.8" strokeLinecap="round"><path d="M-8 103Q-10 96-8 89M10 105Q8 98 10 91M25 94Q22 88 21 85"/><path d="M-18 87Q-14 83-10 84" stroke="#c5e6ff" strokeOpacity=".45"/></g></g></g>
     <g transform="translate(341 228)"><g className="biru-rig-arm arm-right"><path d="M-16-4C-27 12-26 37-25 54C-27 65-29 82-24 93C-21 101-14 106-8 103C-4 110 5 111 10 105C18 108 24 101 25 94C31 87 29 77 26 69C24 48 20 29 17 8C15-7-4-14-16-4Z" fill={url('arm')}/><g className="biru-rig-fingers" fill="none" stroke="#245bc3" strokeOpacity=".38" strokeWidth="1.8" strokeLinecap="round"><path d="M-8 103Q-10 96-8 89M10 105Q8 98 10 91M25 94Q22 88 21 85"/><path d="M-18 87Q-14 83-10 84" stroke="#c5e6ff" strokeOpacity=".45"/></g></g></g>
    </g>
   </svg>
  </div>
 </div>
}
