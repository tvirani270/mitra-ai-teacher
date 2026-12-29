/** v18 on-device storage (localStorage): syllabus progress, exam practice scores, last year's results, an unfinished test,
 * multi-tab session sync (#29), Mistake Notebook (F05), Spaced Review (F06), and Multi-Profile switcher (F08). */
import type {Profile} from "@/lib/teacher";
import type {SavedSession} from "@/lib/types";
export const pkey=(p:Profile)=>(p.name||"student").trim().toLowerCase().slice(0,40);
const get=<T,>(k:string,d:T):T=>{try{const v=JSON.parse(localStorage.getItem(k)||"null");return v??d}catch{return d}};
const put=(k:string,v:any)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};

/* ---- Multi-tab safe chat history sync (#29) ---- */
export function sessionsLoad():SavedSession[]{
 const v=get<SavedSession[]>("mitra-sessions",[]);
 return Array.isArray(v)?v.filter(s=>s&&s.id&&Array.isArray(s.messages)):[];
}
export function saveSessList(ss:SavedSession[]){
 let list=ss.slice(0,50);
 for(let k=0;k<60;k++){
  try{localStorage.setItem("mitra-sessions",JSON.stringify(list));return}
  catch{
   const i=list.map((x:any)=>!!x.visual).lastIndexOf(true);
   if(i>2)list=list.map((x:any,j:number)=>j===i?{...x,visual:undefined}:x);
   else if(list.length>1)list=list.slice(0,-1);
   else return;
  }
 }
}
/** Reads the latest mitra-sessions from localStorage, applies merge/delete without losing sessions written by other open tabs, writes atomically, and returns merged sorted list. */
export function sessionsMerge(items:SavedSession[],deleteId?:string):SavedSession[]{
 const disk=sessionsLoad();
 const map=new Map<string,SavedSession>();
 for(const s of disk){if(s?.id&&s.id!==deleteId)map.set(s.id,s)}
 for(const s of items){
  if(!s?.id||s.id===deleteId)continue;
  const ex=map.get(s.id);
  if(!ex||s.messages.length>ex.messages.length||(s.messages.length===ex.messages.length&&s.at>=ex.at)){
   map.set(s.id,{...ex,...s,visual:s.visual??ex?.visual});
  }
 }
 const out=[...map.values()].sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,50);
 saveSessList(out);
 return out;
}
export function sessionsDelete(id:string):SavedSession[]{
 const out=sessionsLoad().filter(s=>s.id!==id);
 saveSessList(out);
 return out;
}

/* ---- F08: Multi-profile local switcher ---- */
export type SavedProfile=Profile&{id:string,color:string};
const PALETTE=["#2563eb","#ea580c","#0d9488","#7c3aed","#db2777","#059669"];
export function profileId(p:Profile){return pkey(p)+"::"+String(p.grade||"9")}
export function profilesList():SavedProfile[]{
 const list=get<SavedProfile[]>("mitra-profiles",[]);
 const arr=Array.isArray(list)?list.filter(x=>x&&x.name):[];
 const cur=get<Profile|null>("mitra-profile",null);
 if(cur&&cur.name&&!arr.some(x=>x.id===profileId(cur))){
  arr.unshift({...cur,id:profileId(cur),color:PALETTE[arr.length%PALETTE.length]});
 }
 return arr;
}
export function profileSaveSlot(p:Profile):SavedProfile[]{
 const list=profilesList();
 const id=profileId(p);
 const existing=list.find(x=>x.id===id);
 const slot:SavedProfile={...p,id,color:existing?.color||PALETTE[list.length%PALETTE.length]};
 const next=[slot,...list.filter(x=>x.id!==id)].slice(0,8);
 put("mitra-profiles",next);
 put("mitra-profile",p);
 return next;
}
export function profileDeleteSlot(id:string):SavedProfile[]{
 const next=profilesList().filter(x=>x.id!==id);
 put("mitra-profiles",next);
 return next;
}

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

