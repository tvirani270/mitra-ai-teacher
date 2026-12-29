"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import {BadgeAlert,BookMarked,BookOpen,Camera,ChartLine,Check,ImagePlus,Keyboard,Lock,LoaderCircle,RotateCcw,Sparkles,Target,Timer,Trash2,WandSparkles,Info,Plus,X} from "lucide-react";
import type {D18} from "@/lib/i18n18";
import {bookFor} from "@/lib/syllabus";
import {mistakesGet,mistakeResolve,pct,practiceGet,resultsClear,resultsGet,resultsPut,focusSubjects,subjectKey,type MistakeItem,type Results as R,type Mark} from "@/lib/v18store";
import {loadPhoto} from "@/lib/v18api";
import {readCard,NAMES} from "@/lib/ocr";
import MathText,{preloadMath} from "./MathText";
import {defaultMedium} from "./Syllabus";
type Row={subject:string,got:string,max:string,unsure?:boolean,read?:string,custom?:boolean};
const DEF=["Gujarati","English","Mathematics","Science","Social Science"];

/** v18 E: last year's final marks -> focus plan -> practice progress -> Mistake Notebook (F05). */
export default function Results({d,L="en",profile,onLearn,onExam,onPracticeMistake,startTab}:{d:D18,L?:string,profile:any,onLearn:(subject:string,ch?:number)=>void,onExam:(subject:string,ch?:number)=>void,onPracticeMistake?:(m:MistakeItem)=>void,startTab?:"plan"|"prog"|"mistakes"}){
 const r=d.res;const cls=Number(profile.grade)||0;const [res,setRes]=useState<R|null>(null);const [mistakes,setMistakes]=useState<MistakeItem[]>([]);
 const [stage,setStage]=useState<"start"|"type"|"scan"|"check"|"plan">("start");const [tab,setTab]=useState<"plan"|"prog"|"mistakes">(startTab||"plan");
 const [rows,setRows]=useState<Row[]>(DEF.map(s=>({subject:s,got:"",max:"100"})));const [exam,setExam]=useState<R["exam"]>("annual");const [err,setErr]=useState("");const [ocr,setOcr]=useState<{p:number,msg:string}|null>(null);const [photo,setPhoto]=useState("");
 const cam=useRef<HTMLInputElement>(null),gal=useRef<HTMLInputElement>(null);

 useEffect(()=>{preloadMath()},[]);
 useEffect(()=>{const x=resultsGet(profile);setRes(x);setMistakes(mistakesGet(profile));if(x)setStage("plan");else if(startTab==="mistakes")setStage("plan")},[profile,startTab]);
 const sname=(s:string)=>(r.subjects as Record<string,string>)[s]||s;
 function fromRes(x:R){setRows(x.marks.map(m=>({subject:m.subject,got:String(m.got),max:String(m.max),custom:!DEF.includes(m.subject)&&!Object.values(NAMES).includes(m.subject)})));setExam(x.exam)}
 const parsed=rows.map(x=>({...x,g:x.got.trim()===""?NaN:Number(x.got.replace(",",".")),m:Number(x.max)}));
 const bad=parsed.some(x=>x.got.trim()!==""&&(!Number.isFinite(x.g)||x.g<0||!(x.m>0)||x.g>x.m));
 const filled=parsed.filter(x=>x.subject.trim()&&Number.isFinite(x.g)&&x.m>0);
 const tot=filled.reduce((a,x)=>a+x.g,0),totMax=filled.reduce((a,x)=>a+x.m,0);
 function saveMarks(){setErr("");if(bad){setErr(r.badMark);return}if(!filled.length){setErr(r.needOne);return}const x:R={owner:profile.name,grade:String(Math.max(1,cls-1)),exam,marks:filled.map(f=>({subject:f.subject.trim().slice(0,40),got:f.g,max:f.m})),at:Date.now()};resultsPut(profile,x);setRes(x);setPhoto("");setStage("plan");setTab("plan");scrollTo(0,0)}
 async function scan(f?:File){if(!f)return;setErr("");setStage("scan");setOcr({p:0,msg:r.loadingOcr});try{const c=await loadPhoto(f);setPhoto(c.toDataURL("image/jpeg",.7));const got=await readCard(c,p=>setOcr({p,msg:r.checking}));
  if(!got.length){setErr(r.noneFound);setStage("start");setOcr(null);return}
  setRows(got.map(g=>({subject:g.subject,got:g.got==null?"":String(g.got),max:String(g.max),unsure:g.unsure,read:g.got==null?"?":String(g.got)})));setStage("check")}
  catch{setErr(r.noneFound);setStage("start")}finally{setOcr(null)}}
 const files=<><input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={e=>{scan(e.target.files?.[0]);e.target.value=""}}/><input ref={gal} type="file" accept="image/*" hidden onChange={e=>{scan(e.target.files?.[0]);e.target.value=""}}/></>;
 const title=cls>1?r.sub(cls):r.subFirst;
 const table=(check:boolean)=><table className={`marks ${check?"chk":""}`}><thead><tr><th>{r.subject}</th><th className="num">{r.marks}</th><th className="num">{r.outOf}</th><th className="num">{r.pct}</th><th/></tr></thead><tbody>
  {rows.map((x,i)=>{const p=parsed[i];const over=Number.isFinite(p.g)&&p.m>0&&p.g>p.m;return <tr key={i} className={over?"err":""}><td className="sub">{x.custom?<input className="in name" value={x.subject} onChange={e=>setRows(rs=>rs.map((y,j)=>j===i?{...y,subject:e.target.value}:y))} placeholder={r.subject} aria-label={r.subject}/>:sname(x.subject)}{check&&x.unsure&&<div className="chk-note"><BadgeAlert size={12}/> {r.unsure(x.read||"?")}</div>}{over&&<div className="chk-note">{r.badMark}</div>}</td>
   <td className="num"><input className="in" inputMode="decimal" value={x.got} onChange={e=>setRows(rs=>rs.map((y,j)=>j===i?{...y,got:e.target.value.replace(/[^\d.,]/g,"").slice(0,5),unsure:false}:y))} aria-label={`${sname(x.subject)} ${r.marks}`}/></td>
   <td className="num"><input className="in" inputMode="numeric" value={x.max} onChange={e=>setRows(rs=>rs.map((y,j)=>j===i?{...y,max:e.target.value.replace(/\D/g,"").slice(0,3)}:y))} aria-label={`${sname(x.subject)} ${r.outOf}`}/></td>
   <td className="num pct">{Number.isFinite(p.g)&&p.m>0?Math.round(p.g/p.m*100)+"%":"—"}</td>
   <td><button className="rm" onClick={()=>setRows(rs=>rs.filter((_,j)=>j!==i))} aria-label={d.cancel}><X size={14}/></button></td></tr>})}
  <tr className="add"><td colSpan={5}><button onClick={()=>setRows(rs=>[...rs,{subject:"",got:"",max:"100",custom:true}])}><Plus size={14}/> {r.addSub.replace(/^\+\s*/,"")}</button></td></tr></tbody></table>;
 const totEl=<div className="tot"><span>{r.total(filled.length)}</span><b>{tot} / {totMax}{totMax?` · ${Math.round(tot/totMax*100)}%`:""}</b></div>;

 if(stage==="start"||stage==="scan")return <div className="v18 res-page"><div className="ph-head"><div><h1>{r.title}</h1><p>{title}</p></div></div>
  {mistakes.length>0&&<div className="res-tabs"><button className="chip" onClick={()=>{setTab("mistakes");setStage("plan")}}><BookMarked size={14}/> {r.tabMistakes} ({mistakes.length})</button></div>}
  <div className="why"><Info size={18}/><div>{r.why}</div></div>
  {stage==="scan"&&ocr?<div className="box"><p className="hw-wait"><LoaderCircle className="spin" size={18}/> {ocr.msg} {ocr.p>0?Math.round(ocr.p*100)+"%":""}</p><div className="bar"><i style={{width:Math.round(ocr.p*100)+"%"}}/></div><div className="privacy"><Lock size={13}/> {r.photoNote}</div></div>
  :<><div className="choice"><button className="choice-card" onClick={()=>{setRows(DEF.map(s=>({subject:s,got:"",max:"100"})));setErr("");setStage("type")}}><span className="ci"><Keyboard size={22}/></span><h2>{r.type}</h2><p>{r.typeS}</p><span className="btn pri">{r.typeB}</span></button>
   <button className="choice-card" onClick={()=>cam.current?.click()}><span className="ci"><Camera size={22}/></span><h2>{r.scan}</h2><p>{r.scanS}</p><span className="btn">{r.scanB}</span></button></div>
   <button className="btn sm" style={{marginTop:10}} onClick={()=>gal.current?.click()}><ImagePlus size={14}/> {d.hw.gallery}</button>
   {err&&<div className="hw-err" role="alert"><strong>{err}</strong></div>}
   <div className="privacy"><Lock size={13}/> {r.privacy}</div><p className="note">{r.forWho(profile.name||"—",String(Math.max(1,cls-1)))}</p><p className="note">{r.skip}</p></>}{files}</div>;

 if(stage==="type"||stage==="check")return <div className="v18 res-page e2-page"><div className="ph-head"><div><h1>{stage==="check"?r.checkTitle:cls>1?r.typeTitle(cls-1):r.typeTitle0}</h1><p>{stage==="check"?r.checkSub:r.typeS}</p></div></div>
  <div className={stage==="check"?"two chk-wrap":""}>{stage==="check"&&photo&&<div className="box rc-shot"><img src={photo} alt=""/><div className="photo-bar"><button onClick={()=>cam.current?.click()}><RotateCcw size={14}/> {d.hw.retake}</button><button onClick={()=>gal.current?.click()}><ImagePlus size={14}/> {d.hw.gallery}</button></div></div>}
  <div className="stack"><div className="box"><div className="lbl">{r.exam}</div><div className="chips meta-chips">{(["annual","term1","term2"] as const).map(x=><button key={x} className={`chip ${exam===x?"on":""}`} aria-pressed={exam===x} onClick={()=>setExam(x)}>{r[x]}</button>)}</div>
   {table(stage==="check")}{totEl}</div>
   {err&&<div className="hw-err" role="alert"><strong>{err}</strong></div>}
   <div className="form-actions"><button className="btn" onClick={()=>{setErr("");setStage(res?"plan":"start")}}>{d.back}</button><button className="btn pri" disabled={bad||!filled.length} onClick={saveMarks}><WandSparkles size={16}/>{stage==="check"?r.confirm:r.saveMake}</button></div>
   <div className="privacy"><Lock size={13}/> {stage==="check"?r.photoNote:r.privacy}</div></div></div>{files}</div>;

 return <div className="v18 res-page"><div className="ph-head"><div><h1>{tab==="mistakes"?r.tabMistakes:tab==="plan"?r.planTitle:r.progTitle}</h1><p>{tab==="mistakes"?r.mistakesEmpty:tab==="plan"?r.planSub:r.progSub}</p></div></div>
  <div className="res-tabs">
   {res&&<button className={`chip ${tab==="plan"?"on":""}`} onClick={()=>setTab("plan")}><Target size={14}/> {r.tabPlan}</button>}
   {res&&<button className={`chip ${tab==="prog"?"on":""}`} onClick={()=>setTab("prog")}><ChartLine size={14}/> {r.tabProg}</button>}
   <button className={`chip ${tab==="mistakes"?"on":""}`} onClick={()=>setTab("mistakes")}><BookMarked size={14}/> {r.tabMistakes} ({mistakes.length})</button>
   <span className="sp"/>
   {res?<><button className="btn sm" onClick={()=>{fromRes(res);setStage("type")}}>{r.editMarks}</button><button className="btn sm" onClick={()=>{if(!confirm(r.confirmClear))return;resultsClear(profile);setRes(null);setStage("start")}}><Trash2 size={14}/> {r.clear}</button></>
    :<button className="btn sm pri" onClick={()=>setStage("start")}>{r.title}</button>}
  </div>
  {tab==="mistakes"?<Mistakes d={d} L={L} mistakes={mistakes} onPractice={onPracticeMistake} onResolve={id=>setMistakes(mistakeResolve(profile,id))}/>
   :res&&tab==="plan"?<Plan d={d} res={res} profile={profile} onLearn={onLearn} onExam={onExam} sname={sname}/>
   :res?<Progress d={d} res={res} profile={profile} sname={sname}/>:null}</div>}

