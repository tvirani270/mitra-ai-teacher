import { NextRequest, NextResponse } from "next/server";
import { fixScript, fixScriptJson } from "@/lib/script";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import {isMath} from "@/lib/topics";
import { Profile, TEXT_MODEL, teacherPrompt ,replyHintFor } from "@/lib/teacher";
import {decodeGeminiSecret} from "@/lib/secret";
import { plan } from "@/lib/depth";
import { isQuota, coolDown, cooling, noteQuota, noteGone, gone, gone as gone2 } from "@/lib/quota";
import { featureOn } from "@/lib/features";
export const runtime="nodejs"; export const maxDuration=120;
const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms));
const busy=(e:unknown)=>/429|quota|RESOURCE_EXHAUSTED|503|UNAVAILABLE|overloaded|500|INTERNAL|deadline|timeout|fetch failed/i.test(String(e));
/** Streams the teacher's answer as plain text. Tries the main model, retries with backoff, then lighter models. Never returns a canned answer. */
export async function POST(req:NextRequest){
 try{
  const {profile,messages,image,topic,adaptHint,adaptMode,context,focus}=await req.json() as {profile:Profile,messages:{role:string,text:string}[],image?:{data:string,mimeType:string},topic?:string|null,adaptHint?:string,adaptMode?:string,context?:string,focus?:string};
  const key=decodeGeminiSecret()||process.env.GEMINI_API_KEY||"";
  if(!key)return NextResponse.json({error:"Server AI key is not configured."},{status:500});
  const ai=new GoogleGenAI({apiKey:key});
  const hist=messages.slice(-13,-1).map(m=>({role:m.role==="student"?"user":"model",parts:[{text:m.text.slice(0,3000)}]}));
  const last=messages.at(-1); if(!last)return NextResponse.json({error:"Ask a question first."},{status:400});
  const msg:any[]=image?[{text:last.text+"\nUse the attached textbook page. Explain what is relevant, and do not guess unclear details."},{inlineData:image}]:[{text:last.text}];
  const pl=plan(last.text,topic,profile.language,profile.grade);
  const sys=teacherPrompt(profile)+pl.text+(context?`\nLESSON CONTEXT (what is on the student's page / board right now — stay on THIS topic unless the student clearly asks something new): ${context.slice(0,1500)}`:"")+(adaptHint?("\nADAPTIVE RE-TEACH ("+(adaptMode||"drawing")+"): "+adaptHint):"")+(focus&&featureOn("results")?"\nLAST YEAR'S RESULTS (only if this question is about one of these subjects): "+String(focus).slice(0,400)+" For such a question go more slowly: smaller steps, two everyday examples instead of one, and a fully worked example. Do not mention marks or that the student is weak.":"")+(replyHintFor(last.text||"",profile.language)?"\n"+replyHintFor(last.text||"",profile.language):"")+"\nNEVER say you cannot draw. If asked to draw, say you will draw it and teach from the board.";
  /* v22: an overloaded model can sit with no first token; normal first tokens come in 1.5-3 s (maths with LOW thinking up to ~8 s).
     With fastVoice the first two tries give up sooner (8 s / 10 s for maths or photos, then 9 s) and the chain moves on; later tries stay patient. */
  const plans:[string,number][]=[[TEXT_MODEL,12000],["gemini-3.1-flash-lite",12000],["gemini-3.5-flash-lite",15000],["gemini-3.5-flash",20000],["gemini-flash-lite-latest",15000],["gemini-flash-latest",20000]];
  let err:unknown;
  const skip=new Set<string>();const T0=Date.now();
  for(let i=0;i<plans.length;i++){const [model,timeout]=plans[i];
   if(skip.has(model)||gone(model)||(cooling(model)&&i<plans.length-1))continue;
   try{
    /* v22 fastVoice: light thinking for explanations (first words ~2 s sooner); maths and photos keep LOW thinking for correct steps. */
    const deep=!featureOn("fastVoice")||!!image||isMath(last.text+" "+(topic||""))||messages.length>2&&isMath(messages.slice(-3).map(m=>m.text).join(" ").slice(0,600));
    const think=/3(\.[158])?/.test(model)?{thinkingConfig:{thinkingLevel:deep?ThinkingLevel.LOW:ThinkingLevel.MINIMAL}}:{};
    const left=100000-(Date.now()-T0);if(left<6000)break;
    const ac=new AbortController();
    // Opening the stream AND getting the first text both count against the first-token budget;
    // an overloaded model can otherwise hold the request open until the function is killed.
    const open=async()=>{const stream=await ai.models.generateContentStream({model,contents:[...hist,{role:"user",parts:msg}],config:{systemInstruction:sys,...think,abortSignal:ac.signal,httpOptions:{timeout:110000}}});const it=stream[Symbol.asyncIterator]();let f=await it.next();while(!f.done&&!f.value?.text)f=await it.next();return {it,f}};
    let to:any;const opened=await Promise.race([open(),new Promise<never>((_,rej)=>{to=setTimeout(()=>{ac.abort();rej(new Error("first-token timeout"))},Math.min(featureOn("fastVoice")&&i<2?(i===0?(deep?10000:8000):9000):timeout,left))})]).finally(()=>clearTimeout(to));
    const it=opened.it;const first=opened.f;
    if(first.done)throw new Error("empty answer");
    const enc=new TextEncoder();
    let gone=false;const body=new ReadableStream({async start(c){let acc=fixScript(first.value.text||"");c.enqueue(enc.encode(acc));try{for(;;){const n=await it.next();if(n.done||gone)break;if(n.value?.text){const x=fixScript(n.value.text,acc.slice(-400));acc+=x;c.enqueue(enc.encode(x))}}}catch(e){if(!gone){console.error("answer stream cut",model,String(e).slice(0,120));
       /* v22: a stream cut mid-answer used to end the lesson mid-sentence; continue it from the last word with the next working model (feature switch: fastVoice) */
       if(featureOn("fastVoice")&&!/[.!?।॥)\]"”*$]\s*$/.test(acc))for(const cm of ["gemini-3.1-flash-lite","gemini-3.5-flash-lite","gemini-flash-lite-latest"]){if(gone||gone2(cm)||100000-(Date.now()-T0)<10000)break;
        let got=0;try{const cs=await ai.models.generateContentStream({model:cm,contents:[...hist,{role:"user",parts:msg},{role:"model",parts:[{text:acc}]},{role:"user",parts:[{text:"Your answer was cut off. Continue EXACTLY from the last word, in the same language and style. Do not repeat anything, do not add a heading or greeting."}]}],config:{systemInstruction:sys,abortSignal:ac.signal,httpOptions:{timeout:Math.max(10000,Math.min(30000,100000-(Date.now()-T0)))}}});
         for await(const ch of cs){if(gone)break;if(ch.text){const x=fixScript(ch.text,acc.slice(-400));acc+=x;got+=x.length;c.enqueue(enc.encode(x))}}if(got>0)break}catch(e2){console.error("answer continue failed",cm,got,String(e2).slice(0,120));if(got>0)break}}}}try{c.close()}catch{}},cancel(){gone=true}});
    return new Response(body,{headers:{"content-type":"text/plain; charset=utf-8","cache-control":"no-store","x-model":model}});
   }catch(e){err=e;console.error("answer",model,String(e).slice(0,160));noteQuota(e,25000,model);noteGone(model,e);if(isQuota(e)){skip.add(model);coolDown(model)}else if(busy(e))await sleep(i===0?1200:600)}
  }
  console.error("answer all failed",String(err).slice(0,160));
  return NextResponse.json({error:"busy"},{status:503});
 }catch(e){console.error(e);return NextResponse.json({error:"busy"},{status:503})}
}
