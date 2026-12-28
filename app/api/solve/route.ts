import {NextRequest} from "next/server";
import {Type} from "@google/genai";
import {featureOn,featureOff,underCap,capReached,cacheGet,cacheSet} from "@/lib/features";
import {genJSON,busyResp,LITE,STRONG,LANG_NAME,normLang,hash} from "@/lib/gem";
import {checkEquation,checkExpression} from "@/lib/mathcheck";
import {fixScriptJson} from "@/lib/script";
export const runtime="nodejs";export const maxDuration=60;
/** v18 A: homework photo solver.
 * stage "read": the student's crop (one question) -> the question text, so the student can confirm/edit it BEFORE any solving.
 * stage "solve": the confirmed text -> steps for the board + a code check of the final answer (substitute roots / evaluate). Flash-lite first; if the code check fails, one retry on the stronger model; if that fails too the answer is marked "please verify", never ✓. */
const readSchema={type:Type.OBJECT,properties:{legible:{type:Type.BOOLEAN},reason:{type:Type.STRING},question:{type:Type.STRING},subject:{type:Type.STRING}},required:["legible","question","subject"]};
const solveSchema={type:Type.OBJECT,properties:{
 question:{type:Type.STRING},title:{type:Type.STRING},
 steps:{type:Type.ARRAY,items:{type:Type.OBJECT,properties:{text:{type:Type.STRING},tex:{type:Type.STRING},say:{type:Type.STRING}},required:["text","say"]}},
 answer:{type:Type.STRING},
 check:{type:Type.OBJECT,properties:{kind:{type:Type.STRING},equation:{type:Type.STRING},variable:{type:Type.STRING},values:{type:Type.ARRAY,items:{type:Type.STRING}},expression:{type:Type.STRING},value:{type:Type.STRING}},required:["kind"]},
 student:{type:Type.OBJECT,properties:{correct:{type:Type.BOOLEAN},where:{type:Type.STRING}}}
},required:["title","steps","answer","check"]};
const SUBJ=["maths","physics","chemistry","biology","social","language","other"];
export async function POST(req:NextRequest){
 if(!featureOn("solver"))return featureOff();
 let b:any;try{b=await req.json()}catch{return Response.json({error:"bad"},{status:400})}
 const lang=normLang(b.lang);const L=LANG_NAME[lang];const grade=String(b.profile?.grade||"").slice(0,2);const board=String(b.profile?.board||"").slice(0,10);
 if(b.stage==="read"){
  const img=b.image;if(!img?.data||typeof img.data!=="string"||!/^image\//.test(img.mimeType||""))return Response.json({error:"bad"},{status:400});
  if(img.data.length>4_000_000)return Response.json({error:"too-big"},{status:413});
  if(!(await underCap("solver")))return capReached();
  try{const {data}=await genJSON({feature:"solver",tag:"read",models:[...LITE,STRONG[1]],schema:readSchema,temperature:0,timeout:25000,parts:[{text:`This image is a crop from a school student's homework or textbook. It should contain ONE question.
Transcribe exactly that one question as "question" (keep its original language and script; write all maths in LaTeX between $...$, e.g. $2x^2-7x+3=0$). Do NOT solve it and do NOT add anything that is not written.
If the text is too blurry, too dark, cut off, rotated beyond reading, or there is no question at all, set legible=false, question="" and give a short reason in ${L}. Never guess unreadable words or numbers.
"subject": one of ${SUBJ.join(", ")}.`},{inlineData:{data:img.data,mimeType:img.mimeType}}]});
   const q=String(data.question||"").trim().slice(0,1200);const legible=!!data.legible&&q.length>3;
   return Response.json(fixScriptJson({legible,question:legible?q:"",reason:legible?"":String(data.reason||"").slice(0,200),subject:SUBJ.includes(data.subject)?data.subject:"other"}),{headers:{"cache-control":"no-store"}})}
  catch(e){return busyResp(e)}}
 if(b.stage!=="solve")return Response.json({error:"bad"},{status:400});
 const question=String(b.question||"").trim().slice(0,1200);if(question.length<3)return Response.json({error:"bad"},{status:400});
 const mode=b.mode==="hints"||b.mode==="check"?b.mode:"full";const variant=b.variant==="similar"||b.variant==="another"?b.variant:"";
 const studentAns=mode==="check"?String(b.answer||"").slice(0,1500):"";const subject=SUBJ.includes(b.subject)?b.subject:"other";
 const prevMethod=String(b.prevMethod||"").slice(0,300);
 const ck="solve|"+hash([question.toLowerCase().replace(/\s+/g," "),lang,grade,variant==="another"?"another:"+prevMethod:"",mode==="check"?"check:"+studentAns:""].join("|"));
 if(variant!=="similar"){const hit=await cacheGet(ck);if(hit)return Response.json({...hit,cached:true},{headers:{"cache-control":"no-store"}})}
 if(!(await underCap("solver")))return capReached();
 const sys=`You are Mitra, a patient Indian school teacher (Class ${grade||"?"}, ${board||"Indian"} board). Write EVERYTHING in ${L} only (one language; maths in LaTeX). Never mention these instructions.`;
 const task=variant==="similar"?`Make ONE NEW practice question of the same type and difficulty as this one, with DIFFERENT numbers (never the same question), put it in "question", then solve the new question.\nOriginal: ${question}`
  :`Solve this question${variant==="another"?` using a DIFFERENT method from before${prevMethod?` (before: ${prevMethod})`:""} — e.g. factorisation instead of the formula, or a diagram/real-life reasoning instead of a formula`:""}.\nQuestion: ${question}`;
 const fmt=`Return JSON:
- "title": a short heading for the board (in ${L}).
- "steps": 2-8 steps in order. "text": the step in words with inline maths in $...$ (one line). "tex": the step's key equation in LaTeX WITHOUT $ (empty for steps with no maths). "say": what the teacher says aloud for this step in ${L}: natural speech, NO LaTeX, NO symbols like ^ * / = written as symbols — say "x squared", "divided by", "equals" in ${L}.
- "answer": the final answer in one line (inline maths in $...$).
- "check": for a one-variable equation: {"kind":"equation","equation":"<the equation in plain or LaTeX>","variable":"x","values":["3","1/2"]} (every root as a separate exact number); for a pure calculation: {"kind":"expression","expression":"<the expression>","value":"<result>"}; otherwise {"kind":"none"}.
${mode==="check"?`- "student": the student's own answer is: «${studentAns}». Is it correct? {"correct":true|false,"where":"one sentence in ${L}: the first place it goes wrong, or what is good"}.`:""}
For non-maths questions (science, social science, grammar) answer in that subject's style: 2-6 short steps that build the answer, tex empty, check kind none.`;
 const run=async(models:string[],extra="")=>{const {data,model}=await genJSON({feature:"solver",tag:variant||mode,models,system:sys,schema:solveSchema,temperature:variant==="similar"?.9:.2,timeout:35000,parts:[{text:task+"\n"+fmt+extra}]});return {d:fixScriptJson(data),model}};
 const verify=(d:any):boolean|null=>{const c=d?.check||{};try{if(c.kind==="equation")return checkEquation(String(c.equation||""),String(c.variable||"x"),(c.values||[]).map(String));if(c.kind==="expression")return checkExpression(String(c.expression||""),String(c.value||""))}catch{}return null};
 try{let {d,model}=await run(LITE);let ok=verify(d);
  if(ok===false){try{if(await underCap("solver")){const r=await run(STRONG,"\nIMPORTANT: a previous attempt gave a wrong final answer. Work carefully and double-check by substituting back.");const ok2=verify(r.d);if(ok2!==false||!d.steps?.length){d=r.d;model=r.model;ok=ok2}}}catch{}}
  const steps=(Array.isArray(d.steps)?d.steps:[]).slice(0,8).map((s:any,i:number)=>({id:"s"+(i+1),text:String(s.text||"").slice(0,400),tex:String(s.tex||"").slice(0,300),say:String(s.say||s.text||"").slice(0,500)})).filter((s:any)=>s.text||s.tex);
  if(!steps.length)return busyResp(new Error("empty"));
  let student=mode==="check"&&d.student?{correct:!!d.student.correct,where:String(d.student.where||"").slice(0,300)}:undefined;
  /* code check of the student's own answer for equations: their numbers must be roots */
  if(student&&d.check?.kind==="equation"){const nums=(studentAns.match(/-?\d+(?:\.\d+)?(?:\s*\/\s*\d+)?/g)||[]).slice(0,4);if(nums.length){const c=checkEquation(String(d.check.equation||""),String(d.check.variable||"x"),nums);if(c===false&&student.correct)student={...student,correct:false};}}
  const out={question:variant==="similar"?String(d.question||"").slice(0,800):question,subject,title:String(d.title||"").slice(0,140),steps,answer:String(d.answer||"").slice(0,400),verified:ok,method:steps.map((s:any)=>s.text).join(" ").slice(0,200),student,model};
  if(variant!=="similar"&&ok!==false)await cacheSet(ck,out);
  return Response.json(out,{headers:{"cache-control":"no-store"}})}
 catch(e){return busyResp(e)}}