function Mistakes({d,L,mistakes,onPractice,onResolve}:{d:D18,L:string,mistakes:MistakeItem[],onPractice?:(m:MistakeItem)=>void,onResolve:(id:string)=>void}){
 const r=d.res;
 if(!mistakes.length)return <p className="note big">{r.mistakesEmpty}</p>;
 return <div>{mistakes.map(m=><div key={m.id} className="mistake-card">
  <div className="mistake-meta"><span className={`mistake-tag ${m.kind}`}>{m.kind==="skip"?d.ex.skipped:d.ex.wrongAns}</span><span>{m.subject}{m.ch?` · ${d.syl.chapterN(m.ch)}`:""}</span></div>
  <div style={{fontSize:15,fontWeight:600}}><MathText text={m.q} lang={L}/></div>
  {m.yourAns&&m.yourAns!=="—"&&<div style={{fontSize:13,color:"var(--bad-fg)"}}><b>{r.yourWrong}:</b> <MathText text={m.yourAns} inline lang={L}/></div>}
  <div style={{fontSize:13,color:"var(--ok-fg)"}}><b>{d.ex.corrAns}:</b> <MathText text={m.correctAns} inline lang={L}/></div>
  {m.why&&<p className="note" style={{margin:0}}><MathText text={m.why} inline lang={L}/></p>}
  <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:4}}>
   {onPractice&&<button type="button" className="btn pri sm" onClick={()=>onPractice(m)}><Sparkles size={13}/> {r.practiceSimilar}</button>}
   <button type="button" className="btn sm" onClick={()=>onResolve(m.id)}><Check size={13}/> {r.markMastered}</button>
  </div>
 </div>)}</div>;
}

