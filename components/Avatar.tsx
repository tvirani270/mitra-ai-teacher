"use client";
import {useEffect,useRef} from "react";
import type {Vis} from "@/lib/viseme";
/** Layered canvas teacher rig: body plate, head on a neck pivot (nods, tilts), viseme mouth patches timed to speech, blinks, eased hand gestures (pointing toward the visual, open-palm beats). */
const VIS:Vis[]=["X","A","E","I","O","U","M"];
const ease=(x:number)=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
export default function Avatar({getViseme,getLevel,speaking,pointKey,beatKey,name="Mitra"}:{name?:string,getViseme:()=>Vis,getLevel:()=>number,speaking:boolean,pointKey:number,beatKey:number}){
 const cv=useRef<HTMLCanvasElement>(null);const st=useRef({speaking,point:-1e9,nod:-1e9,beat:-1e9,blink:0,nextBlink:2500,vis:"X" as Vis,prevVis:"X" as Vis,visT:0});
 st.current.speaking=speaking;
 useEffect(()=>{if(pointKey)st.current.point=performance.now()},[pointKey]);
 useEffect(()=>{if(beatKey)st.current.nod=performance.now()},[beatKey]);
 useEffect(()=>{const c=cv.current!;const x=c.getContext("2d")!;let raf=0,alive=true;(window as any).__avatar=st.current;const img:Record<string,HTMLImageElement>={};const soft:Record<string,HTMLCanvasElement>={};let rig:any;
  const load=(n:string)=>new Promise<void>(r=>{const i=new Image();i.onload=()=>r();i.onerror=()=>r();i.src="/avatar2/"+n+".webp";img[n]=i});
  const f=(now:number)=>{const s=st.current;const W=432,H=576;
   // viseme with tiny crossfade
   const v=getViseme();if(v!==s.vis){s.prevVis=s.vis;s.vis=v;s.visT=now}const xf=Math.min(1,(now-s.visT)/70);
   if(now>s.nextBlink){s.blink=now;s.nextBlink=now+2200+Math.random()*3600}const blinking=now-s.blink<140;
   const lv=getLevel();if(s.speaking&&now-s.beat>3200+Math.random()*2500&&now-s.point>2600&&lv>.08)s.beat=now;
   x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);
   // mirror body so she faces the visual (right)
   const br=Math.sin(now/900)*.004;const sway=Math.sin(now/2300)*(s.speaking?1.6:.8);
   x.setTransform(-1-br*0,0,0,1+br,W+sway,-H*br);
   x.drawImage(img.plate,0,0,W,H);
   // head: idle drift, talking micro-motion, nod on sentence start, look toward visual while pointing
   const nodP=(now-s.nod)/650;const nod=nodP>=0&&nodP<1?Math.sin(nodP*Math.PI)*3.2:0;
   const pp=(now-s.point)/1900;const look=pp>=0&&pp<1?Math.sin(Math.min(1,pp*2.2)*Math.PI/2)*(pp>.75?(1-pp)/.25:1)*4:0;
   const tilt=Math.sin(now/1700)*1.2+(s.speaking?Math.sin(now/430)*lv*2.2:0)+look; const pv=rig.head.pivot;
   x.save();x.translate(pv[0],pv[1]+nod*.6);x.rotate((tilt)*Math.PI/180);x.translate(0,nod*.9);x.translate(-pv[0],-pv[1]);
   x.drawImage(img.head,rig.head.x,rig.head.y,img.head.width,img.head.height);
   const mi=(n:Vis)=>soft[n==="U"?"O":n]||img["m_"+(n==="U"?"O":n)];x.globalAlpha=1;x.drawImage(mi(s.prevVis),rig.mouth.x,rig.mouth.y);x.globalAlpha=xf;x.drawImage(mi(s.vis),rig.mouth.x,rig.mouth.y);x.globalAlpha=1;
   if(blinking)x.drawImage(img.blink,rig.blink.x,rig.blink.y);x.restore();
   // hands (screen space; right side = toward visual)
   x.setTransform(1,0,0,1,0,0);
   const hand=(name:string,p:number,ax:number,rot0:number,rot1:number,up:number)=>{if(p<=0||p>=1)return;const inP=Math.min(1,p/.28),outP=p>.78?(p-.78)/.22:0;const k=ease(inP)*(1-ease(outP));const h=img[name];
    x.save();x.translate(ax,H+40+(1-k)*h.height*.95-up*k);x.rotate((rot0+(rot1-rot0)*k+Math.sin(now/260)*k*1.5)*Math.PI/180);x.drawImage(h,-h.width*.45,-h.height,h.width,h.height);x.restore()};
   raf=requestAnimationFrame(f)};
  (async()=>{rig=await (await fetch("/avatar2/rig.json")).json();await Promise.all(["plate","head","blink","hand_point","hand_open",...VIS.map(v=>"m_"+v)].map(load));
   // feather each mouth patch so no rectangular seam shows over the face; open shapes carry their own lip-free skin, so they use a tighter (harder) feather and the base smile corners never ghost through
   for(const v of VIS){const im=img["m_"+v];if(!im?.width)continue;const c2=document.createElement("canvas");c2.width=im.width;c2.height=im.height;const g=c2.getContext("2d")!;g.drawImage(im,0,0);g.globalCompositeOperation="destination-in";g.translate(im.width/2,im.height/2);g.scale(1,im.height/im.width);const gr=g.createRadialGradient(0,0,im.width*("AEIO".includes(v)?.4:.22),0,0,im.width*.5);gr.addColorStop(0,"#000");gr.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=gr;g.fillRect(-im.width/2,-im.width/2,im.width,im.width);soft[v]=c2}
   if(alive)raf=requestAnimationFrame(f)})();
  return()=>{alive=false;cancelAnimationFrame(raf)}},[getViseme,getLevel]);
 return <div className={`tavatar ${speaking?"talking":""}`} aria-label={name}><canvas ref={cv} width={432} height={576}/><span className="av-name">{name}</span></div>}
