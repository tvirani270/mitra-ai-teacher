"use client";
import {useEffect,useRef,useState} from "react";
import {ArrowDown,ArrowLeft,ArrowRight,ArrowUp,Camera,ImagePlus,Keyboard,RotateCcw,Wand2,Lock,Crop,X,Pencil,LoaderCircle,Minimize2,Maximize2} from "lucide-react";
import type {D18} from "@/lib/i18n18";
import {call,errText,loadPhoto,toJpeg} from "@/lib/v18api";
import MathText from "./MathText";
export type SolveReq={question:string,subject:string,mode:"full"|"hints"|"check",answer?:string,speak:boolean};
type Box={x:number,y:number,w:number,h:number};

/** Proposes an initial crop box around the first visible problem on horizontal/multi-problem worksheets (#16). */
function suggestCropBox(canvas:HTMLCanvasElement):Box{
 try{
  const maxD=220;const sc=Math.min(1,maxD/Math.max(canvas.width,canvas.height));
  const w=Math.max(24,Math.round(canvas.width*sc)),h=Math.max(24,Math.round(canvas.height*sc));
  const tmp=document.createElement("canvas");tmp.width=w;tmp.height=h;
  const ctx=tmp.getContext("2d");if(!ctx)return {x:.06,y:.26,w:.88,h:.34};
  ctx.drawImage(canvas,0,0,w,h);
  const data=ctx.getImageData(0,0,w,h).data;
  const colInk=new Uint16Array(w),rowInk=new Uint16Array(h);
  for(let y=0;y<h;y++){for(let x=0;x<w;x++){const i=(y*w+x)*4;const lum=(data[i]+data[i+1]+data[i+2])/3;if(lum<175){colInk[x]++;rowInk[y]++}}}
  // Check if landscape image has distinct left vs right problems separated by blank gutter near center
  let xStart=0,xEnd=w-1;
  while(xStart<w-1&&colInk[xStart]<2)xStart++;
  while(xEnd>xStart&&colInk[xEnd]<2)xEnd--;
  const span=xEnd-xStart;
  if(canvas.width>canvas.height*1.1&&span>w*0.5){
   const mid0=Math.round(w*0.42),mid1=Math.round(w*0.58);
   let gapX=-1;
   for(let x=mid0;x<=mid1;x++){if(colInk[x]<=1){gapX=x;break}}
   if(gapX>0)xEnd=gapX;
  }
  const rInk=new Uint16Array(h);
  for(let y=0;y<h;y++){for(let x=xStart;x<=xEnd;x++){const i=(y*w+x)*4;const lum=(data[i]+data[i+1]+data[i+2])/3;if(lum<175)rInk[y]++}}
  let yStart=0,yEnd=h-1;
  while(yStart<h-1&&rInk[yStart]<2)yStart++;
  // Locate bottom of first text band after skipping heading margin (~top 25% if there's a big gap)
  let inBand=false,gapRows=0;
  for(let y=yStart;y<h;y++){
   if(rInk[y]>=2){inBand=true;gapRows=0;yEnd=y}
   else if(inBand){gapRows++;if(gapRows>=Math.max(6,Math.round(h*0.09))&&y>yStart+h*0.18)break}
  }
  const padX=0.04,padY=0.05;
  const bx=Math.max(0.02,xStart/w-padX),by=Math.max(0.02,yStart/h-padY);
  const bw=Math.min(0.96-bx,Math.max(0.24,(xEnd-xStart)/w+padX*2));
  const bh=Math.min(0.96-by,Math.max(0.18,(yEnd-yStart)/h+padY*2));
  if(Number.isFinite(bx)&&Number.isFinite(bw)&&bw>0.1&&bh>0.08)return {x:bx,y:by,w:bw,h:bh};
 }catch{}
 return {x:.06,y:.26,w:.88,h:.34};
}

