import {fixScriptJson} from "@/lib/script";
import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { ckey, cget, cset, gen } from "@/lib/cache";
import { isQuota, coolDown, cooling, noteGone, noteQuota } from "@/lib/quota";
import { fixScript } from "@/lib/script";
import { Profile } from "@/lib/teacher";
import { decodeGeminiSecret } from "@/lib/secret";
import { ruleScene, NOT_BAR_MAGNET } from "@/lib/scene3dRules";
export const runtime="nodejs"; export const maxDuration=35;
/** Hero realistic presets + universal custom_3d sculpted 3D studio builder in public/kit3d.js. */
const KEYS:Record<string,string[]>={
 solar_system:["sun","mercury","venus","earth","mars","jupiter","saturn","uranus","neptune","orbit"],
 planet:["sun","moon","mercury","venus","earth","mars","jupiter","saturn","uranus","neptune","axis","atmosphere","rings"],
 bohr_atom:["nucleus","proton","neutron","electron","shell_1","shell_2","shell_3","shell_4"],
 molecule:["hydrogen","oxygen","carbon","nitrogen","chlorine","sodium","sulphur","fluorine","bromine","bond","angle"],
 dc_motor:["magnet_n","magnet_s","coil","split_ring","axle","brush","battery","current","field"],
 bar_magnet:["north_pole","south_pole","magnet","field_line","iron_filings","compass"],
 volcano:["crater","magma_chamber","vent","lava","ash_cloud","rock_layers"],
 earth_layers:["crust","mantle","outer_core","inner_core"],
 solid:["vertex","face","edge","length","breadth","height","radius","slant_height","base"],
 car:["engine","radiator","battery","wheels","brakes","cabin","chassis","lights","exhaust"],
 vidhansabha:["dome","chamber","portico","wings","steps","flag","plinth"],
 rocket:["nose","stage2","stage1","boosters","fins","nozzle"],
 airplane:["cockpit","fuselage","wings","engines","tail","gear"],
 taj_mahal:["dome","arch","minaret","chhatri","plinth","pool"],
 electric_circuit:["battery","switch","bulb","wire","current"],
 water_cycle:["sun","ocean","evaporation","cloud","rain","river"],
 photosynthesis:["sun","leaf","chloroplast","water","co2","oxygen"],
 optics:["source","lens","incident","refracted","focus"],
 helicopter:["rotor","cabin","engine","tail_boom","skids"],
 camera:["body","lens","shutter","viewfinder"],
 submarine:["hull","ballast","tower","propeller"],
 speaker:["magnet","coil","cone","basket","spider"],
 wind_turbine:["blades","hub","gearbox","generator","tower"],
 battery:["casing","rod","cap","paste","current"],
 pulley:["wheel","axle","rope","load","effort"],
 lever:["fulcrum","beam","load","effort"],
 plant:["roots","stem","leaves","flower"],
};
const PLANETS=["mercury","venus","earth","mars","jupiter","saturn","uranus","neptune"];
const ELEMENTS=["H","He","Li","Be","B","C","N","O","F","Ne","Na","Mg","Al","Si","P","S","Cl","Ar","K","Ca"];
const NEUT=[0,2,4,5,6,6,7,8,10,10,12,12,14,14,16,16,18,22,20,20];
const shellsOf=(z:number)=>{const o:number[]=[];let r=z;for(const cap of [2,8,8,2]){if(r<=0)break;const t=Math.min(cap,r);o.push(t);r-=t}return o};
const VAL:Record<string,number>={H:1,O:2,N:3,C:4,S:2,F:1,Cl:1,Br:1,I:1,P:3,B:3,Si:4,Na:1,K:1,Mg:2,Ca:2,Al:3};
function moleculeOk(atoms:{el:string,pos:number[]}[],bonds:number[][]){const n=atoms.length;const d=(i:number,j:number)=>Math.hypot(...atoms[i].pos.map((v,k)=>v-atoms[j].pos[k]));
 for(const [i,j] of bonds){if(i<0||j<0||i>=n||j>=n||i===j)return false;const L=d(i,j);if(L<.7||L>2.6)return false}
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(d(i,j)<.6)return false;
 const sum=new Array(n).fill(0);for(const [i,j,o] of bonds){sum[i]+=o||1;sum[j]+=o||1}for(let i=0;i<n;i++){const v=VAL[atoms[i].el];if(v!=null&&sum[i]!==v&&!(atoms[i].el==="S"&&[2,4,6].includes(sum[i]))&&!(atoms[i].el==="N"&&sum[i]===4)&&!(atoms[i].el==="P"&&sum[i]===5))return false}
 const seen=new Set([0]);let ch=true;while(ch){ch=false;for(const [i,j] of bonds){if(seen.has(i)!==seen.has(j)){seen.add(i);seen.add(j);ch=true}}}return seen.size===n}
