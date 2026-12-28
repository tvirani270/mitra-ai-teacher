"use client";
import {useState} from "react";
import {ArrowRight,CircleAlert,CircleCheck,Lightbulb,Repeat,RotateCcw,Download,Check,LoaderCircle} from "lucide-react";
import type {D18} from "@/lib/i18n18";
import MathText from "./MathText";
export type QuizQ={q:string,options:string[],answer:number,why:string};
/** Lesson quiz (3 questions), shown under the lesson in the chat. */
export function QuizCard({d,quiz,onDone,onNext,hasNext,done}:{d:D18,quiz:QuizQ[],onDone:(got:number,of:number)=>void,onNext:()=>void,hasNext:boolean,done?:string}){
 const s=d.syl;const [pick,setPick]=useState<(number|null)[]>(quiz.map(()=>null));const [shown,setShown]=useState<boolean[]>(quiz.map(()=>false));const [fin,setFin]=useState(!!done);
 const got=quiz.reduce((a,q,i)=>a+(pick[i]===q.answer?1:0),0);
 return <div className="quiz box"><div className="lbl">{s.quiz} · <small>{s.quizSub}</small></div>
  {quiz.map((q,i)=><div key={i} className="qz"><div className="qtext"><b>{i+1}.</b> <MathText text={q.q} inline/></div>
   <div className="mcq">{q.options.map((o,j)=>{const c=shown[i]?(j===q.answer?"right":pick[i]===j?"wrong":""):"";return <button key={j} disabled={shown[i]||fin} className={`opt ${pick[i]===j?"on":""} ${c}`} aria-pressed={pick[i]===j} onClick={()=>{const p=[...pick];p[i]=j;setPick(p);const sh=[...shown];sh[i]=true;setShown(sh)}}><span className="rd"/><div><MathText text={o} inline/></div></button>})}</div>
   {shown[i]&&<div className={`fb ${pick[i]===q.answer?"ok":"bad"}`}>{pick[i]===q.answer?<CircleCheck size={16}/>:<CircleAlert size={16}/>}<div><MathText text={q.why} inline/></div></div>}</div>)}
  {fin?<div className="ans-tools"><strong>{done?s.stDone(done):s.quizScore(got,quiz.length)}</strong><span className="sp"/>{hasNext&&<button className="btn pri sm" onClick={onNext}>{s.nextLesson} <ArrowRight size={14}/></button>}</div>
  :<div className="ans-tools"><small className="note">{s.finishQuiz}</small><span className="sp"/><button className="btn pri sm" disabled={shown.some(x=>!x)} onClick={()=>{setFin(true);onDone(got,quiz.length)}}>{d.done} <Check size={14}/></button></div>}</div>}
/** Under a homework solution: hints one at a time, then similar sum / another way. */
export function SolveBar({d,mode,shown,total,online,busy,verified,onNextHint,onAll,onSimilar,onAnother}:{d:D18,mode:string,shown:number,total:number,online:boolean,busy:boolean,verified:boolean|null,onNextHint:()=>void,onAll:()=>void,onSimilar:()=>void,onAnother:()=>void}){
 const h=d.hw;const hinting=mode==="hints"&&shown<total;
 return <div className="solve-bar">{verified===true&&<span className="ok-chip"><CircleCheck size={13}/> {h.checked}</span>}
  {hinting?<><span className="note">{h.hintN(shown,total)}</span><button className="btn sm pri" onClick={onNextHint}><Lightbulb size={14}/>{h.nextHint}</button><button className="btn sm" onClick={onAll}>{h.allHints}</button></>
  :<><button className="btn sm" disabled={!online||busy} onClick={onSimilar}>{busy?<LoaderCircle className="spin" size={14}/>:<Repeat size={14}/>}{h.similar}</button><button className="btn sm" disabled={!online||busy} onClick={onAnother}><RotateCcw size={14}/>{h.another}</button></>}</div>}
/** "Save offline" under a teacher answer, and the progress card while saving. */
export function SaveBtn({d,state,onClick}:{d:D18,state:"idle"|"saving"|"saved",onClick:()=>void}){return <button className={state==="saved"?"on":""} disabled={state!=="idle"} onClick={onClick}>{state==="saved"?<><Check size={13}/> {d.ol.saved}</>:state==="saving"?<><LoaderCircle className="spin" size={13}/> {d.ol.saving(0).replace(/\s*0%$/,"")}</>:<><Download size={13}/> {d.ol.save}</>}</button>}
export function SaveCard({d,title,rows,onClose}:{d:D18,title:string,rows:{k:"text"|"scene"|"voice",st:"done"|"go"|"skip",sz?:number,p?:number}[],onClose?:()=>void}){const o=d.ol;const name={text:o.text,scene:o.scene,voice:o.voice};
 return <div className="dl" role="status"><h4><Download size={16}/> {o.title}</h4><p>{title}</p>{rows.map(r=><div key={r.k} className={`dlr ${r.st==="go"?"go":""}`}><span className="ic">{r.st==="go"?<LoaderCircle className="spin" size={14}/>:r.st==="skip"?"–":<Check size={14}/>}</span><div className="tx">{name[r.k]}{r.st==="go"&&r.p!=null&&<div className="bar"><i style={{width:Math.round(r.p*100)+"%"}}/></div>}</div><span className="sz">{r.sz?(r.sz/1048576<.1?Math.max(1,Math.round(r.sz/1024))+" KB":(r.sz/1048576).toFixed(1)+" MB"):""}</span></div>)}
  <p className="note" style={{marginTop:6}}>{o.where}</p>{onClose&&<button className="btn sm" onClick={onClose}>{d.close}</button>}</div>}
