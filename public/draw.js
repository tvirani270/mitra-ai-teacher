/** Progressive SVG whiteboard: primitives appear stroke-by-stroke in sync with speech steps. */
const NS="http://www.w3.org/2000/svg";
// SVG presentation attributes are kebab-case (stroke-width, marker-end); these few are really camelCase.
const KEEP=new Set(["viewBox","pathLength","preserveAspectRatio","markerWidth","markerHeight","refX","refY","markerUnits","gradientUnits"]);
function el(name,attrs={},parent){
  const n=document.createElementNS(NS,name);
  for(const[k,v] of Object.entries(attrs))if(v!=null&&v!=="")n.setAttribute(KEEP.has(k)?k:k.replace(/[A-Z]/g,c=>"-"+c.toLowerCase()),v);
  if(parent)parent.appendChild(n);return n;
}
function pts(points){return(points||[]).map(p=>`${p[0]},${p[1]}`).join(" ")}

export function renderDrawing(spec,host){
  host.innerHTML="";
  const wrap=document.createElement("div");
  wrap.className="draw-board";
  wrap.style.cssText="width:100%;height:100%;display:flex;align-items:center;justify-content:center;position:relative";
  const svg=el("svg",{viewBox:spec.viewBox||"0 0 800 520",preserveAspectRatio:"xMidYMid meet"},null);
  svg.style.cssText="width:100%;height:100%;max-height:100%";
  // chalk grid subtle
  const defs=el("defs",{},svg);
  const m=el("marker",{id:"arr",markerWidth:10,markerHeight:10,refX:8,refY:3,orient:"auto"},defs);
  el("path",{d:"M0,0 L8,3 L0,6 Z",fill:"#fbbf24"},m);
  const gGrid=el("g",{opacity:"0.08"},svg);
  for(let x=40;x<800;x+=40)el("line",{x1:x,y1:0,x2:x,y2:560,stroke:"#fff",strokeWidth:1},gGrid);
  for(let y=40;y<560;y+=40)el("line",{x1:0,y1:y,x2:800,y2:y,stroke:"#fff",strokeWidth:1},gGrid);
  const layer=el("g",{id:"draw-layer"},svg);
  wrap.appendChild(svg);
  host.appendChild(wrap);

  const byStep={};
  (spec.primitives||[]).forEach(p=>{
    (byStep[p.step]=byStep[p.step]||[]).push(p);
  });
  const nodes=[];
  function make(p){
    const sw=p.strokeWidth||2.5, stroke=p.stroke||"#e5e7eb", fill=p.fill||"none";
    let node;
    if(p.kind==="line")node=el("line",{x1:p.x1,y1:p.y1,x2:p.x2,y2:p.y2,stroke,strokeWidth:sw,strokeLinecap:"round","stroke-dasharray":"1","stroke-dashoffset":"1",pathLength:1},layer);
    else if(p.kind==="arrow"){node=el("line",{x1:p.x1,y1:p.y1,x2:p.x2,y2:p.y2,stroke,strokeWidth:sw,strokeLinecap:"round",markerEnd:"url(#arr)","stroke-dasharray":"1","stroke-dashoffset":"1",pathLength:1},layer)}
    else if(p.kind==="polyline")node=el("polyline",{points:pts(p.points),fill:"none",stroke,strokeWidth:sw,strokeLinejoin:"round",strokeLinecap:"round","stroke-dasharray":"1","stroke-dashoffset":"1",pathLength:1},layer);
    else if(p.kind==="polygon")node=el("polygon",{points:pts(p.points),fill,stroke,strokeWidth:sw,strokeLinejoin:"round",opacity:0},layer);
    else if(p.kind==="rect"){
      const n=v=>Number.isFinite(+v)&&v!==null&&v!==""?+v:null;const X1=n(p.x1)??n(p.x),Y1=n(p.y1)??n(p.y),X2=n(p.x2),Y2=n(p.y2);
      const x=X2!=null&&X1!=null?Math.min(X1,X2):(X1??0), y=Y2!=null&&Y1!=null?Math.min(Y1,Y2):(Y1??0);
      const w=n(p.w)??n(p.width)??(X2!=null&&X1!=null?Math.abs(X2-X1):40), h=n(p.h)??n(p.height)??(Y2!=null&&Y1!=null?Math.abs(Y2-Y1):40);
      node=el("rect",{x,y,width:w,height:h,rx:4,fill,stroke,strokeWidth:sw,opacity:0},layer);
    }
    else if(p.kind==="path"&&typeof p.d==="string"&&p.d.length>3){
      const filled=fill&&fill!=="none";
      node=el("path",{d:p.d,fill,stroke,strokeWidth:sw,strokeLinejoin:"round",strokeLinecap:"round",...(filled?{opacity:0}:{"stroke-dasharray":"1","stroke-dashoffset":"1",pathLength:1})},layer);
      if(filled)p._fade=true;
    }
    else if(p.kind==="ellipse")node=el("ellipse",{cx:p.x,cy:p.y,rx:p.rx||p.r||30,ry:p.ry||(p.r?p.r*0.7:20),fill,stroke,strokeWidth:sw,opacity:0},layer);
    else if(p.kind==="circle")node=el("circle",{cx:p.x,cy:p.y,r:p.r||20,fill,stroke,strokeWidth:sw,opacity:0},layer);
    else if(p.kind==="dot")node=el("circle",{cx:p.x,cy:p.y,r:p.r||4,fill:stroke,opacity:0},layer);
    else if(p.kind==="arc"){
      const r=p.r||30, sa=(p.startAngle||0)*Math.PI/180, ea=(p.endAngle||90)*Math.PI/180;
      const x1=p.x+r*Math.cos(sa), y1=p.y+r*Math.sin(sa), x2=p.x+r*Math.cos(ea), y2=p.y+r*Math.sin(ea);
      const large=Math.abs((p.endAngle||90)-(p.startAngle||0))>180?1:0;
      node=el("path",{d:`M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`,fill:"none",stroke,strokeWidth:sw,strokeLinecap:"round","stroke-dasharray":"1","stroke-dashoffset":"1",pathLength:1},layer);
    }
    else if(p.kind==="angle"){
      const r=p.r||24, sa=(p.startAngle??0)*Math.PI/180, ea=(p.endAngle??90)*Math.PI/180;
      const x1=p.x+r*Math.cos(sa), y1=p.y+r*Math.sin(sa), x2=p.x+r*Math.cos(ea), y2=p.y+r*Math.sin(ea);
      node=el("path",{d:`M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`,fill:"none",stroke,strokeWidth:sw,"stroke-dasharray":"1","stroke-dashoffset":"1",pathLength:1},layer);
      // small square for right angle when ~90
      if(Math.abs(Math.abs((p.endAngle??90)-(p.startAngle??0))-90)<1){
        const s=r*0.55; const sq=el("path",{d:`M ${p.x+s} ${p.y} L ${p.x+s} ${p.y-s} L ${p.x} ${p.y-s}`,fill:"none",stroke,strokeWidth:2,opacity:0},layer);
        nodes.push({step:p.step,node:sq,mode:"fade"});
      }
    }
    else if(p.kind==="label"){
      node=el("text",{x:p.x,y:p.y,fill:fill==="none"||!fill?"#f3f4f6":fill,"font-size":(()=>{const vw=+(spec.viewBox||"0 0 800 520").split(/\s+/)[2]||800;/* at least ~12.5 px on screen, even in a 260 px phone panel */const px=Math.max(120,host.clientWidth||innerWidth||800),vh=+(spec.viewBox||"0 0 800 520").split(/\s+/)[3]||520,ph=Math.max(90,host.clientHeight||innerHeight||520),sc=Math.min(px/vw,ph/vh),need=Math.min(vw*0.075,12.5/sc);const lo=Math.max(26,vw*0.04,need),hi=Math.max(36,vw*0.055,lo);return Math.max(lo,Math.min(hi,p.fontSize||lo))})(),"font-family":"Manrope,Noto Sans Gujarati,Noto Sans Devanagari,sans-serif","font-weight":700,"text-anchor":"middle","dominant-baseline":"middle",stroke:"#0b1020","stroke-width":5,"paint-order":"stroke","stroke-linejoin":"round",opacity:0},layer);node.classList.add("dlbl");
      node.textContent=p.text||"";
    }
    else if(p.kind==="square-on-side"&&p.points?.length>=2){
      // build square outward from segment
      const [p0,p1]=p.points; const dx=p1[0]-p0[0], dy=p1[1]-p0[1];
      const nx=-dy, ny=dx; const len=Math.hypot(dx,dy)||1; const s=len; const ux=nx/len*s, uy=ny/len*s;
      const pts4=[[p0[0],p0[1]],[p1[0],p1[1]],[p1[0]+ux,p1[1]+uy],[p0[0]+ux,p0[1]+uy]];
      node=el("polygon",{points:pts(pts4),fill,stroke,strokeWidth:sw,opacity:0},layer);
    }
    else {
      node=el("g",{},layer);
    }
    const mode=(p._fade||p.kind==="ellipse"||p.kind==="label"||p.kind==="polygon"||p.kind==="rect"||p.kind==="circle"||p.kind==="dot"||p.kind==="square-on-side")?"fade":"stroke";
    if(p.dash&&node.setAttribute&&mode==="fade")node.setAttribute("stroke-dasharray",p.dash);nodes.push({step:p.step,node,mode,id:p.id});
    return node;
  }
  (spec.primitives||[]).forEach(make);
  // Keep labels readable: inside the board and not on top of each other.
  try{
    const vb=(spec.viewBox||"0 0 800 520").split(/\s+/).map(Number);const W=vb[2]||800,H=vb[3]||520;
    const labs=nodes.filter(n=>n.node.classList&&n.node.classList.contains("dlbl"));const placed=[];
    for(const n of labs){let b;try{b=n.node.getBBox()}catch{continue}if(!b||!b.width)continue;
      let x=+n.node.getAttribute("x"),y=+n.node.getAttribute("y");
      const fs=+n.node.getAttribute("font-size");if(b.width>W-20){n.node.setAttribute("font-size",Math.max(Math.max(16,W*0.03),fs*(W-20)/b.width));b=n.node.getBBox()}
      /* v15: work on the real text box (labels may be start/middle/end anchored); keep inside, then move by whole rows until nothing overlaps */
      let dx=0,dy=0,pad=0;if(b.x<6)dx=6-b.x;else if(b.x+b.width>W-6)dx=W-6-(b.x+b.width);if(b.y<6)dy=6-b.y;else if(b.y+b.height>H-6)dy=H-6-(b.y+b.height);
      pad=b.height*0.14;const R=(oy)=>({l:b.x+dx,t:b.y+dy+oy+pad,r:b.x+dx+b.width,b:b.y+dy+oy+b.height-pad});
      const hit=(q)=>q.t<2||q.b>H-2||placed.some(r=>q.l<r.r+4&&q.r>r.l-4&&q.t<r.b+2&&q.b>r.t-2);
      let oy=0,found=!hit(R(0));const st=b.height*0.75;if(!found)for(let k=1;k<16;k++){const o=(k%2?1:-1)*Math.ceil(k/2)*st;if(!hit(R(o))){oy=o;found=true;break}}
      /* no free row (a tall stack of labels on a short phone board): shrink this label a little and retry where it was */
      {const f0=+n.node.getAttribute("font-size"),x0=dx,y0=dy,b0=b;const sr=svg.getBoundingClientRect();const sc=Math.min(sr.width/W,sr.height/H)||1;const floor=11/sc;
       for(let s2=0;!found&&s2<3;s2++){const f2=(+n.node.getAttribute("font-size"))*0.88;if(f2<floor)break;n.node.setAttribute("font-size",f2.toFixed(1));b=n.node.getBBox();dx=b.x<6?6-b.x:b.x+b.width>W-6?W-6-(b.x+b.width):0;dy=y0;if(!hit(R(0))){oy=0;found=true}}
       if(!found){n.node.setAttribute("font-size",String(f0));b=b0;dx=x0;dy=y0;oy=0}}
      x+=dx;y+=dy+oy;n.node.setAttribute("x",x);n.node.setAttribute("y",y);placed.push(R(oy));}
  }catch(e){}

  // Initially hide stroke animations
  nodes.forEach(n=>{
    if(n.mode==="stroke"){n.node.style.strokeDasharray="1";n.node.style.strokeDashoffset="1"}
    else n.node.style.opacity="0";
  });

  const steps=(spec.steps||[]).map(s=>({...s,nodes:nodes.filter(n=>n.step===s.id)}));
  let cur=-1;

  function reveal(i,animate=true){
    if(i<0||i>=steps.length)return;
    // dim previous
    steps.forEach((s,si)=>{
      s.nodes.forEach(n=>{
        if(si<i){ const lbl=n.node.classList&&n.node.classList.contains("dlbl"); n.node.style.transition="opacity 300ms ease"; if(n.mode==="fade")n.node.style.opacity=lbl?"1":"0.85"; else {n.node.style.strokeDashoffset="0";n.node.style.opacity="0.85";} n.node.style.filter="none"; }
      });
    });
    const s=steps[i];
    s.nodes.forEach((n,j)=>{
      const delay=animate?j*180:0;
      setTimeout(()=>{
        if(n.mode==="stroke"){
          n.node.style.transition=`stroke-dashoffset ${animate?900:0}ms ease`;
          n.node.style.strokeDashoffset="0";
          n.node.style.filter="drop-shadow(0 0 6px #ffd16688)";
        }else{
          n.node.style.transition=`opacity ${animate?500:0}ms ease`;
          n.node.style.opacity="1";
          n.node.style.filter="drop-shadow(0 0 6px #ffd16666)";
        }
      },delay);
    });
    cur=i;
    return s;
  }

  function say(text){
    const t=(text||"").toLowerCase();
    let best=-1,bi=-1;
    steps.forEach((s,i)=>{
      const kws=[...(s.keywords||[]),s.label||"",s.caption||""].map(x=>String(x).toLowerCase());
      kws.forEach(k=>{ if(k.length<2)return; const at=t.lastIndexOf(k); if(at>best){best=at;bi=i;} });
    });
    if(bi>=0&&bi!==cur)reveal(bi,true);
  }

  function focus(part){
    const i=steps.findIndex(s=>s.id===part);
    if(i>=0)reveal(i,true);
  }

  // Auto-play: reveal step 0, then keep advancing so the full board appears
  // even when speech/TTS is delayed. Speech say/focus can still jump ahead.
  let autoTimer=null;
  function autoPlay(){
    clearTimeout(autoTimer);
    setTimeout(()=>reveal(0,true),180);
    let i=1;
    const tick=()=>{
      if(i>=steps.length)return;
      // only auto-advance if speech hasn't jumped past this step
      if(cur<i)reveal(i,true);
      i+=1;
      if(i<steps.length)autoTimer=setTimeout(tick,1600);
    };
    autoTimer=setTimeout(tick,1700);
  }
  autoPlay();

  return{reveal,say,focus,steps,title:spec.title,stop:()=>clearTimeout(autoTimer)};
}

export const DRAW_CSS=`
.draw-board{background:radial-gradient(ellipse at 50% 40%,#1a1f33 0%,#07080e 75%);border-radius:12px}
.draw-board svg text{paint-order:stroke;stroke:#0008;stroke-width:3px}
`;
