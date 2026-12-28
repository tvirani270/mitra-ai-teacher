import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { geminiKey, safeError } from "@/lib/teacher";
import {decodeGeminiSecret} from "@/lib/secret"
export const runtime="nodejs"; export const maxDuration=60;
export async function POST(req:NextRequest){
 try{
  const {audio,mimeType}=await req.json();
  if(!audio||!mimeType)return NextResponse.json({error:"No recording received."},{status:400});
    if(!(decodeGeminiSecret()||process.env.GEMINI_API_KEY||""))return NextResponse.json({error:"Server AI key is not configured."},{status:500});
  const ai=new GoogleGenAI({apiKey:(decodeGeminiSecret()||process.env.GEMINI_API_KEY||"")});
  const r=await ai.models.generateContent({model:"gemini-3.5-transcribe",contents:[{role:"user",parts:[{text:"Transcribe this student's speech accurately. It may mix Gujarati, Hindi and English. Return only the transcript; do not answer it."},{inlineData:{data:audio,mimeType}}]}]});
  const text=(r.text||"").trim(); if(!text)return NextResponse.json({error:"I could not hear that clearly. Please try again."},{status:422});
  return NextResponse.json({text});
 }catch(e){console.error(e);return NextResponse.json({error:"The teacher could not respond just now. Please try again."},{status:500})}
}