function Plan({d,res,profile,onLearn,onExam,sname}:{d:D18,res:R,profile:any,onLearn:(s:string,ch?:number)=>void,onExam:(s:string,ch?:number)=>void,sname:(s:string)=>string}){
 const r=d.res;const focus=focusSubjects(res);const fset=new Set(focus.map(m=>m.subject));const rest=res.marks.filter(m=>!fset.has(m.subject)).sort((a,b)=>pct(a)-pct(b));
 const med=defaultMedium(profile.language)==="hi"?"gu":defaultMedium(profile.language);const cls=String(profile.grade);
 const chaptersFor=(m:Mark)=>{const k=subjectKey(m.subject);const b=bookFor(["GSEB","CBSE"].includes(profile.board)?profile.board:"GSEB",cls,med,k)||bookFor("GSEB",cls,"gu",k);return b?{k,b,cs:b.chapters.filter(c=>c.core)}:null};
 const first=focus[0];const fc=first&&chaptersFor(first);
 const row=(m:Mark,kind:"focus"|"ok"|"mid")=>{const c=kind==="focus"?chaptersFor(m):null;return <div key={m.subject} className={`subj-row ${kind}`}><div className="sc">{pct(m)}<em>%</em></div><div style={{flex:1,minWidth:0}}><strong>{sname(m.subject)}{kind==="focus"&&<span className="tagf"> · {r.focusTag}</span>}</strong><p>{kind==="focus"?r.lowWhy(sname(m.subject),pct(m)):pct(m)>=75?r.goodWhy:r.midWhy}</p>
  {c&&c.cs.length>0&&<><small className="lbl2">{r.chaptersH}</small><div className="ch-tags">{c.cs.slice(0,4).map(x=><button key={x.n} onClick={()=>onLearn(c.k,x.n)}>{x.n}. {x.title[med]||x.title.en}</button>)}</div></>}
  {kind==="focus"&&!c&&<small className="note">{r.noChapters}</small>}</div></div>};
 return <div className="focus-grid"><div>
   {focus.length>0&&<><div className="lbl">{r.focusH}</div>{focus.map(m=>row(m,"focus"))}</>}
   <div className="lbl" style={{marginTop:14}}>{r.okH}</div>{rest.map(m=>row(m,pct(m)>=75?"ok":"mid"))}
  </div><div>
   <div className="lbl">{r.helpH}</div><div className="help3"><div className="h"><Sparkles size={16}/><div><b>{r.help1}</b><span>{r.help1s}</span></div></div><div className="h"><Timer size={16}/><div><b>{r.help2}</b><span>{r.help2s}</span></div></div><div className="h"><ChartLine size={16}/><div><b>{r.help3}</b><span>{r.help3s}</span></div></div></div>
   {first&&<div className="encourage">{r.encourage(pct(first),sname(first.subject))}</div>}
   <div className="form-actions" style={{flexWrap:"wrap"}}>{first&&fc&&<><button className="btn pri" onClick={()=>onLearn(fc.k,fc.cs[0]?.n)}><BookOpen size={15}/>{r.startWith(sname(first.subject))}</button>{["science","maths"].includes(fc.k)&&<button className="btn" onClick={()=>onExam(fc.k,fc.cs[0]?.n)}><Timer size={15}/>{r.examFocus}</button>}</>}</div>
  </div></div>}
