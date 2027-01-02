// Map the visible caret position to a normalized eye target. Never forwards text.
export function normalizedCaret(caretPixels:number,scrollPixels:number,visibleWidth:number){
 if(!Number.isFinite(caretPixels)||!Number.isFinite(scrollPixels)||!Number.isFinite(visibleWidth)||visibleWidth<=0)return 0;
 return Math.max(-1,Math.min(1,(caretPixels-scrollPixels)/visibleWidth*2-1));
}
let measurementContext:CanvasRenderingContext2D|null=null;
export function emailCaretGaze(input:HTMLInputElement){
 const style=window.getComputedStyle(input);
 const width=input.clientWidth-parseFloat(style.paddingLeft||'0')-parseFloat(style.paddingRight||'0');
 const index=input.selectionStart??input.value.length;
 const ctx=measurementContext??(measurementContext=document.createElement('canvas').getContext('2d'));
 if(!ctx)return normalizedCaret(index*8,input.scrollLeft,width);
 ctx.font=style.font||[style.fontWeight,style.fontSize,style.fontFamily].join(' ');
 return normalizedCaret(ctx.measureText(input.value.slice(0,index)).width,input.scrollLeft,width);
}
