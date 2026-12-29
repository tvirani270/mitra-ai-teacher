import {NextRequest} from "next/server";
import {Type} from "@google/genai";
import {featureOn,featureOff,underCap,capReached,cacheGet,cacheSet} from "@/lib/features";
import {genJSON,busyResp,LITE,STRONG,LANG_NAME} from "@/lib/gem";
import {bookFor} from "@/lib/syllabus";
import {fixScriptJson} from "@/lib/script";
import {cleanTextRecord,normalizeMathMd} from "@/lib/mathFmt";
export const runtime="nodejs";export const maxDuration=120;
/** v18 C: a bank of ORIGINAL board-style practice questions for one chapter, medium and paper style, written once and shared by every student.
 * Never past papers: every question is labelled "Board-style practice question written by Mitra" in the app. */
const schema={type:Type.OBJECT,properties:{questions:{type:Type.ARRAY,items:{type:Type.OBJECT,properties:{
 q:{type:Type.STRING},options:{type:Type.ARRAY,items:{type:Type.STRING}},answer:{type:Type.INTEGER},
 parts:{type:Type.ARRAY,items:{type:Type.OBJECT,properties:{label:{type:Type.STRING},max:{type:Type.NUMBER},expect:{type:Type.STRING}},required:["label","max","expect"]}},
 final:{type:Type.OBJECT,properties:{value:{type:Type.NUMBER},unit:{type:Type.STRING}}},
 model_answer:{type:Type.STRING},figure:{type:Type.STRING},section:{type:Type.STRING}},required:["q","model_answer"]}}},required:["questions"]};
const MARKS:Record<string,number>={mcq:1,short:3,long:5};
export async function GET(req:NextRequest){
 if(!featureOn("exam"))return featureOff();
 const u=req.nextUrl.searchParams;const board=u.get("board")||"",cls=u.get("cls")||"",medium=u.get("medium")||"",subject=u.get("subject")||"",ch=Number(u.get("ch")),type=u.get("type")||"";
 const b=bookFor(board,cls,medium,subject);const chap=b?.chapters.find(x=>x.n===ch);if(!b||!chap||!MARKS[type])return Response.json({error:"not-found"},{status:404});
 const key=`bank|v2|${board==="CBSE"?"ncert":board}|${cls}|${subject}|${medium}|${ch}|${type}`;
 const ok=(d:any,cached:boolean)=>Response.json({...d,cached},{headers:{"cache-control":"public, max-age=3600","cdn-cache-control":"public, s-maxage=31536000, stale-while-revalidate=604800"}});
 const c=await cacheGet(key);if(c)return ok(c,true);
 if(!(await underCap("exam")))return capReached();
 const L=LANG_NAME[medium];const t=(x:any)=>x.title[medium]||x.title.en;const m=MARKS[type];
 const prompt=`Write 8 ORIGINAL practice questions in the style of the ${board==="CBSE"?"CBSE":"GSEB"} Class ${cls} board exam for ${b.title.en}, Chapter ${chap.n}: ${t(chap)} (${chap.title.en}). Sections: ${chap.sections.map(s=>s.n+" "+t(s)).join("; ")}.
Language: ${L} only. ALWAYS wrap ALL mathematical expressions, powers, square roots, fractions, and reaction arrows inside LaTeX delimiters $...$ (e.g. $a^2b^2$, $\\sqrt{5}$, $\\rightarrow$ — never bare LaTeX commands without $). Proofread every English/Gujarati/Hindi option carefully for spelling (e.g. "Subtraction", not "Subraction").
For HCF/LCM questions using symbolic prime factors like $p = a^2b$, ALWAYS explicitly state "where $a$ and $b$ are distinct prime numbers" (so $a = b$ cannot contradict the single answer), and verify the single unambiguous correct answer.
Do NOT copy or recall real past board papers or textbook exercises; write new questions with new numbers and situations. Cover different sections; no two questions alike.
Type: ${type==="mcq"?"multiple choice, 1 mark each: \"options\" = 4 options, \"answer\" = index 0-3 of the single correct option":type==="short"?"short answer, 3 marks each":"long answer, 5 marks each"}.
For each question: "q" the question; "section" the section number it tests; ${type==="mcq"?"":`"parts" the marking scheme: the steps a board examiner gives marks for, each {label:"(a)" or a short name, max: marks (halves allowed), expect: what earns it}, the maxes adding up to exactly ${m}; `}"final" ONLY if the final answer is a single number: {value, unit} (unit "" if none); "model_answer" a complete model answer in ${L} (Markdown, LaTeX); "figure" a short English description of a diagram the question needs (e.g. "parallel circuit: 6 V battery, 4 ohm and 6 ohm resistors"), or "" if none.`;
 try{const {data}=await genJSON({feature:"exam",tag:`bank-${subject}-${ch}-${type}`,models:[...LITE,...STRONG],schema,temperature:.7,timeout:60000,budget:110000,parts:[{text:prompt}]});
  const d=cleanTextRecord(fixScriptJson(data),medium);const seen=new Set<string>();
  const qs=(Array.isArray(d.questions)?d.questions:[]).map((q:any,i:number)=>{const base={id:`${ch}-${type}-${i+1}`,type,marks:m,q:normalizeMathMd(String(q.q||"").slice(0,900)),section:String(q.section||"").slice(0,8),model_answer:normalizeMathMd(String(q.model_answer||"").slice(0,2000)),figure:String(q.figure||"").slice(0,200)};
   if(type==="mcq"){if(!Array.isArray(q.options)||q.options.length!==4||!Number.isInteger(q.answer)||q.answer<0||q.answer>3)return null;return {...base,options:q.options.map((o:any)=>normalizeMathMd(String(o).slice(0,200))),answer:q.answer}}
   let parts=(Array.isArray(q.parts)?q.parts:[]).map((p:any)=>({label:String(p.label||"").slice(0,40),max:Math.max(.5,Math.round(Number(p.max||0)*2)/2),expect:String(p.expect||"").slice(0,300)})).filter((p:any)=>p.expect);
   const sum=parts.reduce((a:number,p:any)=>a+p.max,0);if(!parts.length||Math.abs(sum-m)>.01)parts=[{label:"",max:m,expect:base.model_answer.slice(0,300)}];
   const f=q.final&&Number.isFinite(Number(q.final.value))?{value:Number(q.final.value),unit:String(q.final.unit||"").slice(0,12)}:undefined;
   return {...base,parts,final:f}}).filter((q:any)=>q&&q.q&&!seen.has(q.q)&&seen.add(q.q));
  if(qs.length<3)return busyResp(new Error("few"));
  const out={questions:qs};await cacheSet(key,out,365*86400);return ok(out,false)}
 catch(e){return busyResp(e)}}
