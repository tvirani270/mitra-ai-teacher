import { NextRequest, NextResponse } from "next/server";
import { fixScript, fixScriptJson } from "@/lib/script";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import { ckey, cget, cset, gen } from "@/lib/cache";
import { isQuota, coolDown, cooling, noteGone, noteQuota, gone } from "@/lib/quota";
import { Profile } from "@/lib/teacher";
import { decodeGeminiSecret } from "@/lib/secret";
export const runtime="nodejs"; export const maxDuration=45;
const schema={type:Type.OBJECT,properties:{title:{type:Type.STRING},svg:{type:Type.STRING},steps:{type:Type.ARRAY,items:{type:Type.OBJECT,properties:{caption:{type:Type.STRING},ids:{type:Type.ARRAY,items:{type:Type.STRING}}},required:["caption","ids"]}}},required:["title","svg","steps"]};
function clean(svg:string){const m=svg.match(/<svg[\s\S]*<\/svg>/i);if(!m)return "";return m[0].replace(/<script[\s\S]*?<\/script>/gi,"").replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi,"").replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi,"").replace(/(xlink:)?href\s*=\s*("|')\s*(javascript|https?|data):[^"']*\2/gi,"").replace(/<(iframe|object|embed|image)[\s\S]*?>/gi,"")}
export async function POST(req:NextRequest){
 try{
  const {profile,question,image,topic}=await req.json() as {profile:Profile,question:string,topic?:string,image?:{data:string,mimeType:string}};
  const key=decodeGeminiSecret()||process.env.GEMINI_API_KEY; if(!key)return NextResponse.json({error:"Server AI key is not configured."},{status:500});
  const ck=image?"":ckey("dg",profile?.language,profile?.grade,question,topic&&topic!==question?topic:"");const hit=ck&&cget(ck);if(hit)return NextResponse.json(hit,{headers:{"cache-control":"no-store","x-cache":"hit"}});
  const ai=new GoogleGenAI({apiKey:key});
  const lang=profile?.language==="Match my speech"?"the student's language":profile?.language;
  const prompt=`Draw a clean, textbook-quality, clearly LABELLED educational SVG diagram for a Class ${profile?.grade} ${profile?.board} student about: ${question||"the attached image"}.
Requirements: one <svg viewBox="0 0 800 520"> with NO width/height attributes, transparent background (no full-size background rect), dark-theme friendly colours (light strokes #e5e7eb, vivid fills like #f87171 #60a5fa #34d399 #fbbf24 #a78bfa), stroke-width 2-3, rounded joins. Draw the real shape of the thing recognisably (not random boxes). Every important part has a text label (font-family sans-serif, font-size 18-22, fill #f3f4f6) with a thin leader line to the part. Use arrows (marker-end) for flows/processes. Group each logical part in <g id="p1">, <g id="p2"> ... (include its label inside the group). No scripts, no external images, no foreignObject. Keep the SVG compact (under 4000 characters, no comments, round coordinates to integers) so it arrives fast. Labels must not overlap each other: put them in clear space or in a column at one side with leader lines. Labels and captions in ${lang}.
Then 3-6 steps following the explanation order; each step lists the group ids revealed/highlighted in that step (first step should include the main outline) and a one-sentence caption in ${lang}.`;
  const parts:any[]=[{text:prompt}];if(image)parts.push({inlineData:image});
  let r:any,err:unknown;const T0g=Date.now();for(const model of ["gemini-3.1-flash-lite","gemini-3-flash-preview","gemini-flash-lite-latest","gemini-3.5-flash-lite"]){if(Date.now()-T0g>30000)break;if(gone(model)||cooling(model))continue;try{const ac=new AbortController();const timer=setTimeout(()=>ac.abort(),14000);r=await gen(ai,{model,contents:[{role:"user",parts}],config:{responseMimeType:"application/json",responseSchema:schema,temperature:.4,maxOutputTokens:2200,abortSignal:ac.signal,httpOptions:{timeout:14000}}},ThinkingLevel.MINIMAL).finally(()=>clearTimeout(timer));break}catch(e){err=e;noteQuota(e,25000,model);noteGone(model,e);if(isQuota(e))coolDown(model);console.error("diagram",model,String(e).slice(0,200))}}if(!r)throw err;
  const d=JSON.parse(r.text||"{}");d.svg=clean(d.svg||"");if(!d.svg)throw new Error("no svg");
  const out=fixScriptJson(d,profile?.language);if(ck)cset(ck,out);
  return NextResponse.json(out,{headers:{"cache-control":"no-store"}});
 }catch(e){console.error(e);return NextResponse.json({error:"Could not draw this one."},{status:500})}
}
