import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { decodeGeminiSecret } from "@/lib/secret";
export const runtime="nodejs"; export const maxDuration=40;
const schema={type:Type.OBJECT,properties:{text:{type:Type.STRING},question:{type:Type.STRING},regions:{type:Type.ARRAY,items:{type:Type.OBJECT,properties:{label:{type:Type.STRING},box:{type:Type.ARRAY,items:{type:Type.NUMBER}}},required:["label","box"]}}},required:["text","regions"]};
export async function POST(req:NextRequest){
 try{
  const {image}=await req.json() as {image:{data:string,mimeType:string}};
  if(!image?.data)return NextResponse.json({error:"No image"},{status:400});
  const key=decodeGeminiSecret()||process.env.GEMINI_API_KEY; if(!key)return NextResponse.json({error:"Server AI key is not configured."},{status:500});
  const ai=new GoogleGenAI({apiKey:key});
  const prompt=`You are reading a student's textbook page / screenshot. 1) "text": transcribe ALL readable text exactly (keep the original language/script; write maths in LaTeX between $...$). 2) "question": the main question or topic on the page in one line. 3) "regions": 2-8 meaningful parts of the page (each question, equation, figure, heading) with a short label in the SAME language as the page (2-5 words, the words the teacher would say when explaining it) and box [ymin,xmin,ymax,xmax] normalised 0-1000.`;
  let r:any,err:unknown;for(const model of ["gemini-3.1-flash-lite","gemini-3.5-flash-lite","gemini-3-flash-preview","gemini-flash-lite-latest"]){try{r=await ai.models.generateContent({model,contents:[{role:"user",parts:[{text:prompt},{inlineData:image}]}],config:{responseMimeType:"application/json",responseSchema:schema,temperature:.1,httpOptions:{timeout:20000}}});break}catch(e){err=e;console.error(model,String(e).slice(0,200))}}if(!r)throw err;
  const d=JSON.parse(r.text||"{}");d.regions=(d.regions||[]).filter((x:any)=>Array.isArray(x.box)&&x.box.length===4).slice(0,8);
  return NextResponse.json(d,{headers:{"cache-control":"no-store"}});
 }catch(e){console.error(e);return NextResponse.json({error:"Could not read this image."},{status:500})}
}
