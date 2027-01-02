import {useId} from 'react';

type Theme='ocean'|'indigo'|'teal'|'plum'|'sky';

/** Original glass line artwork, based on the five Biru banner motifs. */
export default function HomeBannerArt({theme}:{theme:Theme}){
 const key=useId().replace(/:/g,'');
 const fill=key+'fill',edge=key+'edge',shape=key+'shape';
 return <svg className="banner-glass-art" viewBox="0 0 220 190" fill="none" aria-hidden="true" focusable="false">
  <defs>
   <linearGradient id={fill} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#e6faff" stopOpacity=".13"/><stop offset=".52" stopColor="#d9f6ff" stopOpacity=".28"/><stop offset="1" stopColor="#fff" stopOpacity=".06"/></linearGradient>
   <linearGradient id={edge} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" stopOpacity=".95"/><stop offset=".56" stopColor="#d7f5ff" stopOpacity=".68"/><stop offset="1" stopColor="#c1eeff" stopOpacity=".24"/></linearGradient>
   <g id={shape} strokeLinejoin="round" strokeLinecap="round">
    {theme==='ocean'&&<><path d="M81 124c0-24-34-34-34-70C47 22 73 4 107 4s60 18 60 50c0 35-34 47-34 70v10H81Z"/><path d="M83 145h49v10H83zM88 166h39q-4 14-20 14t-19-14Z"/><path d="M95 124V80q-22 0-22-15c0-13 22-13 22 0v15h24V65c0-13 22-13 22 0q0 15-22 15v44M17 41l-12-7M190 41l14-8" fill="none"/></>}
    {theme==='indigo'&&<><path d="M14 30Q60 10 105 38q45-28 92-8v132q-46-20-92 5-46-25-91-5Z"/><path d="M105 38v129M30 56q37-11 59 2M30 76q37-11 59 2M30 96q37-11 59 2" fill="none"/><path d="m132 102 47-75q5-8 13-3l12 8q7 5 2 12l-48 75-31 22Z"/><path d="m178 29 25 17m-70 56 25 17" fill="none"/></>}
    {theme==='teal'&&<><rect x="19" y="28" width="180" height="144" rx="23"/><path d="M19 67h180M59 12v34M157 12v34M69 112l25 25 51-51" fill="none"/></>}
    {theme==='plum'&&<><rect x="9" y="26" width="130" height="134" rx="18" transform="rotate(-10 74 93)"/><rect x="82" y="46" width="126" height="132" rx="17"/><path d="M163 46v40l-17-11-17 11V46M145 100l11 23 25 3-18 18 4 25-22-12-22 12 4-25-18-18 25-3Z"/><path d="M48 66c-17-19-38 5 0 32 38-27 17-51 0-32Z"/></>}
    {theme==='sky'&&<><path d="M14 108q46-24 92 13 46-37 92-13v62q-46-22-92 6-46-28-92-6Z"/><path d="M106 121V70M106 74C65 75 40 47 43 15q54-2 63 59ZM106 74c42 0 70-30 68-63q-59 3-68 63Z"/><path d="M106 175v-54M30 135q30-10 62 7M124 142q32-17 57-7" fill="none"/></>}
   </g>
  </defs>
  <use href={'#'+shape} transform="translate(22 -12) rotate(-9 110 95)" fill={'url(#'+fill+')'} stroke={'url(#'+edge+')'} strokeWidth="1.4" opacity=".36"/>
  <use href={'#'+shape} transform="translate(4 3) rotate(-9 110 95)" fill={'url(#'+fill+')'} stroke={'url(#'+edge+')'} strokeWidth="1.55" opacity=".65"/>
  <use href={'#'+shape} transform="translate(-13 18) rotate(-9 110 95)" fill={'url(#'+fill+')'} stroke={'url(#'+edge+')'} strokeWidth="1.75"/>
 </svg>
}