function Progress({d,res,profile,sname}:{d:D18,res:R,profile:any,sname:(s:string)=>string}){
 const r=d.res;const pr=useMemo(()=>practiceGet(profile),[profile]);
 const rows=res.marks.map(m=>{const k=subjectKey(m.subject);const ps=pr.filter(p=>p.subject===k&&p.max>0);const g=ps.reduce((a,p)=>a+p.got,0),mx=ps.reduce((a,p)=>a+p.max,0);return {m,n:ps.length,now:mx?Math.round(g/mx*100):null}});
 const all=pr.filter(p=>p.max>0);const avg=all.length?Math.round(all.reduce((a,p)=>a+p.got,0)/all.reduce((a,p)=>a+p.max,0)*100):null;
 return <div className="focus-grid"><div className="compare">{rows.map(({m,n,now})=>{const dl=now==null?null:now-pct(m);return <div key={m.subject} className="cmp"><div className="hd"><strong>{sname(m.subject)}</strong><span className={`delta ${dl==null||dl<=0?"flat":""}`}>{dl==null?r.noPractice:r.points(dl)}</span></div>
   <div className="bars"><div className="ln last"><span>{r.lastYear}</span><i><em style={{width:pct(m)+"%"}}/></i><span className="n">{pct(m)}%</span></div><div className="ln now"><span>{r.practice}</span><i><em style={{width:(now||0)+"%"}}/></i><span className="n">{now==null?"—":now+"%"}</span></div></div>{n>0&&<small className="note">{r.tests(n)}</small>}</div>})}</div>
  <div className="prog-side"><div className="stat"><div className="k">{r.avg}</div><div className="v">{avg==null?"—":avg+"%"}</div><p>{avg==null?r.noPracticeS:r.tests(all.length)}</p></div><div className="stat"><p>{r.progressNote}</p></div></div></div>}
