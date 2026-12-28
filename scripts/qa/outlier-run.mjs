/** Outlier run: asks each question in a fresh browser (typed mode, real AI) and records what the student actually gets.
 *  env: U (site), SET (json file), OUT (dir), PAR (parallel, default 3), ONLY (comma ids), SHARE (protected preview link), GAP (ms pause after each question) */
import {chromium} from "../../node_modules/playwright/index.mjs";
import fs from "fs";
import {qaTarget,aiBudget} from "./target.mjs";
const U=qaTarget(process.env.U),OUT=process.env.OUT||"qa-out",PAR=+(process.env.PAR||3);
let SET=JSON.parse(fs.readFileSync(process.env.SET,"utf8"));if(process.env.ONLY)SET=SET.filter(x=>process.env.ONLY.split(",").includes(x.id));
{const n=aiBudget(U,SET.length);if(!n)process.exit(2);SET=SET.slice(0,n)}
fs.mkdirSync(OUT,{recursive:true});
const LANG={en:"English",gu:"Gujarati",hi:"Hindi",mixgu:"Gujarati",mixhi:"Hindi"};
let CK="";async function share(){if(process.env.SHARE){const r=await fetch(process.env.SHARE,{redirect:"manual"});const v=(r.headers.getSetCookie()||[]).map(x=>x.split(";")[0]).join("; ");if(v)CK=v}}await share();
const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--autoplay-policy=no-user-gesture-required"]});
async function one(it){
 const c=await b.newContext({viewport:{width:1440,height:900},...(CK?{serviceWorkers:"block"}:{})});
 if(CK){const host=new URL(U).hostname;await c.route(u=>u.hostname===host,async r=>{try{const res=await r.fetch({headers:{...r.request().headers(),cookie:CK},maxRedirects:0});await r.fulfill({response:res})}catch{await r.continue().catch(()=>{})}})}
 const p=await c.newPage();const tts=[];const api=[];const tm={};const errs=[];
 p.on("pageerror",e=>errs.push(e.message.slice(0,160)));
 p.on("request",r=>{if(r.url().includes("/api/tts")){try{const j=JSON.parse(r.postData()||"{}");if(!j.warm)tts.push({t:Date.now(),text:j.text})}catch{}}});
 p.on("response",async r=>{const u=r.url();const m=u.match(/\/api\/([a-z0-9]+)/);if(!m)return;if(m[1]==="answer"&&!tm.ans)tm.ans=Date.now();api.push(m[1]+":"+r.status());if(m[1]==="tts"&&r.status()!==204){try{const j=await r.json();const x=tts.find(z=>!z.engine);if(x){x.engine=j.engine||j.error;x.ms=Date.now()-x.t}}catch{}}});
 const lang=LANG[it.lang]||"English";
 await p.goto(U+"/credits");await p.evaluate(([l,g])=>{localStorage.clear();localStorage.setItem("mitra-profile",JSON.stringify({name:"QA",grade:String(g),board:"GSEB",language:l}))},[lang,it.cls||9]);
 await p.goto(U);try{await p.waitForSelector(".topbar",{timeout:40000})}catch(e){/* expired preview access: renew once and retry */await share();await p.goto(U);await p.waitForSelector(".topbar",{timeout:40000})}await p.waitForTimeout(700);
 const sel=(await p.$(".home .askbar input"))?".home .askbar input":".text-entry input";
 const t0=Date.now();await p.fill(sel,it.q);await p.press(sel,"Enter");
 let ansDone=null,firstAudio=null;let snap=null,stable=0,last="";
 for(let i=0;i<120;i++){await p.waitForTimeout(500);
  const s=await p.evaluate(()=>{const T=window.__mitraT||{};const ms=[...document.querySelectorAll(".chat .message.teacher")];return {T:{fa:T.firstAudio,vis:T.visual},words:ms.length?ms.at(-1).innerText.split(/\s+/).length:0,text:ms.length?ms.at(-1).innerText:"",phase:document.querySelector(".fp-head small")?.textContent||"",vis:window.__mitraVisual?JSON.stringify(window.__mitraVisual).slice(0,160):""}});
  if(s.T.fa&&!firstAudio)firstAudio=s.T.fa;
  const f=p.frames().find(x=>x.url().includes("scene.html"));
  const fr=f?await f.evaluate(()=>{const vis=id=>{const e=document.getElementById(id);return e&&getComputedStyle(e).display!=="none"&&e.innerHTML.trim()};const cv=document.querySelector("canvas");const cvOn=cv&&getComputedStyle(cv).display!=="none";
    const kind=vis("svgw")?"svg":vis("draww")?"board":vis("interw")?"interactive":vis("imgw")?"image":vis("tplw")?"tpl:"+(document.querySelector("#tplw [data-tpl]")?.getAttribute("data-tpl")||document.querySelector("#tplw > *")?.className||"?"):(getComputedStyle(document.getElementById("load")).display!=="none"?"loading":cvOn&&document.getElementById("title").textContent?"3d":"empty");
    const lbls=[...document.querySelectorAll(".lbl")].filter(e=>e.offsetParent).map(e=>e.textContent.trim());
    const txt=[document.getElementById("title")?.textContent||"",...lbls,document.getElementById("cap")?.textContent||"",...[...document.querySelectorAll("#svgw text,#tplw,#draww")].map(e=>e.textContent)].join(" | ").replace(/\s+/g," ").slice(0,1500);
    return {kind,txt,title:document.getElementById("title")?.textContent||""}}).catch(()=>({kind:"err",txt:""})):{kind:"noframe",txt:""};
  const key=fr.kind+"|"+s.words;if(key===last)stable++;else{stable=0;last=key}
  snap={...s,fr};
  if(s.words>0&&!ansDone&&stable>=4)ansDone=Date.now()-t0;
  if(firstAudio&&stable>=6&&!/loading|noframe|empty/.test(fr.kind))break}
 await p.screenshot({path:`${OUT}/${it.id}.png`});
 const r={...it,kind:snap?.fr.kind,frameText:snap?.fr.txt,title:snap?.fr.title,vis:snap?.vis,firstAudio,ansHdr:tm.ans?tm.ans-t0:null,ttsReq:tts[0]?tts[0].t-t0:null,tts0ms:tts[0]?.ms??null,words:snap?.words,answer:snap?.text,tts:tts.slice(0,4).map(x=>({engine:x.engine,ms:x.ms,text:(x.text||"").slice(0,120)})),api:[...new Set(api)],errs};
 await c.close();return r}