const FORMULAS=["H2O","CO2","CH4","NH3","O2","N2","H2","HCl","CO","NaCl"];
const SHAPES=["cube","cuboid","cylinder","cone","sphere","hemisphere","pyramid","prism","frustum"];
const CUSTOM_TYPES=new Set(["box","rbox","openbox","wheel","gear","spring","propeller","cylinder","sphere","dome","cone","torus","arch","lathe","extrude","tube","terrain"]);
const CUSTOM_MATS=new Set(["painted","plastic","steel","silver","darksteel","copper","brass","gold","sandstone","marble","wood","glass","acrylic","rubber","foliage","emissive"]);
const CUSTOM_TEX=new Set(["wood","brick","stone","brushed","carbon","grass","water","circuit","screen","bark"]);

function prompt(p:Profile,q:string,topic:string,teacher:string){
 const lang=p?.language==="Match my speech"?"the language of the question":p?.language||"English";
 return `You are an expert 3D Industrial & Scientific Model Designer for a Class ${p?.grade||"8"} ${p?.board||""} lesson. Return ONLY valid JSON.
First, check if a built-in hero animated 3D preset matches directly:
- solar_system: Sun & orbiting planets (params.planets optional lowercase list).
- planet: Single body (sun|moon|mercury|venus|earth|mars|jupiter|saturn|uranus|neptune). Use for day/night or rotation.
- bohr_atom: Bohr atom shells (params.element symbol H..Ca).
- molecule: 3D ball-and-stick molecule (params.formula one of ${FORMULAS.join(", ")}, or atoms+bonds).
- dc_motor: Rotating DC motor coil between magnets, commutator, brushes, battery.
- bar_magnet: Bar magnet with field lines, iron filings, compasses (NEVER for horseshoe/electromagnet).
- volcano: Cutaway volcano with magma chamber, vents, lava streams, ash plume.
- earth_layers: Cutaway Earth sphere showing crust, mantle, outer core, inner core.
- electric_circuit: Lab circuit board with dry cell battery, knife switch, copper wires, glowing bulb & electron flow.
- water_cycle: 3D mountain-to-ocean landscape with evaporation steam, clouds, rain, river.
- photosynthesis: 3D arched leaf cutaway, soil & roots, water xylem flow, stacked chloroplasts, CO2/O2 molecules.
- optics: Glass prism spectrum OR biconvex lens converging light rays to focal point (params.mode:"prism"|"lens").
- helicopter: Detailed rotorcraft with teardrop canopy cabin, spinning main rotor, tail boom & skids.
- camera: Detailed DSLR camera with sculpted grip, telephoto lathe barrel, glass element, pentaprism, shutter & sensor.
- submarine: Streamlined hull with cutaway translucent ballast tanks, conning tower, periscope & spinning propeller.
- battery: Cutaway dry cell showing zinc casing, electrolyte paste, carbon rod, positive brass cap & electron flow.
- pulley: Gantry stand with spinning grooved wheel, taut rope, lifting load weight & effort arrow.
- lever: Balanced beam pivoting on a triangular fulcrum with load weight & effort arrow.
- plant: Potted flowering plant showing roots, xylem water transport, leaves & bloom.
- speaker, wind_turbine: Cutaway loudspeaker & wind turbine generator.
- car, vidhansabha, taj_mahal, rocket, airplane: Hero engineering/architectural scenes.
- solid: Maths 3D solid (params.shape one of ${SHAPES.join("|")}).

- custom_3d: For EVERY OTHER physical object, vehicle (bicycle/motorcycle/tractor/bus), machine, anatomy, or apparatus!
  CRITICAL QUALITY & COMPOSITE PART RULES — output STRICT valid JSON with double-quoted keys ONLY! Build a clean, realistic open/cutaway 3D object using **10 to 26 aligned parts**:
  1. USE SPECIALIZED MECHANICAL TYPES (NEVER FAKE WHEELS OR SOLID ENCLOSURES!):
     - "wheel": COMPLETE upright vertical tire + alloy rim + spokes + brake disc! ALWAYS use "type":"wheel" for ANY vehicle/bicycle/motorcycle/tractor/bus wheel! Set "r" (radius, keep center "y"=r so bottom touches ground!), "w" (width), "axis":"z" when vehicle length runs along X OR "axis":"x" when vehicle length runs along Z, and optional "spokes":6. NEVER build vehicle wheels out of cylinder + torus!
     - "openbox": Hollow cutaway housing/cabin (floor + back + left wall + roof, wide open to front-right camera)! ALWAYS use "type":"openbox" (or "mat":"glass") for buses, cabins, refrigerators, engines, or housings containing seats/stairs/pistons/batteries — NEVER seal internals inside opaque "box"/"rbox"!
     - "gear" ("r","h","teeth","axis":"x"|"y"|"z"), "spring" ("r","h","turns","t","axis"), "propeller" ("r","blades","axis") for mechanical parts!
  2. BASIC COORDINATES (THREE.JS):
     - +Y is UP, +X is right, +Z is front toward the viewer.
     - "cylinder", "cone", "lathe" align around +Y vertical by default (set "rx":90 to point along +Z, or "rz":90 to point along +X).
     - "torus" stands upright in XY facing +Z by default (set "rx":90 ONLY to lie flat horizontal on ground XZ).
     - For outer cylindrical shrouds/casings around internal rotors/coils, set BOTH "openEnded":true AND "arc":3.9 (or "mat":"glass").
  3. SHORT LABELS ONLY (<= 24 chars, NEVER sentences!): Every "partLabel" and "labels[].text" MUST be a short 2–3 word noun phrase (e.g. "Front wheel", "Drive chain", "Steel frame") and NEVER repeat the same label on two parts!
  4. VALID JSON EXAMPLE (Cutaway Bicycle using "wheel" + "gear" + "tube" — note "axis":"z" on upright wheels facing sideways along X):
     "params":{"shapes":[{"type":"wheel","x":-0.95,"y":0.42,"z":0,"r":0.42,"w":0.08,"spokes":8,"axis":"z","partKey":"rear_wheel","partLabel":"Rear wheel"},{"type":"wheel","x":0.95,"y":0.42,"z":0,"r":0.42,"w":0.08,"spokes":8,"axis":"z","partKey":"front_wheel","partLabel":"Front wheel"},{"type":"gear","mat":"steel","x":0,"y":0.42,"z":0.06,"r":0.16,"h":0.04,"teeth":14,"axis":"z","partKey":"chainring","partLabel":"Pedal crankset"},{"type":"tube","mat":"painted","color":"#e53935","r":0.035,"pts":[[-0.95,0.42,0],[-0.25,0.92,0],[0.78,0.92,0],[0,0.42,0],[-0.95,0.42,0]],"partKey":"frame","partLabel":"Tubular frame"},{"type":"tube","mat":"steel","r":0.03,"pts":[[0.95,0.42,0],[0.75,1.08,0],[0.75,1.15,-0.25],[0.75,1.15,0.25]],"partKey":"handle","partLabel":"Handlebar & fork"},{"type":"rbox","mat":"rubber","x":-0.28,"y":1.06,"z":0,"w":0.28,"h":0.08,"d":0.16,"partKey":"seat","partLabel":"Saddle seat"},{"type":"tube","mat":"brass","r":0.018,"pts":[[0,0.56,0.06],[-0.95,0.50,0.06],[-0.95,0.34,0.06],[0,0.28,0.06]],"closed":true,"partKey":"chain","partLabel":"Drive chain"}]}
     Keep base around y >= 0, size within [-2.5, 2.5] in X/Z, height 0..3.6 in Y. Include 4–7 partKey/partLabel pins (in ${lang}).
Only set use3d=false for non-physical abstract topics better taught without a 3D mesh (grammar, poetry, pure arithmetic/algebra equations, historical timelines/wars/treaties, political concepts, or numeric pH/reaction-equation formulas).

Question: ${q}
${topic&&topic!==q?"Topic: "+topic+"\n":""}${teacher?"Teacher context: "+teacher.slice(0,550)+"\n":""}
JSON output (when preset is "custom_3d", put all geometry items in "params.shapes"):
{"use3d":boolean,"preset":"<preset or custom_3d or none>","title":"2-5 words in ${lang}","params":{"shapes":[...]},"labels":[{"key":"...","text":"label in ${lang}"}]}`;
}

