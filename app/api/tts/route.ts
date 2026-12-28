import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Modality } from "@google/genai";
import { Profile, TTS_MODEL } from "@/lib/teacher";
import {decodeGeminiSecret} from "@/lib/secret";
import {speechText,setSayFix} from "@/lib/speech";
import {featureOn} from "@/lib/features";
export const runtime="nodejs";export const maxDuration=60;
const RATE:Record<string,string>={gu:"+12%",hi:"+8%",en:"+6%"};
const EDGE:Record<string,string>={gu:"gu-IN-DhwaniNeural",hi:"hi-IN-SwaraNeural",en:"en-IN-NeerjaNeural"};
const voiceFor=(lang:string)=>EDGE[lang]||EDGE.en;
function langOf(text:string,language:string){if(/[\u0A80-\u0AFF]/.test(text))return"gu";if(/[\u0900-\u097F]/.test(text))return"hi";if(/[A-Za-z]/.test(text))return"en";if(language==="Gujarati")return"gu";if(language==="Hindi")return"hi";return"en"}
/* Exclusive idle connection pool per voice: never share one WebSocket across concurrent TTS preloads (prevents mid-answer audio stream truncation). */
type Conn={t:any,at:number,born:number};const POOL:Record<string,Conn[]>={};
async function acquire(voice:string,reuse:boolean){
 const now=Date.now();const q=POOL[voice]||(POOL[voice]=[]);
 while(q.length){const c=q.pop()!;if(reuse&&now-c.born<3*60e3&&now-c.at<60e3){c.at=now;return {t:c.t,warm:true}}try{c.t.close()}catch{}}
 const {MsEdgeTTS,OUTPUT_FORMAT}=await import("msedge-tts");const t=new MsEdgeTTS();await t.setMetadata(voice,OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3,{wordBoundaryEnabled:true});
 return {t,warm:false}}
function release(voice:string,t:any,reuse:boolean){
 if(!reuse){try{t.close()}catch{};return}
 const q=POOL[voice]||(POOL[voice]=[]);if(q.length<4){q.push({t,at:Date.now(),born:Date.now()})}else{try{t.close()}catch{}}}
function drop(t:any){try{t.close()}catch{}}
async function edgeTts(text:string,lang:string,reuse=false){const voice=voiceFor(lang);const t0=Date.now();const {t,warm}=await acquire(voice,reuse);const t1=Date.now();
 try{const {audioStream,metadataStream}=t.toStream(text,{rate:RATE[lang]||"+8%"});const words:[number,number,string][]=[];
 metadataStream?.on("data",(d:Buffer)=>{try{for(const m of JSON.parse(d.toString()).Metadata||[])if(m.Type==="WordBoundary")words.push([Math.round(m.Data.Offset/1e4),Math.round(m.Data.Duration/1e4),m.Data.text?.Text||""])}catch{}});
 const buf=await new Promise<Buffer>((res,rej)=>{const ch:Buffer[]=[];const first=setTimeout(()=>{if(!ch.length)rej(new Error("edge no data"))},warm?3500:5500);const to=setTimeout(()=>ch.length?res(Buffer.concat(ch)):rej(new Error("edge timeout")),10000);const done=()=>{clearTimeout(to);clearTimeout(first);res(Buffer.concat(ch))};audioStream.on("data",(d:Buffer)=>ch.push(d));audioStream.on("end",done);audioStream.on("close",done);audioStream.on("error",(e:Error)=>{clearTimeout(to);clearTimeout(first);rej(e)})});
 release(voice,t,reuse);
 if(buf.length<400)throw new Error("edge empty");return {audio:buf.toString("base64"),words,voice,tm:`warm=${warm?1:0};conn=${t1-t0};synth=${Date.now()-t1}`}}
 catch(e){drop(t);throw e}}
export async function POST(req:NextRequest){
 try{
  const {text,profile,lang:want,warm}=await req.json() as {text:string,profile:Profile,lang?:string,warm?:boolean};
  if(warm){if(featureOn("fastVoice")){for(const l of new Set(["en","hi","gu",want==="gu"||want==="hi"?want:"en"])){const v=voiceFor(l);const q=POOL[v]||(POOL[v]=[]);if(!q.length)acquire(v,true).then(({t})=>release(v,t,true)).catch(()=>{})}}return new NextResponse(null,{status:204})}
  if(!text)return NextResponse.json({error:"Nothing to read aloud."},{status:400});
  const lock=featureOn("voiceLock");const l0=lock&&(want==="gu"||want==="hi"||want==="en")?want:langOf(text,profile?.language||"");
  setSayFix(featureOn("sayFix"));const clean=speechText(text,l0 as any).slice(0,4500);
  const has=(l:string)=>l==="gu"?/[\u0A80-\u0AFF]/.test(clean):l==="hi"?/[\u0900-\u097F]/.test(clean):/[A-Za-z]/.test(clean);
  const lang=lock&&want&&(has(want)||!/[\u0900-\u0AFF]/.test(clean))?l0:/[\u0A80-\u0AFF]/.test(clean)?"gu":/[\u0900-\u097F]/.test(clean)?"hi":l0;
  for(let a=0;a<4;a++){try{if(a)await new Promise(r=>setTimeout(r,a<3?180*a:600));const {audio,words,tm,voice}=await edgeTts(clean,lang,featureOn("fastVoice")&&a<2);return NextResponse.json({audio,words,voice,mimeType:"audio/mpeg",engine:"edge-"+lang},{headers:{"server-timing":"tts;desc=\""+tm+"\""}})}catch(e){console.error("edge",a,String(e).slice(0,160))}}
  const key=decodeGeminiSecret()||process.env.GEMINI_API_KEY||"";
  if(key){try{const ai=new GoogleGenAI({apiKey:key});const r=await ai.models.generateContent({model:TTS_MODEL,contents:[{parts:[{text:`Speak this warmly as a teacher:\n${clean}`}]}],config:{responseModalities:[Modality.AUDIO],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:"Kore"}}},httpOptions:{timeout:20000}}});
   const data=r.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;if(data)return NextResponse.json({audio:data,mimeType:"audio/pcm;rate=24000",engine:TTS_MODEL})}catch(e){console.error("tts gemini",String(e).slice(0,160))}}
  return NextResponse.json({error:"voice-unavailable",lang},{status:503});
 }catch(e){console.error(e);return NextResponse.json({error:"voice-unavailable"},{status:503})}
}
