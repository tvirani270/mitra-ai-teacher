import {projectCooling,noteQuota} from "@/lib/quota";
import { NextRequest, NextResponse } from "next/server";
import { fixScript, fixScriptJson } from "@/lib/script";
import { isQuota, coolDown, cooling, noteGone, gone } from "@/lib/quota";
import { GoogleGenAI, Type } from "@google/genai";
import { Profile } from "@/lib/teacher";
import { decodeGeminiSecret } from "@/lib/secret";
import { topicKey } from "@/lib/adapt";
import { onionCellDrawing, leafDrawing, waterCycleDrawing } from "@/lib/drawings";
export const runtime="nodejs"; export const maxDuration=90;

const prim={type:Type.OBJECT,properties:{
 id:{type:Type.STRING},
 kind:{type:Type.STRING,enum:["line","polyline","polygon","circle","ellipse","arc","arrow","label","angle","square-on-side","rect","path","dot"]},
 points:{type:Type.ARRAY,items:{type:Type.ARRAY,items:{type:Type.NUMBER}}},
 x:{type:Type.NUMBER},y:{type:Type.NUMBER},r:{type:Type.NUMBER},rx:{type:Type.NUMBER},ry:{type:Type.NUMBER},d:{type:Type.STRING},
 x1:{type:Type.NUMBER},y1:{type:Type.NUMBER},x2:{type:Type.NUMBER},y2:{type:Type.NUMBER},
 text:{type:Type.STRING},fill:{type:Type.STRING},stroke:{type:Type.STRING},
 strokeWidth:{type:Type.NUMBER},side:{type:Type.STRING},step:{type:Type.STRING},
 startAngle:{type:Type.NUMBER},endAngle:{type:Type.NUMBER},fontSize:{type:Type.NUMBER}
},required:["id","kind","step","points"]};
const schema={type:Type.OBJECT,properties:{
 title:{type:Type.STRING},
 topic:{type:Type.STRING},
 steps:{type:Type.ARRAY,items:{type:Type.OBJECT,properties:{id:{type:Type.STRING},label:{type:Type.STRING},caption:{type:Type.STRING},keywords:{type:Type.ARRAY,items:{type:Type.STRING}}},required:["id","label","caption","keywords"]}},
 primitives:{type:Type.ARRAY,items:prim}
},required:["title","topic","steps","primitives"]};

