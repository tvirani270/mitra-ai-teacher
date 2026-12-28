import { NextRequest, NextResponse } from "next/server";
import { fixScript, fixScriptJson } from "@/lib/script";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import { ckey, cget, cset, gen } from "@/lib/cache";
import { isQuota, coolDown, cooling, noteGone, noteQuota, gone } from "@/lib/quota";
import { Profile } from "@/lib/teacher";
import { decodeGeminiSecret } from "@/lib/secret";
import { checkVisual } from "@/lib/visualcheck";
export const runtime="nodejs"; export const maxDuration=30;
const S=Type.STRING,N=Type.NUMBER,arr=(p:any,req?:string[])=>({type:Type.ARRAY,items:{type:Type.OBJECT,properties:p,...(req?{required:req}:{})}});
const schema={type:Type.OBJECT,properties:{
 subject:{type:S,enum:["biology","physics","chemistry","math","history","geography","civics","language","other"]},
 template:{type:S,enum:["history","math","chemistry","civics","language","diagram"]},
 topic:{type:S},title:{type:S},
 steps:arr({id:{type:S},label:{type:S},caption:{type:S},keywords:{type:Type.ARRAY,items:{type:S}}},["id","label","caption","keywords"]),
 places:arr({name:{type:S},x:{type:N},y:{type:N},kind:{type:S,enum:["city","fort","battle","pass","river","hill","region"]},step:{type:S}},["name","x","y","kind","step"]),
 forces:arr({name:{type:S},leader:{type:S},side:{type:S,enum:["a","b"]},from:{type:S},to:{type:S},step:{type:S}},["name","side","from","to","step"]),
 timeline:arr({year:{type:S},label:{type:S},step:{type:S}},["year","label","step"]),
 figures:arr({name:{type:S},role:{type:S},side:{type:S,enum:["a","b","n"]},step:{type:S}},["name","role","side","step"]),
 lines:arr({latex:{type:S},note:{type:S},step:{type:S}},["latex","step"]),
 graph:{type:Type.OBJECT,properties:{fn:{type:S},xmin:{type:N},xmax:{type:N},points:arr({x:{type:N},y:{type:N},label:{type:S}},["x","y"]),step:{type:S}}},
 equation:{type:S},
 species:arr({formula:{type:S},name:{type:S},atoms:arr({el:{type:S},x:{type:N},y:{type:N}},["el","x","y"]),bonds:arr({a:{type:N},b:{type:N},order:{type:N}},["a","b","order"]),step:{type:S}},["formula","name","atoms","bonds","step"]),
 flow:arr({label:{type:S},detail:{type:S},step:{type:S}},["label","detail","step"]),
 chart:arr({label:{type:S},value:{type:N}},["label","value"]),
 passage:{type:S},
 highlights:arr({text:{type:S},note:{type:S},kind:{type:S,enum:["word","grammar","theme","figure"]},step:{type:S}},["text","note","kind","step"])
},required:["subject","template","topic","title","steps"]};
export async function POST(req:NextRequest){
 try{
  const {profile,question,teacher,image,topic,math}=await req.json() as {profile:Profile,question?:string,teacher?:string,topic?:string,image?:{data:string,mimeType:string},math?:boolean};
  const key=decodeGeminiSecret()||process.env.GEMINI_API_KEY;if(!key)return NextResponse.json({error:"Server AI key is not configured."},{status:500});
  const ck=image||(teacher||"").length>20?"":ckey(math?"vism":"vis",profile?.language,profile?.grade,question,topic&&topic!==question?topic:"");const hit=ck&&cget(ck);if(hit)return NextResponse.json(hit,{headers:{"cache-control":"no-store","x-cache":"hit"}});
  const ai=new GoogleGenAI({apiKey:key});const lang=profile?.language==="Match my speech"?"the same language as the student/teacher text":profile?.language||"English";
  const prompt=`You plan the teaching VISUAL for a Class ${profile?.grade||"8"} ${profile?.board||""} student in India. Decide what is ACTUALLY being taught from the inputs below (the teacher's words and the book page outweigh a vague student phrase). Never invent an unrelated topic. Keep the SAME breadth as the question: a broad question (e.g. "how does our body work", "the French Revolution") must stay broad (topic "human body organ systems", "french revolution"); never narrow it to one part such as digestion. Every label, place, date and number must be factually correct; places on a map must keep their true relative positions (north is up, east is right).
Student said: ${question||"(nothing)"}
${topic&&topic!==question?`Current lesson topic: ${String(topic).slice(0,200)}\n`:""}Teacher is saying: ${(teacher||"(nothing yet)").slice(0,1500)}
${image?"A photo of the student's book page/screen is attached: read its heading and content.":""}
Choose template (return ONLY valid JSON with keys: subject, template, topic, title, steps, plus the chosen template's fields):
- history: wars, battles, empires, rulers, movements, events. Fill places:[{name,x,y,kind:"city"|"fort"|"battle"|"pass"|"river"|"hill"|"region",step}] (x,y in 0-100, accurate relative positions), forces:[{name,leader,side:"a"|"b",from,to,step}], timeline:[{year,label,step}] (3-6 dated events in order), figures:[{name,role,side:"a"|"b"|"n",step}].
- math: any maths. Fill lines:[{latex,note,step}] (LaTeX worked steps, one idea per line, no $ signs) and, when a function/graph/geometry helps, graph:{fn: a JavaScript-style expression in x using only + - * / ^ ( ) and sin cos tan sqrt abs log exp pi, xmin, xmax, points:[{x,y,label}], step}.
- chemistry: reactions, molecules, bonding. Fill equation (LaTeX, e.g. 2H_2 + O_2 \\rightarrow 2H_2O) and species:[{formula,name,atoms:[{el,x,y}],bonds:[{a,b,order}],step}] (2D atom coords 0-100, bond order 1-3).
- civics: civics, economics, government, rights, money. Fill flow:[{label,detail,step}] (3-6 boxes in order) and optionally chart:[{label,value}] (3-6 numeric values).
- language: grammar, poems, prose, literature in any language. Fill passage (short original or quoted lines, max 400 chars) and highlights:[{text,note,kind:"word"|"grammar"|"theme"|"figure",step}] (exact substrings of passage with notes).
- diagram: biology, physics, geography processes and anything best shown as a labelled drawing.
Steps: steps:[{id,label,caption,keywords}] (3-6 steps in teaching order; ids s1,s2,...; every item's "step" field is one of these ids). keywords: 3-6 words in ${lang} AND English the teacher will say during that step.
All labels/captions/names in ${lang}. subject must be one of: biology,physics,chemistry,math,history,geography,civics,language,other. template must be one of: history,math,chemistry,civics,language,diagram. topic = short lowercase English key like "battle of haldighati" or "linear equations".${math?`\nTHIS IS A MATHS QUESTION (v22): template MUST be "math" and subject "math". lines = the full worked solution with the student's real numbers, one step per line, ending with the answer; a short note under each line in ${lang}. Add graph only when a curve, line or plotted points really help.`:""}`;
  const parts:any[]=[{text:prompt}];if(image)parts.push({inlineData:image});
  let r:any,d:any=null,err:unknown;const T0g=Date.now();for(const model of ["gemini-3.1-flash-lite","gemini-3-flash-preview","gemini-flash-lite-latest","gemini-3.5-flash-lite"]){if(Date.now()-T0g>24000)break;if(gone(model)||cooling(model))continue;try{const ac=new AbortController();const timer=setTimeout(()=>ac.abort(),12000);r=await gen(ai,{model,contents:[{role:"user",parts}],config:{responseMimeType:"application/json",temperature:.3,maxOutputTokens:1800,abortSignal:ac.signal,httpOptions:{timeout:12000}}},ThinkingLevel.MINIMAL).finally(()=>clearTimeout(timer));const txt=String(r.text||"{}").trim().replace(/^```(?:json)?\s*|\s*```$/g,"");d=JSON.parse(txt);if(d&&d.template)break}catch(e){err=e;noteQuota(e,25000,model);noteGone(model,e);if(isQuota(e))coolDown(model);console.error("visual",model,String(e).slice(0,200))}}
  if(!d)throw err||new Error("empty visual");
  const chk=checkVisual(d);if(chk.notes.length)console.log("visual-check",chk.notes.join(","));const out=fixScriptJson(chk.d,profile?.language);if(ck)cset(ck,out);
  return NextResponse.json(out,{headers:{"cache-control":"no-store"}});
 }catch(e){console.error(e);return NextResponse.json({error:"Could not plan a visual."},{status:500})}
}
