/** v22 voice-persona check: ONE teacher voice for a whole session, across typed and mic (Live) questions and gu/hi/en.
 *  For each new question it logs every /api/tts voice id used for the answer, and how many audio chunks Live's own
 *  "Kore" voice played (Live plays at 24 kHz in its own AudioContext). PASS = one voice id for all answers and 0 Kore chunks.
 *  env: U (preview), SHARE (preview link, never printed), OUT, PROFILE_LANG (default "Match my speech"), STEPS (json file)
 *  Mic questions are WAV files injected through getUserMedia, so mic and typed turns can alternate in one session. */
import {chromium} from "playwright";import fs from "fs";import path from "path";
import {qaTarget,aiBudget} from "./target.mjs";
const U=qaTarget(process.env.U),OUT=process.env.OUT||"qa-persona";fs.mkdirSync(OUT,{recursive:true});
const STEPS=JSON.parse(fs.readFileSync(process.env.STEPS,"utf8"));if(!aiBudget(U,STEPS.length))process.exit(2);
let CK="";if(process.env.SHARE){const r=await fetch(process.env.SHARE,{redirect:"manual"});CK=(r.headers.getSetCookie()||[]).map(x=>x.split(";")[0]).join("; ")}
const b=await chromium.launch({args:["--autoplay-policy=no-user-gesture-required","--use-fake-ui-for-media-stream"]});
const c=await b.newContext({viewport:{width:1440,height:900},permissions:["microphone"],...(CK?{serviceWorkers:"block"}:{})});
const host=new URL(U).hostname;
await c.route(u=>u.hostname===host,async r=>{const u=new URL(r.request().url());if(u.pathname.startsWith("/__qa/")){return r.fulfill({status:200,contentType:"audio/wav",body:fs.readFileSync(path.join(process.env.WAVDIR||".",path.basename(u.pathname)))})}
 try{const res=await r.fetch({headers:{...r.request().headers(),...(CK?{cookie:CK}:{})},maxRedirects:0});await r.fulfill({response:res})}catch{await r.continue().catch(()=>{})}});
await c.addInitScript(()=>{const W=window;W.__kore=0;W.__starts=[];
 const cb=AudioContext.prototype.createBuffer;AudioContext.prototype.createBuffer=function(...a){if(this.sampleRate===24000&&a[2]===24000)W.__kore++;return cb.apply(this,a)};
 const st=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){W.__starts.push(performance.now());return st.apply(this,a)};
 const md=navigator.mediaDevices;md.getUserMedia=async()=>{const ctx=new AudioContext();await ctx.resume();const ab=await (await fetch(W.__micWav)).arrayBuffer();const buf=await ctx.decodeAudioData(ab);const s=ctx.createBufferSource();s.buffer=buf;const d=ctx.createMediaStreamDestination();s.connect(d);s.start();return d.stream}});
const p=await c.newPage();const tts=[];
p.on("response",async r=>{if(!r.url().includes("/api/tts")||r.status()===204)return;try{const j=await r.json();tts.push({t:Date.now(),voice:j.voice||j.engine||j.error,engine:j.engine})}catch{}});
await p.goto(U+"/credits");await p.evaluate(l=>{localStorage.clear();localStorage.setItem("mitra-profile",JSON.stringify({name:"QA",grade:"8",board:"GSEB",language:l}))},process.env.PROFILE_LANG||"Match my speech");
await p.goto(U);await p.waitForSelector(".topbar",{timeout:40000});await p.waitForTimeout(1500);
const log=[];
const tcount=()=>p.evaluate(()=>document.querySelectorAll(".chat .message.teacher").length);
for(const [i,s] of STEPS.entries()){const m0=await tcount();const k0=await p.evaluate(()=>window.__kore);const n0=tts.length;const t0=Date.now();const ps=await p.evaluate(()=>performance.now());
 if(s.mode==="mic"){await p.evaluate(w=>{window.__micWav="/__qa/"+w},s.wav);await p.evaluate(()=>{const e=[...document.querySelectorAll("button")].find(x=>x.offsetParent&&/\bmic\b/.test(x.className));e?.click()})}
 else{const sel=(await p.$(".home .askbar input"))?".home .askbar input":".text-entry input";await p.fill(sel,s.q);await p.press(sel,"Enter")}
 /* v22: wait for THIS question's answer bubble, then its first audio (the previous answer may still be finishing) */
 let first=null,newMsg=false,tm=ps;for(let j=0;j<120;j++){await p.waitForTimeout(500);if(!newMsg&&await tcount()>m0){newMsg=true;tm=await p.evaluate(()=>performance.now())-600}if(newMsg){first=await p.evaluate(t=>(window.__starts||[]).find(x=>x>t)||null,tm);if(first&&tts.length>n0)break}}
 await p.waitForTimeout(s.listen||7000);
 const mine=tts.slice(n0);const kore=(await p.evaluate(()=>window.__kore))-k0;
 const ans=await p.evaluate(()=>{const m=[...document.querySelectorAll(".chat .message.teacher")];return m.length?m.at(-1).innerText.replace(/\s+/g," ").slice(0,90):""});
 const body=ans.replace(/^Mitra\s*/,"");const sc=/[\u0A80-\u0AFF]/.test(body)?"gu":/[\u0900-\u097F]/.test(body)?"hi":"en";
 const row={n:i+1,mode:s.mode,lang:s.lang,q:s.q,answered:newMsg,answerLang:sc,langOK:sc===s.lang,voices:[...new Set(mine.map(x=>x.voice))],ttsCalls:mine.length,koreChunks:kore,firstAudioMs:first?Math.round(first-ps):null,answer:ans};log.push(row);console.log(JSON.stringify(row))}
await p.screenshot({path:OUT+"/persona-end.png"});
const all=[...new Set(log.flatMap(r=>r.voices))];const pass=all.length===1&&log.every(r=>r.koreChunks===0&&r.ttsCalls>0);
fs.writeFileSync(OUT+"/persona.json",JSON.stringify({voices:all,pass,log},null,1));console.log(pass?"PASS one voice:":"FAIL voices:",all.join(", "));
await Promise.race([b.close(),new Promise(z=>setTimeout(z,8000))]);process.exit(pass?0:1);
