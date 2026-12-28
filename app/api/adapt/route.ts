import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { decodeGeminiSecret } from "@/lib/secret";
import { heuristicAdapt, AdaptKind } from "@/lib/adapt";
export const runtime="nodejs"; export const maxDuration=15;
const schema={type:Type.OBJECT,properties:{
 kind:{type:Type.STRING,enum:["none","draw","example","simpler","reallife","steps","numeric","confused"]},
 confidence:{type:Type.NUMBER},
 reason:{type:Type.STRING}
},required:["kind","confidence"]};
export async function POST(req:NextRequest){
 try{
  const {text,history}=await req.json() as {text:string,history?:string[]};
  const fallback=heuristicAdapt(text||"");
  const key=decodeGeminiSecret()||process.env.GEMINI_API_KEY;
  if(!key||!(text||"").trim())return NextResponse.json({kind:fallback,confidence:fallback==="none"?0.4:0.7,source:"heuristic"});
  const ai=new GoogleGenAI({apiKey:key});
  const prompt=`Classify the student's latest message for an Indian school AI teacher. Languages may be Gujarati, Hindi, English or mixes (Hinglish/Gujlish).
History (recent): ${(history||[]).slice(-4).join(" | ").slice(0,600)}
Latest: ${text}
Pick kind:
- draw: wants a drawing, diagram, picture, visualisation, "chitra doro", "draw it", "show figure"
- example: wants another/different example
- numeric: wants a worked numeric example
- reallife: wants real-life analogy
- steps: wants step-by-step
- simpler: wants simpler words
- confused: says they don't understand / samaj nathi / nahi samjha / fully confused
- none: normal question, not a re-ask
Return JSON.`;
  try{
   const r=await ai.models.generateContent({model:"gemini-3.1-flash-lite",contents:[{role:"user",parts:[{text:prompt}]}],config:{responseMimeType:"application/json",responseSchema:schema as any,temperature:0,httpOptions:{timeout:10000}}});
   const d=JSON.parse(r.text||"{}");
   const kind=(d.kind||fallback) as AdaptKind;
   // Prefer draw if either side says draw
   const final=fallback==="draw"||kind==="draw"?"draw":(kind==="none"?fallback:kind);
   return NextResponse.json({kind:final,confidence:d.confidence??0.8,reason:d.reason||"",source:"model"});
  }catch{
   return NextResponse.json({kind:fallback,confidence:0.65,source:"heuristic"});
  }
 }catch(e){console.error(e);return NextResponse.json({kind:"none",confidence:0,source:"error"})}
}