const num=(v:any)=>typeof v==="number"&&isFinite(v);
/** True when a primitive has the geometry its kind needs (models sometimes drop x2/points). */
/** Fill kind-specific fields from the uniform points list (the schema always asks for points). */
export function normPrim(p:any){
 if(!p)return p;const P=Array.isArray(p.points)?p.points.filter((q:any)=>Array.isArray(q)&&num(q[0])&&num(q[1])):[];
 const a=P[0],b=P[1],k=p.kind;
 if((k==="line"||k==="arrow")&&a&&b&&!(num(p.x1)&&num(p.y1)&&num(p.x2)&&num(p.y2))){p.x1=a[0];p.y1=a[1];p.x2=b[0];p.y2=b[1]}
 if(k==="rect"&&a&&b&&!(num(p.x)&&num(p.y)&&num(p.x2)&&num(p.y2))){p.x=Math.min(a[0],b[0]);p.y=Math.min(a[1],b[1]);p.x2=Math.max(a[0],b[0]);p.y2=Math.max(a[1],b[1])}
 if((k==="circle"||k==="ellipse"||k==="dot"||k==="label"||k==="arc"||k==="angle")&&a&&!(num(p.x)&&num(p.y))){p.x=a[0];p.y=a[1]}
 if((k==="circle"||k==="arc")&&!num(p.r)&&a&&b)p.r=Math.max(6,Math.hypot(b[0]-a[0],b[1]-a[1]));
 return p;
}
export function validPrim(p:any){
 if(!p||!p.kind)return false;
 const k=p.kind,pts=Array.isArray(p.points)?p.points.filter((q:any)=>Array.isArray(q)&&num(q[0])&&num(q[1])):[];
 if(k==="line"||k==="arrow")return num(p.x1)&&num(p.y1)&&num(p.x2)&&num(p.y2)&&(Math.abs(p.x2-p.x1)+Math.abs(p.y2-p.y1)>4);
 if(k==="polyline")return pts.length>=2;
 if(k==="polygon"||k==="square-on-side")return pts.length>=(k==="polygon"?3:2);
 if(k==="rect")return num(p.x)&&num(p.y)&&num(p.x2)&&num(p.y2)&&Math.abs(p.x2-p.x)>8&&Math.abs(p.y2-p.y)>8;
 if(k==="path")return typeof p.d==="string"&&/^\s*M[\s\d.,-]+[LCQAZlcqaz]/.test(p.d)&&p.d.length<4000;
 if(k==="ellipse")return num(p.x)&&num(p.y)&&(num(p.rx)||num(p.r));
 if(k==="circle"||k==="dot"||k==="arc")return num(p.x)&&num(p.y);
 if(k==="label")return num(p.x)&&num(p.y)&&typeof p.text==="string"&&p.text.trim().length>0;
 if(k==="angle")return num(p.x)&&num(p.y);
 return false;
}
function okSpec(d:any){
 if(!d||!Array.isArray(d.steps)||d.steps.length<2||!Array.isArray(d.primitives))return false;
 const ids=new Set(d.steps.map((s:any)=>s.id));
 const before=d.primitives.length;
 d.primitives=d.primitives.map(normPrim).filter((p:any)=>p&&ids.has(p.step)&&validPrim(p)).map((p:any,i:number)=>({...p,id:p.id||"p"+i}));
 const shapes=d.primitives.filter((p:any)=>p.kind!=="label").length,labs=d.primitives.length-shapes;
 // Reject boards where the model dropped geometry: too few real shapes, no labels, or most primitives broken.
 const ok=shapes>=3&&labs>=2&&d.primitives.length>=before*0.6;if(!ok)console.error("draw spec rejected",JSON.stringify({before,kept:d.primitives.length,shapes,labs}));return ok;
}

function labels(lang:string){
 if(lang==="hi")return{title:"पाइथागोरस प्रमेय",t:"समकोण त्रिभुज",a:"a",b:"b",c:"c",ra:"समकोण",sqa:"a²",sqb:"b²",sqc:"c²",eq:"a² + b² = c²",ex:"उदाहरण: 3²+4²=5²",n3:"3",n4:"4",n5:"5",s1:"त्रिभुज बनाएँ",s2:"भुजाएँ नापें",s3:"समकोण चिह्न",s4:"a पर वर्ग",s5:"b पर वर्ग",s6:"c पर वर्ग",s7:"सूत्र",c1:"पहले एक समकोण त्रिभुज बनाते हैं।",c2:"भुजाएँ a, b और कर्ण c हैं।",c3:"यहाँ 90 डिग्री का कोण है।",c4:"a पर वर्ग का क्षेत्रफल a² है।",c5:"b पर वर्ग का क्षेत्रफल b² है।",c6:"कर्ण c पर वर्ग c² है।",c7:"दो छोटे वर्ग मिलकर बड़े वर्ग के बराबर होते हैं।"};
 if(lang==="gu")return{title:"પાયથાગોરસનો પ્રમેય",t:"કાટકોણ ત્રિકોણ",a:"a",b:"b",c:"c",ra:"કાટકોણ",sqa:"a²",sqb:"b²",sqc:"c²",eq:"a² + b² = c²",ex:"ઉદાહરણ: 3²+4²=5²",n3:"3",n4:"4",n5:"5",s1:"ત્રિકોણ દોરો",s2:"બાજુઓ નામ આપો",s3:"કાટકોણ નિશાની",s4:"a પર વર્ગ",s5:"b પર વર્ગ",s6:"c પર વર્ગ",s7:"સૂત્ર",c1:"પહેલા એક કાટકોણ ત્રિકોણ દોરીએ.",c2:"બાજુઓ a, b અને કર્ણ c છે.",c3:"અહીં 90 ડિગ્રીનો ખૂણો છે.",c4:"a પરના વર્ગનું ક્ષેત્રફળ a² છે.",c5:"b પરના વર્ગનું ક્ષેત્રફળ b² છે.",c6:"કર્ણ c પરનો વર્ગ c² છે.",c7:"બે નાના વર્ગ મળીને મોટા વર્ગ જેટલા થાય."};
 return{title:"Pythagoras theorem",t:"right triangle",a:"a",b:"b",c:"c",ra:"right angle",sqa:"a²",sqb:"b²",sqc:"c²",eq:"a² + b² = c²",ex:"Example: 3²+4²=5²",n3:"3",n4:"4",n5:"5",s1:"Draw triangle",s2:"Label sides",s3:"Right angle",s4:"Square on a",s5:"Square on b",s6:"Square on c",s7:"Formula",c1:"First we draw a right-angled triangle.",c2:"Sides a and b meet at the right angle; c is the hypotenuse.",c3:"This square mark shows the 90 degree angle.",c4:"The square on side a has area a squared.",c5:"The square on side b has area b squared.",c6:"The square on hypotenuse c has area c squared.",c7:"The two smaller squares together equal the big one."};
}

