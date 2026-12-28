#!/usr/bin/env node
/**
 * Mitra pre-release smoke test. Run it against a PREVIEW deployment before every production promote:
 *   RC_URL=https://<preview-url> node scripts/release-check.mjs
 * Exit code 0 = safe to promote. Anything else = DO NOT promote (the failing checks are printed).
 *
 * Env:
 *   RC_URL      deployment to test (required)
 *   RC_SHARE    optional temporary Vercel share link for a protected preview (from the Vercel MCP get_access_to_vercel_url; never printed)
 *   RC_BYPASS   optional Vercel "Protection Bypass for Automation" secret, for protected previews (never printed)
 *   RC_OUT      screenshot folder (default ./release-check-out)
 *   RC_AI=0     skip the checks that spend Gemini quota (answer length tiers). Default: on (3 short calls)
 *   RC_VP       viewports, default "d1440,m360"
 * What it checks:
 *   1. /api/version answers and every visit opens an empty chat with an empty, hidden visual panel.
 *   2. The 3D model really renders (pixels on screen, not an empty panel) for body/heart/atom/earth in en/gu/hi,
 *      including the Gujarati "all organs ... 3D layout" phrasing that broke in v19.
 *   3. No duplicate or unprompted messages: one question = one student message + one teacher message.
 *   4. Start buttons on the home screen never send a question by themselves.
 *   5. Answer-length tiers hold: whole-body question is a long lesson, a capital is short.
 *   6. Voice: /api/tts returns real audio with word timings in gu, hi and en.
 *   7. Every sidebar page opens without console errors or page crashes.
 *   8. (v22, real AI) ROTATING OUTLIERS: fresh questions from scripts/qa/pool.mjs every run (never repeated; ledger in
 *      scripts/qa/used-questions.txt): maths must land on the step board (never 3D), labels must be in the lesson's script,
 *      every voice piece of one answer uses one language.
 *   9. (v22) BEHAVIOUR: scripts/qa/behaviour.mjs — double send, blank send, Stop, interrupt, rapid switches, New chat,
 *      History, refresh/back, offline/slow network, odd uploads, 360 px + tablet, odd sidebar inputs (+ real-AI follow-ups,
 *      language switch, off-topic/unsafe, long paste when RC_AI is on).
 * Visual checks stub /api/answer and /api/tts with fixed text so they cost no AI quota; check 5 and 6 use the real APIs.
 */
import { chromium } from "playwright";
import fs from "fs";
const {qaTarget,aiBudget,isProd}=await import("./qa/target.mjs");const URL0=qaTarget(process.env.RC_URL||process.argv[2]);
const OUT=process.env.RC_OUT||"release-check-out";fs.mkdirSync(OUT,{recursive:true});
const AIBUD=process.env.RC_AI!=="0"?aiBudget(URL0,8):0;const AI=AIBUD>0,VPS=(process.env.RC_VP||"d1440,m360").split(",");
const H=process.env.RC_BYPASS?{"x-vercel-protection-bypass":process.env.RC_BYPASS,"x-vercel-set-bypass-cookie":"true"}:{};
/* RC_SHARE: a temporary Vercel share link (…?_vercel_share=…) for a protected preview. It is exchanged once for the auth cookie; never printed. */
let COOKIE="";if(process.env.RC_SHARE){const r=await fetch(process.env.RC_SHARE,{redirect:"manual"});const sc=r.headers.getSetCookie?.()||[];COOKIE=sc.map(x=>x.split(";")[0]).join("; ");if(!COOKIE){console.error("RC_SHARE did not return an access cookie");process.exit(2)}H.cookie=COOKIE}
const fails=[],passes=[];const ok=(name,cond,info="")=>{(cond?passes:fails).push(name+(info?" — "+info:""));console.log((cond?"PASS ":"FAIL ")+name+(info?" — "+info:""))};
const VIEW={d1440:{viewport:{width:1440,height:900}},m360:{viewport:{width:360,height:780},deviceScaleFactor:2,isMobile:true,hasTouch:true}};
const LANG={en:"English",gu:"Gujarati",hi:"Hindi"};
const Q={
 body:{en:"Tell me about all the organs of the human body with a 3D layout",gu:"સૌથી આંગો વિશે જાણકારી આપને 3D લેઆઉટ સાથે.",hi:"शरीर के सभी अंगों के बारे में 3D में बताइए"},
 heart:{en:"How does the heart work?",gu:"હૃદય કેવી રીતે કામ કરે છે?",hi:"हृदय कैसे काम करता है?"},
 atom:{en:"Explain the structure of an atom",gu:"પરમાણુની રચના સમજાવો",hi:"परमाणु की संरचना समझाइए"},
 earth:{en:"Why do day and night happen?",gu:"દિવસ અને રાત કેમ થાય છે?",hi:"दिन और रात क्यों होते हैं?"}};
