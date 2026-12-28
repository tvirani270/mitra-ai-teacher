/** v18 on-device storage (localStorage): syllabus progress, exam practice scores, last year's results, an unfinished test. Nothing here is sent to the server. */
import type {Profile} from "@/lib/teacher";
export const pkey=(p:Profile)=>(p.name||"student").trim().toLowerCase().slice(0,40);
const get=<T,>(k:string,d:T):T=>{try{const v=JSON.parse(localStorage.getItem(k)||"null");return v??d}catch{return d}};
const put=(k:string,v:any)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
/* ---- syllabus progress ---- */
export type LessonState={st:"now"|"done",quiz?:string,at:number};
export type SylProg={pick?:{board:string,cls:string,medium:string,subject:string},lessons:Record<string,LessonState>,last?:{book:string,ch:number,sec:string}};
export const bookKey=(board:string,cls:string,medium:string,subject:string)=>`${board}|${cls}|${medium}|${subject}`;
export const sylGet=(p:Profile):SylProg=>get(`mitra-syl:${pkey(p)}`,{lessons:{}});
export const sylPut=(p:Profile,v:SylProg)=>put(`mitra-syl:${pkey(p)}`,v);
export function markLesson(p:Profile,book:string,ch:number,sec:string,st:"now"|"done",quiz?:string){const v=sylGet(p);const k=`${book}|${ch}|${sec}`;const old=v.lessons[k];
 if(st==="now"&&old?.st==="done"){v.last={book,ch,sec};sylPut(p,v);return}
 v.lessons[k]={st,quiz:quiz??old?.quiz,at:Date.now()};v.last={book,ch,sec};sylPut(p,v)}
/* ---- practice scores (quizzes + exam answers) for the progress view ---- */
export type Practice={subject:string,ch?:number,sec?:string,got:number,max:number,at:number,src:"quiz"|"exam"};
export const practiceGet=(p:Profile):Practice[]=>get(`mitra-practice:${pkey(p)}`,[]);
export function practiceAdd(p:Profile,x:Practice){const a=practiceGet(p);a.push(x);put(`mitra-practice:${pkey(p)}`,a.slice(-400))}
/* ---- last year's results ---- */
export type Mark={subject:string,got:number,max:number};
export type Results={owner:string,grade:string,exam:"annual"|"term1"|"term2",marks:Mark[],at:number};
export const resultsGet=(p:Profile):Results|null=>get(`mitra-results:${pkey(p)}`,null);
export const resultsPut=(p:Profile,r:Results)=>put(`mitra-results:${pkey(p)}`,r);
export const resultsClear=(p:Profile)=>{try{localStorage.removeItem(`mitra-results:${pkey(p)}`)}catch{}};
export const pct=(m:Mark)=>m.max>0?Math.round(m.got/m.max*100):0;
/** Which app subject a report-card subject maps to (for linking the plan to syllabus chapters and practice scores). */
export function subjectKey(name:string){const n=name.toLowerCase();if(/math|ગણિત|गणित/.test(n))return "maths";if(/social|સામાજિક|सामाजिक/.test(n))return "social";if(/science|વિજ્ઞાન|विज्ञान/.test(n))return "science";if(/english|અંગ્રેજી|अंग्रेज/.test(n))return "english";if(/gujarati|ગુજરાતી|गुजराती/.test(n))return "gujarati";if(/hindi|હિન્દી|हिन्दी|हिंदी/.test(n))return "hindi";if(/sanskrit|સંસ્કૃત|संस्कृत/.test(n))return "sanskrit";return n.replace(/\s+/g,"-")}
/** Weak = under 60 %, or the two lowest subjects when they are clearly below the student's own average. */
export function focusSubjects(r:Results){const ms=r.marks.filter(m=>m.max>0);if(!ms.length)return [];const avg=ms.reduce((a,m)=>a+pct(m),0)/ms.length;
 return ms.filter(m=>pct(m)<60||(pct(m)<avg-12&&pct(m)<75)).sort((a,b)=>pct(a)-pct(b)).slice(0,3)}
/** The hint /api/answer gets so lessons in weak subjects go slower with more examples. */
export function focusHint(p:Profile){const r=resultsGet(p);if(!r)return "";const f=focusSubjects(r);if(!f.length)return "";return "Last year this student found "+f.map(m=>`${m.subject} hard (${pct(m)}%)`).join(" and ")+"."}
/* ---- unfinished exam ---- */
export const examGet=(p:Profile)=>get<any>(`mitra-exam:${pkey(p)}`,null);
export const examPut=(p:Profile,v:any)=>v?put(`mitra-exam:${pkey(p)}`,v):(()=>{try{localStorage.removeItem(`mitra-exam:${pkey(p)}`)}catch{}})();
/* ---- feature flags cache (so the app knows what to show when offline) ---- */
export const flagsGet=()=>get<Record<string,boolean>|null>("mitra-flags",null);
export const flagsPut=(f:Record<string,boolean>)=>put("mitra-flags",f);
