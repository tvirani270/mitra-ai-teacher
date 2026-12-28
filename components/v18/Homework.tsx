"use client";
import {useEffect,useRef,useState} from "react";
import {Camera,ImagePlus,Keyboard,RotateCcw,Wand2,Lock,Crop,X,Pencil,LoaderCircle} from "lucide-react";
import type {D18} from "@/lib/i18n18";
import {call,errText,loadPhoto,toJpeg} from "@/lib/v18api";
import MathText from "./MathText";
export type SolveReq={question:string,subject:string,mode:"full"|"hints"|"check",answer?:string,speak:boolean};
type Box={x:number,y:number,w:number,h:number};
/** v18 A: photo -> crop ONE question -> read-back the student can edit -> choose the kind of help. Solving itself is shown in the chat and on the board. */
export default function Homework({d,lang,profile,online,onSolve,onClose}:{d:D18,lang:string,profile:any,online:boolean,onSolve:(r:SolveReq)=>void,onClose:()=>void}){
 const h=d.hw;const [stage,setStage]=useState<"pick"|"crop"|"reading"|"confirm">("pick");const [photo,setPhoto]=useState<HTMLCanvasElement|null>(null);const [purl,setPurl]=useState("");
 const [box,setBox]=useState<Box>({x:.08,y:.3,w:.84,h:.28});const [q,setQ]=useState("");const [subject,setSubject]=useState("other");const [fromPhoto,setFromPhoto]=useState(false);const [editing,setEditing]=useState(false);
 const [mode,setMode]=useState<"full"|"hints"|"check">("full");const [ans,setAns]=useState("");const [speak,setSpeak]=useState(true);const [err,setErr]=useState("");const [tip,setTip]=useState("");
 const cam=useRef<HTMLInputElement>(null),gal=useRef<HTMLInputElement>(null),wrap=useRef<HTMLDivElement>(null);
 useEffect(()=>()=>{if(purl)URL.revokeObjectURL(purl)},[purl]);
 async function pick(f?:File){setErr("");setTip("");if(!f)return;if(f.size>25*1024*1024){setErr(h.bigImg);return}try{const c=await loadPhoto(f);setPhoto(c);setPurl(c.toDataURL("image/jpeg",.8));setBox({x:.08,y:.3,w:.84,h:.28});setStage("crop")}catch{setErr(h.unreadable);setTip(h.unreadableTip)}}
 async function read(){if(!photo)return;setErr("");setTip("");const W=photo.width,H=photo.height;const c={x:Math.round(box.x*W),y:Math.round(box.y*H),w:Math.round(box.w*W),h:Math.round(box.h*H)};if(c.w<20||c.h<12)return;
  setStage("reading");try{const img=await toJpeg(photo,c,1600);const r=await call("/api/solve",{body:{stage:"read",image:{data:img.data,mimeType:img.mimeType},lang,profile},ms:40000});
   if(!r.legible){setErr(h.unreadable+(r.reason?" "+r.reason:""));setTip(h.unreadableTip);setStage("crop");return}
   setQ(r.question);setSubject(r.subject||"other");setFromPhoto(true);setEditing(false);setStage("confirm")}
  catch(e){setErr(errText(e,d));setStage("crop")}}
 function typeInstead(){setQ("");setFromPhoto(false);setEditing(true);setErr("");setTip("");setStage("confirm")}
 function solve(){if(!q.trim()){setErr(h.emptyQ);return}if(mode==="check"&&!ans.trim()){setErr(h.yourAnsPh);return}onSolve({question:q.trim(),subject,mode,answer:mode==="check"?ans.trim():undefined,speak})}
 /* crop box: drag inside to move, drag a corner to resize, drag elsewhere to draw a new box */
 function down(e:React.PointerEvent){const el=wrap.current;if(!el)return;const r=el.getBoundingClientRect();const px=(e.clientX-r.left)/r.width,py=(e.clientY-r.top)/r.height;const t=e.target as HTMLElement;const corner=t.dataset.c;const start={...box};
  const inside=px>box.x&&px<box.x+box.w&&py>box.y&&py<box.y+box.h;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);e.preventDefault();
  const mv=(ev:PointerEvent)=>{const x=Math.max(0,Math.min(1,(ev.clientX-r.left)/r.width)),y=Math.max(0,Math.min(1,(ev.clientY-r.top)/r.height));
   if(corner){let x0=start.x,y0=start.y,x1=start.x+start.w,y1=start.y+start.h;if(corner.includes("l"))x0=Math.min(x,x1-.05);if(corner.includes("r"))x1=Math.max(x,x0+.05);if(corner.includes("t"))y0=Math.min(y,y1-.03);if(corner.includes("b"))y1=Math.max(y,y0+.03);setBox({x:x0,y:y0,w:x1-x0,h:y1-y0})}
   else if(inside){const nx=Math.max(0,Math.min(1-start.w,start.x+x-px)),ny=Math.max(0,Math.min(1-start.h,start.y+y-py));setBox({...start,x:nx,y:ny})}
   else setBox({x:Math.min(px,x),y:Math.min(py,y),w:Math.max(.05,Math.abs(x-px)),h:Math.max(.03,Math.abs(y-py))})};
  const up=()=>{removeEventListener("pointermove",mv);removeEventListener("pointerup",up)};addEventListener("pointermove",mv);addEventListener("pointerup",up)}
 const steps=<div className="steps3"><span className={stage==="pick"?"c":"d"}>{h.step1}{stage!=="pick"?" ✓":""}</span><span className={stage==="confirm"?"d":stage==="crop"||stage==="reading"?"c":""}>{h.step2}{stage==="confirm"?" ✓":""}</span><span className={stage==="confirm"?"c":""}>{h.step3}</span></div>;
 const files=<><input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={e=>{pick(e.target.files?.[0]);e.target.value=""}}/><input ref={gal} type="file" accept="image/*" hidden onChange={e=>{pick(e.target.files?.[0]);e.target.value=""}}/></>;
 const errBox=err&&<div className="hw-err" role="alert"><strong>{err}</strong>{tip&&<span>{tip}</span>}</div>;
 return <div className="ov hw-ov" role="dialog" aria-modal="true" aria-label={h.title}><div className={`hw ${stage==="pick"?"hw-pick":""}`}>
  <button className="hw-x" onClick={onClose} aria-label={d.close}><X size={16}/></button>
  {stage==="pick"?<div className="hw-side hw-start">{steps}<h2>{h.title}</h2><p>{h.sub}</p>
   <div className="hw-big"><button className="btn pri" disabled={!online} onClick={()=>cam.current?.click()}><Camera size={18}/>{h.camera}</button><button className="btn" disabled={!online} onClick={()=>gal.current?.click()}><ImagePlus size={18}/>{h.gallery}</button><button className="btn" disabled={!online} onClick={typeInstead}><Keyboard size={18}/>{h.typeQ}</button></div>
   {!online&&<p className="hw-err"><strong>{d.needNet}</strong></p>}{errBox}<div className="privacy"><Lock size={13}/> {h.privacy}</div>{files}</div>
  :<>{stage!=="confirm"||fromPhoto?<div className="hw-photo"><div className="hw-img" ref={wrap} onPointerDown={stage==="crop"?down:undefined} style={{touchAction:"none"}}>
    {purl&&<img src={purl} alt="" draggable={false}/>}
    <div className="cropbox" style={{left:box.x*100+"%",top:box.y*100+"%",width:box.w*100+"%",height:box.h*100+"%"}}>{stage==="crop"&&<><i data-c="tl"/><i data-c="tr"/><i data-c="bl"/><i data-c="br"/></>}</div></div>
    <span className="qsel"><Crop size={13}/> {stage==="crop"?h.cropTitle:stage==="reading"?h.reading:h.readFrom}</span>
    <div className="photo-bar"><button onClick={()=>cam.current?.click()}><RotateCcw size={14}/> {h.retake}</button><button onClick={()=>gal.current?.click()}><ImagePlus size={14}/> {h.gallery}</button></div></div>:null}
   <div className="hw-side">{steps}
    {stage==="crop"&&<><h2>{h.cropTitle}</h2><p>{h.cropHint}</p>{errBox}<button className="btn pri" onClick={read}><Wand2 size={16}/>{h.readIt}</button><button className="btn" onClick={typeInstead}><Keyboard size={16}/>{h.typeQ}</button></>}
    {stage==="reading"&&<><h2>{h.reading}</h2><p className="hw-wait"><LoaderCircle className="spin" size={18}/> {h.reading}</p></>}
    {stage==="confirm"&&<><h2>{fromPhoto?h.rightQ:h.typed}</h2>{fromPhoto&&<p>{h.rightQSub}</p>}
     <div className="read"><small><span>{fromPhoto?h.readFrom:h.typed}</span>{!editing&&<button type="button" onClick={()=>setEditing(true)}><Pencil size={12}/> {d.edit}</button>}</small>
      {editing?<textarea autoFocus value={q} onChange={e=>setQ(e.target.value)} rows={4} placeholder={h.typed} aria-label={h.typed}/>:<MathText text={q}/>}</div>
     <div className="lbl">{h.how}</div>
     {(["full","hints","check"] as const).map(m=><button type="button" key={m} className={`opt ${mode===m?"on":""}`} onClick={()=>setMode(m)} aria-pressed={mode===m}><span className="rd"/><div>{h[m]}<small>{h[(m+"S") as "fullS"]}</small></div></button>)}
     {mode==="check"&&<input className="hw-ans" value={ans} onChange={e=>setAns(e.target.value)} placeholder={h.yourAnsPh} aria-label={h.yourAns}/>}
     <button type="button" className={`tog ${speak?"on":""}`} onClick={()=>setSpeak(s=>!s)} aria-pressed={speak}><span>{h.aloud}</span><span className="sw"/></button>
     {errBox}<button className="btn pri" disabled={!online} onClick={solve}><Wand2 size={16}/>{h.solve}</button>
     <div className="privacy"><Lock size={13}/> {h.privacy}</div></>}
    {files}</div></>}
 </div></div>}
