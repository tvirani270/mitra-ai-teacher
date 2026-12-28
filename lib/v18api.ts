/** v18 client calls. Errors come back as a short code the screens turn into a friendly, translated message. */
export type ApiErr="off"|"cap"|"quota"|"busy"|"offline"|"bad"|"too-big";
export class V18Error extends Error{constructor(public code:ApiErr){super(code)}}
export async function call(path:string,opts:{body?:any,ms?:number,method?:string}={}){const c=new AbortController();const t=setTimeout(()=>c.abort(),opts.ms??45000);
 try{if(typeof navigator!=="undefined"&&navigator.onLine===false)throw new V18Error("offline");
  const r=await fetch(path,{method:opts.method||(opts.body?"POST":"GET"),headers:opts.body?{"content-type":"application/json"}:undefined,body:opts.body?JSON.stringify(opts.body):undefined,signal:c.signal});
  let d:any=null;try{d=await r.json()}catch{}
  if(!r.ok){const e=d?.error;throw new V18Error(e==="feature-off"?"off":e==="cap"?"cap":e==="quota"?"quota":e==="too-big"?"too-big":r.status===400||r.status===404?"bad":"busy")}
  return d}
 catch(e){if(e instanceof V18Error)throw e;throw new V18Error(typeof navigator!=="undefined"&&navigator.onLine===false?"offline":"busy")}
 finally{clearTimeout(t)}}
export function errText(e:unknown,d:{busy:string,quota:string,cap:string,off:string,needNet:string}){const c=e instanceof V18Error?e.code:"busy";return c==="off"?d.off:c==="cap"?d.cap:c==="quota"?d.quota:c==="offline"?d.needNet:d.busy}
/** Downscale an image to at most `max` px on its longest side and return JPEG base64 (keeps uploads far under Vercel's 4.5 MB body limit). */
export async function toJpeg(src:CanvasImageSource&{width:number,height:number},crop?:{x:number,y:number,w:number,h:number},max=1600,q=.86){const sx=crop?crop.x:0,sy=crop?crop.y:0,sw=crop?crop.w:src.width,sh=crop?crop.h:src.height;const sc=Math.min(1,max/Math.max(sw,sh));
 const c=document.createElement("canvas");c.width=Math.max(1,Math.round(sw*sc));c.height=Math.max(1,Math.round(sh*sc));const g=c.getContext("2d")!;g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.drawImage(src,sx,sy,sw,sh,0,0,c.width,c.height);const url=c.toDataURL("image/jpeg",q);return {data:url.split(",")[1],mimeType:"image/jpeg",url,w:c.width,h:c.height}}
/** Load a picked photo into a working canvas no larger than 2200 px (12 MP phone photos would otherwise eat memory on cheap phones). */
export async function loadPhoto(f:File):Promise<HTMLCanvasElement>{const url=URL.createObjectURL(f);try{const img=await new Promise<HTMLImageElement>((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error("img"));i.src=url});
 const sc=Math.min(1,2200/Math.max(img.naturalWidth,img.naturalHeight));const c=document.createElement("canvas");c.width=Math.round(img.naturalWidth*sc);c.height=Math.round(img.naturalHeight*sc);c.getContext("2d")!.drawImage(img,0,0,c.width,c.height);return c}finally{URL.revokeObjectURL(url)}}