function sanitizeCustomShapes(raw:any[]):{shapes:any[],count:number}{
 const out:any[]=[];let count=0;
 const n=(x:any,a:number,b:number,def:number)=>Number.isFinite(+x)?Math.min(b,Math.max(a,+x)):def;
 const num=(x:any,a:number,b:number)=>Number.isFinite(+x)?Math.min(b,Math.max(a,+x)):undefined;
 for(const sh of raw.slice(0,72)){
  if(!sh||typeof sh!=="object")continue;
  const type=String(sh.type||"rbox").toLowerCase();
  if(!CUSTOM_TYPES.has(type))continue;
  const o:any={type,mat:CUSTOM_MATS.has(String(sh.mat||"").toLowerCase())?String(sh.mat).toLowerCase():"painted"};
  if(typeof sh.tex==="string"&&CUSTOM_TEX.has(sh.tex.toLowerCase()))o.tex=sh.tex.toLowerCase();
  if(typeof sh.color==="string"&&/^#[0-9a-f]{6}$/i.test(sh.color))o.color=sh.color;
  o.x=n(sh.x,-5,5,0);o.y=n(sh.y,-3,6,0);o.z=n(sh.z,-5,5,0);
  if(sh.w!=null)o.w=n(sh.w,.03,10,1);if(sh.h!=null)o.h=n(sh.h,.02,10,1);if(sh.d!=null)o.d=n(sh.d,.02,10,1);
  if(sh.r!=null)o.r=n(sh.r,.005,4,.3);if(sh.rt!=null)o.rt=n(sh.rt,.008,4,.3);if(sh.rb!=null)o.rb=n(sh.rb,.008,4,.3);
  if(sh.R!=null)o.R=n(sh.R,.04,4,.5);if(sh.t!=null)o.t=n(sh.t,.02,2,.12);if(sh.arc!=null)o.arc=n(sh.arc,.1,6.29,6.283);
  if(sh.rx!=null)o.rx=n(sh.rx,-180,180,0);if(sh.ry!=null)o.ry=n(sh.ry,-180,180,0);if(sh.rz!=null)o.rz=n(sh.rz,-180,180,0);
  const sx=num(sh.sx,.05,8),sy=num(sh.sy,.05,8),sz=num(sh.sz,.05,8);
  if(sx)o.sx=sx;if(sy)o.sy=sy;if(sz)o.sz=sz;
  if(sh.openEnded)o.openEnded=true;
  if(["x","y","z"].includes(String(sh.axis||"").toLowerCase()))o.axis=String(sh.axis).toLowerCase();
  if(["front","side","top"].includes(String(sh.open||"").toLowerCase()))o.open=String(sh.open).toLowerCase();
  if(sh.teeth!=null)o.teeth=Math.round(n(sh.teeth,6,28,12));
  if(sh.turns!=null)o.turns=Math.round(n(sh.turns,2,14,5));
  if(sh.blades!=null)o.blades=Math.round(n(sh.blades,2,6,3));
  if(sh.spokes!=null)o.spokes=Math.round(n(sh.spokes,3,10,5));
  if(sh.arcStart!=null)o.arcStart=n(sh.arcStart,0,6.29,0);
  if(sh.bevel===false)o.bevel=false;
  if(sh.mirrorX)o.mirrorX=true;
  if(sh.mirrorZ)o.mirrorZ=true;
  if(sh.radialN!=null){o.radialN=Math.round(n(sh.radialN,2,24,4));o.radialR=n(sh.radialR,0,5,.5)}
  if(sh.repeatN!=null&&Array.isArray(sh.repeatStep)){o.repeatN=Math.round(n(sh.repeatN,2,24,2));o.repeatStep=sh.repeatStep.slice(0,3).map((v:any)=>n(v,-4,4,0))}
  if(Array.isArray(sh.spin)&&sh.spin.length===3)o.spin=sh.spin.map((v:any)=>n(v,-15,15,0));
  if(sh.bob!=null)o.bob=n(sh.bob,.01,.5,.08);
  if(sh.pulse)o.pulse=true;
  if(Array.isArray(sh.pts)){
   if(type==="tube")o.pts=sh.pts.slice(0,24).filter((q:any)=>Array.isArray(q)&&q.length>=3).map((q:any)=>[n(q[0],-5,5,0),n(q[1],-5,5,0),n(q[2],-5,5,0)]);
   else o.pts=sh.pts.slice(0,28).filter((q:any)=>Array.isArray(q)&&q.length>=2).map((q:any)=>[n(q[0],-5,5,0),n(q[1],-5,5,0)]);
  }
  if(Array.isArray(sh.holes)&&type==="extrude"){
   o.holes=sh.holes.slice(0,4).filter((hl:any)=>Array.isArray(hl)&&hl.length>=3).map((hl:any)=>hl.slice(0,20).map((q:any)=>[n(q[0],-5,5,0),n(q[1],-5,5,0)]));
  }
  if(sh.partKey&&sh.partLabel){
   o.partKey=String(sh.partKey).toLowerCase().replace(/[^a-z0-9_]/g,"").slice(0,24);
   o.partLabel=fixScript(String(sh.partLabel).replace(/[<>]/g,"")).slice(0,28);
  }
  out.push(o);
  count+=(o.radialN||o.repeatN||1)*(o.mirrorX?2:1)*(o.mirrorZ?2:1);
 }
 return {shapes:out,count};
}

function sanitize(d:any,q=""){
 const preset=String(d?.preset||"");
 if(!d?.use3d)return null;
 if(preset==="custom_3d"){
  const rawArr=Array.isArray(d?.params?.shapes)?d.params.shapes:Array.isArray(d?.params?.parts)?d.params.parts:Array.isArray(d?.shapes)?d.shapes:Array.isArray(d?.parts)?d.parts:[];
  const {shapes,count}=sanitizeCustomShapes(rawArr);
  if(shapes.length<4&&count<4)return null;
  const labels:Record<string,string>={};
  for(const l of (Array.isArray(d.labels)?d.labels:[])){
   const k=String(l?.key||"").toLowerCase().trim();const t=fixScript(String(l?.text||"").replace(/[<>]/g,"").trim()).slice(0,28);
   if(k&&t)labels[k]=t;
  }
  for(const sh of shapes){if(sh.partKey&&sh.partLabel&&!labels[sh.partKey])labels[sh.partKey]=sh.partLabel}
  return {preset:"custom_3d",title:fixScript(String(d.title||"").replace(/[<>]/g,"")).slice(0,60),params:{shapes},labels};
 }
 if(!KEYS[preset])return null;
 if(preset==="bar_magnet"&&NOT_BAR_MAGNET.test(q))return null;
 const p=d.params||{},o:any={};
 const num=(x:any,a:number,b:number)=>Number.isFinite(+x)?Math.min(b,Math.max(a,+x)):undefined;
 if(preset==="solar_system"&&Array.isArray(p.planets)){const l=p.planets.map((x:any)=>String(x).toLowerCase()).filter((x:string)=>PLANETS.includes(x));if(l.length)o.planets=l}
 if(preset==="planet"){const b=String(p.body||"earth").toLowerCase();o.body=[...PLANETS,"sun","moon"].includes(b)?b:"earth";if(p.moon===false)o.moon=false}
 if(preset==="optics"&&p.mode){o.mode=p.mode==="prism"?"prism":"lens"}
 if(preset==="bohr_atom"){const e=String(p.element||"").replace(/[^A-Za-z]/g,"");const z=ELEMENTS.indexOf(e.charAt(0).toUpperCase()+e.slice(1).toLowerCase());if(z>=0)o.element=ELEMENTS[z];else{const pr=num(p.protons,1,20);if(!pr)return null;o.protons=Math.round(pr)}
  {const z=o.element?ELEMENTS.indexOf(o.element)+1:o.protons;o.shells=shellsOf(z);const iso=/isotope|deuterium|tritium|-\s?\d{1,2}\b|\b\d{1,2}\s?(c|n|o|h|u)\b/i.test(q);o.neutrons=iso&&p.neutrons!=null?Math.round(num(p.neutrons,0,30)||0):NEUT[z-1]}if(p.jump)o.jump=true}
 if(preset==="molecule"){const f=String(p.formula||"").replace(/[^A-Za-z0-9]/g,"");const hit=FORMULAS.find(x=>x.toLowerCase()===f.toLowerCase());if(hit)o.formula=hit;
  else if(Array.isArray(p.atoms)&&p.atoms.length>=2&&p.atoms.length<=24){o.atoms=p.atoms.map((a:any)=>({el:String(a.el||"C").slice(0,2),pos:(Array.isArray(a.pos)?a.pos:[0,0,0]).slice(0,3).map((v:any)=>num(v,-4,4)||0)}));o.bonds=(p.bonds||[]).filter((b:any)=>Array.isArray(b)&&b.length>=2).slice(0,40).map((b:any)=>[b[0]|0,b[1]|0,Math.min(3,Math.max(1,(b[2]|0)||1))]);if(!o.bonds.length||!moleculeOk(o.atoms,o.bonds))return null}else return null}
 if(preset==="bar_magnet"){if(["single","attract","repel"].includes(p.arrangement))o.arrangement=p.arrangement;if(p.compass)o.compass=true;if(p.filings===false)o.filings=false}
 if(preset==="solid"){const sh=String(p.shape||"").toLowerCase();if(!SHAPES.includes(sh))return null;o.shape=sh;const dm:any={};for(const k of ["a","l","b","h","r","r2"]){const v=num(p.dims?.[k],.1,100);if(v)dm[k]=v}o.dims=dm}
 if(p.speed)o.speed=num(p.speed,.2,3);
 const labels:Record<string,string>={};for(const l of (Array.isArray(d.labels)?d.labels:[])){const k=String(l?.key||"").toLowerCase().trim();const t=fixScript(String(l?.text||"").replace(/[<>]/g,"").trim()).slice(0,40);if(t&&(KEYS[preset].includes(k)||(preset==="planet"&&k===o.body)))labels[k]=t}
 return {preset,title:fixScript(String(d.title||"").replace(/[<>]/g,"")).slice(0,60),params:o,labels};
}

export async function POST(req:NextRequest){const t0=Date.now();
 try{const {profile,question,topic,teacher}=await req.json() as {profile:Profile,question:string,topic?:string,teacher?:string};
  const q=String(question||"").slice(0,400),tp=String(topic||"").slice(0,200);if(!q&&!tp)return NextResponse.json({use3d:false});
  const key=decodeGeminiSecret()||process.env.GEMINI_API_KEY;if(!key)return NextResponse.json({error:"Server AI key is not configured."},{status:500});
  const rule=ruleScene(q,tp,profile?.language);
  if(rule)return NextResponse.json({use3d:true,spec:fixScriptJson(rule,profile?.language),source:"rules",ms:Date.now()-t0},{headers:{"cache-control":"no-store"}});
  const ck=ckey("s3v9",profile?.language,profile?.grade,q,tp!==q?tp:"");const hit=cget(ck);if(hit)return NextResponse.json({...hit,cache:"server",ms:Date.now()-t0},{headers:{"cache-control":"no-store"}});
  const ai=new GoogleGenAI({apiKey:key});const contents=[{role:"user",parts:[{text:prompt(profile,q,tp,String(teacher||""))}]}];
  let out:any=null,usage:any=null,used="",err:unknown;
  const deadline=t0+30000;
  const plan:[string,number,number][]=[["gemini-3.1-flash-lite",15000,0],["gemini-flash-lite-latest",14000,0],["gemini-3.5-flash-lite",14000,0],["gemini-3-flash-preview",14000,200]];
  for(const [model,ms,wait] of plan){if(cooling(model))continue;if(wait)await new Promise(r=>setTimeout(r,wait));const left=deadline-Date.now();if(left<2000)break;
   try{const ac=new AbortController();const timer=setTimeout(()=>ac.abort(),Math.min(ms,left));
    const r:any=await gen(ai,{model,contents,config:{responseMimeType:"application/json",temperature:.2,maxOutputTokens:2800,abortSignal:ac.signal,httpOptions:{timeout:Math.max(12000,ms)}}},ThinkingLevel.MINIMAL).finally(()=>clearTimeout(timer));
    usage=r.usageMetadata;used=model;const txt=String(r.text||"{}").trim().replace(/^```(?:json)?\s*|\s*```$/g,"");const d=JSON.parse(txt);
    if(d.use3d===false||d.preset==="none"){out={use3d:false};break}
    const sp=sanitize(d,q);
    if(sp){out={use3d:true,spec:sp};break}}
   catch(e){err=e;noteQuota(e,25000,model);noteGone(model,e);if(isQuota(e))coolDown(model);console.error("scene3d",model,String(e).slice(0,200))}}
  if(out?.spec)out={...out,spec:fixScriptJson(out.spec,profile?.language)};
  if(!out){if(err)console.error(err);return NextResponse.json({use3d:false,error:"no-scene"},{status:200})}
  cset(ck,out);
  return NextResponse.json({...out,source:"model",model:used,usage:usage?{in:usage.promptTokenCount,out:usage.candidatesTokenCount,total:usage.totalTokenCount}:null,ms:Date.now()-t0},{headers:{"cache-control":"no-store"}});
 }catch(e){console.error(e);return NextResponse.json({use3d:false,error:"failed"},{status:200})}
}
