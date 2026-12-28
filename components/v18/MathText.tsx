"use client";
import {useEffect,useState} from "react";
let Mod:any=null;let P:Promise<any>|null=null;
const load=()=>P||(P=import("@/components/Md").then(m=>(Mod=m.default)).catch(()=>{P=null}));
/** Markdown + KaTeX for feature screens (lazy, same renderer as the chat). */
export default function MathText({text,inline}:{text:string,inline?:boolean}){const[,set]=useState(0);useEffect(()=>{if(!Mod)load()?.then(()=>set(1))},[]);
 if(Mod){const C=Mod;return <div className={inline?"mt-inline":"mt-block"}><C text={text}/></div>}return <span style={{whiteSpace:"pre-wrap"}}>{text.replace(/\$/g,"")}</span>}
