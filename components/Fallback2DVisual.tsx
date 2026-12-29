"use client";
import {Box,RotateCcw} from "lucide-react";

/** Rich 2D SVG fallback rendered inside the stage whenever WebGL is unavailable, blocked, or 3D times out (#19). */
export default function Fallback2DVisual({title,query,labels,lang,retryText,noteText,onRetry}:{title:string,query:string,labels:string[],lang:"gu"|"hi"|"en",retryText:string,noteText:string,onRetry:()=>void}){
 const q=(query+" "+title).toLowerCase();
 const isSolar=/solar|planet|orbit|સૂર્ય|સૌર|ગ્રહ|सौर|ग्रह/.test(q);
 const addM=(q.match(/\b(\d{1,2})\s*(?:\+|and|plus|અને|વત્તા|और|जमा)\s*(\d{1,2})\b/)||[]);
 const nA=addM[1]?Math.min(12,Number(addM[1])):0,nB=addM[2]?Math.min(12,Number(addM[2])):0;
 const isCount=(nA>0&&nB>0&&(nA+nB<=20));

 const T=(gu:string,hi:string,en:string)=>lang==="gu"?gu:lang==="hi"?hi:en;

 return <div className="scene-dead" role="region" aria-label={title||"Visual"}>
  {isSolar?<svg viewBox="0 0 380 200" style={{width:"100%",maxWidth:360,height:"auto"}} aria-hidden="true">
    <ellipse cx="190" cy="105" rx="68" ry="26" fill="none" stroke="#60a5fa55" strokeDasharray="4 3"/>
    <ellipse cx="190" cy="105" rx="105" ry="42" fill="none" stroke="#60a5fa55" strokeDasharray="4 3"/>
    <ellipse cx="190" cy="105" rx="145" ry="60" fill="none" stroke="#60a5fa55" strokeDasharray="4 3"/>
    <ellipse cx="190" cy="105" rx="176" ry="78" fill="none" stroke="#60a5fa55" strokeDasharray="4 3"/>
    <circle cx="190" cy="105" r="20" fill="#ffb756"/>
    <text x="190" y="109" textAnchor="middle" fontSize="10" fontWeight="800" fill="#091e39">{T("સૂર્ય","सूर्य","Sun")}</text>
    <circle cx="255" cy="98" r="5" fill="#cbd5e1"/><text x="255" y="88" textAnchor="middle" fontSize="9" fill="#e1edff">{T("બુધ","बुध","Mercury")}</text>
    <circle cx="104" cy="126" r="7" fill="#fbbf24"/><text x="104" y="143" textAnchor="middle" fontSize="9" fill="#e1edff">{T("શુક્ર","शुक्र","Venus")}</text>
    <circle cx="322" cy="84" r="8" fill="#38bdf8"/><text x="322" y="72" textAnchor="middle" fontSize="9" fill="#9fddff">{T("પૃથ્વી","पृथ्वी","Earth")}</text>
    <circle cx="48" cy="70" r="6" fill="#f87171"/><text x="48" y="59" textAnchor="middle" fontSize="9" fill="#fecaca">{T("મંગળ","मंगल","Mars")}</text>
    <text x="190" y="193" textAnchor="middle" fontSize="10" fill="#c0d4ee">{T("ગ્રહો સૂર્યની આસપાસ લંબગોળ રસ્તે ફરે છે","ग्रह सूर्य के चारों ओर दीर्घवृत्ताकार कक्षा में घूमते हैं","Elliptical orbits around the Sun")}</text>
   </svg>
  :isCount?<svg viewBox="0 0 380 155" style={{width:"100%",maxWidth:360,height:"auto"}} aria-hidden="true">
    {Array.from({length:nA},(_,i)=><circle key={"a"+i} cx={28+(i%6)*26} cy={46+Math.floor(i/6)*28} r="10" fill="#ffb756"/>)}
    <text x="190" y="64" textAnchor="middle" fontSize="24" fontWeight="800" fill="#ffffff">+</text>
    {Array.from({length:nB},(_,i)=><circle key={"b"+i} cx={220+(i%6)*26} cy={46+Math.floor(i/6)*28} r="10" fill="#38bdf8"/>)}
    <text x="190" y="128" textAnchor="middle" fontSize="18" fontWeight="800" fill="#86efac">{nA} + {nB} = {nA+nB}</text>
   </svg>
  :labels.length>0?<svg viewBox="0 0 360 150" style={{width:"100%",maxWidth:340,height:"auto"}} aria-hidden="true">
    <rect x="115" y="54" width="130" height="40" rx="12" fill="#143761" stroke="#ffb756" strokeWidth="1.5"/>
    <text x="180" y="78" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#ffffff">{(title||"Topic").slice(0,22)}</text>
    {labels.slice(0,6).map((lb,i)=>{
     const left=i%2===0;const y=24+Math.floor(i/2)*48;const x=left?10:250;
     return <g key={i}><line x1={left?98:250} y1={y+12} x2={left?115:245} y2="74" stroke="#60a5fa88" strokeWidth="1.5"/><rect x={x} y={y} width="96" height="24" rx="8" fill="#0b2649" stroke="#416695"/><text x={x+48} y={y+15} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#e1edff">{String(lb).slice(0,16)}</text></g>;
    })}
   </svg>
  :<Box size={30}/>}
  <b>{String(title||"").slice(0,80)}</b>
  <p>{noteText}</p>
  <button type="button" className="fp-btn wide" onClick={onRetry}><RotateCcw size={13}/> {retryText}</button>
 </div>;
}