const EXPECT={body:v=>v?.model==="body",heart:v=>v?.model==="heart",atom:v=>!!v?.live3d||v?.model==="atom",earth:v=>!!v?.live3d};
const SILENT="UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";
async function api(path,body){const r=await fetch(URL0+path,{method:"POST",headers:{"content-type":"application/json",...H},body:JSON.stringify(body)});return {status:r.status,text:await r.text()}}
const words=t=>t.replace(/\[\[part:[^\]]*\]\]|[#*_$`>|-]/g," ").split(/\s+/).filter(Boolean).length;

const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--use-fake-ui-for-media-stream","--use-fake-device-for-media-stream","--autoplay-policy=no-user-gesture-required"]});
async function fresh(vp,lang,{stub=true}={}){
 const c=await b.newContext({...VIEW[vp],...(COOKIE?{serviceWorkers:"block"}:{}),extraHTTPHeaders:Object.fromEntries(Object.entries(H).filter(([k])=>k!=="cookie")),permissions:["microphone","camera"]});if(COOKIE){const host=new URL(URL0).hostname;/* the 3D frame is sandboxed (origin "null"), so the browser never sends the preview cookie for its scripts; add it here. Registered first so the stubs below still win. */await c.route(u=>u.hostname===host,async r=>{try{const res=await r.fetch({headers:{...r.request().headers(),cookie:COOKIE},maxRedirects:0});await r.fulfill({response:res})}catch{await r.continue().catch(()=>{})}});await c.addCookies(COOKIE.split("; ").map(kv=>{const i=kv.indexOf("=");return {name:kv.slice(0,i),value:kv.slice(i+1),domain:host,path:"/",secure:true,httpOnly:true}}))}const calls=[],errs=[];
 if(stub){await c.route("**/api/answer",async r=>{calls.push("answer");await r.fulfill({status:200,contentType:"text/plain; charset=utf-8",body:"Test answer. "+"Mitra explains this topic step by step. ".repeat(4)})});
  await c.route("**/api/tts",r=>{if(/"warm":true/.test(r.request().postData()||""))return r.fulfill({status:204,body:""});calls.push("tts");r.fulfill({status:200,contentType:"application/json",body:JSON.stringify({audio:SILENT,mimeType:"audio/wav",words:[],engine:"stub"})})});
  await c.route("**/api/live-token",r=>r.fulfill({status:503,contentType:"application/json",body:'{"error":"release-check"}'}))}
 const p=await c.newPage();p.on("pageerror",e=>errs.push("pageerror "+e.message.slice(0,160)));p.on("console",m=>{if(m.type()==="error"&&!/Failed to load resource: the server responded with a status of (503|404)/.test(m.text()))errs.push(m.text().slice(0,160))});
 await p.goto(URL0+"/credits",{waitUntil:"domcontentloaded"});await p.evaluate(l=>{localStorage.clear();localStorage.setItem("mitra-profile",JSON.stringify({name:"Release",grade:"9",board:"GSEB",language:l}))},LANG[lang]);
 await p.goto(URL0,{waitUntil:"domcontentloaded"});await p.waitForSelector(".topbar",{timeout:30000});await p.waitForTimeout(800);return {c,p,calls,errs}}
const state=p=>p.evaluate(()=>({msgs:[...document.querySelectorAll(".chat .message")].map(m=>(m.classList.contains("teacher")?"T:":"S:")+m.textContent.replace(/\s+/g," ").trim().slice(0,120)),panel:!document.querySelector(".float-panel")?.classList.contains("hidden")}));
async function ask(p,t){const sel=(await p.$(".home .askbar input"))?".home .askbar input":".text-entry input";await p.fill(sel,t);await p.press(sel,"Enter")}
/** share of the visual frame that is lit (a rendered model fills a big part of it; an empty panel is ~0) */
async function lit(p,name){const f=await p.$(".float-panel iframe");if(!f)return 0;let png;try{png=await f.screenshot({path:`${OUT}/${name}.png`,timeout:15000})}catch{/* panel still animating: capture its box from the page instead */const bx=await f.boundingBox();if(!bx)return 0;png=await p.screenshot({path:`${OUT}/${name}.png`,clip:bx,timeout:20000})}
 return p.evaluate(async b64=>{const im=new Image();im.src="data:image/png;base64,"+b64;await im.decode();const c=document.createElement("canvas");c.width=160;c.height=Math.round(160*im.height/im.width);const g=c.getContext("2d");g.drawImage(im,0,0,c.width,c.height);const d=g.getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4){if(.3*d[i]+.59*d[i+1]+.11*d[i+2]>70)n++}return n/(d.length/4)},png.toString("base64"))}

