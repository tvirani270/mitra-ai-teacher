import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { Profile, TEXT_MODEL } from "@/lib/teacher";
import { decodeGeminiSecret } from "@/lib/secret";
import { matchTopic } from "@/lib/topics";
export const runtime="nodejs"; export const maxDuration=30;
const SHAPES=["sphere","box","roundedBox","cylinder","cone","torus","torusKnot","capsule","icosahedron","ring","arrow","plane","particles","heart","helix","wave"];
const ACTIONS=["appear","pulse","spin","glow","move","orbit","flow","explode","beat"];
const v3={type:Type.ARRAY,items:{type:Type.NUMBER}};
const schema={type:Type.OBJECT,properties:{
 render:{type:Type.STRING,enum:["3d","2d"]},title:{type:Type.STRING},accent:{type:Type.STRING},
 objects:{type:Type.ARRAY,items:{type:Type.OBJECT,properties:{id:{type:Type.STRING},shape:{type:Type.STRING,enum:SHAPES},color:{type:Type.STRING},position:v3,rotation:v3,scale:v3,opacity:{type:Type.NUMBER},metalness:{type:Type.NUMBER},roughness:{type:Type.NUMBER},emissive:{type:Type.BOOLEAN},label:{type:Type.STRING},hidden:{type:Type.BOOLEAN},idle:{type:Type.STRING,enum:["none","spin","bob","pulse","orbit","beat"]}},required:["id","shape","color","position"]}},
 steps:{type:Type.ARRAY,items:{type:Type.OBJECT,properties:{caption:{type:Type.STRING},focus:{type:Type.ARRAY,items:{type:Type.STRING}},action:{type:Type.STRING,enum:ACTIONS},to:v3},required:["caption","focus","action"]}}
},required:["title","objects","steps"]};
export async function POST(req:NextRequest){
 try{
  const {profile,question,answer,image}=await req.json() as {profile:Profile,question:string,answer?:string,image?:{data:string,mimeType:string}};
  const curated=question?matchTopic(question):null;if(curated&&!image)return NextResponse.json({model:curated},{headers:{"cache-control":"no-store"}});
  const key=decodeGeminiSecret()||process.env.GEMINI_API_KEY; if(!key)return NextResponse.json({error:"Server AI key is not configured."},{status:500});
  if(!question?.trim()&&!image)return NextResponse.json({error:"No topic"},{status:400});
  const ai=new GoogleGenAI({apiKey:key});
  const prompt=`Design a beautiful, educational 3D visual (a "scene spec") that a Class ${profile?.grade} ${profile?.board} student sees while a teacher explains this, in ${profile?.language==="Match my speech"?"the student's language":profile?.language}.
Student asked: ${question||"(see image)"}${answer?`\nTeacher is saying: ${answer.slice(0,1500)}`:""}
First decide render: use "2d" when the topic is better as a flat diagram (processes, cycles, maths, graphs, maps, circuits, timelines, grammar); otherwise "3d". If 2d, return render "2d" with just a title and empty objects/steps. Rules for 3d: you MUST output at least 6 objects and at least 4 steps. Build a RECOGNISABLE model of the real object: compose each real part from several primitives arranged the way it really looks (e.g. a tree = brown cylinder trunk + several green spheres canopy). Never use random unrelated shapes. Build a recognisable model from 4-14 primitives (shapes: ${SHAPES.join(", ")}; "heart" is an anatomical-ish heart, "helix" a DNA-like double helix, "wave" a sine ribbon, "arrow" points along +x before rotation, "particles" a cloud of small dots). Coordinates within -4..4, y up, centre near origin, scale 0.2-3. Rotation in radians. Use harmonious, saturated colors as hex like #ff5a6e; emissive for glowing things (sun, current, light). Every important part gets a short label (1-3 words) in the teacher's language. Then 4-7 steps that follow the explanation order; each caption is one short sentence in the teacher's language; focus lists object ids; action: appear (reveal hidden parts), pulse, spin, glow, move (to = new position), orbit, flow (particles moving), explode (parts spread apart), beat. Hidden objects should be revealed by an 'appear' step.`;
  const parts:any[]=[{text:prompt}];if(image)parts.push({inlineData:image});
  let r:any,err:unknown;const T0g=Date.now();for(const model of ["gemini-3.5-flash-lite","gemini-flash-lite-latest","gemini-3.1-flash-lite"]){if(Date.now()-T0g>16000)break;try{r=await ai.models.generateContent({model,contents:[{role:"user",parts}],config:{responseMimeType:"application/json",responseSchema:schema,temperature:0.6,httpOptions:{timeout:12000}}});break}catch(e){err=e;console.error(model,String(e).slice(0,300))}}if(!r)throw err;
  const spec=JSON.parse(r.text||"{}");
  return NextResponse.json(spec,{headers:{"cache-control":"no-store"}});
 }catch(e){console.error(e);return NextResponse.json({error:"Could not draw this one."},{status:500})}
}
