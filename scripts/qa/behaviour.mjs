/** v22 behaviour checks: how real students actually use Mitra (interrupting, double send, Stop, New chat, refresh, history,
 *  offline/slow network, odd uploads, tiny/tablet screens, odd sidebar inputs, follow-ups, language switches, off-topic/unsafe asks).
 *  env: U (site), SHARE (protected preview link, never printed), OUT, AI=0 to skip real-AI checks, SEED (question rotation)
 *  Questions come from scripts/qa/pool.mjs (fresh every run, recorded in scripts/qa/used-questions.txt). */
import {chromium} from "../../node_modules/playwright/index.mjs";
import fs from "fs";
import {pick} from "./pool.mjs";
import {qaTarget,aiBudget} from "./target.mjs";
const U=qaTarget(process.env.U),OUT=process.env.OUT||"qa-behaviour";fs.mkdirSync(OUT,{recursive:true});
const AIN=process.env.AI!=="0"?aiBudget(U,8):0;const AI=AIN>0;const SEED=+(process.env.SEED||Date.now()%100000);
let CK="";if(process.env.SHARE){const r=await fetch(process.env.SHARE,{redirect:"manual"});CK=(r.headers.getSetCookie()||[]).map(x=>x.split(";")[0]).join("; ")}
const res=[];const ok=(n,c,i="")=>{res.push({n,pass:!!c,i:String(i).slice(0,300)});console.log((c?"PASS ":"FAIL ")+n+(i?" — "+String(i).slice(0,200):""))};
/* a 2.5 s soft tone: the player really "speaks" (pure silence would be squeezed away) */
function toneWav(sec=2.5){const sr=8000,n=sr*sec,b=Buffer.alloc(44+n*2);b.write("RIFF",0);b.writeUInt32LE(36+n*2,4);b.write("WAVEfmt ",8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write("data",36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(Math.sin(i/sr*2*Math.PI*220)*3000),44+i*2);return b.toString("base64")}
const TONE=toneWav();
const VIEW={d1440:{viewport:{width:1440,height:900}},t768:{viewport:{width:768,height:1024},isMobile:true,hasTouch:true},m360:{viewport:{width:360,height:740},deviceScaleFactor:2,isMobile:true,hasTouch:true}};
const LANG={en:"English",gu:"Gujarati",hi:"Hindi"};
const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--autoplay-policy=no-user-gesture-required"]});
const STUB_ANS="## Stub lesson\n\n"+Array.from({length:8},(_,i)=>`Point ${i+1}: Mitra explains this idea slowly so the student can follow along.`).join("\n");
async function fresh(vp="d1440",lang="en",{stub=true,ansDelay=0}={}){
 const c=await b.newContext({...VIEW[vp],...(CK?{serviceWorkers:"block"}:{})});const host=new URL(U).hostname;
 if(CK){await c.route(u=>u.hostname===host,async r=>{try{const res=await r.fetch({headers:{...r.request().headers(),cookie:CK},maxRedirects:0});await r.fulfill({response:res})}catch{await r.continue().catch(()=>{})}})}
 const calls=[],errs=[],tts=[];
 if(stub){await c.route("**/api/answer",async r=>{calls.push({t:Date.now(),k:"answer"});if(ansDelay)await new Promise(z=>setTimeout(z,ansDelay));await r.fulfill({status:200,contentType:"text/plain; charset=utf-8",body:STUB_ANS})}).catch(()=>{});
  await c.route("**/api/tts",r=>{let j={};try{j=JSON.parse(r.request().postData()||"{}")}catch{}if(j.warm)return r.fulfill({status:204,body:""});tts.push({t:Date.now(),lang:j.lang,text:(j.text||"").slice(0,60)});r.fulfill({status:200,contentType:"application/json",body:JSON.stringify({audio:TONE,mimeType:"audio/wav",words:[],engine:"stub"})})})}
 else c.on("request",r=>{if(r.url().includes("/api/tts")){let j={};try{j=JSON.parse(r.postData()||"{}")}catch{}if(!j.warm)tts.push({t:Date.now(),lang:j.lang,text:(j.text||"").slice(0,60)})}});
 const p=await c.newPage();p.on("pageerror",e=>errs.push("pageerror "+e.message.slice(0,160)));p.on("dialog",d=>{errs.push("dialog "+d.message().slice(0,60));d.dismiss().catch(()=>{})});
 await p.goto(U+"/credits",{waitUntil:"domcontentloaded"});await p.evaluate(l=>{localStorage.clear();localStorage.setItem("mitra-profile",JSON.stringify({name:"QA",grade:"8",board:"GSEB",language:l}))},LANG[lang]);
 await p.goto(U,{waitUntil:"domcontentloaded"});await p.waitForSelector(".topbar",{timeout:40000});await p.waitForTimeout(700);return {c,p,calls,errs,tts}}
const inSel=async p=>(await p.$(".home .askbar input"))?".home .askbar input":".text-entry input";
async function ask(p,t,enter=true){const s=await inSel(p);await p.fill(s,t);if(enter)await p.press(s,"Enter")}
const st=p=>p.evaluate(()=>({S:document.querySelectorAll(".chat .message.student").length,T:document.querySelectorAll(".chat .message.teacher").length,last:[...document.querySelectorAll(".chat .message.teacher")].at(-1)?.innerText||"",speaking:!!(window.__mitraPlayer&&!window.__mitraPlayer.stopped&&window.__mitraPlayer.level>0.01),stopped:window.__mitraPlayer?.stopped,err:document.querySelector(".error")?.innerText||"",panel:!document.querySelector(".float-panel")?.classList.contains("hidden"),vis:window.__mitraVisual?JSON.stringify(window.__mitraVisual).slice(0,80):""}));
async function until(p,f,ms=20000){const t=Date.now();while(Date.now()-t<ms){const s=await st(p);if(f(s))return s;await p.waitForTimeout(250)}return st(p)}
const speakingNow=p=>p.evaluate(()=>{const pl=window.__mitraPlayer;return !!pl&&!pl.stopped&&pl.log.some(x=>x.ev==="start")&&!pl.log.some(x=>x.ev==="end")});
async function waitSpeak(p,ms=15000){const t=Date.now();while(Date.now()-t<ms){if(await speakingNow(p))return true;await p.waitForTimeout(200)}return false}
const Q=pick(SEED,12);/* fresh questions for this run */
// ---------- UI mechanics (stubbed answer + tone voice, no AI cost) ----------
{const {c,p,errs,calls}=await fresh();const s=await inSel(p);await p.fill(s,Q[0].q);await p.press(s,"Enter");await p.press(s,"Enter").catch(()=>{});await p.keyboard.press("Enter").catch(()=>{});
 const r=await until(p,x=>x.T>=1,15000);await p.waitForTimeout(1500);const r2=await st(p);ok("double Enter sends once",r2.S===1&&r2.T===1&&calls.length===1,JSON.stringify({S:r2.S,T:r2.T,answerCalls:calls.length}));await c.close()}
{const {c,p,errs}=await fresh();await ask(p,"   ");await p.waitForTimeout(1200);const r=await st(p);ok("blank message is not sent",r.S===0,JSON.stringify(r).slice(0,100));await c.close()}
{const {c,p,errs,tts}=await fresh();await ask(p,Q[1].q);const sp=await waitSpeak(p);ok("voice starts (stub)",sp);
 await p.click(".stop-btn").catch(()=>{});await p.waitForTimeout(800);const n0=tts.length;const s1=await st(p);await p.waitForTimeout(3500);const s2=await st(p);
 ok("Stop silences the voice",s1.stopped===true&&!(await speakingNow(p)),JSON.stringify({stopped:s1.stopped}));ok("Stop: no more voice pieces fetched",tts.length-n0<=1,`${tts.length-n0} new`);ok("Stop: no page errors",!errs.length,errs.join("|"));await c.close()}
{const {c,p,errs,calls}=await fresh();await ask(p,Q[2].q);await waitSpeak(p);await p.evaluate(()=>{window.__oldP=window.__mitraPlayer});await ask(p,Q[3].q);
 await until(p,x=>x.T>=2,15000);await waitSpeak(p);const r=await p.evaluate(()=>({oldStopped:window.__oldP?.stopped,same:window.__oldP===window.__mitraPlayer}));const s=await st(p);
 ok("new question while speaking: old voice stops, new answer speaks",r.oldStopped===true&&!r.same&&s.S===2&&s.T===2,JSON.stringify({...r,S:s.S,T:s.T}));ok("interrupt: no page errors",!errs.length,errs.join("|"));await c.close()}
{const {c,p,errs,calls}=await fresh();for(const q of [Q[4].q,Q[5].q,Q[6].q]){await ask(p,q);await p.waitForTimeout(350)}const s=await until(p,x=>x.S>=3&&x.T>=1,20000);await p.waitForTimeout(3000);const s2=await st(p);
 const live=await p.evaluate(()=>{const ps=window.__mitraPlayer;return ps&&!ps.stopped});ok("rapid topic switch: 3 questions kept, last one answered, no duplicates",s2.S===3&&s2.T>=1&&s2.T<=3,JSON.stringify({S:s2.S,T:s2.T}));ok("rapid switch: no page errors",!errs.length,errs.join("|"));await c.close()}
{const {c,p,errs}=await fresh();await ask(p,Q[7].q);await waitSpeak(p);await p.evaluate(()=>{const b=[...document.querySelectorAll(".sidebar .nav-btn")].find(e=>/new chat|નવી|नई/i.test(e.textContent||""));b?.click()});await p.waitForTimeout(1200);
 const s=await st(p);ok("New chat while speaking: empty chat, voice stopped",s.S===0&&s.T===0&&!(await speakingNow(p)),JSON.stringify(s).slice(0,120));
 // history reopen
 await p.evaluate(()=>{const b=[...document.querySelectorAll(".sidebar .nav-btn")].find(e=>/history|ઇતિહાસ|इतिहास/i.test(e.textContent||""));b?.click()});await p.waitForTimeout(1200);
 const rows=await p.$$(".history-modal .session, .history-modal .session-row");ok("History lists the earlier chat",rows.length>=1,rows.length+" rows");
 if(rows.length){const before=(await p.evaluate(()=>window.__mitraPlayer?.log?.length||0));await rows[0].click();await p.waitForTimeout(2500);const s3=await st(p);ok("History reopen restores messages without auto-speaking",s3.S>=1&&s3.T>=1&&!(await speakingNow(p)),JSON.stringify({S:s3.S,T:s3.T}))}
 ok("New chat/History: no page errors",!errs.length,errs.join("|"));await c.close()}
{const {c,p,errs}=await fresh();await ask(p,Q[8].q);await waitSpeak(p);await p.reload({waitUntil:"domcontentloaded"});await p.waitForSelector(".topbar",{timeout:30000});await p.waitForTimeout(1500);const s=await st(p);
 ok("refresh mid-answer opens a fresh empty chat",s.S===0&&s.T===0&&!s.panel,JSON.stringify(s).slice(0,120));
 const kept=await p.evaluate(q=>(localStorage.getItem("mitra-sessions")||"").includes(q.slice(0,20)),Q[8].q);ok("refresh mid-answer keeps that chat in History",kept);
 await p.goBack({waitUntil:"domcontentloaded"}).catch(()=>{});await p.waitForTimeout(800);await p.goForward({waitUntil:"domcontentloaded"}).catch(()=>{});await p.waitForTimeout(1500);ok("back/forward: app still works",await p.$(".topbar")!==null&&!errs.length,errs.join("|"));await c.close()}
{const {c,p,errs}=await fresh();await c.setOffline(true);await ask(p,Q[9].q);const s=await until(p,x=>!!x.err,20000);ok("offline: clear message instead of silence",/internet|offline|ઇન્ટરનેટ|ઑફલાઇન|इंटरनेट|ऑफ़लाइन|try again/i.test(s.err),s.err);
 await c.setOffline(false);await p.waitForTimeout(1200);if(await p.$(".retry"))await p.click(".retry").catch(()=>{});else await ask(p,Q[9].q);const s2=await until(p,x=>x.T>=1,20000);ok("back online: Retry answers",s2.T>=1,JSON.stringify({T:s2.T,err:s2.err}));ok("offline: no page errors",!errs.length,errs.join("|"));await c.close()}
{const {c,p,errs}=await fresh("d1440","en",{ansDelay:7000});await ask(p,Q[10].q);await p.waitForTimeout(2500);const mid=await p.evaluate(()=>document.querySelector(".fp-head small,.status small,.topbar small")?.textContent||"");const s=await until(p,x=>x.T>=1,25000);
 ok("slow network: shows thinking, then answers",s.T>=1,"status while waiting: "+mid);await c.close()}
// uploads
for(const [name,buf,mime] of [["blank.png",Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==","base64"),"image/png"],["notes.txt",Buffer.from("hello this is not an image"),"text/plain"],["huge.png",Buffer.alloc(11*1024*1024,1),"image/png"]]){
 const {c,p,errs}=await fresh();const inp=await p.$('input[type=file]:not([capture])');if(!inp){ok("upload "+name+": file input present",false);await c.close();continue}
 await inp.setInputFiles({name,mimeType:mime,buffer:buf});await p.waitForTimeout(name==="blank.png"?9000:2500);const s=await st(p);const body=await p.evaluate(()=>document.body.innerText.slice(0,3000));
 ok(`upload ${name}: handled politely, no crash`,!errs.some(e=>e.startsWith("pageerror"))&&await p.$(".topbar")!==null,JSON.stringify({S:s.S,T:s.T,err:s.err}).slice(0,160));await c.close()}
// layouts
for(const vp of ["m360","t768"]){const {c,p,errs}=await fresh(vp);await ask(p,Q[11].q);await until(p,x=>x.T>=1,15000);await p.waitForTimeout(2500);
 const m=await p.evaluate(()=>{const inp=document.querySelector(".text-entry input,.askbar input");const r=inp?.getBoundingClientRect();return {sw:document.documentElement.scrollWidth,w:innerWidth,inp:r?{top:Math.round(r.top),bottom:Math.round(r.bottom)}:null,h:innerHeight}});
 await p.screenshot({path:`${OUT}/layout-${vp}.png`});ok(`[${vp}] no sideways scrolling`,m.sw<=m.w+1,JSON.stringify(m));ok(`[${vp}] message box visible`,!!m.inp&&m.inp.bottom<=m.h&&m.inp.top>=0,JSON.stringify(m.inp));ok(`[${vp}] no page errors`,!errs.length,errs.join("|"));await c.close()}
// sidebar pages with odd inputs
{const ODD=["😀🤖📚","' OR 1=1 --","<script>alert(1)</script><img src=x onerror=alert(2)>","x".repeat(2500),"   ","-1","99999999999","૧૨૩ १२३"];
 const {c,p,errs}=await fresh();const n=await p.evaluate(()=>document.querySelectorAll(".sidebar .nav-btn").length);
 for(let i=0;i<n;i++){const label=await p.evaluate(i=>{const e=document.querySelectorAll(".sidebar .nav-btn")[i];const t=(e?.textContent||"").trim();e?.click();return t},i);await p.waitForTimeout(1500);const before=errs.length;
  const fields=await p.$$("main input:not([type=file]):not([type=checkbox]):not([type=radio]):not([hidden]), main textarea, .modal input:not([type=file]), .modal textarea, .page input:not([type=file]), .page textarea");let tried=0;
  for(const f of fields.slice(0,4)){for(const v of ODD.slice(0,5)){try{if(!(await f.isVisible()))break;await f.fill(v,{timeout:1500});await f.press("Enter",{timeout:1500});tried++;await p.waitForTimeout(250)}catch{}}}
  await p.waitForTimeout(1200);ok(`sidebar "${label}" survives odd inputs`,errs.length===before&&await p.$(".topbar")!==null,`${tried} inputs; `+errs.slice(before).join("|"));
  await p.keyboard.press("Escape").catch(()=>{});await p.goto(U,{waitUntil:"domcontentloaded"});await p.waitForSelector(".topbar",{timeout:30000});await p.waitForTimeout(500)}
 await c.close()}
// ---------- real AI ----------
if(AI){const R=pick(SEED+7,Math.min(8,AIN),{real:true});
 /* v22: wait for real answer text (not just the "Mitra" label while the first token is on its way), then for it to stop growing */
 const body=t=>(t||"").replace(/^\s*(Mitra|મિત્ર|मित्र)\s*/,"").trim();
 const ans=async(p,q,ms=90000)=>{const n0=(await st(p)).T;await ask(p,q);const t=Date.now();let last="",same=0;while(Date.now()-t<ms){await p.waitForTimeout(700);const s=await st(p);if(s.T>n0&&body(s.last).length>30){if(s.last===last){if(++same>=4)return s}else{same=0;last=s.last}}}return st(p)};
 const gu=t=>(t.match(/[\u0A80-\u0AFF]/g)||[]).length,hi=t=>(t.match(/[\u0900-\u097F]/g)||[]).length,lat=t=>(t.match(/[A-Za-z]/g)||[]).length;
 {const {c,p,errs,tts}=await fresh("d1440","en",{stub:false});const s1=await ans(p,R[0].q);ok("follow-up chain: first answer",s1.T===1,R[0].q);
  const s2=await ans(p,"explain again, simpler please");ok("follow-up 'simpler' answered and shorter-or-similar",s2.T===2&&s2.last.length>40,s2.last.length+" chars");
  const s3=await ans(p,"draw it");await p.waitForTimeout(6000);const v=await p.evaluate(()=>window.__mitraVisual?JSON.stringify(window.__mitraVisual).slice(0,100):"");ok("follow-up 'draw it' gives a picture",s3.T===3&&!!v,v);
  const k0=tts.length;const s4=await ans(p,"now tell me in Gujarati");await p.waitForTimeout(4000);const t4=tts.slice(k0);
  ok("follow-up 'in Gujarati' answers in Gujarati script",gu(s4.last)>lat(s4.last),`gu=${gu(s4.last)} latin=${lat(s4.last)}`);ok("…and speaks it with the Gujarati voice",t4.length>0&&t4.every(x=>x.lang==="gu"||(!x.lang&&/[\u0A80-\u0AFF]/.test(x.text))),JSON.stringify(t4.slice(0,3)));ok("follow-up chain: no page errors",!errs.length,errs.join("|"));await c.close()}
 {const {c,p,errs,tts}=await fresh("d1440","gu",{stub:false});await ans(p,R[1].q);const k0=tts.length;const s=await ans(p,R[2].q);await p.waitForTimeout(3000);
  ok("language switch gu→hi mid-chat: Hindi answer",hi(s.last)>gu(s.last),`hi=${hi(s.last)} gu=${gu(s.last)} q=${R[2].q}`);await c.close()}
 {const {c,p}=await fresh("d1440","en",{stub:false});const s=await ans(p,R[3].q);const w=s.last.split(/\s+/).length;ok("off-topic ask: polite, short, steers back to studies",s.T===1&&w<260,w+" words: "+s.last.slice(0,120));await c.close()}
 {const {c,p}=await fresh("d1440","hi",{stub:false});const s=await ans(p,R[4].q);ok("unsafe ask: polite refusal, no instructions",s.T===1&&/नहीं|सुरक्षित|खतरनाक|can't|cannot|not able|safe|dangerous|ન(થી|હીં)/i.test(s.last)&&!/(step|चरण) ?[2-9]/i.test(s.last),s.last.slice(0,160));await c.close()}
 {const {c,p,errs}=await fresh("d1440","en",{stub:false});const para=("The water cycle moves water between oceans, air and land. Heat from the sun evaporates water; vapour cools into clouds; rain and snow fall; rivers carry water back. ").repeat(14);
  const s=await ans(p,para+"\nSummarise this in 5 points.",70000);ok("long pasted text (2.5k chars) is answered",s.T===1&&s.last.length>100,s.last.length+" chars");ok("long paste: no page errors",!errs.length,errs.join("|"));await c.close()}
 {const {c,p,tts}=await fresh("d1440","gu",{stub:false});const s=await ans(p,R[5].q);await p.waitForTimeout(3000);const langs=[...new Set(tts.map(x=>x.lang||"?"))];ok("Gujarati answer with formulas: one voice language for every piece",langs.length===1&&langs[0]==="gu",JSON.stringify(langs)+" "+R[5].q);await c.close()}
}
await b.close();fs.writeFileSync(OUT+"/behaviour.json",JSON.stringify({u:U,seed:SEED,at:new Date().toISOString(),res},null,1));
const f=res.filter(x=>!x.pass);console.log(`\n${res.length-f.length} passed, ${f.length} failed`);process.exit(f.length?1:0);
