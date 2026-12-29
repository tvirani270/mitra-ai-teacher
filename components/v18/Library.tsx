"use client";
import {useEffect,useState} from "react";
import {CircleCheck,HardDrive,Play,RotateCcw,Trash2,WifiOff,Box,FileText,CircleAlert} from "lucide-react";
import type {D18} from "@/lib/i18n18";
import {delLesson,listLessons,storageInfo,type OfflineLesson} from "@/lib/offline";
/** v18 D: lessons saved on this device, transparent storage breakdown (#31), and incomplete-item retry (#30). */
export default function Library({d,L,online,onPlay,onRetryIncomplete,history,tick}:{d:D18,L:string,online:boolean,onPlay:(l:OfflineLesson)=>void,onRetryIncomplete?:(l:OfflineLesson)=>void,history:React.ReactNode,tick:number}){
 const o=d.ol;const [items,setItems]=useState<OfflineLesson[]|null>(null);const [tab,setTab]=useState<"off"|"hist">("off");const [used,setUsed]=useState(0);
 useEffect(()=>{let on=true;listLessons().then(a=>{if(on)setItems(a)});storageInfo().then(s=>{if(on)setUsed(s.used)});return()=>{on=false}},[tick]);
 const mb=(b:number)=>(b/1048576).toFixed(b<1048576*10?1:0);const dur=(ms?:number)=>{if(!ms)return "";const s=Math.round(ms/1000);return L==="gu"?`${Math.floor(s/60)} મિ ${s%60} સે`:L==="hi"?`${Math.floor(s/60)} मि ${s%60} से`:`${Math.floor(s/60)} min ${s%60} s`};
 const lname=(l:string)=>l==="gu"?"ગુજરાતી":l==="hi"?"हिन्दी":"English";
 async function del(l:OfflineLesson){if(!confirm(o.confirmDel))return;await delLesson(l.id).catch(()=>{});setItems(x=>(x||[]).filter(y=>y.id!==l.id));storageInfo().then(s=>setUsed(s.used))}

 const lessonsBytes=(items||[]).reduce((a,x)=>a+(x.bytes||0),0);
 const otherBytes=Math.max(0,used-lessonsBytes);
 const totalBytes=lessonsBytes+otherBytes;

 return <div className="v18 lib"><div className="ph-head"><div><h1>{o.lib}</h1></div></div>
  {!online&&<div className="offline"><WifiOff size={18}/><div>{d.offlineBanner}</div></div>}
  <div className="tabs"><button className={tab==="off"?"on":""} onClick={()=>setTab("off")}>{o.tab(items?.length||0)}</button><button className={tab==="hist"?"on":""} onClick={()=>setTab("hist")}>{L==="gu"?"ઇતિહાસ":L==="hi"?"इतिहास":"History"}</button>
   {tab==="off"&&<div className="store"><HardDrive size={14}/> {o.storeTotal(mb(totalBytes))}</div>}</div>
  {tab==="off"&&items!==null&&<div className="store-break">
   <span>{o.storeLessons(mb(lessonsBytes))}</span>
   <span>+ {o.storeOther(mb(otherBytes))}</span>
   <span>= <strong>{o.storeTotal(mb(totalBytes))}</strong></span>
  </div>}
  {tab==="hist"?<div className="hist-wrap">{history}</div>:
  items===null?null:items.length===0?<p className="note big">{o.empty}</p>:
  <div className="libgrid">{items.map(l=><div key={l.id} className="lc"><button className="th" onClick={()=>onPlay(l)} aria-label={`${o.play}: ${l.title}`}><span className="thi">{l.visual?.type==="model"||l.visual?.type==="live3d"?<Box size={34}/>:<FileText size={34}/>}</span>
    {l.complete?<span className="ok"><CircleCheck size={11}/> {o.works}</span>:<span className="ok warn"><CircleAlert size={11}/> {o.incomplete}</span>}<span className="pl"><Play size={16}/></span></button>
   <div className="bd"><strong>{l.title}</strong><div className="mt"><span className="lg">{lname(l.lang)}</span>{l.durationMs?<span>{dur(l.durationMs)}</span>:null}<span>{mb(l.bytes)} MB</span><button className="del" onClick={()=>del(l)} aria-label={o.del} title={o.del}><Trash2 size={13}/></button></div>
    {!l.complete&&online&&onRetryIncomplete&&<button type="button" className="btn sm" style={{marginTop:8}} onClick={()=>onRetryIncomplete(l)}><RotateCcw size={12}/> {o.retryParts}</button>}
    {!l.audio.length&&<small className="note">{o.noVoice}</small>}</div></div>)}</div>}
  <p className="note">{o.persistNote}</p></div>}
