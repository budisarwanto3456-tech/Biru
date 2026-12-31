const stop=new Set('yang dan untuk dari dengan pada ini itu dalam atau adalah akan juga ke di oleh sebagai a the to and is of in for on with'.split(' '));
export function normalize(value:string){return value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
function tokens(value:string){return normalize(value).split(' ').filter(Boolean)}
export function plainText(html:string){return html.replace(/<(?:br\s*\/?|\/p|\/li|\/h[1-6]|\/tr)>/gi,'\n').replace(/<[^>]*>/g,' ').replace(/&(nbsp|amp|lt|gt|quot|apos|#39);/g,(_,v:string)=>(({nbsp:' ',amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",'#39':"'"}) as Record<string,string>)[v]||' ').replace(/[ \t]+/g,' ').trim()}
export function textMatches(a:string,b:string){
  if(a===b)return 1;
  if(a.length>=3&&b.startsWith(a))return .82;
  if(a.length<4||Math.abs(a.length-b.length)>1)return 0;
  if(a.length===b.length){const diff=[...a].map((c,i)=>c!==b[i]?i:-1).filter(i=>i>=0);return (diff.length===1||diff.length===2&&diff[1]===diff[0]+1&&a[diff[0]]===b[diff[1]]&&a[diff[1]]===b[diff[0]]) ? .57 : 0}
  let x=a,y=b;if(x.length>y.length)[x,y]=[y,x];let i=0;while(i<x.length&&x[i]===y[i])i++;return x.slice(i)===y.slice(i+1)? .57:0
}
const alternatives=[['rapat','meeting'],['tugas','task','todo','checklist'],['kerja','pekerjaan','work'],['rencana','planning','plan'],['ide','idea','inspirasi'],['pribadi','personal'],['jadwal','schedule','agenda']];
export type SearchDocument={title:string;body:string;tags:string[];tasks:{text:string}[];folderPath:string};
export function searchScore(query:string,n:SearchDocument){
  const terms=tokens(query).slice(0,12);if(!terms.length)return 1;
  const fields=[{text:n.title,weight:8},{text:n.tags.join(' '),weight:5},{text:n.folderPath,weight:4},{text:n.tasks.map(t=>t.text).join(' '),weight:3},{text:plainText(n.body),weight:2}].map(f=>({...f,words:[...new Set(tokens(f.text))]}));
  let score=0;
  for(const term of terms){let best=0;const alias=alternatives.find(a=>a.includes(term))||[];
    for(const f of fields){for(const word of f.words){const rank=textMatches(term,word)|| (alias.includes(word) ? .64 : 0);best=Math.max(best,f.weight*rank)}}
    if(!best)return 0;score+=best;
  }
  if(normalize(n.title).includes(normalize(query)))score+=12;
  return score
}
export function summarizeLocal(input:string){
  const sentences=input.trim().split(/(?<=[.!?])\s+|\n+/u).map(s=>s.trim()).filter(Boolean);
  if(sentences.length<=3)return sentences.join('\n');
  const freq=new Map<string,number>();for(const t of tokens(input))if(t.length>2&&!stop.has(t))freq.set(t,(freq.get(t)||0)+1);
  const scores=sentences.map((sentence,index)=>{const t=tokens(sentence).filter(t=>freq.has(t));return {sentence,index,score:t.reduce((sum,w)=>sum+Math.log1p(freq.get(w)||0),0)/Math.sqrt(t.length||1)+(index===0?.5:0)}});
  return scores.sort((a,b)=>b.score-a.score).slice(0,Math.min(5,Math.max(3,Math.ceil(sentences.length*.35)))).sort((a,b)=>a.index-b.index).map(s=>s.sentence).join('\n');
}
export function tidyLocal(input:string){
  return input.replace(/\r\n/g,'\n').split('\n').map(line=>line.trim().replace(/[ \t]{2,}/g,' ').replace(/\s+([,;!?])/g,'$1').replace(/([,;!?])(?=\p{L})/gu,'$1 ').replace(/^\p{L}|(?<=[.!?]\s)\p{L}/gu,c=>c.toUpperCase())).join('\n').replace(/\n{3,}/g,'\n\n').trim();
}
export function textContent(value:string){return value.replace(/\r\n/g,'\n').split('\n').map(line=>({type:'paragraph',...(line?{content:[{type:'text',text:line}]}:{})}))}
