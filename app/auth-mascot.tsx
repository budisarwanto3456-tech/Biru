'use client';
import {useEffect,useRef,useState} from 'react';

export type MascotMood='idle'|'email'|'privacy'|'peek'|'thinking'|'error'|'happy';
const poses=['idle','wave','write','happy','privacy','curious'] as const;
type Pose=typeof poses[number];
const byMood:Record<MascotMood,Pose>={idle:'idle',email:'write',privacy:'privacy',peek:'curious',thinking:'curious',error:'curious',happy:'happy'};

/** A single Biru paper character, using the six original supplied illustrations.
 * Use only transforms/opacity for movement. No password data is exposed.
 */
export default function AuthMascot({mood}:{mood:MascotMood}){
 const [wave,setWave]=useState(false);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const pose=mood==='idle'&&wave?'wave':byMood[mood];
 useEffect(()=>{if(mood!=='idle'){setWave(false);if(timer.current)clearTimeout(timer.current)}},[mood]);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current)},[]);
 function greet(){
  if(mood!=='idle')return;
  if(timer.current)clearTimeout(timer.current);
  setWave(true);
  timer.current=setTimeout(()=>setWave(false),1700);
 }
 return <div className="biru-mascot-scene" data-mood={mood} data-pose={pose}>
  <div className="biru-mascot-shadow" aria-hidden="true"/>
  <button type="button" className="biru-mascot-character" aria-label="Sapa maskot Biru" onClick={greet} aria-disabled={mood!=='idle'} onPointerEnter={e=>{if(e.pointerType==='mouse')greet()}}>
   <span className="biru-mascot-rig" aria-hidden="true">
    {poses.map(p=><img key={p} className={'biru-mascot-pose '+(p===pose?'visible':'')} src={'/mascot/'+p+'.webp'} alt="" width={420} height={420} draggable={false}/>)}
   </span>
  </button>
 </div>
}
