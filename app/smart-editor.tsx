'use client';
import {useEffect,useRef,useState} from 'react';
import {EditorContent,useEditor} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Placeholder from '@tiptap/extension-placeholder';
import TextAlign from '@tiptap/extension-text-align';
import Link from '@tiptap/extension-link';
import {Bold,Italic,Underline as UnderlineIcon,Strikethrough,Highlighter,Heading1,Heading2,Heading3,Type,List,ListOrdered,ListChecks,Quote,Code2,Minus,ImagePlus,Table2,Link2,Undo2,Redo2,AlignLeft,AlignCenter,AlignRight,ChevronDown,Plus,Trash2,Rows3,Columns3,Unlink,RemoveFormatting,LoaderCircle,Check, X} from './biru-icons';
import type {LucideIcon} from './biru-icons';
import SmartTools from './smart-tools';
import Drawing from './drawing';
import {PenLine} from './biru-icons';
import {textContent} from './smart-model';

const MAX_FILE=16*1024*1024;
const accepted=/^image\/(jpeg|png|webp|gif|avif|bmp)$/i;
async function imageAsData(file:File){
  if(!accepted.test(file.type))throw new Error('Pilih gambar JPG, PNG, WebP, GIF, AVIF, atau BMP.');
  if(file.size>MAX_FILE)throw new Error('Ukuran gambar maksimal 16 MB.');
  const url=URL.createObjectURL(file);
  try{
    const bitmap=await new Promise<HTMLImageElement>((resolve,reject)=>{const img=new window.Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('Gambar tidak dapat dibaca.'));img.src=url});
    let max=1400;
    for(let i=0;i<4;i++){
      const ratio=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
      const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Gambar tidak dapat diproses.');
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
      const result=canvas.toDataURL('image/webp',.78-i*.09);
      if(result.length<700_000||i===3){if(result.length>1_200_000)throw new Error('Gambar masih terlalu besar. Pilih gambar yang lebih kecil.');return result}
      max=Math.floor(max*.72);
    }
    throw new Error('Gambar tidak dapat dikompres.');
  }finally{URL.revokeObjectURL(url)}
}
function Tool({icon:Icon,label,active=false,disabled=false,run}:{icon:LucideIcon;label:string;active?:boolean;disabled?:boolean;run:()=>void}){
  return <button type="button" className={'smart-tool '+(active?'tool-active':'')} aria-label={label} aria-pressed={active} title={label} disabled={disabled} onMouseDown={e=>e.preventDefault()} onClick={run}><Icon size={19} strokeWidth={1.8}/></button>
}
export default function SmartEditor({initialHTML,onChange,onNotify,accountId}:{accountId:string;initialHTML:string;onChange:(html:string)=>void;onNotify:(msg:string)=>void}){
  const input=useRef<HTMLInputElement>(null),wrap=useRef<HTMLDivElement>(null),changeRef=useRef(onChange),notifyRef=useRef(onNotify);
  const [drawing,setDrawing]=useState(false);
  const [popup,setPopup]=useState<'table'|'link'|null>(null),[rows,setRows]=useState(3),[cols,setCols]=useState(3),[linkValue,setLinkValue]=useState(''),[linkError,setLinkError]=useState(''),[imageBusy,setImageBusy]=useState(false),[tick,refresh]=useState(0);
  changeRef.current=onChange;notifyRef.current=onNotify;
  const editor=useEditor({
    immediatelyRender:false,
    extensions:[StarterKit.configure({heading:{levels:[1,2,3]}}),Underline,Highlight.configure({multicolor:true}),
      Image.configure({allowBase64:true,inline:false}),TaskList,TaskItem.configure({nested:true}),
      Table.configure({resizable:false}),TableRow,TableHeader,TableCell,
      Placeholder.configure({placeholder:'Mulai menulis...'}),TextAlign.configure({types:['heading','paragraph']}),
      Link.configure({openOnClick:false,autolink:true,linkOnPaste:true,HTMLAttributes:{rel:'noopener noreferrer',target:'_blank'}})
    ],
    content:initialHTML||'<p></p>',
    editorProps:{
      attributes:{class:'smart-prose',role:'textbox','aria-label':'Isi catatan','aria-multiline':'true',spellcheck:'true'},
      transformPastedHTML:html=>{const doc=new DOMParser().parseFromString(html,'text/html');doc.querySelectorAll('img').forEach(img=>img.remove());doc.querySelectorAll('script,iframe,style,object,embed').forEach(el=>el.remove());return doc.body.innerHTML},
      handlePaste:(_view,event)=>{const file=Array.from(event.clipboardData?.files||[]).find(f=>accepted.test(f.type));if(file){void insertImage(file);return true}return false},
      handleDrop:(_view,event,_slice,moved)=>{if(moved)return false;const file=Array.from(event.dataTransfer?.files||[]).find(f=>accepted.test(f.type));if(file){void insertImage(file);return true}return false}
    },
    onUpdate:({editor:e})=>changeRef.current(e.getHTML()),
    onTransaction:()=>refresh(x=>x+1)
  });
  const liveEditor=useRef(editor);liveEditor.current=editor;
  const busy=useRef(false);
  useEffect(()=>{if(!popup)return;const outside=(e:PointerEvent)=>{if(!wrap.current?.contains(e.target as Node))setPopup(null)};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside)},[popup]);
  async function insertImage(file:File){
    if(busy.current)return;busy.current=true;setImageBusy(true);
    try{const src=await imageAsData(file);const e=liveEditor.current;if(e&&!e.isDestroyed){e.chain().focus().setImage({src,alt:file.name.slice(0,180)}).run();notifyRef.current('Gambar ditambahkan')}}
    catch(err){notifyRef.current(err instanceof Error?err.message:'Gambar gagal ditambahkan')}
    finally{busy.current=false;setImageBusy(false);if(input.current)input.current.value=''}
  }
  function applyLink(){
    const raw=linkValue.trim();if(!raw){editor?.chain().focus().extendMarkRange('link').unsetLink().run();setPopup(null);return}
    const href=/^https?:\/\//i.test(raw)?raw:'https://'+raw;
    try{const url=new URL(href);if(!['https:','http:'].includes(url.protocol)||!url.hostname.includes('.'))throw new Error();if(editor?.state.selection.empty&&!editor.isActive('link'))editor.chain().focus().insertContent({type:'text',text:url.href,marks:[{type:'link',attrs:{href:url.href}}]}).run();else editor?.chain().focus().extendMarkRange('link').setLink({href:url.href}).run();setPopup(null)}
    catch{setLinkError('Masukkan alamat URL yang valid.')}
  }
  if(!editor)return <div className="smart-loading"><LoaderCircle size={22}/> Menyiapkan editor…</div>;
  const text=editor.getText().trim(),words=text?text.split(/\s+/u).length:0;
  const imageCount=(()=>{let count=0;editor.state.doc.descendants(node=>{if(node.type.name==='image')count++});return count})();
  return <div className="smart-editor" ref={wrap} onKeyDown={e=>{if(e.key==='Escape'&&popup){e.stopPropagation();setPopup(null);editor.commands.focus()}}}>
    <SmartTools accountId={accountId} getText={()=>{const {from,to}=editor.state.selection;return from!==to?editor.state.doc.textBetween(from,to,'\n'):editor.getText({blockSeparator:'\n'})}} onInsert={value=>{editor.chain().focus('end').insertContentAt(editor.state.doc.content.size,textContent(value)).run();onNotify('Hasil ditambahkan ke catatan')}} onNotify={onNotify}/>
    <div className="smart-toolbar" role="toolbar" aria-label="Format catatan">
      <div className="smart-tools-line">
        <div className="smart-group">
          <Tool icon={Undo2} label="Urungkan (Ctrl+Z)" disabled={!editor.can().undo()} run={()=>editor.chain().focus().undo().run()}/>
          <Tool icon={Redo2} label="Ulangi (Ctrl+Shift+Z)" disabled={!editor.can().redo()} run={()=>editor.chain().focus().redo().run()}/>
        </div>
        <div className="smart-group">
          <Tool icon={Bold} label="Tebal" active={editor.isActive('bold')} run={()=>editor.chain().focus().toggleBold().run()}/>
          <Tool icon={Italic} label="Miring" active={editor.isActive('italic')} run={()=>editor.chain().focus().toggleItalic().run()}/>
          <Tool icon={UnderlineIcon} label="Garis bawah" active={editor.isActive('underline')} run={()=>editor.chain().focus().toggleUnderline().run()}/>
          <Tool icon={Strikethrough} label="Coret" active={editor.isActive('strike')} run={()=>editor.chain().focus().toggleStrike().run()}/>
          <Tool icon={Highlighter} label="Highlight kuning" active={editor.isActive('highlight')} run={()=>editor.chain().focus().toggleHighlight({color:'#fff0a0'}).run()}/>
        </div>
        <div className="smart-group">
          <Tool icon={RemoveFormatting} label="Hapus format teks" run={()=>editor.chain().focus().unsetAllMarks().clearNodes().run()}/>
        </div>
      </div>
      <div className="smart-tools-line">
        <div className="smart-group">
          <label className="smart-select"><select aria-label="Gaya paragraf" value={editor.isActive('heading',{level:1})?'h1':editor.isActive('heading',{level:2})?'h2':editor.isActive('heading',{level:3})?'h3':'p'} onChange={e=>{const value=e.target.value;value==='p'?editor.chain().focus().setParagraph().run():editor.chain().focus().setHeading({level:Number(value[1]) as 1|2|3}).run()}}><option value="p">Teks</option><option value="h1">Judul 1</option><option value="h2">Judul 2</option><option value="h3">Judul 3</option></select><ChevronDown size={13}/></label>
          <Tool icon={List} label="Daftar poin" active={editor.isActive('bulletList')} run={()=>editor.chain().focus().toggleBulletList().run()}/>
          <Tool icon={ListOrdered} label="Daftar bernomor" active={editor.isActive('orderedList')} run={()=>editor.chain().focus().toggleOrderedList().run()}/>
          <Tool icon={ListChecks} label="Checklist dalam catatan" active={editor.isActive('taskList')} run={()=>editor.chain().focus().toggleTaskList().run()}/>
        </div>
        <div className="smart-group">
          <Tool icon={AlignLeft} label="Rata kiri" active={editor.isActive({textAlign:'left'})} run={()=>editor.chain().focus().setTextAlign('left').run()}/>
          <Tool icon={AlignCenter} label="Rata tengah" active={editor.isActive({textAlign:'center'})} run={()=>editor.chain().focus().setTextAlign('center').run()}/>
          <Tool icon={AlignRight} label="Rata kanan" active={editor.isActive({textAlign:'right'})} run={()=>editor.chain().focus().setTextAlign('right').run()}/>
        </div>
      </div>
      <div className="smart-tools-line">
        <div className="smart-group smart-inserts"><button type="button" className="smart-insert" aria-expanded={drawing} onClick={()=>setDrawing(v=>!v)}><PenLine size={18}/><span>Gambar tangan</span></button>
          <button type="button" className="smart-insert" disabled={imageBusy} onMouseDown={e=>e.preventDefault()} onClick={()=>input.current?.click()}>{imageBusy?<LoaderCircle size={18} className="spin"/>:<ImagePlus size={18}/>}<span>Gambar</span></button>
          <button type="button" className={'smart-insert '+(popup==='table'?'tool-active':'')} aria-expanded={popup==='table'} onMouseDown={e=>e.preventDefault()} onClick={()=>setPopup(p=>p==='table'?null:'table')}><Table2 size={18}/><span>Tabel</span></button>
          <button type="button" className={'smart-insert '+(popup==='link'?'tool-active':'')} aria-expanded={popup==='link'} onMouseDown={e=>e.preventDefault()} onClick={()=>{setLinkValue(editor.getAttributes('link').href||'');setLinkError('');setPopup(p=>p==='link'?null:'link')}}><Link2 size={18}/><span>Link</span></button>
        </div>
        <div className="smart-group">
          <Tool icon={Quote} label="Kutipan" active={editor.isActive('blockquote')} run={()=>editor.chain().focus().toggleBlockquote().run()}/>
          <Tool icon={Code2} label="Blok kode" active={editor.isActive('codeBlock')} run={()=>editor.chain().focus().toggleCodeBlock().run()}/>
          <Tool icon={Minus} label="Garis pemisah" run={()=>editor.chain().focus().setHorizontalRule().run()}/>
        </div>
      </div>
      {popup==='table'&&<div className="smart-popover"><div className="smart-popover-title"><strong>Sisipkan tabel</strong><button type="button" className="bare" onClick={()=>setPopup(null)} aria-label="Tutup pilihan tabel"><X size={16}/></button></div><div className="table-size"><label>Baris<input type="number" min={1} max={12} value={rows} onChange={e=>setRows(Number(e.target.value))}/></label><label>Kolom<input type="number" min={1} max={8} value={cols} onChange={e=>setCols(Number(e.target.value))}/></label><button type="button" className="primary" onClick={()=>{editor.chain().focus().insertTable({rows:Math.min(12,Math.max(1,Math.trunc(rows)||1)),cols:Math.min(8,Math.max(1,Math.trunc(cols)||1)),withHeaderRow:true}).run();setPopup(null)}}>Sisipkan</button></div></div>}
      {popup==='link'&&<div className="smart-popover"><div className="smart-popover-title"><strong>Tambahkan link</strong><button type="button" className="bare" onClick={()=>setPopup(null)} aria-label="Tutup link"><X size={16}/></button></div><form className="link-form" onSubmit={e=>{e.preventDefault();applyLink()}}><input aria-label="URL" placeholder="https://..." value={linkValue} onChange={e=>setLinkValue(e.target.value)}/><button className="primary" type="submit">Simpan</button>{editor.isActive('link')&&<button type="button" className="bare" title="Hapus link" onClick={()=>{editor.chain().focus().unsetLink().run();setPopup(null)}}><Unlink size={18}/></button>}</form>{linkError&&<p className="link-error">{linkError}</p>}</div>}
    </div>
    {editor.isActive('table')&&<div className="table-tools"><span>Tabel</span><button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>editor.chain().focus().addRowAfter().run()}><Plus size={14}/> Baris</button><button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>editor.chain().focus().addColumnAfter().run()}><Plus size={14}/> Kolom</button><Tool icon={Rows3} label="Hapus baris" run={()=>editor.chain().focus().deleteRow().run()}/><Tool icon={Columns3} label="Hapus kolom" run={()=>editor.chain().focus().deleteColumn().run()}/><Tool icon={Trash2} label="Hapus tabel" run={()=>editor.chain().focus().deleteTable().run()}/></div>}
    {editor.isActive('image')&&<div className="table-tools"><span>Gambar dipilih</span><button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>editor.chain().focus().deleteSelection().run()}><Trash2 size={15}/> Hapus gambar</button></div>}
    {drawing&&<Drawing onClose={()=>setDrawing(false)} onSave={src=>{editor.chain().focus('end').setImage({src,alt:'Tulisan tangan'}).run();setDrawing(false);onNotify('Gambar disisipkan')}}/>}
    <EditorContent editor={editor}/>
    <input type="file" ref={input} accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/bmp" className="hidden" onChange={e=>{const f=e.target.files?.[0];if(f)void insertImage(f)}}/>
    <div className="smart-footer"><span>{words} kata · {text.length} karakter{imageCount>0?' · '+imageCount+' gambar':''}</span><span>Rich text</span></div>
  </div>
}
