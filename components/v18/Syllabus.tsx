"use client";
import {useEffect,useMemo,useState} from "react";
import {ArrowRight,Check,ChevronDown,Download,FlaskConical,Globe,Languages,BookOpen,BookMarked,Sigma,Play,Timer,LoaderCircle} from "lucide-react";
import type {D18} from "@/lib/i18n18";
import {BOARDS,SUBJECTS,bookFor,type Book} from "@/lib/syllabus";
import {bookKey,sylGet,sylPut,type SylProg} from "@/lib/v18store";
export type Pick={board:string,cls:string,medium:string,subject:string};
const ICON:Record<string,any>={science:FlaskConical,maths:Sigma,social:Globe,english:Languages,gujarati:BookOpen,hindi:BookMarked};
/** Hindi-medium books are not in the data yet, so Hindi speakers start on English medium (they can still pick Hindi and see "coming soon"). */
export const defaultMedium=(lang:string):string=>lang==="Gujarati"?"gu":"en";
/** v18 B: board -> class -> medium -> subject, then chapters and lessons. Chapter titles come from the static book data only. */
export default function Syllabus({d,L,profile,online,onLesson,onExam,onSaveChapter,saving,focusSubjects,start}:{d:D18,L:string,profile:any,online:boolean,onLesson:(p:Pick,b:Book,ch:number,sec:string)=>void,onExam:(p:Pick,ch:number)=>void,onSaveChapter?:(p:Pick,b:Book,ch:number)=>void,saving?:{key:string,done:number,total:number}|null,focusSubjects?:string[],start?:{pick:Pick,ch?:number,n:number}|null}){
 const s=d.syl;const [prog,setProg]=useState<SylProg>({lessons:{}});const [pick,setPick]=useState<Pick>({board:["GSEB","CBSE","ICSE"].includes(profile.board)?profile.board:"GSEB",cls:String(profile.grade||"10"),medium:defaultMedium(profile.language),subject:"science"});
 const [stage,setStage]=useState<"pick"|"chapters">("pick");const [ch,setCh]=useState(1);const [mOpen,setMOpen]=useState(false);
 useEffect(()=>{const p=sylGet(profile);setProg(p);if(start){setPick(start.pick);setCh(start.ch||1);setStage(bookFor(start.pick.board,start.pick.cls,start.pick.medium,start.pick.subject)?"chapters":"pick")}else if(p.pick)setPick(p.pick)},[profile,start]);
 /* progress written by the lesson view (quiz finished) shows when coming back */
 useEffect(()=>{const f=()=>setProg(sylGet(profile));addEventListener("mitra-progress",f);return()=>removeEventListener("mitra-progress",f)},[profile]);
 const book=bookFor(pick.board,pick.cls,pick.medium,pick.subject);const bk=bookKey(pick.board,pick.cls,pick.medium,pick.subject);
 const tt=(x:{title:Record<string,string>})=>x.title[pick.medium]||x.title.en;
 const st=(c:number,sec:string)=>prog.lessons[`${bk}|${c}|${sec}`];
 const chStats=(b:Book,c:number)=>{const C=b.chapters.find(x=>x.n===c)!;const done=C.sections.filter(x=>st(c,x.n)?.st==="done").length;return {C,done,total:C.sections.length,pc:Math.round(done/C.sections.length*100)}};
 const last=useMemo(()=>{const l=prog.last;if(!l)return null;const [board,cls,medium,subject]=l.book.split("|");const b=bookFor(board,cls,medium,subject);const C=b?.chapters.find(x=>x.n===l.ch);const S=C?.sections.find(x=>x.n===l.sec);return b&&C&&S?{p:{board,cls,medium,subject},b,C,S}:null},[prog]);
 function go(){if(!book)return;const p={...prog,pick};sylPut(profile,p);setProg(p);const l=prog.last;setCh(l&&l.book===bk?l.ch:(book.chapters.find(c=>chStats(book,c.n).pc<100)?.n||1));setStage("chapters");scrollTo(0,0)}
 const crumbs=<div className="crumbs"><span className="crumb">{pick.board}</span><span className="crumb">{s.cls} {pick.cls}</span><span className="crumb">{s.mediumNames[pick.medium as "gu"]}</span><span className="crumb o">{s.subjects[pick.subject as "science"]}</span></div>;
 if(stage==="chapters"&&book){const {C,done,total}=chStats(book,ch);const next=C.sections.find(x=>st(ch,x.n)?.st!=="done");const nowSec=C.sections.find(x=>st(ch,x.n)?.st==="now");const idx=(sec:string)=>C.sections.findIndex(x=>x.n===sec)+1;
  const sk=`${bk}|${ch}`;const sv=saving&&saving.key===sk?saving:null;
  return <div className="v18 syl"><div className="ph-head"><div><button className="crumb back" onClick={()=>setStage("pick")}>← {d.back}</button>{crumbs}<h1>{s.subjects[pick.subject as "science"]} · {s.chapters(book.chapters.length)}</h1></div></div>
   <div className="chap-wrap"><div className={`box chlist ${mOpen?"open":""}`}>{book.chapters.map(c=>{const x=chStats(book,c.n);return <button key={c.n} className={`ch ${c.n===ch?"on":""}`} onClick={()=>{setCh(c.n);setMOpen(false)}} aria-current={c.n===ch}><span className="no">{c.n}</span><div className="t"><div>{tt(c)}</div><div className={`bar ${x.pc===100?"g":""}`}><i style={{width:x.pc+"%"}}/></div></div><span className="pc">{x.pc?x.pc+"%":"—"}</span></button>})}</div>
    <div className="box"><button className="mchap" onClick={()=>setMOpen(o=>!o)} aria-expanded={mOpen}>{s.chapterN(ch)} · {tt(C)} <ChevronDown size={16}/></button>
     <div className="chhead"><div className="ring" style={{background:`conic-gradient(var(--orange) 0 ${done/total*100}%,#2a2a2a ${done/total*100}% 100%)`}}><div>{done}/{total}<small>{s.lessons}</small></div></div><div><p style={{margin:"0 0 4px"}}>{s.chapterN(ch)}{focusSubjects?.includes(pick.subject)&&C.core?" · ⭐":""}</p><h2>{tt(C)}</h2><p>{s.doneN(done,total)}</p></div></div>
     <div className="acts"><button className="btn pri" disabled={!online} onClick={()=>onLesson(pick,book,ch,(nowSec||next||C.sections[0]).n)}><Play size={15}/>{nowSec?s.resume(idx(nowSec.n)):next?s.startN(idx(next.n)):s.review}</button>
      <button className="btn" disabled={!online} onClick={()=>onExam(pick,ch)}><Timer size={15}/>{s.examCh}</button>
      {onSaveChapter&&<button className="btn" disabled={!online||!!saving} onClick={()=>onSaveChapter(pick,book,ch)}>{sv?<><LoaderCircle className="spin" size={15}/>{s.savedCh(sv.done,sv.total)}</>:<><Download size={15}/>{s.saveCh}</>}</button>}</div>
     {!online&&<p className="note">{d.needNet}</p>}
     <div className="lessons">{C.sections.map((x,i)=>{const v=st(ch,x.n);const cls=v?.st||"";return <button key={x.n} className={`les ${cls}`} disabled={!online} onClick={()=>onLesson(pick,book,ch,x.n)}><span className="st">{cls==="done"?<Check size={15}/>:i+1}</span><div className="lt"><strong>{x.n} {tt(x)}</strong><small>{cls==="done"?(v?.quiz?s.stDone(v.quiz):s.st.done):cls==="now"?s.stNow:s.stTodo}</small></div><span className="tag">{cls==="done"?s.st.done:cls==="now"?s.st.now:s.st.todo}</span></button>})}</div>
     <p className="note">{s.source}</p></div></div></div>}
 const grade=Array.from({length:12},(_,n)=>String(n+1));
 return <div className="v18 syl"><div className="ph-head"><div><h1>{s.title}</h1><p>{s.sub}</p></div></div>
  <div className="two"><div className="stack">
   <div className="box"><div className="lbl"><span className="n">1</span>{s.board}</div><div className="chips">{BOARDS.map(b=><button key={b} className={`chip ${pick.board===b?"on":""}`} aria-pressed={pick.board===b} onClick={()=>setPick({...pick,board:b})}>{b}<small>{s.boards[b as "GSEB"]}</small></button>)}</div></div>
   <div className="box"><div className="lbl"><span className="n">2</span>{s.cls}</div><div className="grid12">{grade.map(g=><button key={g} className={pick.cls===g?"on":""} aria-pressed={pick.cls===g} onClick={()=>setPick({...pick,cls:g})}>{g}</button>)}</div></div>
   <div className="box"><div className="lbl"><span className="n">3</span>{s.medium}</div><div className="chips">{(["gu","en","hi"] as const).map(m=><button key={m} className={`chip ${pick.medium===m?"on":""}`} aria-pressed={pick.medium===m} onClick={()=>setPick({...pick,medium:m})}>{m==="gu"?"ગુજરાતી":m==="hi"?"हिन्दी":"English"}</button>)}</div>{(pick.medium==="hi"||profile.language==="Hindi")&&<p className="note">{s.hindiSoon}</p>}</div>
   <div className="box"><div className="lbl"><span className="n">4</span>{s.subject}</div><div className="subjects">{SUBJECTS.map(k=>{const b=bookFor(pick.board,pick.cls,pick.medium,k);const I=ICON[k]||BookOpen;return <button key={k} className={`subj ${pick.subject===k?"on":""} ${b?"":"dis"}`} aria-pressed={pick.subject===k} onClick={()=>setPick({...pick,subject:k})}><div className="si"><I size={18}/></div><div><strong>{s.subjects[k as "science"]}</strong><small>{b?s.chapters(b.chapters.length):s.soon}</small></div></button>})}</div></div>
  </div>
  <div className="box sum"><h3>{s.yourPick}</h3><div className="row"><span>{s.board}</span><b>{pick.board}</b></div><div className="row"><span>{s.cls}</span><b>{pick.cls}</b></div><div className="row"><span>{s.medium}</span><b>{s.mediumNames[pick.medium as "gu"]}</b></div><div className="row"><span>{s.subject}</span><b>{s.subjects[pick.subject as "science"]}{book?" · "+s.chapters(book.chapters.length):""}</b></div>
   {book?<button className="btn pri" style={{width:"100%",justifyContent:"center",marginTop:16}} onClick={go}>{s.seeChapters} <ArrowRight size={16}/></button>:<p className="note warn">{s.noData}</p>}
   {last&&<button className="resume" onClick={()=>{setPick(last.p);setCh(last.C.n);sylPut(profile,{...prog,pick:last.p});setStage("chapters")}}><b>{s.lastAt}</b>{s.chapterN(last.C.n)} · {last.C.title[last.p.medium]||last.C.title.en} — {s.lessonN(last.C.sections.indexOf(last.S)+1)}: {last.S.title[last.p.medium]||last.S.title.en}</button>}
   <p className="note">{s.source}</p></div></div></div>}
