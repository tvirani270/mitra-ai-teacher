import {NextRequest} from "next/server";
import {Type} from "@google/genai";
import {featureOn,featureOff,underCap,capReached} from "@/lib/features";
import {genJSON,busyResp,LITE,LANG_NAME,normLang} from "@/lib/gem";
import {numbersMatch} from "@/lib/mathcheck";
import {fixScriptJson} from "@/lib/script";
export const runtime="nodejs";export const maxDuration=40;
/** v18 C: marks one written answer step by step like a board examiner (flash-lite), then CODE checks: marks are clamped to each step's max in ½ steps,
 * the total always equals the sum of the steps, and a numeric final answer is checked against the expected value (±1 %) and unit — the AI can't mark 2.4 A right when 2.5 A is expected. */
const schema={type:Type.OBJECT,properties:{parts:{type:Type.ARRAY,items:{type:Type.OBJECT,properties:{got:{type:Type.NUMBER},why:{type:Type.STRING}},required:["got","why"]}},summary:{type:Type.STRING},tip:{type:Type.STRING}},required:["parts","summary","tip"]};
export async function POST(req:NextRequest){
 if(!featureOn("exam"))return featureOff();
 let b:any;try{b=await req.json()}catch{return Response.json({error:"bad"},{status:400})}
 const q=b.question||{};const ans=String(b.answer||"").trim().slice(0,3000);const lang=normLang(b.lang);const L=LANG_NAME[lang];
 const parts:{label:string,max:number,expect:string}[]=(Array.isArray(q.parts)?q.parts:[]).slice(0,8).map((p:any)=>({label:String(p.label||"").slice(0,40),max:Math.max(.5,Math.min(5,Math.round(Number(p.max||1)*2)/2)),expect:String(p.expect||"").slice(0,300)}));
 if(!q.q||!parts.length)return Response.json({error:"bad"},{status:400});
 const max=parts.reduce((a,p)=>a+p.max,0);
 if(!ans)return Response.json({parts:parts.map(p=>({label:p.label,max:p.max,got:0,ok:false,why:""})),total:0,max,summary:"",tip:"",empty:true},{headers:{"cache-control":"no-store"}});
 if(!(await underCap("exam")))return capReached();
 const prompt=`You are a fair, kind ${String(b.board||"GSEB").slice(0,8)} board examiner marking a Class ${String(b.grade||"10").slice(0,2)} student's answer.
Question: ${String(q.q).slice(0,900)}
Marking scheme (one entry per step, in order):\n${parts.map((p,i)=>`${i+1}. ${p.label} [max ${p.max}] ${p.expect}`).join("\n")}
Model answer: ${String(q.model_answer||"").slice(0,1500)}
Student's answer: «${ans}»
Mark on MEANING, not language or spelling: Gujlish/Hinglish, spelling slips and a different but correct method get full marks. Equivalent forms (12/5 = 2.4) are correct. Give marks in steps of 0.5.
Return "parts": one entry per scheme step in the same order: {"got": marks, "why": one short sentence in ${L} saying what was right or what was missing}; "summary": a one-line headline in ${L} (e.g. "Good method, one slip in (b)"); "tip": one board-exam tip in ${L}. Write in ${L} only.`;
 try{const {data}=await genJSON({feature:"exam",tag:"mark",models:LITE,schema,temperature:0,timeout:25000,parts:[{text:prompt}]});const d=fixScriptJson(data);
  const out=parts.map((p,i)=>{const r=(d.parts||[])[i]||{};const got=Math.max(0,Math.min(p.max,Math.round(Number(r.got||0)*2)/2));return {label:p.label,max:p.max,got,ok:got>=p.max,why:String(r.why||"").slice(0,300)}});
  let check:any=null;
  if(q.final&&Number.isFinite(Number(q.final.value))){const m=numbersMatch(ans,Number(q.final.value),q.final.unit||undefined);const last=out[out.length-1];
   check={value:m.value,unit:m.unit,expected:Number(q.final.value),expectedUnit:String(q.final.unit||"")};
   if(!m.value&&last.got>0){last.got=0;last.ok=false;check.overrode="wrong-value"}
   else if(m.value&&m.unit!==false&&last.got<last.max&&out.slice(0,-1).every(p=>p.got>0)){last.got=last.max;last.ok=true;check.overrode="right-value"}
   else if(m.value&&m.unit===false&&last.got>=last.max){last.got=Math.max(0,last.max-.5);last.ok=false;check.overrode="no-unit"}}
  const total=out.reduce((a,p)=>a+p.got,0);
  return Response.json({parts:out,total,max,summary:String(d.summary||"").slice(0,200),tip:String(d.tip||"").slice(0,300),check},{headers:{"cache-control":"no-store"}})}
 catch(e){return busyResp(e)}}
