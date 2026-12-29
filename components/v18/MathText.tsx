"use client";
import {useEffect,useState} from "react";
import {normalizeMathMd,mathPlainFallback,mathAriaLabel} from "@/lib/mathFmt";
let Mod:any=null;let P:Promise<any>|null=null;
export const preloadMath=()=>P||(P=import("@/components/Md").then(m=>(Mod=m.default)).catch(()=>{P=null}));
/** Markdown + KaTeX for feature screens (lazy, same renderer as the chat, with clean Unicode fallback and screen-reader label). */
export default function MathText({text,inline,lang="en"}:{text:string,inline?:boolean,lang?:string}){
 const[,set]=useState(0);
 useEffect(()=>{if(!Mod)preloadMath()?.then(()=>set(1))},[]);
 const normalized=normalizeMathMd(text);
 const aria=mathAriaLabel(normalized,lang);
 if(Mod){const C=Mod;return <div className={inline?"mt-inline":"mt-block"} aria-label={aria}><C text={normalized}/></div>}
 return <span style={{whiteSpace:"pre-wrap"}} aria-label={aria}>{mathPlainFallback(normalized)}</span>;
}