/* ---- F05: Mistake Notebook ---- */
export type MistakeItem={id:string,subject:string,ch?:number,sec?:string,q:string,yourAns:string,correctAns:string,why?:string,kind:"wrong"|"skip",at:number};
export const mistakesGet=(p:Profile):MistakeItem[]=>get(`mitra-mistakes:${pkey(p)}`,[]);
export function mistakeAdd(p:Profile,item:Omit<MistakeItem,"at">){
 const list=mistakesGet(p);
 const next=[{...item,at:Date.now()},...list.filter(x=>x.id!==item.id)].slice(0,120);
 put(`mitra-mistakes:${pkey(p)}`,next);
}
export function mistakeResolve(p:Profile,id:string){
 const next=mistakesGet(p).filter(x=>x.id!==id);
 put(`mitra-mistakes:${pkey(p)}`,next);
 return next;
}

/* ---- F06: Spaced Repetition Review Queue ---- */
export type ReviewItem={id:string,book:string,ch:number,sec:string,title:string,dueAt:number,days:number,quiz?:any[]};
export const reviewsGet=(p:Profile):ReviewItem[]=>get(`mitra-reviews:${pkey(p)}`,[]);
export function reviewSchedule(p:Profile,item:Omit<ReviewItem,"dueAt">){
 const list=reviewsGet(p);
 const dueAt=Date.now()+item.days*864e5;
 const next=[{...item,dueAt},...list.filter(x=>x.id!==item.id)].slice(0,40);
 put(`mitra-reviews:${pkey(p)}`,next);
 return next;
}
export function reviewMarkDone(p:Profile,id:string){
 const next=reviewsGet(p).filter(x=>x.id!==id);
 put(`mitra-reviews:${pkey(p)}`,next);
 return next;
}

/* ---- last year's results ---- */
export type Mark={subject:string,got:number,max:number};
export type Results={owner:string,grade:string,exam:"annual"|"term1"|"term2",marks:Mark[],at:number};
export const resultsGet=(p:Profile):Results|null=>get(`mitra-results:${pkey(p)}`,null);
export const resultsPut=(p:Profile,r:Results)=>put(`mitra-results:${pkey(p)}`,r);
export const resultsClear=(p:Profile)=>{try{localStorage.removeItem(`mitra-results:${pkey(p)}`)}catch{}};
export const pct=(m:Mark)=>m.max>0?Math.round(m.got/m.max*100):0;
export function subjectKey(name:string){const n=name.toLowerCase();if(/math|ગણિત|गणित/.test(n))return "maths";if(/social|સામાજિક|सामाजिक/.test(n))return "social";if(/science|વિજ્ઞાન|विज्ञान/.test(n))return "science";if(/english|અંગ્રેજી|अंग्रेज/.test(n))return "english";if(/gujarati|ગુજરાતી|गुजराती/.test(n))return "gujarati";if(/hindi|હિન્દી|हिन्दी|हिंदी/.test(n))return "hindi";if(/sanskrit|સંસ્કૃત|संस्कृत/.test(n))return "sanskrit";return n.replace(/\s+/g,"-")}
export function focusSubjects(r:Results){const ms=r.marks.filter(m=>m.max>0);if(!ms.length)return [];const avg=ms.reduce((a,m)=>a+pct(m),0)/ms.length;
 return ms.filter(m=>pct(m)<60||(pct(m)<avg-12&&pct(m)<75)).sort((a,b)=>pct(a)-pct(b)).slice(0,3)}
export function focusHint(p:Profile){const r=resultsGet(p);if(!r)return "";const f=focusSubjects(r);if(!f.length)return "";return "Last year this student found "+f.map(m=>`${m.subject} hard (${pct(m)}%)`).join(" and ")+"."}
/* ---- unfinished exam ---- */
export const examGet=(p:Profile)=>get<any>(`mitra-exam:${pkey(p)}`,null);
export const examPut=(p:Profile,v:any)=>v?put(`mitra-exam:${pkey(p)}`,v):(()=>{try{localStorage.removeItem(`mitra-exam:${pkey(p)}`)}catch{}})();
/* ---- feature flags cache ---- */
export const flagsGet=()=>get<Record<string,boolean>|null>("mitra-flags",null);
export const flagsPut=(f:Record<string,boolean>)=>put("mitra-flags",f);
