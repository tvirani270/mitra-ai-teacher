"use client";
import {useEffect,useRef,useState} from "react";
import {ArrowRight,Camera,CircleAlert,CircleCheck,Lightbulb,Mic,Repeat,RotateCcw,Square,Timer,LoaderCircle,MessageCircleQuestion,BookOpen} from "lucide-react";
import type {D18} from "@/lib/i18n18";
import {bookFor,type Book} from "@/lib/syllabus";
import {call,errText,loadPhoto,toJpeg} from "@/lib/v18api";
import {examGet,examPut,practiceAdd} from "@/lib/v18store";
import MathText from "./MathText";
import type {Pick} from "./Syllabus";
import {defaultMedium} from "./Syllabus";
export type Q={id:string,type:"mcq"|"short"|"long",marks:number,q:string,section:string,model_answer:string,figure:string,options?:string[],answer?:number,parts?:{label:string,max:number,expect:string}[],final?:{value:number,unit:string}};
export type Mark={parts:{label:string,max:number,got:number,ok:boolean,why:string}[],total:number,max:number,summary:string,tip:string,check?:any,empty?:boolean,mcq?:{chosen:number,right:number}};
type Test={pick:Pick,ch:number,type:Q["type"],qs:Q[],bank:Q[],i:number,ans:Record<string,string>,marks:Record<string,Mark|"pending">,endAt:number|null,left:number|null,phase:"q"|"fb"|"done",started:number};
const PER={mcq:60,short:240,long:420};
const fmt=(s:number)=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,"0")}`;
const half=(x:number)=>{const w=Math.floor(x),h=x-w>=.5;return w===0&&h?"½":`${w}${h?"½":""}`};
/** v18 C: timed practice with original, Mitra-written questions; flash-lite marks each step and code checks the numbers. */
export default function Exam({d,L,profile,online,start,focusCh,onFeedback,onAsk,onOpenLesson,onTimerRun}:{d:D18,L:string,profile:any,online:boolean,start?:{pick:Pick,ch:number}|null,focusCh?:Record<string,number[]>,onFeedback:(q:Q,m:Mark,lang:string)=>void,onAsk:(q:Q,m:Mark|undefined,ans:string)=>void,onOpenLesson:(p:Pick,b:Book,ch:number,sec:string)=>void,onTimerRun:(on:boolean)=>void}){
 const e=d.ex;const [pick,setPick]=useState<Pick>(start?.pick||{board:["GSEB","CBSE"].includes(profile.board)?profile.board:"GSEB",cls:"10",medium:defaultMedium(profile.language)==="hi"?"gu":defaultMedium(profile.language),subject:"science"});
 const book=bookFor(pick.board,pick.cls,pick.medium,pick.subject)||bookFor("GSEB","10","gu",pick.subject);
 const fc=focusCh?.[pick.subject]||[];
 const [ch,setCh]=useState(start?.ch||fc[0]||1);const [type,setType]=useState<Q["type"]>("short");const [count,setCount]=useState(5);const [timed,setTimed]=useState(true);
 const [t,setT]=useState<Test|null>(null);const [hint,setHint]=useState("");const [saved,setSaved]=useState<Test|null>(null);const [busy,setBusy]=useState("");const [err,setErr]=useState("");const [now,setNow]=useState(Date.now());const [rec,setRec]=useState(false);
 const recR=useRef<MediaRecorder|null>(null),cam=useRef<HTMLInputElement>(null),ta=useRef<HTMLTextAreaElement>(null);
 useEffect(()=>{const s=examGet(profile);if(s&&s.phase!=="done")setSaved(s)},[profile]);
 useEffect(()=>{if(start){setPick(start.pick);setCh(start.ch)}},[start]);
 useEffect(()=>{if(t)examPut(profile,t.phase==="done"?null:t)},[t,profile]);
 const running=!!t&&t.phase==="q"&&t.endAt!=null;
 useEffect(()=>{onTimerRun(!!t&&t.phase==="q");},[t?.phase,!!t]);// eslint-disable-line
 useEffect(()=>()=>onTimerRun(false),[]);// eslint-disable-line
 useEffect(()=>{if(!running)return;const iv=setInterval(()=>setNow(Date.now()),500);return()=>clearInterval(iv)},[running]);
 const left=t?(t.phase==="q"&&t.endAt!=null?Math.max(0,(t.endAt-now)/1000):t.left):null;
 useEffect(()=>{if(t&&t.phase==="q"&&t.endAt!=null&&left===0)timeUp()},[left]);// eslint-disable-line
 const lang=pick.medium;
 async function begin(){if(!book)return;setErr("");setBusy(e.loading);try{const r=await call(`/api/exam/bank?board=${pick.board}&cls=${pick.cls}&medium=${pick.medium}&subject=${pick.subject}&ch=${ch}&type=${type}`,{ms:125000});
  const all:Q[]=(r.questions||[]).slice();if(!all.length)throw new Error("none");const qs=all.slice(0,Math.min(count,all.length));
  const secs=timed?qs.length*PER[type]:null;setT({pick,ch,type,qs,bank:all,i:0,ans:{},marks:{},endAt:secs?Date.now()+secs*1000:null,left:secs,phase:"q",started:Date.now()});setNow(Date.now());scrollTo(0,0)}
  catch(x){setErr(x instanceof Error&&x.message==="none"?e.noBank:errText(x,d))}finally{setBusy("")}}
 function resume(){const s=saved!;setSaved(null);/* a test paused at feedback resumes with the time it had */const fix={...s};if(fix.phase==="q"&&fix.endAt!=null&&fix.endAt<Date.now())fix.endAt=Date.now()+5000;setT(fix);setNow(Date.now())}
 const cur=t?t.qs[t.i]:null;
 async function mark(q:Q,ans:string):Promise<Mark|"pending">{if(q.type==="mcq"){const c=Number(ans);const ok=c===q.answer;return {parts:[{label:"",max:1,got:ok?1:0,ok,why:""}],total:ok?1:0,max:1,summary:ok?e.correct:e.wrongAns,tip:"",mcq:{chosen:c,right:q.answer!}}}
  if(!ans.trim())return {parts:(q.parts||[]).map(p=>({label:p.label,max:p.max,got:0,ok:false,why:""})),total:0,max:q.marks,summary:e.empty,tip:"",empty:true};
  if(!navigator.onLine)return "pending";
  return await call("/api/exam/mark",{body:{question:q,answer:ans,lang,board:t?.pick.board,grade:t?.pick.cls},ms:40000})}
 function record(q:Q,m:Mark,tt:Test){practiceAdd(profile,{subject:tt.pick.subject,ch:tt.ch,sec:q.section,got:m.total,max:m.max,at:Date.now(),src:"exam"})}
 async function submit(force?:string){if(!t||!cur)return;setErr("");setBusy(e.marking);const ans=force!==undefined?force:(t.ans[cur.id]||"");
  try{const m=await mark(cur,ans);const paused={...t,ans:{...t.ans,[cur.id]:ans},marks:{...t.marks,[cur.id]:m},phase:"fb" as const,left:t.endAt!=null?Math.max(0,(t.endAt-Date.now())/1000):null,endAt:null};setT(paused);
   if(m!=="pending"){record(cur,m,t);if(!m.empty)onFeedback(cur,m,lang)}}
  catch(x){setErr(errText(x,d))}finally{setBusy("")}}
 function nextQ(){if(!t)return;if(t.i+1>=t.qs.length){finish(t);return}setT({...t,i:t.i+1,phase:"q",endAt:t.left!=null?Date.now()+t.left*1000:null});setNow(Date.now());scrollTo(0,0)}
 function similar(){if(!t||!cur)return;const used=new Set(t.qs.map(q=>q.id));const alt=t.bank.find(q=>!used.has(q.id)&&q.section===cur.section)||t.bank.find(q=>!used.has(q.id));if(!alt)return;const qs=[...t.qs];qs.splice(t.i+1,0,alt);setT({...t,qs,i:t.i+1,phase:"q",endAt:t.left!=null?Date.now()+t.left*1000:null});setNow(Date.now())}
 async function timeUp(){if(!t)return;const tt={...t,marks:{...t.marks}};for(const q of tt.qs){if(tt.marks[q.id])continue;try{const m=await mark(q,tt.ans[q.id]||"");tt.marks[q.id]=m;if(m!=="pending")record(q,m,tt)}catch{tt.marks[q.id]="pending"}}setErr(e.timeUp);finish(tt)}
 async function finish(tt:Test){const out={...tt,marks:{...tt.marks}};/* questions never reached count as 0 so the score is honest */for(const q of out.qs)if(!out.marks[q.id]){if(out.ans[q.id]){try{const m=await mark(q,out.ans[q.id]);out.marks[q.id]=m;if(m!=="pending")record(q,m,out)}catch{out.marks[q.id]="pending"}}else out.marks[q.id]={parts:[],total:0,max:q.marks,summary:e.empty,tip:"",empty:true}}
  setT({...out,phase:"done",endAt:null});examPut(profile,null);scrollTo(0,0)}
 async function retryPending(){if(!t)return;const tt={...t,marks:{...t.marks}};setBusy(e.marking);for(const q of tt.qs)if(tt.marks[q.id]==="pending"){try{const m=await mark(q,tt.ans[q.id]||"");tt.marks[q.id]=m;if(m!=="pending")record(q,m,tt)}catch{}}setBusy("");setT(tt)}
 useEffect(()=>{if(online&&t&&Object.values(t.marks).some(m=>m==="pending"))retryPending()},[online]);// eslint-disable-line
 async function photo(f?:File){if(!f||!t||!cur)return;setBusy(e.readingPhoto);setErr("");try{const c=await loadPhoto(f);const img=await toJpeg(c,undefined,1600);const r=await call("/api/read",{body:{image:{data:img.data,mimeType:img.mimeType},profile},ms:45000});const txt=String(r.text||"").trim();setT(x=>x&&{...x,ans:{...x.ans,[cur.id]:((x.ans[cur.id]||"")+(x.ans[cur.id]?"\n":"")+txt).slice(0,4000)}})}catch(x){setErr(errText(x,d))}finally{setBusy("")}}
 async function voice(){if(!cur)return;if(rec){recR.current?.stop();return}setErr("");try{const s=await navigator.mediaDevices.getUserMedia({audio:true});const types=["audio/webm;codecs=opus","audio/mp4","audio/webm"],mt=types.find(x=>MediaRecorder.isTypeSupported(x))||"";const r=new MediaRecorder(s,mt?{mimeType:mt}:undefined);recR.current=r;const ch:Blob[]=[];r.ondataavailable=ev=>{if(ev.data.size)ch.push(ev.data)};
  r.onstop=async()=>{setRec(false);s.getTracks().forEach(x=>x.stop());const b=new Blob(ch,{type:r.mimeType});const data=await new Promise<string>(res=>{const fr=new FileReader;fr.onload=()=>res(String(fr.result).split(",")[1]);fr.readAsDataURL(b)});setBusy(e.marking);
   try{const d2=await call("/api/transcribe",{body:{audio:data,mimeType:r.mimeType},ms:40000});const txt=String(d2.text||"").trim();if(txt)setT(x=>x&&{...x,ans:{...x.ans,[cur.id]:((x.ans[cur.id]||"")+(x.ans[cur.id]?"\n":"")+txt).slice(0,4000)}})}catch(x){setErr(errText(x,d))}finally{setBusy("")}};
  r.start();setRec(true);setTimeout(()=>{if(r.state==="recording")r.stop()},120000)}catch{setErr(e.micDenied)}}
 const errBox=err&&<div className="hw-err" role="alert"><strong>{err}</strong></div>;
 const chTitle=(n:number)=>{const c=book?.chapters.find(x=>x.n===n);return c?(c.title[pick.medium]||c.title.en):""};
 /* ---------- setup ---------- */
 if(!t){const subs=["science","maths"].filter(s=>bookFor(pick.board,pick.cls,pick.medium,s));
  return <div className="v18 exam"><div className="ph-head"><div><h1>{e.title}</h1><p>{e.sub}</p></div></div>
   {saved&&<div className="box resume-test"><p>{e.resumeQ}</p><p className="note">{d.syl.subjects[saved.pick.subject as "science"]} · {d.syl.chapterN(saved.ch)} · {e.qOf(saved.i+1,saved.qs.length)}</p><div className="acts"><button className="btn pri" onClick={resume}>{e.resume}</button><button className="btn" onClick={()=>{examPut(profile,null);setSaved(null)}}>{e.discard}</button></div></div>}
   <div className="two"><div className="stack">
    <div className="box"><div className="lbl">{d.syl.subject}</div><div className="chips">{["science","maths"].map(s=><button key={s} className={`chip ${pick.subject===s?"on":""}`} aria-pressed={pick.subject===s} onClick={()=>{setPick({...pick,subject:s});setCh((focusCh?.[s]||[])[0]||1)}}>{d.syl.subjects[s as "science"]}</button>)}</div>
     <div className="lbl" style={{marginTop:12}}>{d.syl.medium}</div><div className="chips">{(["gu","en"] as const).map(m=><button key={m} className={`chip ${pick.medium===m?"on":""}`} aria-pressed={pick.medium===m} onClick={()=>setPick({...pick,medium:m,board:m==="gu"?"GSEB":pick.board})}>{m==="gu"?"ગુજરાતી":"English"}</button>)}</div>
     {pick.cls!=="10"&&<p className="note">{d.syl.noData}</p>}</div>
    <div className="box"><div className="lbl">{e.chooseCh}</div><select className="ex-sel" value={ch} onChange={ev=>setCh(Number(ev.target.value))} aria-label={e.chapter}>{book?.chapters.map(c=><option key={c.n} value={c.n}>{c.n}. {c.title[pick.medium]||c.title.en}{fc.includes(c.n)?" ⭐ "+e.focus:""}</option>)}</select></div>
    <div className="box"><div className="lbl">{e.type}</div><div className="chips">{(["mcq","short","long"] as const).map(x=><button key={x} className={`chip ${type===x?"on":""}`} aria-pressed={type===x} onClick={()=>setType(x)}>{e[x]}</button>)}</div>
     <div className="lbl" style={{marginTop:12}}>{e.count}</div><div className="chips">{[5,8].map(n=><button key={n} className={`chip ${count===n?"on":""}`} aria-pressed={count===n} onClick={()=>setCount(n)}>{n}</button>)}</div>
     <div className="lbl" style={{marginTop:12}}>{e.time}</div><div className="chips"><button className={`chip ${timed?"on":""}`} aria-pressed={timed} onClick={()=>setTimed(true)}>{Math.round(count*PER[type]/60)} {e.min}</button><button className={`chip ${!timed?"on":""}`} aria-pressed={!timed} onClick={()=>setTimed(false)}>{e.noTimer}</button></div></div>
   </div>
   <div className="box sum"><h3>{e.title}</h3><div className="row"><span>{d.syl.subject}</span><b>{d.syl.subjects[pick.subject as "science"]}</b></div><div className="row"><span>{e.chapter}</span><b>{ch}. {chTitle(ch)}</b></div><div className="row"><span>{e.type}</span><b>{e[type]}</b></div><div className="row"><span>{e.time}</span><b>{timed?`${Math.round(count*PER[type]/60)} ${e.min}`:e.noTimer}</b></div>
    {errBox}<button className="btn pri" style={{width:"100%",justifyContent:"center",marginTop:16}} disabled={!online||!!busy||!book||!subs.length} onClick={begin}>{busy?<><LoaderCircle className="spin" size={16}/>{busy}</>:<>{e.start} <ArrowRight size={16}/></>}</button>
    {!online&&<p className="note">{d.needNet}</p>}<p className="note">⚑ {e.notPast}</p></div></div></div>}
 /* ---------- result ---------- */
 if(t.phase==="done"){const ms=t.qs.map(q=>({q,m:t.marks[q.id]}));const got=ms.reduce((a,x)=>a+(x.m&&x.m!=="pending"?x.m.total:0),0),max=t.qs.reduce((a,q)=>a+q.marks,0);const pend=ms.some(x=>x.m==="pending");
  const bySec:Record<string,{g:number,m:number}>={};for(const x of ms){if(!x.m||x.m==="pending")continue;const s=x.q.section||"";bySec[s]=bySec[s]||{g:0,m:0};bySec[s].g+=x.m.total;bySec[s].m+=x.m.max}
  const C=book?.chapters.find(c=>c.n===t.ch);const weak=Object.entries(bySec).filter(([,v])=>v.m>0&&v.g/v.m<.6).map(([s])=>C?.sections.find(x=>x.n===s)).filter(Boolean) as {n:string,title:Record<string,string>}[];
  return <div className="v18 exam"><div className="exbar"><span className="crumb o">{e.title}</span><span className="crumb">{d.syl.subjects[t.pick.subject as "science"]}</span><span className="crumb">{d.syl.chapterN(t.ch)} · {chTitle(t.ch)}</span></div>
   <div className="qcard"><div className="score"><div className="big">{half(got)}/{max}</div><div><strong>{e.result}</strong><p>{e.resultSub(got,max)}</p></div></div>{errBox}
    {pend&&<div className="fb tip"><CircleAlert size={16}/><div>{e.savedLater}</div></div>}
    {ms.map(({q,m},i)=><div key={q.id+i} className={`fb ${m&&m!=="pending"&&m.total>=m.max?"ok":"bad"}`}>{m&&m!=="pending"&&m.total>=m.max?<CircleCheck size={16}/>:<CircleAlert size={16}/>}<div>{e.qOf(i+1,t.qs.length)} · {q.section}</div><span className="mk">{m==="pending"?"…":`${half(m?.total||0)} / ${q.marks}`}</span></div>)}
    {weak.length>0&&<><div className="lbl" style={{marginTop:14}}>{e.weak}</div>{weak.map(s=><div key={s.n} className="les"><div className="lt"><strong>{s.n} {s.title[t.pick.medium]||s.title.en}</strong></div>{book&&<button className="btn sm" disabled={!online} onClick={()=>onOpenLesson(t.pick,book,t.ch,s.n)}><BookOpen size={14}/>{e.openLesson}</button>}</div>)}</>}
    <div className="ans-tools"><span className="sp"/><button className="btn pri sm" onClick={()=>{setT(null);setErr("")}}>{e.again} <RotateCcw size={14}/></button></div></div></div>}
 /* ---------- question / feedback ---------- */
 const q=cur!;const m=t.marks[q.id];const fb=t.phase==="fb";const ans=t.ans[q.id]||"";const lowTime=left!=null&&left<60;
 return <div className="v18 exam"><div className="exbar"><span className="crumb o">{e.title}</span><span className="crumb">{d.syl.subjects[t.pick.subject as "science"]}</span><span className="crumb">{d.syl.chapterN(t.ch)} · {chTitle(t.ch)}</span>
   {left!=null&&<span className={`timer ${fb?"paused":""} ${lowTime&&!fb?"low":""}`} role="timer" aria-live="off">{fb?<CircleCheck size={15}/>:<Timer size={15}/>} {fmt(left)} {fb?"· "+e.paused:e.left}</span>}</div>
  <div className="qnav">{t.qs.map((x,i)=>{const mm=t.marks[x.id];const c=i===t.i?"cur":mm&&mm!=="pending"?(mm.total>=mm.max?"ok":mm.total>0?"part":"bad"):"";return <span key={x.id+i} className={c}>{i+1}</span>})}<em>{e.qOf(t.i+1,t.qs.length)}</em></div>
  <div className="qcard">
   {!fb&&<><div className="qmeta"><b>{e.marks(q.marks)}</b>·<span>{e.label}</span></div><div className="qtext"><MathText text={q.q}/></div>
    {q.type==="mcq"?<div className="mcq">{q.options!.map((o,i)=><button key={i} disabled={hint===q.id&&q.answer!=null&&i===(q.answer+1)%q.options!.length} className={`opt ${ans===String(i)?"on":""} ${hint===q.id&&q.answer!=null&&i===(q.answer+1)%q.options!.length?"struck":""}`} aria-pressed={ans===String(i)} onClick={()=>setT({...t,ans:{...t.ans,[q.id]:String(i)}})}><span className="rd"/><div><MathText text={o} inline/></div></button>)}</div>
     :<textarea ref={ta} className="ans" rows={q.type==="long"?9:6} value={ans} onChange={ev=>setT({...t,ans:{...t.ans,[q.id]:ev.target.value.slice(0,4000)}})} placeholder={e.ansPh} aria-label={e.ansPh}/>}
    {hint===q.id&&<div className="hintbox" role="note"><Lightbulb size={15}/><div>{q.section&&<p>{e.hintSec(q.section)}</p>}{q.type==="mcq"?<p>{e.hintMcq}</p>:(q.parts||[]).some(x=>String(x.label||"").trim())?<p>{e.hintParts(q.parts!.length,q.parts!.map(x=>String(x.label||"").trim()).filter(Boolean).join(", "))}</p>:<p>{e.hintMarks(q.marks)}</p>}{q.final?.unit&&<p>{e.hintUnit(q.final.unit)}</p>}</div></div>}{errBox}<div className="ans-tools">{q.type!=="mcq"&&<><button className="btn sm" disabled={!online||!!busy} onClick={()=>cam.current?.click()}><Camera size={14}/>{e.snap}</button><button className={`btn sm ${rec?"rec":""}`} disabled={!online||(!!busy&&!rec)} onClick={voice} aria-pressed={rec}>{rec?<><Square size={12}/>{e.stopRec}</>:<><Mic size={14}/>{e.voice}</>}</button></>}
     <span className="sp"/><button className="btn sm" aria-pressed={hint===q.id} onClick={()=>setHint(hint===q.id?"":q.id)}><Lightbulb size={14}/>{e.hint}</button><button className="btn sm" disabled={!!busy} onClick={()=>submit("")}>{e.skip}</button>
     <button className="btn pri sm" disabled={!!busy||(q.type==="mcq"&&ans==="")} onClick={()=>submit()}>{busy?<><LoaderCircle className="spin" size={14}/>{busy}</>:<>{e.submit} <ArrowRight size={14}/></>}</button></div>
    <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={ev=>{photo(ev.target.files?.[0]);ev.target.value=""}}/></>}
   {fb&&m==="pending"&&<><div className="fb tip"><CircleAlert size={16}/><div>{e.savedLater}</div></div><div className="ans-tools"><span className="sp"/><button className="btn pri sm" onClick={nextQ}>{t.i+1>=t.qs.length?e.finish:e.nextQ} <ArrowRight size={14}/></button></div></>}
   {fb&&m&&m!=="pending"&&<><div className="score"><div className="big">{half(m.total)}/{m.max}</div><div><strong>{m.summary||(m.total>=m.max?e.correct:e.wrongAns)}</strong><p>{q.type==="mcq"?e.label:e.score}</p></div></div>
    <div className="qtext small"><MathText text={q.q}/></div>
    {m.mcq?<div className={`fb ${m.total?"ok":"bad"}`}>{m.total?<CircleCheck size={16}/>:<CircleAlert size={16}/>}<div>{m.total?e.correct:<>{e.corrAns}: <MathText text={q.options![m.mcq.right]} inline/></>}</div></div>
     :m.parts.map((p,i)=><div key={i} className={`fb ${p.ok?"ok":"bad"}`}>{p.ok?<CircleCheck size={16}/>:<CircleAlert size={16}/>}<div>{p.label?<b>{p.label} </b>:null}<MathText text={p.why||(p.ok?e.correct:"")} inline/></div><span className="mk">{half(p.got)} / {half(p.max)}</span></div>)}
    {m.check&&<p className="note">{e.unitCheck}</p>}
    {m.tip&&<div className="fb tip"><Lightbulb size={16}/><div>{e.tip}: <MathText text={m.tip} inline/></div></div>}
    <details className="model"><summary>{e.model}</summary><MathText text={q.model_answer}/></details>
    <div className="ans-tools"><button className="btn sm" disabled={!online} onClick={()=>onAsk(q,m,ans)}><MessageCircleQuestion size={14}/>{e.explainAnother}</button><button className="btn sm" disabled={t.bank.every(x=>t.qs.some(y=>y.id===x.id))} onClick={similar}><Repeat size={14}/>{e.similarQ}</button><span className="sp"/><button className="btn pri sm" onClick={nextQ}>{t.i+1>=t.qs.length?e.finish:e.nextQ} <ArrowRight size={14}/></button></div></>}
  </div></div>}