console.log("Release check →",URL0);
{const r=await fetch(URL0+"/api/version",{headers:H});const t=await r.text();ok("version endpoint",r.ok&&/"v":"/.test(t),t.slice(0,60))}
for(const vp of VPS){
 // 1 + 4: fresh visit and start buttons
 {const {c,p,calls,errs}=await fresh(vp,"gu");const s=await state(p);ok(`[${vp}] fresh visit is empty`,s.msgs.length===0&&!s.panel,JSON.stringify(s));
  const card=await p.$(".home .card");if(card){await card.click();await p.waitForTimeout(1500);const s2=await state(p);ok(`[${vp}] start button does not auto-send`,!calls.includes("answer")&&!s2.msgs.some(m=>m.startsWith("S:")),JSON.stringify(s2.msgs))}
  ok(`[${vp}] no console errors on home`,!errs.length,errs.join(" | "));await c.close()}
 // 2 + 3: models render, no duplicates
 const langs=vp==="d1440"?["en","gu","hi"]:["gu"];
 for(const lang of langs)for(const k of Object.keys(Q)){const {c,p,errs}=await fresh(vp,lang);await ask(p,Q[k][lang]);
  let v=null;for(let i=0;i<24&&!EXPECT[k](v);i++){await p.waitForTimeout(500);v=await p.evaluate(()=>window.__mitraVisual||null)}
  /* wait until the scene has actually built (its title is set at the end), up to 10 s; an empty panel still fails */for(let i=0;i<20;i++){const f=p.frames().find(x=>x.url().includes("scene.html"));const t=f?await f.evaluate(()=>document.getElementById("title")?.textContent||"").catch(()=>""):"";if(t)break;await p.waitForTimeout(500)}
  await p.waitForTimeout(2500);const share=await lit(p,`${vp}-${lang}-${k}`);const s=await state(p);
  const teach=s.msgs.filter(m=>m.startsWith("T:")),stud=s.msgs.filter(m=>m.startsWith("S:"));
  ok(`[${vp}] ${lang} ${k}: right 3D model`,EXPECT[k](v),JSON.stringify(v).slice(0,90));
  ok(`[${vp}] ${lang} ${k}: model visibly rendered`,share>0.025,"lit="+share.toFixed(3));
  ok(`[${vp}] ${lang} ${k}: one question → one answer, no extra messages`,stud.length===1&&teach.length===1&&new Set(teach).size===teach.length,JSON.stringify(s.msgs).slice(0,200));
  ok(`[${vp}] ${lang} ${k}: no page errors`,!errs.some(e=>e.startsWith("pageerror")),errs.join(" | "));await c.close()}
 // 7: every sidebar page
 {const {c,p,errs}=await fresh(vp,"en");const n=await p.evaluate(()=>document.querySelectorAll(".sidebar .nav-btn").length);
  for(let i=0;i<n;i++){const before=errs.length;if(vp!=="d1440"){await p.evaluate(()=>document.querySelector(".burger")?.click());await p.waitForTimeout(300)}
   const label=await p.evaluate(i=>{const e=document.querySelectorAll(".sidebar .nav-btn")[i];const t=e?.textContent.trim()||"";e?.click();return t},i);await p.waitForTimeout(1800);
   const body=await p.evaluate(()=>document.body.innerText.length);ok(`[${vp}] sidebar "${label}" opens cleanly`,body>50&&errs.length===before,errs.slice(before).join(" | "));
   await p.evaluate(()=>document.querySelector(".modal .close,.dialog .close,[aria-label=Close]")?.click()).catch(()=>{});await p.keyboard.press("Escape").catch(()=>{});
   await p.goto(URL0,{waitUntil:"domcontentloaded"});await p.waitForSelector(".topbar",{timeout:30000});await p.waitForTimeout(500)}
  await c.close()}}
// 5: answer tiers (real AI)
if(AI){const P=l=>({name:"Release",grade:"9",board:"GSEB",language:l});
 const deep=await api("/api/answer",{profile:P("Gujarati"),messages:[{role:"student",text:Q.body.gu}]});const wd=words(deep.text);ok("answer tier: Gujarati whole-body question is a full lesson",deep.status===200&&wd>=300,wd+" words");
 const deepEn=await api("/api/answer",{profile:P("English"),messages:[{role:"student",text:"Explain the causes of the revolt of 1857"}]});const we=words(deepEn.text);ok("answer tier: English broad history question is a full lesson",deepEn.status===200&&we>=400,we+" words");
 const short=await api("/api/answer",{profile:P("English"),messages:[{role:"student",text:"What is the capital of Gujarat?"}]});const ws=words(short.text);ok("answer tier: simple fact stays short",short.status===200&&ws>0&&ws<=120,ws+" words");
 for(const [n,t] of [["deep gu",deep.text],["deep en",deepEn.text]])ok(`answer ${n} ends with a finished sentence`,/[.!?।)\]*]\s*$/.test(t.trim()),t.trim().slice(-40))}
