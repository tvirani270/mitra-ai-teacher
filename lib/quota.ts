// Remembers models that just hit a quota limit so later requests on this
// instance skip them for a while instead of wasting a round-trip.
const until=new Map<string,number>();
export const isQuota=(e:unknown)=>/quota|RESOURCE_EXHAUSTED/i.test(String(e));
export const coolDown=(model:string,ms=90000)=>{until.set(model,Date.now()+ms)};
export const cooling=(model:string)=>(until.get(model)||0)>Date.now();
/* Track per-model quota errors so a 429 on one model (e.g. a deprecated/preview alias) does not block healthy fallback models.
 * Only trigger projectCooling if 3+ distinct models fail with quota within 20 s. */
let projectUntil=0;
const quotaModels=new Map<string,number>();
export const projectQuota=(e:unknown)=>/exceeded your current quota/i.test(String(e));
export const noteQuota=(e:unknown,ms=25000,model="")=>{
 if(!projectQuota(e)&&!isQuota(e))return;
 const now=Date.now();
 if(model){quotaModels.set(model,now+20000);coolDown(model,90000)}
 for(const [m,exp] of quotaModels)if(exp<now)quotaModels.delete(m);
 if(quotaModels.size>=3)projectUntil=now+ms;
};
export const projectCooling=()=>projectUntil>Date.now();
/* v22: a model the key cannot use (404 "not found" / "no longer available to new users") is skipped for an hour on this instance,
 * so a key with a different model list (the test key, a new key) does not pay a wasted round-trip on every request. */
const goneUntil=new Map<string,number>();
export const isGone=(e:unknown)=>/\b404\b|NOT_FOUND|no longer available|is not found for API/i.test(String(e));
export const noteGone=(model:string,e:unknown)=>{if(model&&isGone(e))goneUntil.set(model,Date.now()+3600e3)};
export const gone=(model:string)=>(goneUntil.get(model)||0)>Date.now();
export class QuotaCooling extends Error{constructor(){super("quota-cooling (RESOURCE_EXHAUSTED, skipped)")}}