/** v18 A: photo -> crop ONE question -> read-back student can edit -> choose help mode. */
export default function Homework({d,lang,L,profile,online,onSolve,onClose}:{d:D18,lang:string,L?:string,profile:any,online:boolean,onSolve:(r:SolveReq)=>void,onClose:()=>void}){
 const h=d.hw;const [stage,setStage]=useState<"pick"|"crop"|"reading"|"confirm">("pick");const [photo,setPhoto]=useState<HTMLCanvasElement|null>(null);const [purl,setPurl]=useState("");
 const [initBox,setInitBox]=useState<Box>({x:.06,y:.26,w:.88,h:.34});
 const [box,setBox]=useState<Box>({x:.06,y:.26,w:.88,h:.34});const [q,setQ]=useState("");const [subject,setSubject]=useState("other");const [fromPhoto,setFromPhoto]=useState(false);const [editing,setEditing]=useState(false);
 const [mode,setMode]=useState<"full"|"hints"|"check">("full");const [ans,setAns]=useState("");const [speak,setSpeak]=useState(true);const [err,setErr]=useState("");const [tip,setTip]=useState("");
 const cam=useRef<HTMLInputElement>(null),gal=useRef<HTMLInputElement>(null),wrap=useRef<HTMLDivElement>(null),dlg=useRef<HTMLDivElement>(null),ansRef=useRef<HTMLInputElement>(null),closeBtn=useRef<HTMLButtonElement>(null);
 useEffect(()=>()=>{if(purl)URL.revokeObjectURL(purl)},[purl]);

 /* Focus trap & Escape handler (#26) */
 useEffect(()=>{
  closeBtn.current?.focus();
  const onKey=(e:KeyboardEvent)=>{
   if(e.key==="Escape"){e.preventDefault();e.stopPropagation();onClose();return}
   if(e.key!=="Tab"||!dlg.current)return;
   const focusables=[...dlg.current.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]):not([type="hidden"]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(el=>el.offsetParent!==null||el.getClientRects().length>0);
   if(!focusables.length)return;
   const first=focusables[0],last=focusables[focusables.length-1];
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  };
  addEventListener("keydown",onKey,true);
  return()=>removeEventListener("keydown",onKey,true);
 },[onClose]);

 async function pick(f?:File){setErr("");setTip("");if(!f)return;if(f.size>25*1024*1024){setErr(h.bigImg);return}try{const c=await loadPhoto(f);const b=suggestCropBox(c);setPhoto(c);setPurl(c.toDataURL("image/jpeg",.82));setInitBox(b);setBox(b);setStage("crop")}catch{setErr(h.unreadable);setTip(h.unreadableTip)}}
 async function read(){if(!photo)return;setErr("");setTip("");const W=photo.width,H=photo.height;const c={x:Math.round(box.x*W),y:Math.round(box.y*H),w:Math.round(box.w*W),h:Math.round(box.h*H)};if(c.w<20||c.h<12)return;
  setStage("reading");try{const img=await toJpeg(photo,c,1600);const r=await call("/api/solve",{body:{stage:"read",image:{data:img.data,mimeType:img.mimeType},lang,profile},ms:40000});
   if(!r.legible){setErr(h.unreadable+(r.reason?" "+r.reason:""));setTip(h.unreadableTip);setStage("crop");return}
   setQ(r.question);setSubject(r.subject||"other");setFromPhoto(true);setEditing(false);setStage("confirm")}
  catch(e){setErr(errText(e,d));setStage("crop")}}
 function typeInstead(){setQ("");setFromPhoto(false);setEditing(true);setErr("");setTip("");setStage("confirm")}
 function solve(){
  if(!q.trim()){setErr(h.emptyQ);return}
  if(mode==="check"&&!ans.trim()){setErr(h.emptyAns);ansRef.current?.focus();return}
  onSolve({question:q.trim(),subject,mode,answer:mode==="check"?ans.trim():undefined,speak});
 }

 const nudge=(dx:number,dy:number,dw=0,dh=0)=>setBox(b=>{
  const nw=Math.max(.08,Math.min(.98,b.w+dw));
  const nh=Math.max(.06,Math.min(.98,b.h+dh));
  const nx=Math.max(0,Math.min(1-nw,b.x+dx));
  const ny=Math.max(0,Math.min(1-nh,b.y+dy));
  return {x:nx,y:ny,w:nw,h:nh};
 });
 function cropKeyDown(e:React.KeyboardEvent){
  const s=e.shiftKey;
  if(e.key==="ArrowLeft"){e.preventDefault();s?nudge(0,0,-.04,0):nudge(-.03,0)}
  else if(e.key==="ArrowRight"){e.preventDefault();s?nudge(0,0,.04,0):nudge(.03,0)}
  else if(e.key==="ArrowUp"){e.preventDefault();s?nudge(0,0,0,-.03):nudge(0,-.03)}
  else if(e.key==="ArrowDown"){e.preventDefault();s?nudge(0,0,0,.03):nudge(0,.03)}
  else if(e.key==="r"||e.key==="R"){e.preventDefault();setBox(initBox)}
 }

 /* crop box: drag inside to move, drag a corner to resize, drag elsewhere to draw a new box */
 function down(e:React.PointerEvent){const el=wrap.current;if(!el)return;const r=el.getBoundingClientRect();const px=(e.clientX-r.left)/r.width,py=(e.clientY-r.top)/r.height;const t=e.target as HTMLElement;const corner=t.dataset.c;const start={...box};
  const inside=px>box.x&&px<box.x+box.w&&py>box.y&&py<box.y+box.h;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);e.preventDefault();
  const mv=(ev:PointerEvent)=>{const x=Math.max(0,Math.min(1,(ev.clientX-r.left)/r.width)),y=Math.max(0,Math.min(1,(ev.clientY-r.top)/r.height));
   if(corner){let x0=start.x,y0=start.y,x1=start.x+start.w,y1=start.y+start.h;if(corner.includes("l"))x0=Math.min(x,x1-.05);if(corner.includes("r"))x1=Math.max(x,x0+.05);if(corner.includes("t"))y0=Math.min(y,y1-.03);if(corner.includes("b"))y1=Math.max(y,y0+.03);setBox({x:x0,y:y0,w:x1-x0,h:y1-y0})}
   else if(inside){const nx=Math.max(0,Math.min(1-start.w,start.x+x-px)),ny=Math.max(0,Math.min(1-start.h,start.y+y-py));setBox({...start,x:nx,y:ny})}
   else setBox({x:Math.min(px,x),y:Math.min(py,y),w:Math.max(.05,Math.abs(x-px)),h:Math.max(.03,Math.abs(y-py))})};
  const up=()=>{removeEventListener("pointermove",mv);removeEventListener("pointerup",up)};addEventListener("pointermove",mv);addEventListener("pointerup",up)}

 const typedConfirm=stage==="confirm"&&!fromPhoto;
 const steps=typedConfirm
  ?<div className="steps3"><span className="c">{h.stepT1}</span><span>{h.stepT2}</span></div>
  :<div className="steps3"><span className={stage==="pick"?"c":"d"}>{h.step1}{stage!=="pick"?" ✓":""}</span><span className={stage==="confirm"?"d":stage==="crop"||stage==="reading"?"c":""}>{h.step2}{stage==="confirm"?" ✓":""}</span><span className={stage==="confirm"?"c":""}>{h.step3}</span></div>;
 const files=<><input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={e=>{pick(e.target.files?.[0]);e.target.value=""}}/><input ref={gal} type="file" accept="image/*" hidden onChange={e=>{pick(e.target.files?.[0]);e.target.value=""}}/></>;
 const errBox=err&&<div className="hw-err" role="alert"><strong>{err}</strong>{tip&&<span>{tip}</span>}</div>;
 const modeModes:(readonly ["full","hints","check"])=["full","hints","check"];
 const solveBtnLabel=mode==="hints"?h.startHints:mode==="check"?h.checkBtn:h.solve;

 return <div className="ov hw-ov" role="dialog" aria-modal="true" aria-label={h.title} ref={dlg}><div className={`hw ${stage==="pick"||typedConfirm?"hw-pick":""}`}>
  <button ref={closeBtn} className="hw-x" onClick={onClose} aria-label={d.close}><X size={16}/></button>
  {stage==="pick"?<div className="hw-side hw-start">{steps}<h2>{h.title}</h2><p>{h.sub}</p>
   <div className="hw-big"><button className="btn pri" disabled={!online} onClick={()=>cam.current?.click()}><Camera size={18}/>{h.camera}</button><button className="btn" disabled={!online} onClick={()=>gal.current?.click()}><ImagePlus size={18}/>{h.gallery}</button><button className="btn" disabled={!online} onClick={typeInstead}><Keyboard size={18}/>{h.typeQ}</button></div>
   {!online&&<p className="hw-err"><strong>{d.needNet}</strong></p>}{errBox}<div className="privacy"><Lock size={13}/> {h.privacy}</div>{files}</div>
  :<>{stage!=="confirm"||fromPhoto?<div className="hw-photo"><div className="hw-img" ref={wrap} onPointerDown={stage==="crop"?down:undefined} style={{touchAction:"none"}}>
    {purl&&<img src={purl} alt="" draggable={false}/>}
    <div className="cropbox" tabIndex={stage==="crop"?0:-1} role="region" aria-label={`${h.cropTitle}. ${h.cropKbd}`} onKeyDown={stage==="crop"?cropKeyDown:undefined} style={{left:box.x*100+"%",top:box.y*100+"%",width:box.w*100+"%",height:box.h*100+"%"}}>{stage==="crop"&&<><i data-c="tl"/><i data-c="tr"/><i data-c="bl"/><i data-c="br"/></>}</div></div>
    <span className="qsel"><Crop size={13}/> {stage==="crop"?h.readIt:stage==="reading"?h.reading:h.readFrom}</span>
    {stage==="crop"&&<div className="crop-kbd" role="group" aria-label={h.cropKbd}>
     <button type="button" onClick={()=>nudge(-.04,0)} aria-label={`${h.cropMove} left`}><ArrowLeft size={13}/></button>
     <button type="button" onClick={()=>nudge(0,-.04)} aria-label={`${h.cropMove} up`}><ArrowUp size={13}/></button>
     <button type="button" onClick={()=>nudge(0,.04)} aria-label={`${h.cropMove} down`}><ArrowDown size={13}/></button>
     <button type="button" onClick={()=>nudge(.04,0)} aria-label={`${h.cropMove} right`}><ArrowRight size={13}/></button>
     <button type="button" onClick={()=>nudge(0,0,-.06,-.05)} aria-label={`${h.cropResize} smaller`}><Minimize2 size={13}/></button>
     <button type="button" onClick={()=>nudge(0,0,.06,.05)} aria-label={`${h.cropResize} larger`}><Maximize2 size={13}/></button>
     <button type="button" onClick={()=>setBox(initBox)}>{h.cropReset}</button>
    </div>}
    <div className="photo-bar"><button onClick={()=>cam.current?.click()}><RotateCcw size={14}/> {h.retake}</button><button onClick={()=>gal.current?.click()}><ImagePlus size={14}/> {h.gallery}</button></div></div>:null}
   <div className="hw-side">{steps}
    {stage==="crop"&&<><h2>{h.cropTitle}</h2><p>{h.cropHint}</p>{errBox}<button className="btn pri" onClick={read}><Wand2 size={16}/>{h.readIt}</button><button className="btn" onClick={typeInstead}><Keyboard size={16}/>{h.typeQ}</button></>}
    {stage==="reading"&&<><h2>{h.reading}</h2><p className="hw-wait"><LoaderCircle className="spin" size={18}/> {h.reading}</p></>}
    {stage==="confirm"&&<><h2>{fromPhoto?h.rightQ:h.typed}</h2>{fromPhoto&&<p>{h.rightQSub}</p>}
     <div className="read"><small><span>{fromPhoto?h.readFrom:h.typed}</span>{!editing&&<button type="button" onClick={()=>setEditing(true)}><Pencil size={12}/> {d.edit}</button>}</small>
      {editing?<textarea autoFocus value={q} onChange={e=>{setQ(e.target.value);if(err)setErr("")}} rows={3} placeholder={h.typed} aria-label={h.typed}/>:<MathText text={q} lang={L}/>}</div>
     <div className="lbl" id="hw-mode-lbl">{h.how}</div>
     <div role="radiogroup" aria-labelledby="hw-mode-lbl" style={{display:"flex",flexDirection:"column",gap:8}} onKeyDown={e=>{
      const idx=modeModes.indexOf(mode);
      if(e.key==="ArrowDown"||e.key==="ArrowRight"){e.preventDefault();setMode(modeModes[(idx+1)%modeModes.length]);setErr("")}
      else if(e.key==="ArrowUp"||e.key==="ArrowLeft"){e.preventDefault();setMode(modeModes[(idx+modeModes.length-1)%modeModes.length]);setErr("")}
     }}>
      {modeModes.map(m=><button type="button" key={m} role="radio" aria-checked={mode===m} className={`opt ${mode===m?"on":""}`} onClick={()=>{setMode(m);if(err)setErr("")}}><span className="rd"/><div>{h[m]}<small>{h[(m+"S") as "fullS"]}</small></div></button>)}
     </div>
     {mode==="check"&&<input ref={ansRef} className="hw-ans" value={ans} onChange={e=>{setAns(e.target.value);if(err)setErr("")}} placeholder={h.yourAnsPh} aria-label={h.yourAns}/>}
     <button type="button" className={`tog ${speak?"on":""}`} onClick={()=>setSpeak(s=>!s)} aria-pressed={speak}><span>{h.aloud}</span><span className="sw"/></button>
     {errBox}<button className="btn pri" disabled={!online} onClick={solve}><Wand2 size={16}/>{solveBtnLabel}</button>
     <div className="privacy"><Lock size={13}/> {fromPhoto?h.privacy:h.typedPrivacy}</div></>}
    {files}</div></>}
 </div></div>}
