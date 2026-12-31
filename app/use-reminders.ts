'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import type {Note} from './organize';
import {dueReminders} from './productivity-model';
const SEEN_KEY='biru-reminder-seen-v1';
export function useReminders(ready:boolean,notes:Note[],notify:(text:string)=>void,accountId:string){
  const [permission,setPermission]=useState('default'),[alerts,setAlerts]=useState<Note[]>([]);
  const current=useRef(notes),callback=useRef(notify),seen=useRef(new Set<string>());
  current.current=notes;callback.current=notify;
  const send=useCallback(async(n:Note)=>{
    if(typeof Notification==='undefined'||Notification.permission!=='granted')return;
    try{
      const reg='serviceWorker' in navigator?await navigator.serviceWorker.getRegistration():undefined;
      const options:NotificationOptions={body:'Ada pengingat catatan yang jatuh tempo. Buka Biru Notes untuk melihatnya.',icon:'/icon-192.png',tag:'biru-'+accountId+'-'+n.id,data:{noteId:n.id,accountId}};
      if(reg)await reg.showNotification('Pengingat Biru Notes',options);else new Notification('Pengingat Biru Notes',options);
    }catch{}
  },[accountId]);
  const scan=useCallback(()=>{
    const due=dueReminders(current.current,Date.now(),seen.current);
    if(!due.length)return;
    due.forEach(n=>{seen.current.add(n.id+':'+n.reminderAt);void send(n)});
    try{localStorage.setItem(SEEN_KEY+':'+accountId,JSON.stringify([...seen.current].slice(-5000)))}catch{}
    setAlerts(prev=>[...due,...prev.filter(n=>!due.some(x=>x.id===n.id))].slice(0,12));
    callback.current(due.length===1?'Pengingat: '+(due[0].title||'Tanpa judul'):due.length+' pengingat jatuh tempo');
  },[send,accountId]);
  useEffect(()=>{if(!ready)return;try{const old=JSON.parse(localStorage.getItem(SEEN_KEY+':'+accountId)||'[]');if(Array.isArray(old))seen.current=new Set(old.filter(x=>typeof x==='string'))}catch{}setPermission(typeof Notification==='undefined'?'unsupported':Notification.permission);scan();const timer=setInterval(scan,20000);const focus=()=>{if(!document.hidden)scan()};window.addEventListener('focus',focus);document.addEventListener('visibilitychange',focus);return()=>{clearInterval(timer);window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',focus)}},[ready,scan]);
  useEffect(()=>{if(ready){scan();setAlerts(prev=>prev.filter(a=>notes.some(n=>n.id===a.id&&n.reminderAt===a.reminderAt&&!n.archivedAt&&!n.trashedAt)))}},[notes,ready,scan]);
  const enableNotifications=useCallback(async()=>{
    if(typeof Notification==='undefined'){setPermission('unsupported');callback.current('Notifikasi perangkat tidak didukung. Pengingat dalam aplikasi tetap berjalan.');return}
    try{const p=Notification.permission==='default'?await Notification.requestPermission():Notification.permission;setPermission(p);callback.current(p==='granted'?'Notifikasi perangkat aktif saat aplikasi terbuka.':p==='denied'?'Izin notifikasi diblokir. Ubah izin dari pengaturan browser.':'Izin notifikasi belum diberikan.')}catch{callback.current('Izin notifikasi tidak dapat diminta di browser ini.')}
  },[]);
  return {permission,enableNotifications,alerts,dismiss:(id:string)=>setAlerts(prev=>prev.filter(n=>n.id!==id))};
}
