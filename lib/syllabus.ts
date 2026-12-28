/** v18 B: chapter lists come ONLY from these static files (copied from the official books), never from AI.
 * GSEB Std 10 Gujarati titles: GSSTB Gujarati-medium textbooks. English titles: the NCERT books GSEB and CBSE both use (also printed in brackets in the GSSTB books). */
import sci10 from "@/data/syllabus/gseb-10-science.json";
import maths10 from "@/data/syllabus/gseb-10-maths.json";
export type Medium="gu"|"en"|"hi";
export type Section={n:string,title:Record<string,string>};
export type Chapter={n:number,title:Record<string,string>,core?:boolean,sections:Section[]};
export type Book={board:string,class:string,subject:string,title:Record<string,string>,source:Record<string,string>,chapters:Chapter[]};
const BOOKS:Book[]=[sci10 as Book,maths10 as Book];
export const BOARDS=["GSEB","CBSE","ICSE"];
export const SUBJECTS=["science","maths","social","english","gujarati","hindi"];
/** Which board/class/medium/subject combinations have verified data. Anything else shows "coming soon". */
export function bookFor(board:string,cls:string,medium:string,subject:string):Book|null{
 const b=BOOKS.find(x=>x.class===String(cls)&&x.subject===subject);if(!b)return null;
 if(board==="GSEB"&&(medium==="gu"||medium==="en")&&b.title[medium])return b;
 if(board==="CBSE"&&medium==="en")return b; /* CBSE Std 10 uses the same NCERT books */
 return null}
export function available(board:string,cls:string,medium:string){return SUBJECTS.filter(s=>!!bookFor(board,cls,medium,s))}
export function findSection(b:Book,ch:number,sec:string){const c=b.chapters.find(x=>x.n===ch);const s=c?.sections.find(x=>x.n===sec);return c&&s?{c,s}:null}
export function bookIndex(){return BOOKS.map(b=>({board:b.board,class:b.class,subject:b.subject}))}
