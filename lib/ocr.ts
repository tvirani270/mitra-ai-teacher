/** v18 E: read a report card ON THE DEVICE with tesseract.js (loaded on first use). The photo is never uploaded. */
import {subjectKey} from "@/lib/v18store";
export type ReadRow={subject:string,got:number|null,max:number,unsure:boolean,raw:string};
const TJS="https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
let P:Promise<any>|null=null;
function lib(){return P||(P=new Promise((res,rej)=>{const w=window as any;if(w.Tesseract)return res(w.Tesseract);const s=document.createElement("script");s.src=TJS;s.async=true;s.onload=()=>res(w.Tesseract);s.onerror=()=>{P=null;rej(new Error("ocr-load"))};document.head.appendChild(s)}))}
const DIG:Record<string,string>={"૦":"0","૧":"1","૨":"2","૩":"3","૪":"4","૫":"5","૬":"6","૭":"7","૮":"8","૯":"9","०":"0","१":"1","२":"2","३":"3","४":"4","५":"5","६":"6","७":"7","८":"8","९":"9"};
export const toAscii=(t:string)=>t.replace(/[૦-૯०-९]/g,c=>DIG[c]||c);
export const NAMES:Record<string,string>={gujarati:"Gujarati",hindi:"Hindi",english:"English",maths:"Mathematics",science:"Science",social:"Social Science",sanskrit:"Sanskrit"};
const SUBJ=/math|ગણિત|गणित|science|વિજ્ઞાન|विज्ञान|social|સામાજિક|सामाजिक|english|અંગ્રેજી|अंग्रेज|gujarati|ગુજરાતી|गुजराती|hindi|હિન્દી|हिन्दी|हिंदी|sanskrit|સંસ્કૃત|संस्कृत/i;
/** Turn OCR lines into subject rows. Marks: the largest number not above the paper's maximum; maximum: 100/80/50/… if printed, else 100. */
export function parseLines(lines:{text:string,words:{text:string,confidence:number}[]}[]):ReadRow[]{const out:ReadRow[]=[];const seen=new Set<string>();
 for(const l of lines){const t=toAscii(l.text);if(!SUBJ.test(t))continue;const k=subjectKey(t);if(!NAMES[k]||seen.has(k))continue;
  const nums=[...t.matchAll(/\d{1,3}(?:\.\d)?/g)].map(m=>Number(m[0])).filter(n=>n<=200);
  const maxC=nums.filter(n=>[100,80,50,40,20,200].includes(n));const max=maxC.length?Math.max(...maxC):100;let used=false;
  const rest=nums.filter(n=>{if(!used&&maxC.length&&n===max){used=true;return false}return true});const ok=rest.filter(n=>n<=max);
  const got:number|null=ok.length?Math.max(...ok):rest.length?rest[0]:null;
  const wc=l.words.filter(w=>/\d/.test(toAscii(w.text)));const lowConf=wc.some(w=>w.confidence<80);
  seen.add(k);out.push({subject:NAMES[k],got,max,unsure:got==null||lowConf||got>max,raw:t.slice(0,80)})}
 return out}
export async function readCard(img:HTMLCanvasElement,onProgress?:(p:number)=>void):Promise<ReadRow[]>{const T=await lib();
 const w=await T.createWorker(["eng","guj"],1,{logger:(m:any)=>{if(m.status==="recognizing text"&&onProgress)onProgress(m.progress)}});
 try{const r=await w.recognize(img);const lines=(r.data.lines||[]).map((l:any)=>({text:l.text||"",words:(l.words||[]).map((x:any)=>({text:x.text||"",confidence:Number(x.confidence||0)}))}));return parseLines(lines)}finally{await w.terminate()}}
