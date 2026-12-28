import { NextRequest, NextResponse } from "next/server";
import { LIVE_MODEL, Profile, geminiKey, teacherPrompt } from "@/lib/teacher";
import {decodeGeminiSecret} from "@/lib/secret"
export const runtime = "nodejs";
export async function POST(req: NextRequest) {
 try {
  const profile = await req.json() as Profile;
  if (!(decodeGeminiSecret()||process.env.GEMINI_API_KEY||"")) return NextResponse.json({error:"Server AI key is not configured."},{status:500});
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/auth_tokens", {method:"POST",headers:{"x-goog-api-key":(decodeGeminiSecret()||process.env.GEMINI_API_KEY||""),"content-type":"application/json"},body:JSON.stringify({uses:1,expireTime:new Date(Date.now()+30*60_000).toISOString(),newSessionExpireTime:new Date(Date.now()+90_000).toISOString()}),cache:"no-store"});
  const d = await r.json();
  if (!r.ok) throw new Error(d?.error?.message || "Token request failed");
  return NextResponse.json({token:d.name,model:LIVE_MODEL,expiresAt:d.expireTime},{headers:{"cache-control":"no-store"}});
 } catch(e) { console.error("Live token config:", {rawLength:(process.env.GEMINI_API_KEY||"").length,decodedLength:(decodeGeminiSecret()||process.env.GEMINI_API_KEY||"").length,prefix:(process.env.GEMINI_API_KEY||"").slice(0,4)}, e instanceof Error ? e.message : e); return NextResponse.json({error:"Live voice is unavailable. Switch to Classic voice and try again."},{status:503}); }
}
