/** v18 D: saved lessons in IndexedDB (text, visual spec, the teacher's voice with word timings). 3D model files go to Cache Storage. */
export type SavedAudio={text:string,part?:string,mime:string,data:Blob,words?:any,engine:string};
export type OfflineLesson={id:string,title:string,lang:string,at:number,messages:{role:"student"|"teacher",text:string}[],visual?:any,audio:SavedAudio[],bytes:number,complete:boolean,durationMs?:number,pack?:string};
const DB="mitra-offline",ST="lessons";
function open():Promise<IDBDatabase>{return new Promise((res,rej)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{const db=r.result;if(!db.objectStoreNames.contains(ST))db.createObjectStore(ST,{keyPath:"id"})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function tx<T>(mode:IDBTransactionMode,f:(s:IDBObjectStore)=>IDBRequest<any>|void):Promise<T>{const db=await open();return new Promise((res,rej)=>{const t=db.transaction(ST,mode);const s=t.objectStore(ST);const r=f(s);let out:any;if(r)r.onsuccess=()=>{out=r.result};t.oncomplete=()=>{db.close();res(out)};t.onerror=()=>{db.close();rej(t.error)};t.onabort=()=>{db.close();rej(t.error||new Error("abort"))}})}
export const listLessons=async():Promise<OfflineLesson[]>=>{try{const a=await tx<OfflineLesson[]>("readonly",s=>s.getAll());return (a||[]).sort((x,y)=>y.at-x.at)}catch{return []}};
export const getLesson=(id:string)=>tx<OfflineLesson|undefined>("readonly",s=>s.get(id));
export const putLesson=(l:OfflineLesson)=>tx<void>("readwrite",s=>s.put(l));
export const delLesson=(id:string)=>tx<void>("readwrite",s=>s.delete(id));
export const MEDIA_CACHE="mitra-offline-media";
/** The same answer saved twice keeps one copy: the id comes from the text. */
export function lessonId(text:string){let h=5381;for(let i=0;i<text.length;i++)h=((h<<5)+h+text.charCodeAt(i))|0;return "L"+(h>>>0).toString(36)+text.length.toString(36)}
export async function storageInfo(){try{const e=await navigator.storage?.estimate?.();return {used:e?.usage||0,quota:e?.quota||0}}catch{return {used:0,quota:0}}}
export async function persist(){try{return await navigator.storage?.persist?.()}catch{return false}}
/** Media (GLB models, textures) a visual needs offline. */
export function mediaFor(v:any,lib:Record<string,any>|null):string[]{if(!v)return [];const out:string[]=[];if(v.type==="model"&&lib&&lib[v.key]?.file)out.push(`/m/${lib[v.key].file}.glb`);return out}
export async function cacheMedia(urls:string[]){if(!urls.length)return 0;const c=await caches.open(MEDIA_CACHE);let bytes=0;for(const u of urls){const hit=await c.match(u);if(hit){bytes+=Number(hit.headers.get("content-length")||0);continue}const r=await fetch(u);if(!r.ok)throw new Error("media "+r.status);const b=await r.clone().blob();bytes+=b.size;await c.put(u,r)}return bytes}
