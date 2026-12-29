"use client";
import {useEffect,useRef,useState} from "react";
import {ArrowRight,Camera,CircleAlert,CircleCheck,Lightbulb,Mic,Repeat,RotateCcw,Square,Timer,LoaderCircle,MessageCircleQuestion,BookOpen,SkipForward} from "lucide-react";
import type {D18} from "@/lib/i18n18";
import {bookFor,type Book} from "@/lib/syllabus";
import {call,errText,loadPhoto,toJpeg} from "@/lib/v18api";
import {examGet,examPut,mistakeAdd,practiceAdd,sylGet} from "@/lib/v18store";
import MathText,{preloadMath} from "./MathText";
import type {Pick} from "./Syllabus";
import {defaultMedium} from "./Syllabus";
export type Q={id:string,type:"mcq"|"short"|"long",marks:number,q:string,section:string,model_answer:string,figure:string,options?:string[],answer?:number,parts?:{label:string,max:number,expect:string}[],final?:{value:number,unit:string}};
export type Mark={parts:{label:string,max:number,got:number,ok:boolean,why:string}[],total:number,max:number,summary:string,tip:string,check?:any,empty?:boolean,skipped?:boolean,mcq?:{chosen:number,right:number}};
type Test={pick:Pick,ch:number,type:Q["type"],qs:Q[],bank:Q[],i:number,ans:Record<string,string>,marks:Record<string,Mark|"pending">,endAt:number|null,left:number|null,phase:"q"|"fb"|"done",started:number};
const PER={mcq:60,short:240,long:420};
const MARKS_OF:Record<Q["type"],number>={mcq:1,short:3,long:5};
const fmt=(s:number)=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,"0")}`;
const half=(x:number)=>{const w=Math.floor(x),h=x-w>=.5;return w===0&&h?"½":`${w}${h?"½":""}`};

/** v18 C: timed practice with grade-synced setup (#07), clear count/marks summary (#09), skipped/wrong/correct states (#03), Mistake Notebook capture (F05), and accessible radiogroups (#28). */
export default function Exam({d,L,profile,online,start,focusCh,onFeedback,onAsk,onOpenLesson,onAskSubject,onTimerRun}:{d:D18,L:string,profile:any,online:boolean,start?:{pick:Pick,ch:number}|null,focusCh?:Record<string,number[]>,onFeedback:(q:Q,m:Mark,lang:string)=>void,onAsk:(q:Q,m:Mark|undefined,ans:string)=>void,onOpenLesson:(p:Pick,b:Book,ch:number,sec:string)=>void,onAskSubject?:(p:Pick)=>void,onTimerRun:(on:boolean)=>void}){
 const e=d.ex;const profCls=String(profile.grade||"10");
 const profBoard=["GSEB","CBSE","ICSE"].includes(profile.board)?profile.board:"GSEB";
 const [pick,setPick]=useState<Pick>(start?.pick||{board:profBoard,cls:profCls,medium:defaultMedium(profile.language)==="hi"?"gu":defaultMedium(profile.language),subject:"science"});
 const [mismatchCls,setMismatchCls]=useState<string|null>(null);
 const book=bookFor(pick.board,pick.cls,pick.medium,pick.subject);
 const fc=focusCh?.[pick.subject]||[];
 const [ch,setCh]=useState(start?.ch||fc[0]||1);const [type,setType]=useState<Q["type"]>("short");const [count,setCount]=useState(5);const [timed,setTimed]=useState(true);
 const [t,setT]=useState<Test|null>(null);const [hint,setHint]=useState("");const [saved,setSaved]=useState<Test|null>(null);const [busy,setBusy]=useState("");const [err,setErr]=useState("");const [now,setNow]=useState(Date.now());const [rec,setRec]=useState(false);
 const recR=useRef<MediaRecorder|null>(null),cam=useRef<HTMLInputElement>(null),ta=useRef<HTMLTextAreaElement>(null);

 useEffect(()=>{preloadMath()},[]);
 useEffect(()=>{const s=examGet(profile);if(s&&s.phase!=="done")setSaved(s)},[profile]);
 useEffect(()=>{
  if(start){setPick(start.pick);setCh(start.ch);setMismatchCls(null);return}
  const syl=sylGet(profile);
  if(syl.pick&&syl.pick.cls&&syl.pick.cls!==profCls){setMismatchCls(syl.pick.cls)}
  else setMismatchCls(null);
  setPick(p=>({...p,board:profBoard,cls:profCls,medium:defaultMedium(profile.language)==="hi"?"gu":defaultMedium(profile.language)}));
 },[profile,start,profCls,profBoard]);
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

 function resume(){const s=saved!;setSaved(null);const fix={...s};if(fix.phase==="q"&&fix.endAt!=null&&fix.endAt<Date.now())fix.endAt=Date.now()+5000;setT(fix);setNow(Date.now())}
 const cur=t?t.qs[t.i]:null;

 async function mark(q:Q,ans:string,isSkip=false):Promise<Mark|"pending">{
  if(isSkip){return {parts:[],total:0,max:q.marks,summary:e.skipped,tip:"",empty:true,skipped:true}}
  if(q.type==="mcq"){const c=Number(ans);const ok=c===q.answer;return {parts:[{label:"",max:1,got:ok?1:0,ok,why:""}],total:ok?1:0,max:1,summary:ok?e.correct:e.wrongAns,tip:"",mcq:{chosen:c,right:q.answer!}}}
  if(!ans.trim())return {parts:(q.parts||[]).map(p=>({label:p.label,max:p.max,got:0,ok:false,why:""})),total:0,max:q.marks,summary:e.skipped,tip:"",empty:true,skipped:true};
  if(!navigator.onLine)return "pending";
  return await call("/api/exam/mark",{body:{question:q,answer:ans,lang,board:t?.pick.board,grade:t?.pick.cls},ms:40000});
 }

 function record(q:Q,m:Mark,tt:Test,ansStr:string){
  practiceAdd(profile,{subject:tt.pick.subject,ch:tt.ch,sec:q.section,got:m.total,max:m.max,at:Date.now(),src:"exam"});
  if(m.skipped||m.total<m.max){
   const corr=q.type==="mcq"&&q.options&&q.answer!=null?q.options[q.answer]:q.model_answer.slice(0,260);
   const yours=q.type==="mcq"&&q.options&&m.mcq&&m.mcq.chosen>=0?q.options[m.mcq.chosen]:ansStr;
   mistakeAdd(profile,{id:`exam:${tt.pick.subject}:${tt.ch}:${q.id}`,subject:tt.pick.subject,ch:tt.ch,sec:q.section,q:q.q,yourAns:yours||"—",correctAns:corr,why:m.tip||m.summary,kind:m.skipped?"skip":"wrong"});
  }
 }

 async function submit(forceSkip=false){if(!t||!cur)return;setErr("");setBusy(e.marking);const ans=forceSkip?"":(t.ans[cur.id]||"");
  const isSkip=forceSkip||(!ans.trim()&&cur.type!=="mcq");
  try{const m=await mark(cur,ans,isSkip);const paused={...t,ans:{...t.ans,[cur.id]:ans},marks:{...t.marks,[cur.id]:m},phase:"fb" as const,left:t.endAt!=null?Math.max(0,(t.endAt-Date.now())/1000):null,endAt:null};setT(paused);
   if(m!=="pending"){record(cur,m,t,ans);if(!m.skipped)onFeedback(cur,m,lang)}}
  catch(x){setErr(errText(x,d))}finally{setBusy("")}}

 function nextQ(){if(!t)return;if(t.i+1>=t.qs.length){finish(t);return}setT({...t,i:t.i+1,phase:"q",endAt:t.left!=null?Date.now()+t.left*1000:null});setNow(Date.now());scrollTo(0,0)}
 function reopenQ(idx:number){if(!t)return;setT({...t,i:idx,phase:"q",endAt:null});setNow(Date.now());scrollTo(0,0)}
 function similar(){if(!t||!cur)return;const used=new Set(t.qs.map(q=>q.id));const alt=t.bank.find(q=>!used.has(q.id)&&q.section===cur.section)||t.bank.find(q=>!used.has(q.id));if(!alt)return;const qs=[...t.qs];qs.splice(t.i+1,0,alt);setT({...t,qs,i:t.i+1,phase:"q",endAt:t.left!=null?Date.now()+t.left*1000:null});setNow(Date.now())}
 async function timeUp(){if(!t)return;const tt={...t,marks:{...t.marks}};for(const q of tt.qs){if(tt.marks[q.id])continue;try{const m=await mark(q,tt.ans[q.id]||"",!(tt.ans[q.id]||"").trim());tt.marks[q.id]=m;if(m!=="pending")record(q,m,tt,tt.ans[q.id]||"")}catch{tt.marks[q.id]="pending"}}setErr(e.timeUp);finish(tt)}
 async function finish(tt:Test){const out={...tt,marks:{...tt.marks}};for(const q of out.qs)if(!out.marks[q.id]){if(out.ans[q.id]){try{const m=await mark(q,out.ans[q.id],false);out.marks[q.id]=m;if(m!=="pending")record(q,m,out,out.ans[q.id])}catch{out.marks[q.id]="pending"}}else{const sm:Mark={parts:[],total:0,max:q.marks,summary:e.skipped,tip:"",empty:true,skipped:true};out.marks[q.id]=sm;record(q,sm,out,"")}}
  setT({...out,phase:"done",endAt:null});examPut(profile,null);scrollTo(0,0)}
 async function retryPending(){if(!t)return;const tt={...t,marks:{...t.marks}};setBusy(e.marking);for(const q of tt.qs)if(tt.marks[q.id]==="pending"){try{const m=await mark(q,tt.ans[q.id]||"",false);tt.marks[q.id]=m;if(m!=="pending")record(q,m,tt,tt.ans[q.id]||"")}catch{}}setBusy("");setT(tt)}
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
  const mPer=MARKS_OF[type],totMarks=count*mPer,timeStr=timed?`${Math.round(count*PER[type]/60)} ${e.min}`:e.noTimer;
  return <div className="v18 exam"><div className="ph-head"><div><div className="crumbs"><span className="crumb">{pick.board}</span><span className="crumb">{d.syl.cls} {pick.cls}</span><span className="crumb o">{d.syl.mediumNames[pick.medium as "gu"]}</span></div><h1>{e.title}</h1><p>{e.sub}</p></div></div>
   {mismatchCls&&<div className="box resume-test" style={{borderColor:"var(--warn-border)"}}><p><b>{e.gradeMismatch(profCls,mismatchCls)}</b></p><div className="acts"><button type="button" className="btn pri sm" onClick={()=>{setPick(p=>({...p,cls:profCls}));setMismatchCls(null)}}>{e.useClass(profCls)}</button><button type="button" className="btn sm" onClick={()=>{setPick(p=>({...p,cls:mismatchCls}));setMismatchCls(null)}}>{e.useClass(mismatchCls)}</button></div></div>}
   {saved&&<div className="box resume-test"><p>{e.resumeQ}</p><p className="note">{saved.pick.board} · {d.syl.cls} {saved.pick.cls} · {d.syl.subjects[saved.pick.subject as "science"]} · {d.syl.chapterN(saved.ch)} · {e.qOf(saved.i+1,saved.qs.length)}</p><div className="acts"><button className="btn pri" onClick={resume}>{e.resume}</button><button className="btn" onClick={()=>{examPut(profile,null);setSaved(null)}}>{e.discard}</button></div></div>}
   <div className="two"><div className="stack">
    <div className="box"><div className="lbl" id="ex-cls-lbl">{d.syl.cls} · {d.syl.board}</div>
     <div className="chips" role="radiogroup" aria-labelledby="ex-cls-lbl" style={{marginBottom:12}}>
      {["GSEB","CBSE","ICSE"].map(b=><button key={b} type="button" role="radio" aria-checked={pick.board===b} className={`chip ${pick.board===b?"on":""}`} onClick={()=>setPick({...pick,board:b})}>{b}</button>)}
      <button type="button" role="radio" aria-checked={pick.cls===profCls} className={`chip ${pick.cls===profCls?"on":""}`} onClick={()=>setPick({...pick,cls:profCls})}>{d.syl.cls} {profCls}</button>
      {profCls!=="10"&&<button type="button" role="radio" aria-checked={pick.cls==="10"} className={`chip ${pick.cls==="10"?"on":""}`} onClick={()=>setPick({...pick,cls:"10"})}>{d.syl.cls} 10 ({d.syl.availNow})</button>}
     </div>
     <div className="lbl" id="ex-sub-lbl">{d.syl.subject}</div><div className="chips" role="radiogroup" aria-labelledby="ex-sub-lbl">{["science","maths"].map(s=><button key={s} type="button" role="radio" aria-checked={pick.subject===s} className={`chip ${pick.subject===s?"on":""}`} onClick={()=>{setPick({...pick,subject:s});setCh((focusCh?.[s]||[])[0]||1)}}>{d.syl.subjects[s as "science"]}</button>)}</div>
     <div className="lbl" id="ex-med-lbl" style={{marginTop:12}}>{d.syl.medium}</div><div className="chips" role="radiogroup" aria-labelledby="ex-med-lbl">{(["gu","en"] as const).map(m=><button key={m} type="button" role="radio" aria-checked={pick.medium===m} className={`chip ${pick.medium===m?"on":""}`} onClick={()=>setPick({...pick,medium:m,board:m==="gu"?"GSEB":pick.board})}>{m==="gu"?"ગુજરાતી":"English"}</button>)}</div>
     {!book&&<div className="hw-err" style={{marginTop:12}}><strong>{d.syl.noData}</strong>{onAskSubject&&<button type="button" className="btn pri sm" style={{marginTop:6,width:"fit-content"}} onClick={()=>onAskSubject(pick)}>{d.syl.askMitraSub} <ArrowRight size={14}/></button>}</div>}
    </div>
    {book&&<div className="box"><div className="lbl">{e.chooseCh}</div><select className="ex-sel" value={ch} onChange={ev=>setCh(Number(ev.target.value))} aria-label={e.chapter}>{book.chapters.map(c=><option key={c.n} value={c.n}>{c.n}. {c.title[pick.medium]||c.title.en}{fc.includes(c.n)?" ⭐ "+e.focus:""}</option>)}</select></div>}
    <div className="box"><div className="lbl" id="ex-type-lbl">{e.type}</div><div className="chips" role="radiogroup" aria-labelledby="ex-type-lbl">{(["mcq","short","long"] as const).map(x=><button key={x} type="button" role="radio" aria-checked={type===x} className={`chip ${type===x?"on":""}`} onClick={()=>setType(x)}>{e[x]}</button>)}</div>
     <div className="lbl" id="ex-cnt-lbl" style={{marginTop:12}}>{e.count}</div><div className="chips" role="radiogroup" aria-labelledby="ex-cnt-lbl">{[5,8].map(n=><button key={n} type="button" role="radio" aria-checked={count===n} className={`chip ${count===n?"on":""}`} onClick={()=>setCount(n)}>{n}</button>)}</div>
     <div className="lbl" id="ex-tm-lbl" style={{marginTop:12}}>{e.time}</div><div className="chips" role="radiogroup" aria-labelledby="ex-tm-lbl"><button type="button" role="radio" aria-checked={timed} className={`chip ${timed?"on":""}`} onClick={()=>setTimed(true)}>{Math.round(count*PER[type]/60)} {e.min}</button><button type="button" role="radio" aria-checked={!timed} className={`chip ${!timed?"on":""}`} onClick={()=>setTimed(false)}>{e.noTimer}</button></div></div>
   </div>
   <div className="box sum"><h3>{e.title}</h3>
    <div className="row"><span>{d.syl.board} · {d.syl.cls}</span><b>{pick.board} · {d.syl.cls} {pick.cls} ({d.syl.mediumNames[pick.medium as "gu"]})</b></div>
    <div className="row"><span>{d.syl.subject}</span><b>{d.syl.subjects[pick.subject as "science"]}</b></div>
    {book&&<div className="row"><span>{e.chapter}</span><b>{ch}. {chTitle(ch)}</b></div>}
    <div className="row"><span>{e.type}</span><b>{e[type]}</b></div>
    <div className="row"><span>{e.count}</span><b>{count} · {e.eachMark(mPer)}</b></div>
    <div className="row"><span>{e.totalMarks}</span><b>{totMarks}</b></div>
    <div className="row"><span>{e.time}</span><b>{timeStr}</b></div>
    <div className="note" style={{fontWeight:700,color:"var(--text-soft)"}}>{e.summaryStrip(count,mPer,totMarks,timeStr)}</div>
    {errBox}{book?<button className="btn pri" style={{width:"100%",justifyContent:"center",marginTop:14}} disabled={!online||!!busy||!subs.length} onClick={begin}>{busy?<><LoaderCircle className="spin" size={16}/>{busy}</>:<>{e.start} <ArrowRight size={16}/></>}</button>
     :onAskSubject&&<button type="button" className="btn pri" style={{width:"100%",justifyContent:"center",marginTop:14}} disabled={!online} onClick={()=>onAskSubject(pick)}>{d.syl.askMitraSub} <ArrowRight size={16}/></button>}
    {!online&&<p className="note">{d.needNet}</p>}<p className="note">⚑ {e.notPast}</p></div></div></div>}

 /* ---------- result (#01, #03) ---------- */
 if(t.phase==="done"){const ms=t.qs.map((q,idx)=>({q,m:t.marks[q.id],idx}));const got=ms.reduce((a,x)=>a+(x.m&&x.m!=="pending"?x.m.total:0),0),max=t.qs.reduce((a,q)=>a+q.marks,0);const pend=ms.some(x=>x.m==="pending");
  let okN=0,badN=0,skipN=0;
  for(const x of ms){if(!x.m||x.m==="pending")continue;if(x.m.skipped)skipN++;else if(x.m.total>=x.m.max)okN++;else badN++}
  const bySec:Record<string,{g:number,m:number}>={};for(const x of ms){if(!x.m||x.m==="pending")continue;const s=x.q.section||"";bySec[s]=bySec[s]||{g:0,m:0};bySec[s].g+=x.m.total;bySec[s].m+=x.m.max}
  const C=book?.chapters.find(c=>c.n===t.ch);const weak=Object.entries(bySec).filter(([,v])=>v.m>0&&v.g/v.m<.6).map(([s])=>C?.sections.find(x=>x.n===s)).filter(Boolean) as {n:string,title:Record<string,string>}[];
  return <div className="v18 exam"><div className="exbar"><span className="crumb o">{e.title}</span><span className="crumb">{t.pick.board} · {d.syl.cls} {t.pick.cls} · {d.syl.mediumNames[t.pick.medium as "gu"]}</span><span className="crumb">{d.syl.subjects[t.pick.subject as "science"]}</span><span className="crumb">{d.syl.chapterN(t.ch)} · {chTitle(t.ch)}</span></div>
   <div className="qcard"><div className="score"><div className="big">{half(got)}/{max}</div><div><strong>{e.result}</strong><p>{e.resultSub(got,max)} · {e.breakdown(okN,badN,skipN)}</p></div></div>{errBox}
    {pend&&<div className="fb tip"><CircleAlert size={16}/><div>{e.savedLater}</div></div>}
    {ms.map(({q,m,idx})=>{
     const isSkip=!!(m&&m!=="pending"&&m.skipped);
     const isOk=!!(m&&m!=="pending"&&!isSkip&&m.total>=m.max);
     const cls=isSkip?"skip":isOk?"ok":"bad";
     const stTxt=isSkip?e.skipped:isOk?e.correct:e.wrongAns;
     return <div key={q.id+idx} className={`fb ${cls}`}>
      {isOk?<CircleCheck size={16}/>:isSkip?<SkipForward size={16}/>:<CircleAlert size={16}/>}
      <div style={{flex:1,minWidth:0}}><div><b>{e.qOf(idx+1,t.qs.length)}</b>{q.section?` · ${q.section}`:""}<span className="fb-st">{stTxt}</span></div><div style={{fontSize:13,marginTop:2}}><MathText text={q.q} inline lang={lang}/></div></div>
      {isSkip&&<button type="button" className="btn sm" onClick={()=>reopenQ(idx)}>{e.openSkipped}</button>}
      <span className="mk">{m==="pending"?"…":`${half(m?.total||0)} / ${q.marks}`}</span>
     </div>;
    })}
    {weak.length>0&&<><div className="lbl" style={{marginTop:14}}>{e.weak}</div>{weak.map(s=><div key={s.n} className="les"><div className="lt"><strong>{s.n} {s.title[t.pick.medium]||s.title.en}</strong></div>{book&&<button className="btn sm" disabled={!online} onClick={()=>onOpenLesson(t.pick,book,t.ch,s.n)}><BookOpen size={14}/>{e.openLesson}</button>}</div>)}</>}
    <div className="ans-tools"><span className="sp"/><button className="btn pri sm" onClick={()=>{setT(null);setErr("")}}>{e.again} <RotateCcw size={14}/></button></div></div></div>}

 /* ---------- question / feedback ---------- */
 const q=cur!;const m=t.marks[q.id];const fb=t.phase==="fb";const ans=t.ans[q.id]||"";const lowTime=left!=null&&left<60;
 return <div className="v18 exam"><div className="exbar"><span className="crumb o">{e.title}</span><span className="crumb">{t.pick.board} · {d.syl.cls} {t.pick.cls} · {d.syl.mediumNames[t.pick.medium as "gu"]}</span><span className="crumb">{d.syl.subjects[t.pick.subject as "science"]}</span><span className="crumb">{d.syl.chapterN(t.ch)} · {chTitle(t.ch)}</span>
   {left!=null&&<span className={`timer ${fb?"paused":""} ${lowTime&&!fb?"low":""}`} role="timer" aria-live="off">{fb?<CircleCheck size={15}/>:<Timer size={15}/>} {fmt(left)} {fb?"· "+e.paused:e.left}</span>}</div>
  <div className="qnav">{t.qs.map((x,i)=>{const mm=t.marks[x.id];const c=i===t.i?"cur":mm&&mm!=="pending"?(mm.skipped?"skip":mm.total>=mm.max?"ok":mm.total>0?"part":"bad"):"";return <span key={x.id+i} className={c}>{i+1}</span>})}<em>{e.qOf(t.i+1,t.qs.length)}</em></div>
  <div className="qcard">
   {!fb&&<><div className="qmeta"><b>{e.marks(q.marks)}</b>·<span>{e.label}</span></div><div className="qtext"><MathText text={q.q} lang={lang}/></div>
    {q.type==="mcq"?<div className="mcq" role="radiogroup" aria-label={q.q} onKeyDown={ev=>{
      const curIdx=ans===""?-1:Number(ans);const n=q.options!.length;
      if(ev.key==="ArrowDown"||ev.key==="ArrowRight"){ev.preventDefault();setT({...t,ans:{...t.ans,[q.id]:String((curIdx+1)%n)}})}
      else if(ev.key==="ArrowUp"||ev.key==="ArrowLeft"){ev.preventDefault();setT({...t,ans:{...t.ans,[q.id]:String((curIdx+n-1)%n)}})}
     }}>{q.options!.map((o,i)=>{const isStruck=hint===q.id&&q.answer!=null&&i===(q.answer+1)%q.options!.length;const isOn=ans===String(i);
      return <button key={i} type="button" role="radio" aria-checked={isOn} disabled={isStruck} className={`opt ${isOn?"on":""} ${isStruck?"struck":""}`} onClick={()=>setT({...t,ans:{...t.ans,[q.id]:String(i)}})}><span className="rd"/><div><MathText text={o} inline lang={lang}/></div></button>})}</div>
     :<textarea ref={ta} className="ans" rows={q.type==="long"?9:6} value={ans} onChange={ev=>setT({...t,ans:{...t.ans,[q.id]:ev.target.value.slice(0,4000)}})} placeholder={e.ansPh} aria-label={e.ansPh}/>}
    {hint===q.id&&<div className="hintbox" role="note"><Lightbulb size={15}/><div>{q.section&&<p>{e.hintSec(q.section)}</p>}{q.type==="mcq"?<p>{e.hintMcq}</p>:(q.parts||[]).some(x=>String(x.label||"").trim())?<p>{e.hintParts(q.parts!.length,q.parts!.map(x=>String(x.label||"").trim()).filter(Boolean).join(", "))}</p>:<p>{e.hintMarks(q.marks)}</p>}{q.final?.unit&&<p>{e.hintUnit(q.final.unit)}</p>}</div></div>}{errBox}<div className="ans-tools">{q.type!=="mcq"&&<><button className="btn sm" disabled={!online||!!busy} onClick={()=>cam.current?.click()}><Camera size={14}/>{e.snap}</button><button className={`btn sm ${rec?"rec":""}`} disabled={!online||(!!busy&&!rec)} onClick={voice} aria-pressed={rec}>{rec?<><Square size={12}/>{e.stopRec}</>:<><Mic size={14}/>{e.voice}</>}</button></>}
     <span className="sp"/><button className="btn sm" aria-pressed={hint===q.id} onClick={()=>setHint(hint===q.id?"":q.id)}><Lightbulb size={14}/>{e.hint}</button><button className="btn sm" disabled={!!busy} onClick={()=>submit(true)}>{e.skip}</button>
     <button className="btn pri sm" disabled={!!busy||(q.type==="mcq"&&ans==="")} onClick={()=>submit(false)}>{busy?<><LoaderCircle className="spin" size={14}/>{busy}</>:<>{e.submit} <ArrowRight size={14}/></>}</button></div>
    <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={ev=>{photo(ev.target.files?.[0]);ev.target.value=""}}/></>}
   {fb&&m==="pending"&&<><div className="fb tip"><CircleAlert size={16}/><div>{e.savedLater}</div></div><div className="ans-tools"><span className="sp"/><button className="btn pri sm" onClick={nextQ}>{t.i+1>=t.qs.length?e.finish:e.nextQ} <ArrowRight size={14}/></button></div></>}
   {fb&&m&&m!=="pending"&&<><div className="score"><div className="big">{half(m.total)}/{m.max}</div><div><strong>{m.skipped?e.skipped:m.summary||(m.total>=m.max?e.correct:e.wrongAns)}</strong><p>{q.type==="mcq"?e.label:e.score}</p></div></div>
    <div className="qtext small"><MathText text={q.q} lang={lang}/></div>
    {m.skipped?<div className="fb skip"><SkipForward size={16}/><div>{e.skipped}: <MathText text={q.type==="mcq"&&q.options&&q.answer!=null?q.options[q.answer]:q.model_answer} inline lang={lang}/></div></div>
     :m.mcq?<div className={`fb ${m.total?"ok":"bad"}`}>{m.total?<CircleCheck size={16}/>:<CircleAlert size={16}/>}<div>{m.total?e.correct:<>{e.corrAns}: <MathText text={q.options![m.mcq.right]} inline lang={lang}/></>}</div></div>
     :m.parts.map((p,i)=><div key={i} className={`fb ${p.ok?"ok":"bad"}`}>{p.ok?<CircleCheck size={16}/>:<CircleAlert size={16}/>}<div>{p.label?<b>{p.label} </b>:null}<MathText text={p.why||(p.ok?e.correct:"")} inline lang={lang}/></div><span className="mk">{half(p.got)} / {half(p.max)}</span></div>)}
    {m.check&&<p className="note">{e.unitCheck}</p>}
    {m.tip&&<div className="fb tip"><Lightbulb size={16}/><div>{e.tip}: <MathText text={m.tip} inline lang={lang}/></div></div>}
    <details className="model"><summary>{e.model}</summary><MathText text={q.model_answer} lang={lang}/></details>
    <div className="ans-tools"><button className="btn sm" disabled={!online} onClick={()=>onAsk(q,m,ans)}><MessageCircleQuestion size={14}/>{e.explainAnother}</button><button className="btn sm" disabled={t.bank.every(x=>t.qs.some(y=>y.id===x.id))} onClick={similar}><Repeat size={14}/>{e.similarQ}</button><span className="sp"/><button className="btn pri sm" onClick={nextQ}>{t.i+1>=t.qs.length?e.finish:e.nextQ} <ArrowRight size={14}/></button></div></>}
  </div></div>}
