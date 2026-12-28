import {projectCooling,noteQuota,QuotaCooling,noteGone,gone} from "@/lib/quota";
/** Tiny in-memory LRU for AI results on a warm server instance (same question + language + class = same visual). */
const M=new Map<string,{t:number,v:any}>();const MAX=300,TTL=6*3600e3;
export const ckey=(...p:any[])=>p.map(x=>String(x??"").toLowerCase().replace(/\s+/g," ").trim()).join("|").slice(0,600);
export function cget(k:string){const e=M.get(k);if(!e)return null;if(Date.now()-e.t>TTL){M.delete(k);return null}M.delete(k);M.set(k,e);return e.v}
export function cset(k:string,v:any){M.set(k,{t:Date.now(),v});while(M.size>MAX){const f=M.keys().next().value;if(f===undefined)break;M.delete(f)}}
/** Run a Gemini call with minimal thinking; if the model rejects the thinking setting, retry once without it.
 *  Gemini API rejects httpOptions.timeout < 10000 ms (400 INVALID_ARGUMENT), so always clamp to >= 10000 ms. */
export async function gen(ai:any,args:any,minimal:any){
 if(projectCooling())throw new QuotaCooling();
 if(gone(args.model))throw new Error("404 model not available for this key (skipped)");
 const cfg={...args.config};
 if(cfg.httpOptions?.timeout!=null)cfg.httpOptions={...cfg.httpOptions,timeout:Math.max(10000,cfg.httpOptions.timeout)};
 try{return await ai.models.generateContent({...args,config:{...cfg,thinkingConfig:{thinkingLevel:minimal}}})}
 catch(e){noteQuota(e,25000,args.model);noteGone(args.model,e);if(/thinking/i.test(String(e))&&!/429|503/.test(String(e)))return await ai.models.generateContent({...args,config:cfg});throw e}
}
