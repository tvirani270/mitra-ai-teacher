export function decodeGeminiSecret(){
 /* v22: previews may carry a separate TESTING key (GEMINI_TEST_KEY_ENCODED, preview-scoped in Vercel, same encoding) so QA never spends the
    production quota. It is ignored on production even if set there by mistake. */
 const test=process.env.VERCEL_ENV!=="production"?process.env.GEMINI_TEST_KEY_ENCODED||"":"";
 const encoded=test||process.env.GEMINI_API_KEY_ENCODED||"";
 const seed="mitra-voice-teacher";
 if(!encoded)return "";
 const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
 return new TextDecoder().decode(bytes.map((b,i)=>b^seed.charCodeAt(i%seed.length)));
}
