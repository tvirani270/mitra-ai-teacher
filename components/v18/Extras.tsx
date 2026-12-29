"use client";
import {useState} from "react";
import {ArrowRight,BookOpen,CalendarClock,CircleAlert,CircleCheck,Lightbulb,Repeat,RotateCcw,Download,Check,LoaderCircle,X} from "lucide-react";
import type {D18} from "@/lib/i18n18";
import MathText from "./MathText";
export type QuizQ={q:string,options:string[],answer:number,why:string};
export type GlossaryTerm={term:string,en?:string,meaning:string,example?:string};

/** Lesson quiz (3 questions) + optional Glossary word meanings (F04) + Spaced Review scheduling (F06). */
export function QuizCard({d,L="en",quiz,glossary,onDone,onMistake,onScheduleReview,onNext,hasNext,done}:{d:D18,L?:string,quiz:QuizQ[],glossary?:GlossaryTerm[],onDone:(got:number,of:number)=>void,onMistake?:(q:QuizQ,picked:number)=>void,onScheduleReview?:(days:number)=>void,onNext:()=>void,hasNext:boolean,done?:string}){
 const s=d.syl;const [pick,setPick]=useState<(number|null)[]>(quiz.map(()=>null));const [shown,setShown]=useState<boolean[]>(quiz.map(()=>false));const [fin,setFin]=useState(!!done);
 const [activeTerm,setActiveTerm]=useState<GlossaryTerm|null>(null);
 const [revPicked,setRevPicked]=useState<number|null>(null);
 const got=quiz.reduce((a,q,i)=>a+(pick[i]===q.answer?1:0),0);

 function choose(i:number,j:number){
  if(shown[i]||fin)return;
  const p=[...pick];p[i]=j;setPick(p);
  const sh=[...shown];sh[i]=true;setShown(sh);
  if(j!==quiz[i].answer)onMistake?.(quiz[i],j);
 }

 return <div className="quiz box">
  {glossary&&glossary.length>0&&<div className="glossary-row" style={{marginTop:0,paddingTop:0,borderTop:0,marginBottom:10}}>
   <small className="note" style={{margin:0,width:"100%"}}><BookOpen size={12} style={{verticalAlign:"-2px"}}/> {s.glossaryH}</small>
   {glossary.map((g,gi)=>{const on=activeTerm?.term===g.term;return <button key={gi} type="button" className={`glossary-chip ${on?"on":""}`} onClick={()=>setActiveTerm(on?null:g)}>{g.term}{g.en?` · ${g.en}`:""}</button>})}
   {activeTerm&&<div className="glossary-pop" style={{width:"100%"}}>
    <strong>{activeTerm.term}{activeTerm.en?` (${s.glossaryBook}: ${activeTerm.en})`:""}</strong>
    <div style={{marginTop:4}}>{activeTerm.meaning}</div>
    {activeTerm.example&&<small style={{display:"block",marginTop:4,opacity:.85}}>{activeTerm.example}</small>}
   </div>}
  </div>}
  <div className="lbl">{s.quiz} · <small>{s.quizSub}</small></div>
  {quiz.map((q,i)=><div key={i} className="qz"><div className="qtext"><b>{i+1}.</b> <MathText text={q.q} inline lang={L}/></div>
   <div className="mcq" role="radiogroup" aria-label={q.q} onKeyDown={e=>{
    if(shown[i]||fin)return;
    const cur=pick[i]??-1;
    if(e.key==="ArrowDown"||e.key==="ArrowRight"){e.preventDefault();choose(i,(cur+1)%q.options.length)}
    else if(e.key==="ArrowUp"||e.key==="ArrowLeft"){e.preventDefault();choose(i,(cur+q.options.length-1)%q.options.length)}
   }}>{q.options.map((o,j)=>{const isRight=j===q.answer,isPick=pick[i]===j;const c=shown[i]?(isRight?"right":isPick?"wrong":""):"";
    return <button key={j} type="button" role="radio" aria-checked={isPick} disabled={shown[i]||fin} className={`opt ${isPick?"on":""} ${c}`} onClick={()=>choose(i,j)}>
     <span className="rd"/><div><MathText text={o} inline lang={L}/></div>
     {shown[i]&&(isRight||isPick)&&<span className="opt-tag">{isRight?d.ex.correct:d.ex.wrongAns}</span>}
    </button>})}</div>
   {shown[i]&&<div className={`fb ${pick[i]===q.answer?"ok":"bad"}`} role="status">{pick[i]===q.answer?<CircleCheck size={16}/>:<CircleAlert size={16}/>}<div><MathText text={q.why} inline lang={L}/></div></div>}</div>)}
  {fin?<div style={{display:"flex",flexDirection:"column",gap:8}}>
   <div className="ans-tools"><strong>{done?s.stDone(done):s.quizScore(got,quiz.length)}</strong><span className="sp"/>{hasNext&&<button className="btn pri sm" onClick={onNext}>{s.nextLesson} <ArrowRight size={14}/></button>}</div>
   {onScheduleReview&&<div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center",marginTop:2}}>
    <CalendarClock size={14} style={{color:"var(--accent-ink)"}}/>
    <button type="button" className={`btn sm ${revPicked===1?"pri":""}`} onClick={()=>{setRevPicked(1);onScheduleReview(1)}}>{s.revTomorrow}</button>
    <button type="button" className={`btn sm ${revPicked===3?"pri":""}`} onClick={()=>{setRevPicked(3);onScheduleReview(3)}}>{s.rev3Days}</button>
    {revPicked!==null&&<small className="note" style={{margin:0}}>{s.revScheduled}</small>}
   </div>}
  </div>
  :<div className="ans-tools"><small className="note">{s.finishQuiz}</small><span className="sp"/><button className="btn pri sm" disabled={shown.some(x=>!x)} onClick={()=>{setFin(true);onDone(got,quiz.length)}}>{d.done} <Check size={14}/></button></div>}
 </div>;
}

