/** Shared Gemini JSON helper for the v18 features: model fallback with quota cool-down, strict JSON output, usage logging per feature. */
import {GoogleGenAI} from "@google/genai";
import {decodeGeminiSecret} from "@/lib/secret";
import {isQuota,coolDown,cooling,noteQuota,noteGone,gone} from "@/lib/quota";
import {logUsage,type Feature} from "@/lib/features";
export const LITE=["gemini-3.1-flash-lite","gemini-3.5-flash-lite","gemini-flash-lite-latest"];
export const STRONG=["gemini-3-flash-preview","gemini-3.5-flash","gemini-flash-latest"];
export function ai(){const key=decodeGeminiSecret()||process.env.GEMINI_API_KEY||"";if(!key)return null;
 /* GEMINI_BASE_URL is only set by the local test harness (a mock Gemini server); production talks to Google. */
 return new GoogleGenAI({apiKey:key,...(process.env.GEMINI_BASE_URL?{httpOptions:{baseUrl:process.env.GEMINI_BASE_URL}}:{})})}
export class AiBusy extends Error{constructor(public quota=false){super("busy")}}
export async function genJSON<T=any>(o:{feature:Feature,models:string[],parts:any[],system?:string,schema?:any,temperature?:number,timeout?:number,budget?:number,tag?:string}):Promise<{data:T,model:string}>{
 const g=ai();const end=o.budget?Date.now()+o.budget:0;if(!g)throw new AiBusy();let lastQuota=false;
 for(let i=0;i<o.models.length;i++){const model=o.models[i];if(gone(model)||cooling(model)&&i<o.models.length-1)continue;
  const left=end?end-Date.now():Infinity;if(left<8000)break;
  try{const t0=Date.now();
   const r=await g.models.generateContent({model,contents:[{role:"user",parts:o.parts}],config:{...(o.system?{systemInstruction:o.system}:{}),responseMimeType:"application/json",...(o.schema?{responseSchema:o.schema}:{}),temperature:o.temperature??.3,httpOptions:{timeout:Math.max(10000,Math.min(o.timeout??30000,left))}}});
   const txt=(r.text||"").trim().replace(/^```(?:json)?\s*|\s*```$/g,"");const data=JSON.parse(txt);
   await logUsage(o.feature,model,r.usageMetadata,{tag:o.tag||"",ms:Date.now()-t0});
   return {data,model}}
  catch(e){noteQuota(e,25000,model);noteGone(model,e);const q=isQuota(e);lastQuota=lastQuota||q;console.error("[gen]",o.feature,model,String(e).slice(0,160));if(q)coolDown(model)}}
 throw new AiBusy(lastQuota)}
export const busyResp=(e:unknown)=>Response.json({error:e instanceof AiBusy&&e.quota?"quota":"busy"},{status:503,headers:{"cache-control":"no-store"}});
export const LANG_NAME:Record<string,string>={gu:"Gujarati",hi:"Hindi",en:"English"};
export const normLang=(l:any)=>l==="gu"||l==="hi"?l:"en";
export function hash(s:string){let h1=0x811c9dc5,h2=0x01000193;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);h1=Math.imul(h1^c,16777619)>>>0;h2=Math.imul(h2^c,2246822507)>>>0}return h1.toString(36)+h2.toString(36)}
