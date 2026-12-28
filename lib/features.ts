/** v18 feature kill switches, daily caps and token logging.
 * Each feature is ON unless its env var is "0", "off", "false" or "no". A switched-off feature's APIs answer 403 {error:"feature-off"} and the app hides it.
 * Caps count AI calls per IST day in the Vercel runtime cache (shared by the region's instances; in-memory when run locally). */
import {getCache} from "@vercel/functions";
export type Feature="solver"|"syllabus"|"exam"|"offline"|"results"|"voiceLock"|"mathBoard"|"sayFix"|"fastVoice"|"oneVoice";
/* v22 switches: voiceLock (one voice per answer language), mathBoard (maths always on the step board), sayFix (speech normaliser for numbers, units, formulas), fastVoice (smaller first spoken piece), oneVoice (ONE teacher voice for the whole session: the same voice in Gujarati, Hindi and English, typed and mic) */
export const FEATURES:Feature[]=["solver","syllabus","exam","offline","results","voiceLock","mathBoard","sayFix","fastVoice","oneVoice"];
const ENV:Record<Feature,string>={solver:"FEATURE_SOLVER",syllabus:"FEATURE_SYLLABUS",exam:"FEATURE_EXAMPREP",offline:"FEATURE_OFFLINE",results:"FEATURE_RESULTS",voiceLock:"FEATURE_VOICELOCK",mathBoard:"FEATURE_MATHBOARD",sayFix:"FEATURE_SAYFIX",fastVoice:"FEATURE_FASTVOICE",oneVoice:"FEATURE_ONEVOICE"};
const CAP_ENV:Partial<Record<Feature,[string,number]>>={solver:["CAP_SOLVER",300],syllabus:["CAP_SYLLABUS",60],exam:["CAP_EXAMPREP",400]};
export function featureOn(f:Feature){const v=String(process.env[ENV[f]]??"").trim().toLowerCase();return !["0","off","false","no"].includes(v)}
export function flags(){return Object.fromEntries(FEATURES.map(f=>[f,featureOn(f)])) as Record<Feature,boolean>}
export function capOf(f:Feature){const c=CAP_ENV[f];if(!c)return 0;const n=Number(process.env[c[0]]);return Number.isFinite(n)&&n>=0&&String(process.env[c[0]]??"").trim()!==""?Math.floor(n):c[1]}
export const featureOff=()=>Response.json({error:"feature-off"},{status:403,headers:{"cache-control":"no-store"}});
export const capReached=()=>Response.json({error:"cap"},{status:429,headers:{"cache-control":"no-store"}});
/** Today's date in India (caps reset at IST midnight). */
export const today=()=>new Date(Date.now()+5.5*3600e3).toISOString().slice(0,10);
const mem=new Map<string,any>();
let rc:ReturnType<typeof getCache>|null=null;
function cache(){try{return rc??=getCache({namespace:"mitra-v18"})}catch{return null}}
export async function cacheGet<T=any>(k:string):Promise<T|null>{if(mem.has(k))return mem.get(k);try{const v=await cache()?.get(k);if(v!=null){mem.set(k,v);return v as T}}catch{}return null}
export async function cacheSet(k:string,v:any,ttl=30*86400){mem.set(k,v);if(mem.size>500){const f=mem.keys().next().value;if(f!==undefined)mem.delete(f)}try{await cache()?.set(k,v,{ttl,name:""})}catch{}}
async function counter(k:string){try{const v=await cache()?.get(k);if(typeof v==="number")return v}catch{}return Number(mem.get(k)||0)}
/** True when this feature may make one more AI call today (does not count it). */
export async function underCap(f:Feature){const cap=capOf(f);if(!cap)return true;return (await counter(`cap:${f}:${today()}`))<cap}
/** Count one AI call and log its tokens: `[usage] {"feature":..,"model":..,"in":..,"out":..}` in the Vercel runtime logs. */
export async function logUsage(f:Feature,model:string,u:any,extra:Record<string,any>={}){
 const tin=Number(u?.promptTokenCount||0),tout=Number(u?.candidatesTokenCount||0)+Number(u?.thoughtsTokenCount||0);
 console.log("[usage] "+JSON.stringify({feature:f,model,in:tin,out:tout,...extra}));
 const d=today();const k=`cap:${f}:${d}`,tk=`tok:${f}:${d}`;
 const n=(await counter(k))+1;mem.set(k,n);try{await cache()?.set(k,n,{ttl:2*86400,name:""})}catch{}
 let t:any=mem.get(tk);try{t=(await cache()?.get(tk))||t}catch{}t={calls:(t?.calls||0)+1,in:(t?.in||0)+tin,out:(t?.out||0)+tout};mem.set(tk,t);try{await cache()?.set(tk,t,{ttl:8*86400,name:""})}catch{}}
export async function usageToday(d=today()){const out:Record<string,any>={};for(const f of FEATURES){const cap=capOf(f);let t:any=null;try{t=await cache()?.get(`tok:${f}:${d}`)}catch{}t=t||mem.get(`tok:${f}:${d}`)||{calls:0,in:0,out:0};out[f]={on:featureOn(f),cap:cap||null,calls:await counter(`cap:${f}:${d}`),tokensIn:t.in,tokensOut:t.out}}return {date:d,features:out}}