/** Deterministic Pythagoras whiteboard: triangle → labels → right angle → squares → equation → 3-4-5 */
export function pythagorasDrawing(lang:string){
 const L=labels(lang);
 // triangle: A(280,360), B(520,360), C(280,200)  => a vertical, b horizontal, c hypotenuse
 const A=[320,380],B=[560,380],C=[320,200];
 const steps=[
  {id:"s1",label:L.s1,caption:L.c1,keywords:[L.t,"triangle","ત્રિકોણ","त्रिभुज"]},
  {id:"s2",label:L.s2,caption:L.c2,keywords:["a","b","c",L.a,L.b,L.c]},
  {id:"s3",label:L.s3,caption:L.c3,keywords:[L.ra,"90","right"]},
  {id:"s4",label:L.s4,caption:L.c4,keywords:[L.sqa,"a2","a squared"]},
  {id:"s5",label:L.s5,caption:L.c5,keywords:[L.sqb,"b2","b squared"]},
  {id:"s6",label:L.s6,caption:L.c6,keywords:[L.sqc,"c2","c squared"]},
  {id:"s7",label:L.s7,caption:L.c7,keywords:[L.eq,"equal",L.ex]}
 ];
 const primitives:any[]=[
  {id:"tri",kind:"polygon",points:[A,B,C],stroke:"#fbbf24",strokeWidth:3,fill:"#fbbf2418",step:"s1"},
  {id:"la",kind:"label",x:340,y:300,text:L.a,fill:"#93c5fd",fontSize:26,step:"s2"},
  {id:"lb",kind:"label",x:440,y:366,text:L.b,fill:"#86efac",fontSize:26,step:"s2"},
  {id:"lc",kind:"label",x:420,y:300,text:L.c,fill:"#f9a8d4",fontSize:26,step:"s2"},
  {id:"ang",kind:"angle",x:A[0],y:A[1],r:28,startAngle:270,endAngle:360,stroke:"#f87171",strokeWidth:2,step:"s3"},
  {id:"angL",kind:"label",x:A[0]+44,y:A[1]-36,text:"90°",fill:"#fca5a5",fontSize:22,step:"s3"},
  // square on a (left of AC): outward left
  {id:"sqA",kind:"polygon",points:[[C[0],C[1]],[A[0],A[1]],[A[0]-180,A[1]],[C[0]-180,C[1]]],stroke:"#60a5fa",strokeWidth:2,fill:"#60a5fa33",step:"s4"},
  {id:"sqAL",kind:"label",x:230,y:270,text:L.sqa,fill:"#93c5fd",fontSize:28,step:"s4"},
  // square on b (below AB)
  {id:"sqB",kind:"polygon",points:[A,B,[B[0],B[1]+180],[A[0],A[1]+180]],stroke:"#34d399",strokeWidth:2,fill:"#34d39933",step:"s5"},
  {id:"sqBL",kind:"label",x:440,y:455,text:L.sqb,fill:"#86efac",fontSize:28,step:"s5"},
  // square on c — outward from hypotenuse CB
  // C(320,200) B(560,380); vec=(240,180); perp outward=(-180,240) normalized * len
  {id:"sqC",kind:"polygon",points:[C,B,[B[0]+135,B[1]-180],[C[0]+135,C[1]-180]],stroke:"#f472b6",strokeWidth:2,fill:"#f472b633",step:"s6"},
  {id:"sqCL",kind:"label",x:508,y:185,text:L.sqc,fill:"#f9a8d4",fontSize:28,step:"s6"},
  {id:"eq",kind:"label",x:672,y:394,text:L.eq,fill:"#fde68a",fontSize:28,step:"s7"},
  {id:"ex",kind:"label",x:672,y:443,text:L.ex.split(":")[0]+":",fill:"#e5e7eb",fontSize:19,step:"s7"},
  {id:"ex2",kind:"label",x:672,y:492,text:L.ex.split(":").slice(1).join(":").trim(),fill:"#e5e7eb",fontSize:19,step:"s7"},
  {id:"n3",kind:"label",x:230,y:315,text:"a = 3",fill:"#bfdbfe",fontSize:22,step:"s7"},
  {id:"n4",kind:"label",x:440,y:500,text:"b = 4",fill:"#bbf7d0",fontSize:22,step:"s7"},
  {id:"n5",kind:"label",x:508,y:228,text:"c = 5",fill:"#fbcfe8",fontSize:22,step:"s7"}
 ];
 return{template:"drawing",title:L.title,topic:"pythagoras",viewBox:"0 0 800 560",steps,primitives};
}