/* results.json is written after every question; RESUME=1 keeps earlier results in OUT and skips their ids. Each question has a hard limit (QTIMEOUT ms, default 150000) so one stuck page cannot stall the run. */
const RF=OUT+"/results.json";const res=process.env.RESUME&&fs.existsSync(RF)?JSON.parse(fs.readFileSync(RF,"utf8")).filter(r=>r.kind!=="crash"&&r.kind!=="timeout"&&!(r.api||[]).some(a=>/:401$/.test(a))):[];
const done=new Set(res.map(r=>r.id));SET=SET.filter(x=>!done.has(x.id));let k=0;const QT=+(process.env.QTIMEOUT||150000);
const save=()=>fs.writeFileSync(RF,JSON.stringify(res,null,1));
await Promise.all(Array.from({length:PAR},async()=>{while(k<SET.length){const it=SET[k++];let to;try{const r=await Promise.race([one(it),new Promise((_,rej)=>{to=setTimeout(()=>rej(new Error("question timeout")),QT)})]);clearTimeout(to);res.push(r);save();if(process.env.GAP)await new Promise(z=>setTimeout(z,+process.env.GAP));console.log(it.id,r.kind,"fa="+r.firstAudio,"w="+r.words,(r.tts[0]||{}).engine||"-",it.q.slice(0,40))}catch(e){clearTimeout(to);const t=/question timeout/.test(String(e));res.push({...it,kind:t?"timeout":"crash",err:String(e).slice(0,200)});save();console.log(it.id,t?"TIMEOUT":"CRASH",String(e).slice(0,120))}}}));
save();await Promise.race([b.close(),new Promise(z=>setTimeout(z,10000))]);process.exit(0);