/** Under a homework solution: hints one at a time cleanly separated from full solution (#13) + inline try-your-answer box (F03). */
export function SolveBar({d,mode,shown,total,revealAll,online,busy,verified,tryFeedback,onNextHint,onCheckTry,onAll,onSimilar,onAnother}:{d:D18,mode:string,shown:number,total:number,revealAll?:boolean,online:boolean,busy:boolean,verified:boolean|null,tryFeedback?:{ok:boolean,msg:string}|null,onNextHint:()=>void,onCheckTry?:(attempt:string)=>void,onAll:()=>void,onSimilar:()=>void,onAnother:()=>void}){
 const h=d.hw;const hinting=mode==="hints"&&!revealAll;const [attempt,setAttempt]=useState("");
 return <div className="solve-bar">{verified===true&&<span className="ok-chip"><CircleCheck size={13}/> {h.checked}</span>}
  {hinting?<>
   <span className="note">{shown<total?h.hintN(shown,total):h.tryNow}</span>
   {shown<total&&<button type="button" className="btn sm pri" onClick={onNextHint}><Lightbulb size={14}/>{h.nextHint}</button>}
   <button type="button" className="btn sm" onClick={onAll}>{h.allHints}</button>
   {onCheckTry&&<form className="hint-try" onSubmit={e=>{e.preventDefault();if(attempt.trim())onCheckTry(attempt.trim())}}>
    <input value={attempt} onChange={e=>setAttempt(e.target.value)} placeholder={h.tryAnsPh} aria-label={h.yourAns}/>
    <button type="submit" className="btn sm pri" disabled={!attempt.trim()||busy}>{h.checkTry}</button>
    {tryFeedback&&<div className={`fb ${tryFeedback.ok?"ok":"bad"}`} style={{width:"100%",margin:"4px 0 0"}} role="status">{tryFeedback.ok?<CircleCheck size={15}/>:<CircleAlert size={15}/>}<div>{tryFeedback.msg}</div></div>}
   </form>}
  </>
  :<><button type="button" className="btn sm" disabled={!online||busy} onClick={onSimilar}>{busy?<LoaderCircle className="spin" size={14}/>:<Repeat size={14}/>}{h.similar}</button><button type="button" className="btn sm" disabled={!online||busy} onClick={onAnother}><RotateCcw size={14}/>{h.another}</button></>}</div>;
}