export function bloodFlowDrawing(lang:string){
 const title=lang==="gu"?"લોહીનું પરિભ્રમણ":lang==="hi"?"रक्त परिसंचरण":"Blood circulation";
 const steps=[
  {id:"s1",label:lang==="gu"?"હૃદય":lang==="hi"?"हृदय":"Heart",caption:lang==="gu"?"વચ્ચે હૃદય છે — ચાર ખંડો.":lang==="hi"?"बीच में हृदय है — चार कक्ष।":"In the centre is the heart with four chambers.",keywords:["heart","હૃદય","हृदय"]},
  {id:"s2",label:lang==="gu"?"ફેફસાં તરફ":lang==="hi"?"फेफड़ों की ओर":"To lungs",caption:lang==="gu"?"જમણી બાજુથી લોહી ફેફસાં તરફ જાય.":lang==="hi"?"दाईं ओर से रक्त फेफड़ों की ओर जाता है।":"From the right side blood goes to the lungs.",keywords:["lungs","ફેફસાં","फेफड"]},
  {id:"s3",label:lang==="gu"?"શરીર તરફ":lang==="hi"?"शरीर की ओर":"To body",caption:lang==="gu"?"ડાબી બાજુથી લોહી આખા શરીરમાં જાય.":lang==="hi"?"बाईं ओर से रक्त पूरे शरीर में जाता है।":"From the left side blood goes to the body.",keywords:["body","શરીર","शरीर"]},
  {id:"s4",label:lang==="gu"?"ચક્ર":lang==="hi"?"चक्र":"Cycle",caption:lang==="gu"?"આ બે ચક્ર સતત ચાલે છે.":lang==="hi"?"ये दो चक्र लगातार चलते हैं।":"These two circuits run continuously.",keywords:["cycle","double","પરિભ્રમણ"]}
 ];
 const primitives:any[]=[
  {id:"heart",kind:"circle",x:400,y:260,r:70,fill:"#f8717144",stroke:"#f87171",strokeWidth:3,step:"s1"},
  {id:"hL",kind:"label",x:400,y:260,text:lang==="gu"?"હૃદય":lang==="hi"?"हृदय":"Heart",fill:"#fecaca",fontSize:20,step:"s1"},
  {id:"lung",kind:"circle",x:200,y:160,r:50,fill:"#60a5fa33",stroke:"#60a5fa",strokeWidth:2,step:"s2"},
  {id:"lungL",kind:"label",x:200,y:160,text:lang==="gu"?"ફેફસાં":lang==="hi"?"फेफड़े":"Lungs",fill:"#93c5fd",fontSize:16,step:"s2"},
  {id:"a1",kind:"arrow",x1:340,y1:220,x2:250,y2:180,stroke:"#60a5fa",strokeWidth:3,step:"s2"},
  {id:"body",kind:"circle",x:600,y:380,r:55,fill:"#34d39933",stroke:"#34d399",strokeWidth:2,step:"s3"},
  {id:"bodyL",kind:"label",x:600,y:380,text:lang==="gu"?"શરીર":lang==="hi"?"शरीर":"Body",fill:"#86efac",fontSize:16,step:"s3"},
  {id:"a2",kind:"arrow",x1:460,y1:300,x2:550,y2:350,stroke:"#34d399",strokeWidth:3,step:"s3"},
  {id:"a3",kind:"arrow",x1:550,y1:400,x2:450,y2:310,stroke:"#fbbf24",strokeWidth:2,step:"s4"},
  {id:"a4",kind:"arrow",x1:250,y1:200,x2:350,y2:240,stroke:"#fbbf24",strokeWidth:2,step:"s4"}
 ];
 return{template:"drawing",title,topic:"blood-flow",viewBox:"0 0 800 520",steps,primitives};
}

