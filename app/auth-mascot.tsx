'use client';

export type MascotKind = 'notebook' | 'drop';
export type MascotMood = 'idle' | 'email' | 'privacy' | 'peek' | 'thinking' | 'error' | 'happy';

/** CSS-rigged original Biru characters. Nothing reads the password value. */
export default function AuthMascot({kind,mood,look=0}:{kind:MascotKind,mood:MascotMood,look?:number}){
 return <div className="biru-mascot-scene" aria-hidden="true">
  <div className="biru-mascot-shadow"/>
  <div className="biru-mascot" data-kind={kind} data-mood={mood} style={{'--look':`${look}px`} as React.CSSProperties}>
   <div className="biru-mascot-foot left"/><div className="biru-mascot-foot right"/>
   <div className="biru-mascot-body">
    <div className="biru-mascot-pages"/><div className="biru-mascot-spine"/>
    <div className="biru-mascot-binding"><i/><i/><i/></div>
    <div className="biru-mascot-bookmark"/>
    <div className="biru-mascot-glint"/>
    <div className="biru-mascot-face">
     <div className="biru-mascot-brow left"/><div className="biru-mascot-brow right"/>
     <div className="biru-mascot-eye left"><i/></div><div className="biru-mascot-eye right"><i/></div>
     <div className="biru-mascot-cheek left"/><div className="biru-mascot-cheek right"/>
     <div className="biru-mascot-mouth"/>
    </div>
    <div className="biru-mascot-label"><i/><i/></div>
   </div>
   <div className="biru-mascot-arm left"><span/></div><div className="biru-mascot-arm right"><span/></div>
  </div>
 </div>
}