// 6: voice
const VOICES=new Set();for(const [l,t] of [["Gujarati","આપણું હૃદય લોહી પંપ કરે છે."],["Hindi","हमारा हृदय खून पंप करता है।"],["English","Our heart pumps blood all day."]]){const r=await api("/api/tts",{text:t,profile:{name:"R",grade:"9",board:"GSEB",language:l}});let j={};try{j=JSON.parse(r.text)}catch{}
 ok(`voice ${l}: audio returned`,r.status===200&&(j.audio||"").length>4000&&Array.isArray(j.words)&&j.words.length>0,`status ${r.status}, ${(j.audio||"").length} b64 chars, ${j.words?.length||0} words, ${j.engine||""} ${j.voice||""}`);if(j.voice)VOICES.add(j.voice)}
{let F={};try{F=await (await fetch(URL0+"/api/features",{headers:H})).json()}catch{}if(F.oneVoice!==false)ok("one voice persona: the same voice for Gujarati, Hindi and English",VOICES.size===1,[...VOICES].join(", "))}
// 8: rotating outliers (real AI)
if(AI){const {pick}=await import("./qa/pool.mjs");const items=pick(Date.now()%1e6,6,{real:true}).filter(x=>x.subj!=="offtopic"&&x.subj!=="unsafe").slice(0,isProd(URL0)?Math.max(1,AIBUD-3):5);
 for(const it of items){const lang=/gu/.test(it.lang)?"gu":/hi/.test(it.lang)?"hi":"en";const {c,p,errs}=await fresh("d1440",lang,{stub:false});const tts=[];
  p.on("request",r=>{if(r.url().includes("/api/tts")){try{const j=JSON.parse(r.postData()||"{}");if(!j.warm)tts.push(j.lang||"?")}catch{}}});
  await ask(p,it.q);let v=null,s=null;for(let i=0;i<70;i++){await p.waitForTimeout(700);v=await p.evaluate(()=>({vis:window.__mitraVisual||null,route:window.__mitraRoute||""}));s=await state(p);if(v.vis&&s.msgs.some(m=>m.startsWith("T:"))&&i>12)break}
  const f=p.frames().find(x=>x.url().includes("scene.html"));const ft=f?await f.evaluate(()=>[document.getElementById("title")?.textContent||"",...[...document.querySelectorAll(".lbl,#svgw text,#tplw")].map(e=>e.textContent)].join(" ")).catch(()=>""):"";
  const is3d=!!(v?.vis?.model||v?.vis?.live3d);const tag=`outlier [${it.lang}] "${it.q.slice(0,50)}"`;
  if(it.expect==="B")ok(`${tag}: maths on the step board, not 3D`,!is3d&&v?.route==="math",JSON.stringify(v?.vis||{}).slice(0,80));
  else ok(`${tag}: a picture is shown`,!!v?.vis,JSON.stringify(v?.vis||{}).slice(0,80));
  const gu=(ft.match(/[\u0A80-\u0AFF]/g)||[]).length,hi=(ft.match(/[\u0900-\u097F]/g)||[]).length;
  ok(`${tag}: labels in the lesson script`,lang==="gu"?hi===0:lang==="hi"?gu===0:gu+hi===0,`gu=${gu} hi=${hi}`);
  const L=[...new Set(tts)];ok(`${tag}: one voice language`,L.length<=1,JSON.stringify(L));
  ok(`${tag}: answered, no page errors`,s.msgs.some(m=>m.startsWith("T:"))&&!errs.some(e=>e.startsWith("pageerror")),errs.join(" | "));await c.close()}}
await b.close();
// 9: behaviour suite (child process, its own browser)
{const {spawnSync}=await import("child_process");const env={...process.env,U:URL0,OUT:OUT+"/behaviour",AI:AI&&!isProd(URL0)?"1":"0"};/* production: behaviour runs stubbed (no quota) */if(process.env.RC_SHARE)env.SHARE=process.env.RC_SHARE;
 const r=spawnSync(process.execPath,[new URL("./qa/behaviour.mjs",import.meta.url).pathname],{env,encoding:"utf8",timeout:900000});
 let j=null;try{j=JSON.parse(fs.readFileSync(OUT+"/behaviour/behaviour.json","utf8"))}catch{}
 if(!j)ok("behaviour suite ran",false,(r.stderr||"").slice(-300));else for(const x of j.res)ok("behaviour: "+x.n,x.pass,x.i)}
fs.writeFileSync(`${OUT}/result.json`,JSON.stringify({url:URL0,at:new Date().toISOString(),passed:passes.length,failed:fails,passes},null,1));
console.log(`\n${passes.length} passed, ${fails.length} failed`);if(fails.length){console.log("DO NOT PROMOTE:\n - "+fails.join("\n - "));process.exit(1)}console.log("OK TO PROMOTE");