export function leverDrawing(lang:string){
 const title=lang==="gu"?"ઉત્તોલક (Lever)":lang==="hi"?"उत्तोलक (Lever)":"Lever";
 const steps=[
  {id:"s1",label:lang==="gu"?"સળિયો":lang==="hi"?"छड़":"Bar",caption:lang==="gu"?"એક સખત સળિયો દોરીએ.":lang==="hi"?"एक सख्त छड़ बनाएँ।":"Draw a rigid bar.",keywords:["bar","સળિયો","छड़"]},
  {id:"s2",label:lang==="gu"?"આધાર":lang==="hi"?"फुलक्रम":"Fulcrum",caption:lang==="gu"?"વચ્ચે આધાર બિંદુ મૂકીએ.":lang==="hi"?"बीच में फुलक्रम रखें।":"Place the fulcrum under the bar.",keywords:["fulcrum","આધાર","फुलक्रम"]},
  {id:"s3",label:lang==="gu"?"ભાર":lang==="hi"?"भार":"Load",caption:lang==="gu"?"એક છેડે ભાર મૂકીએ.":lang==="hi"?"एक सिरे पर भार रखें।":"Put the load on one end.",keywords:["load","ભાર","भार"]},
  {id:"s4",label:lang==="gu"?"પ્રયત્ન":lang==="hi"?"प्रयास":"Effort",caption:lang==="gu"?"બીજા છેડે પ્રયત્ન લગાવીએ — ભાર ઊપડે.":lang==="hi"?"दूसरे सिरे पर प्रयास लगाएँ — भार उठता है।":"Apply effort on the other end — the load rises.",keywords:["effort","પ્રયત્ન","प्रयास"]}
 ];
 const primitives:any[]=[
  {id:"bar",kind:"line",x1:120,y1:260,x2:680,y2:260,stroke:"#e5e7eb",strokeWidth:8,step:"s1"},
  {id:"ful",kind:"polygon",points:[[400,260],[370,320],[430,320]],stroke:"#fbbf24",strokeWidth:2,fill:"#fbbf2466",step:"s2"},
  {id:"fulL",kind:"label",x:400,y:350,text:lang==="gu"?"આધાર":lang==="hi"?"फुलक्रम":"Fulcrum",fill:"#fde68a",fontSize:16,step:"s2"},
  {id:"load",kind:"rect",x:140,y:180,x2:220,y2:250,stroke:"#f87171",strokeWidth:2,fill:"#f8717144",step:"s3"},
  {id:"loadL",kind:"label",x:180,y:160,text:lang==="gu"?"ભાર":lang==="hi"?"भार":"Load",fill:"#fecaca",fontSize:16,step:"s3"},
  {id:"eff",kind:"arrow",x1:640,y1:340,x2:640,y2:270,stroke:"#34d399",strokeWidth:3,step:"s4"},
  {id:"effL",kind:"label",x:640,y:370,text:lang==="gu"?"પ્રયત્ન":lang==="hi"?"प्रयास":"Effort",fill:"#86efac",fontSize:16,step:"s4"}
 ];
 return{template:"drawing",title,topic:"lever",viewBox:"0 0 800 520",steps,primitives};
}

