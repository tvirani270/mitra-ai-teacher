import {NextRequest} from "next/server";
import {Type} from "@google/genai";
import {featureOn,featureOff,underCap,capReached,cacheGet,cacheSet} from "@/lib/features";
import {genJSON,busyResp,LITE,STRONG,LANG_NAME} from "@/lib/gem";
import {bookFor,findSection} from "@/lib/syllabus";
import {fixScriptJson} from "@/lib/script";
import {cleanTextRecord,normalizeMathMd} from "@/lib/mathFmt";
export const runtime="nodejs";export const maxDuration=60;
/** v18 B: one syllabus lesson (a book section) + a 3-question quiz + glossary word meanings (F04). Made ONCE per board/class/medium/section and shared by every student. */
const schema={type:Type.OBJECT,properties:{md:{type:Type.STRING},visual:{type:Type.STRING},glossary:{type:Type.ARRAY,items:{type:Type.OBJECT,properties:{term:{type:Type.STRING},en:{type:Type.STRING},meaning:{type:Type.STRING},example:{type:Type.STRING}},required:["term","meaning"]}},quiz:{type:Type.ARRAY,items:{type:Type.OBJECT,properties:{q:{type:Type.STRING},options:{type:Type.ARRAY,items:{type:Type.STRING}},answer:{type:Type.INTEGER},why:{type:Type.STRING}},required:["q","options","answer","why"]}}},required:["md","quiz"]};
export async function GET(req:NextRequest){
 if(!featureOn("syllabus"))return featureOff();
 const u=req.nextUrl.searchParams;const board=u.get("board")||"",cls=u.get("cls")||"",medium=u.get("medium")||"",subject=u.get("subject")||"",ch=Number(u.get("ch")),sec=u.get("sec")||"";
 const b=bookFor(board,cls,medium,subject);const hit=b&&findSection(b,ch,sec);if(!b||!hit)return Response.json({error:"not-found"},{status:404});
 const key=`lesson|v2|${board==="CBSE"?"ncert":board}|${cls}|${subject}|${medium}|${ch}|${sec}`;
 const ok=(d:any,cached:boolean)=>Response.json({...d,cached},{headers:{"cache-control":"public, max-age=3600","cdn-cache-control":"public, s-maxage=31536000, stale-while-revalidate=604800"}});
 const c=await cacheGet(key);if(c)return ok(c,true);
 if(!(await underCap("syllabus")))return capReached();
 const L=LANG_NAME[medium];const t=(x:any)=>x.title[medium]||x.title.en;const {c:chap,s}=hit;
 const i=chap.sections.indexOf(s);const before=chap.sections.slice(0,i).map(t);
 const after=chap.sections.slice(i+1).map(t);
 const prompt=`You are Mitra, a warm Indian school teacher. Teach ONE lesson for ${board==="CBSE"?"CBSE (NCERT)":"GSEB"} Class ${cls} ${b.title.en}, ${L} medium.
Chapter ${chap.n}: ${t(chap)} (${chap.title.en}). Section ${s.n}: ${t(s)} (${s.title.en}).
${before.length?`Already taught in earlier lessons (do not repeat them, you may link back in one line): ${before.join("; ")}.`:"This is the first lesson of the chapter."}
${after.length?`Taught in later lessons (do NOT teach these now): ${after.join("; ")}.`:""}
Write in ${L} only (technical terms may have the English word in brackets). Explain in your own words — never copy textbook text.
"md": the lesson in Markdown: a "## " heading with the section number and title, then a one-line introduction, the main ideas in order (short paragraphs and "- " bullets, **bold** key terms), one worked example or activity from Indian daily life, ALL maths/formulas/arrows wrapped in LaTeX ($...$ inline, $$...$$ display — never bare \\rightarrow or \\sqrt without $), and a 3-5 bullet summary. For solar system / earth sciences: note that planets move in elliptical orbits and so far life has only been found on Earth. 250-450 words. No questions to the student inside the lesson, no "is this clear?", no "shall I continue?".
"visual": a short English phrase naming the single best picture for this lesson (e.g. "series and parallel circuit with battery and resistors").
"glossary": 3-5 tricky key words from this lesson: {term: word in ${L}, en: English textbook term, meaning: simple 1-line meaning in ${L}, example: short example in ${L}}.
"quiz": exactly 3 multiple-choice questions on THIS section only, in ${L}, each with 4 options, "answer" = index 0-3 of the correct option, "why" = one sentence in ${L}. Always wrap math/arrows in $...$ and proofread English spelling ("Subtraction", not "Subraction"). The correct option must be unambiguous.`;
 try{const {data,model}=await genJSON({feature:"syllabus",tag:`${subject}-${ch}-${sec}`,models:[...LITE,...STRONG],schema,temperature:.4,timeout:40000,parts:[{text:prompt}]});
  const d=cleanTextRecord(fixScriptJson(data),medium);const quiz=(Array.isArray(d.quiz)?d.quiz:[]).filter((q:any)=>q&&q.q&&Array.isArray(q.options)&&q.options.length===4&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<4).slice(0,3).map((q:any)=>({q:normalizeMathMd(String(q.q).slice(0,400)),options:q.options.map((o:any)=>normalizeMathMd(String(o).slice(0,200))),answer:q.answer,why:normalizeMathMd(String(q.why||"").slice(0,300))}));
  const glossary=(Array.isArray(d.glossary)?d.glossary:[]).filter((g:any)=>g?.term&&g?.meaning).slice(0,6).map((g:any)=>({term:String(g.term).slice(0,50),en:String(g.en||"").slice(0,60),meaning:String(g.meaning).slice(0,200),example:String(g.example||"").slice(0,180)}));
  const md=normalizeMathMd(String(d.md||"").trim());if(md.length<80)return busyResp(new Error("short"));
  const out={md,visual:String(d.visual||s.title.en).slice(0,160),glossary,quiz,title:t(s),chapter:t(chap),model};await cacheSet(key,out,365*86400);return ok(out,false)}
 catch(e){return busyResp(e)}}