/** "Save offline" under a teacher answer with optional data-saver download mode picker (F07). */
export function SaveBtn({d,state,onClick,onPickPack}:{d:D18,state:"idle"|"saving"|"saved",onClick:()=>void,onPickPack?:(pack:"text"|"pic"|"voice")=>void}){
 const [open,setOpen]=useState(false);
 return <div style={{display:"inline-flex",flexDirection:"column",alignItems:"flex-start"}}>
  <button type="button" className={state==="saved"?"on":""} disabled={state!=="idle"} onClick={()=>{if(onPickPack)setOpen(o=>!o);else onClick()}}>{state==="saved"?<><Check size={13}/> {d.ol.saved}</>:state==="saving"?<><LoaderCircle className="spin" size={13}/> {d.ol.saving(0).replace(/\s*0%$/,"")}</>:<><Download size={13}/> {d.ol.save}</>}</button>
  {open&&onPickPack&&state==="idle"&&<div className="pack-picker" role="group" aria-label={d.ol.packPick}>
   <span className="note" style={{width:"100%",margin:0}}>{d.ol.packPick}</span>
   <button type="button" onClick={()=>{setOpen(false);onPickPack("text")}}>{d.ol.packText}</button>
   <button type="button" onClick={()=>{setOpen(false);onPickPack("pic")}}>{d.ol.packPic}</button>
   <button type="button" onClick={()=>{setOpen(false);onPickPack("voice")}}>{d.ol.packVoice}</button>
  </div>}
 </div>;
}

/** High-contrast Offline progress card with explicit text status, Cancel, and Retry incomplete parts (#30). */
export function SaveCard({d,title,rows,saving,hasFail,onCancel,onRetry,onClose}:{d:D18,title:string,rows:{k:"text"|"scene"|"voice",st:"done"|"go"|"skip"|"fail",sz?:number,p?:number}[],saving?:boolean,hasFail?:boolean,onCancel?:()=>void,onRetry?:()=>void,onClose?:()=>void}){
 const o=d.ol;const name={text:o.text,scene:o.scene,voice:o.voice};
 const stLabel={done:o.stDone,go:o.stGo,fail:o.stFail,skip:o.stSkip};
 return <div className="dl" role="status" aria-live="polite"><h4><Download size={16}/> {o.title}</h4><p>{title}</p>
  {rows.map(r=><div key={r.k} className={`dlr ${r.st==="go"?"go":r.st==="fail"?"fail":""}`}>
   <span className="ic">{r.st==="go"?<LoaderCircle className="spin" size={14}/>:r.st==="fail"?<CircleAlert size={14}/>:r.st==="skip"?"–":<Check size={14}/>}</span>
   <div className="tx"><span>{name[r.k]}</span> <small>{stLabel[r.st]}</small>{r.st==="go"&&r.p!=null&&<div className="bar"><i style={{width:Math.round(r.p*100)+"%"}}/></div>}</div>
   <span className="sz">{r.sz?(r.sz/1048576<.1?Math.max(1,Math.round(r.sz/1024))+" KB":(r.sz/1048576).toFixed(1)+" MB"):""}</span>
  </div>)}
  <p className="note" style={{marginTop:6}}>{o.where}</p>
  <div style={{display:"flex",gap:8,marginTop:8,flexWrap:"wrap"}}>
   {saving&&onCancel&&<button type="button" className="btn sm" onClick={onCancel}><X size={13}/> {d.cancel}</button>}
   {hasFail&&onRetry&&<button type="button" className="btn sm pri" onClick={onRetry}><RotateCcw size={13}/> {o.retryParts}</button>}
   {onClose&&<button type="button" className="btn sm" onClick={onClose}>{d.close}</button>}
  </div>
 </div>;
}