export function refractionDrawing(lang:string){
 const title=lang==="gu"?"પ્રકાશનું વક્રીભવન":lang==="hi"?"प्रकाश का अपवर्तन":"Refraction of light";
 const steps=[
  {id:"s1",label:lang==="gu"?"સીમા":lang==="hi"?"सतह":"Boundary",caption:lang==="gu"?"હવા અને પાણી વચ્ચેની સીમા.":lang==="hi"?"हवा और पानी की सतह।":"Boundary between air and water.",keywords:["boundary","સીમા","सतह"]},
  {id:"s2",label:lang==="gu"?"આપાત કિરણ":lang==="hi"?"आपतन किरण":"Incident ray",caption:lang==="gu"?"પ્રકાશ કિરણ સીમા તરફ આવે.":lang==="hi"?"किरण सतह की ओर आती है।":"A light ray approaches the boundary.",keywords:["incident","આપાત","आपतन"]},
  {id:"s3",label:lang==="gu"?"અભિલંબ":lang==="hi"?"अभिलंब":"Normal",caption:lang==="gu"?"સીમા પર લંબ અભિલંબ દોરીએ.":lang==="hi"?"सतह पर अभिलंब खींचें।":"Draw the normal at the point of incidence.",keywords:["normal","અભિલંબ","अभिलंब"]},
  {id:"s4",label:lang==="gu"?"વક્રીભૂત કિરણ":lang==="hi"?"अपवर्तित किरण":"Refracted ray",caption:lang==="gu"?"પાણીમાં કિરણ વળે છે — ધીમું માધ્યમ.":lang==="hi"?"पानी में किरण मुड़ती है।":"Inside water the ray bends toward the normal.",keywords:["refract","વક્રી","अपवर्तित"]}
 ];
 const primitives:any[]=[
  {id:"bound",kind:"line",x1:80,y1:260,x2:720,y2:260,stroke:"#93c5fd",strokeWidth:3,step:"s1"},
  {id:"air",kind:"label",x:120,y:120,text:lang==="gu"?"હવા":lang==="hi"?"हवा":"Air",fill:"#e5e7eb",fontSize:16,step:"s1"},
  {id:"water",kind:"label",x:120,y:400,text:lang==="gu"?"પાણી":lang==="hi"?"पानी":"Water",fill:"#93c5fd",fontSize:16,step:"s1"},
  {id:"inc",kind:"arrow",x1:200,y1:80,x2:400,y2:260,stroke:"#fbbf24",strokeWidth:3,step:"s2"},
  {id:"norm",kind:"line",x1:400,y1:80,x2:400,y2:440,stroke:"#9ca3af",strokeWidth:2,step:"s3"},
  {id:"ref",kind:"arrow",x1:400,y1:260,x2:480,y2:440,stroke:"#34d399",strokeWidth:3,step:"s4"}
 ];
 return{template:"drawing",title,topic:"refraction",viewBox:"0 0 800 520",steps,primitives};
}

function builtin(topic:string,lang:string){
 if(topic==="pythagoras")return pythagorasDrawing(lang);
 if(topic==="lever")return leverDrawing(lang);
 if(topic==="refraction")return refractionDrawing(lang);
 const l=(lang==="gu"||lang==="hi"?lang:"en") as "gu"|"hi"|"en";
 if(topic==="onion-cell")return onionCellDrawing(l);
 if(topic==="photosynthesis")return leafDrawing(l);
 if(topic==="water-cycle")return waterCycleDrawing(l);
 return null;
}

const MODE_RULES:Record<string,string>={
 drawing:`A clean, textbook-style LABELLED DIAGRAM of exactly this subject (e.g. for an onion peel cell: brick-shaped cells with cell wall, cell membrane, nucleus, cytoplasm, vacuole). Draw the real shapes (polygons/paths/circles), then labels with short arrows/lines pointing to each part.`,
 story:`An EVERYDAY STORY/ANALOGY in 3 or 4 side-by-side panels (each panel is a rect about 180 wide, x = 20, 215, 410, 605; y 90..400). Each panel shows simple shapes of a familiar real-life scene that mirrors the idea (e.g. a city wall = cell wall, a control room = nucleus), with a short caption label under each panel (y ≈ 440). One step per panel. Do NOT draw the textbook diagram itself.`,
 numeric:`A WORKED NUMERIC EXAMPLE with real numbers: a small simple sketch on the left (x < 380) with the given numbers on it, and on the right (x 420..780) the calculation written as 3-5 label lines (one per step, y = 110, 170, 230, 290, 350), ending with the answer. Use actual values, not letters only.`
};
export async function POST(req:NextRequest){
 try{
  const {profile,question,topic,mode:m0,teacher,pageText,image}=await req.json() as {profile:Profile,question?:string,topic?:string,mode?:string,teacher?:string,pageText?:string,image?:{data:string,mimeType:string}};
  const mode=m0==="story"||m0==="analogy"?"story":m0==="numeric"?"numeric":"drawing";
  const langRaw=profile?.language||"Gujarati";
  const ctxText=[question,teacher,pageText].filter(Boolean).join(" ");
  const lang=langRaw==="Hindi"?"hi":langRaw==="English"?"en":langRaw==="Gujarati"?"gu":(/[\u0A80-\u0AFF]/.test(ctxText)?"gu":/[\u0900-\u097F]/.test(ctxText)?"hi":"en");
  const tk=topicKey(topic||"",topicKey(ctxText,""));
  // Curated boards only when the lesson really is that topic and a plain diagram is wanted.
  const tkCtx=topicKey([pageText,teacher,question].filter(Boolean).join(" "),"");
  const fb=mode==="drawing"?((!image&&!pageText?builtin(tk,lang):null)||((image||pageText)&&!["pythagoras","lever","refraction","heart"].includes(tkCtx)?builtin(tkCtx,lang):null)):null;
  if(fb)return NextResponse.json(fb,{headers:{"cache-control":"no-store"}});
  const key=decodeGeminiSecret()||process.env.GEMINI_API_KEY;
  if(!key)return NextResponse.json({error:"no key"},{status:500});
  const ai=new GoogleGenAI({apiKey:key});
  const langName=lang==="gu"?"Gujarati":lang==="hi"?"Hindi":"English";
  const prompt=`Create a progressive WHITEBOARD DRAWING spec for a Class ${profile?.grade||"8"} student.
CURRENT LESSON TOPIC: ${topic&&!/^[a-z0-9-]{1,3}$/.test(topic)?topic:"(see below)"}
STUDENT SAID: ${(question||"").slice(0,300)}
${teacher?`TEACHER'S LAST EXPLANATION (draw THIS subject): ${teacher.slice(0,1200)}`:""}
${pageText?`TEXTBOOK PAGE TEXT: ${pageText.slice(0,1200)}`:""}
${image&&!pageText?"The attached image is the student's textbook page — draw the diagram of what this page teaches.":""}
WHAT TO DRAW: ${MODE_RULES[mode]}
Language for ALL labels, captions and the title: ${langName} (scientific terms may add English in brackets).
Return JSON with steps (4-7, ids s1..sN, each with a one-sentence caption) and primitives drawn step by step (each primitive has a step id).
Primitive kinds and the fields EACH ONE MUST HAVE (a primitive missing them is thrown away):
EVERY primitive has "points" ([[x,y],...]): line/arrow = [start,end] · polyline = 2+ points · polygon = 3+ corners · rect = [top-left, bottom-right] · circle = [centre] plus r · ellipse = [centre] plus rx, ry · dot = [centre] · arc = [centre] plus r,startAngle,endAngle · label = [anchor] plus text · path = [first point] plus "d" (SVG path with M/C/Q/L/Z, absolute coordinates).
REAL SHAPES, NOT ICONS: draw what the thing really looks like in a textbook. Organic outlines (leaf, organ, cloud, river, cell, body part) MUST be a "path" with smooth C curves (e.g. leaf: "M170,330 C200,180 380,110 560,150 C540,300 360,390 170,330 Z" plus a midrib and veins). Never use a hexagon or plain polygon for a leaf, cell or organ. Groups of cells = a tight grid of touching rounded rects with a nucleus inside each.
Every part the teacher names in the explanation above must appear on the board and be labelled with a short line pointing to it; the captions must follow the same order as the explanation.
Use at least 10 shapes and 4 labels; spread the drawing over the whole board, labels in a column on one side when the drawing is busy.
Coordinates in viewBox 0 0 800 520. Dark board: use light strokes/fills (#e5e7eb, #93c5fd, #86efac, #fbbf24, #f9a8d4).
LABELS: fontSize 22-28, short (1-4 words), at least 40 units apart, never on top of another label or inside a busy shape; keep every label fully inside x 20..780, y 30..505; do not write a big title on the board.
NEVER refuse to draw. Never draw a triangle/Pythagoras unless the topic is about it.`;
  // The page text is enough context when we have it; sending the photo too makes the call much slower.
  const parts:any[]=[{text:prompt}];if(image?.data&&!pageText)parts.push({inlineData:image});
  let d:any=null;
  const t0=Date.now();const quota=new Set<string>();
  const T0g=Date.now();for(const [model,timeout] of [["gemini-3.1-flash-lite",16000],["gemini-3-flash-preview",18000],["gemini-flash-lite-latest",18000],["gemini-3.5-flash-lite",20000]] as [string,number][]){if(Date.now()-T0g>50000)break;
   if(projectCooling())break;/* v22: key over its per-minute quota: leave it to the answer */
   if(quota.has(model)||cooling(model)||gone(model))continue;const left=84000-(Date.now()-t0);if(left<8000)break;
   try{
    const r=await ai.models.generateContent({model,contents:[{role:"user",parts}],config:{responseMimeType:"application/json",responseSchema:schema as any,temperature:.3,httpOptions:{timeout:Math.max(10000,Math.min(timeout,left))}}});
    d=JSON.parse(r.text||"{}");
    if(okSpec(d))break;d=null;
   }catch(e){console.error("draw",model,String(e).slice(0,160));noteQuota(e,25000,model);noteGone(model,e);if(isQuota(e)){quota.add(model);coolDown(model)}else if(/503|UNAVAILABLE|429/.test(String(e)))await new Promise(r=>setTimeout(r,1200))}
  }
  // The model recognised a topic we have a curated board for (e.g. from a camera page): the curated board is richer, so use it.
  if(mode==="drawing"){const tkOut=topicKey(String(d?.title||"")+" "+String(d?.topic||""),"");if(["onion-cell","photosynthesis","water-cycle"].includes(tkOut)){const b=builtin(tkOut,lang);if(b)return NextResponse.json(b,{headers:{"cache-control":"no-store"}})}}
  if(!okSpec(d)){const b=builtin(tk,lang);if(b&&mode==="drawing")return NextResponse.json(b);return NextResponse.json({error:"Could not build drawing"},{status:502})}
  const pretty=(x:any)=>typeof x==="string"?x.replace(/\^\s*2(?![0-9])/g,"²").replace(/\^\s*3(?![0-9])/g,"³").replace(/sqrt\s*\(([^)]*)\)/gi,"√$1").replace(/\s\*\s/g," × "):x;
  for(const st of d.steps||[]){st.caption=pretty(st.caption);st.label=pretty(st.label)}for(const p of d.primitives||[])p.text=pretty(p.text);d.title=pretty(d.title);
  d.template="drawing";d.viewBox="0 0 800 520";d.mode=mode;
  return NextResponse.json(fixScriptJson(d,profile?.language),{headers:{"cache-control":"no-store"}});
 }catch(e){console.error(e);return NextResponse.json({error:"Could not draw"},{status:500})}
}
