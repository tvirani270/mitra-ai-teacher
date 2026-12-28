/** Live mode time-to-first-audio: fake mic plays the question, mic is switched off at its end, first output audio is timed. */
import {chromium} from "playwright";
import {execSync} from "child_process";
import {qaTarget,aiBudget} from "./target.mjs";
const B=qaTarget(process.env.B);if(!aiBudget(B,1))process.exit(2);const L=process.env.L||"gu";const LANG={gu:"Gujarati",hi:"Hindi",en:"English"}[L];
const WAV=process.env.WAV||`q-${L}.wav`;const dur=parseFloat(execSync(`ffprobe -v quiet -show_entries format=duration -of csv=p=0 ${WAV}`).toString())*1000;
const b=await chromium.launch({args:["--use-fake-ui-for-media-stream","--use-fake-device-for-media-stream","--use-file-for-fake-audio-capture="+WAV+"%noloop","--autoplay-policy=no-user-gesture-required"]});
let CK="";if(process.env.SHARE){const r=await fetch(process.env.SHARE,{redirect:"manual"});CK=(r.headers.getSetCookie()||[]).map(x=>x.split(";")[0]).join("; ")}
const c=await b.newContext({viewport:{width:1440,height:900},permissions:["microphone"],...(CK?{serviceWorkers:"block"}:{})});
if(CK){const host=new URL(B).hostname;await c.route(u=>u.hostname===host,async r=>{try{const res=await r.fetch({headers:{...r.request().headers(),cookie:CK},maxRedirects:0});await r.fulfill({response:res})}catch{await r.continue().catch(()=>{})}})}
await c.addInitScript(()=>{window.__starts=[];const o=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){try{window.__starts.push(performance.now()+Math.max(0,((a[0]||0)-this.context.currentTime)*1000))}catch{}return o.apply(this,a)}});
const p=await c.newPage();const errs=[];p.on("pageerror",e=>errs.push(e.message.slice(0,100)));
await p.goto(B+"/credits");await p.evaluate(l=>{localStorage.clear();localStorage.setItem("mitra-profile",JSON.stringify({name:"QA",grade:"8",board:"GSEB",language:l}))},LANG);
await p.goto(B);await p.waitForSelector(".topbar",{timeout:40000});await p.waitForTimeout(1500);
const clickMic=()=>p.evaluate(()=>{const e=[...document.querySelectorAll("button")].find(x=>x.offsetParent&&/\bmic\b/.test(x.className));e?.click();return performance.now()});
const tOn=await clickMic();await p.waitForTimeout(dur+400);const tOff=await clickMic();
let first=null;for(let i=0;i<80&&!first;i++){await p.waitForTimeout(250);first=await p.evaluate(t=>(window.__starts||[]).find(x=>x>t)||null,tOff-200)}
await p.waitForTimeout(3000);const msgs=await p.evaluate(()=>[...document.querySelectorAll(".chat .message")].map(m=>m.className.replace("message ","")+":"+m.textContent.replace(/\s+/g," ").slice(0,70)));
console.log(JSON.stringify({L,ttfaAfterMicOff:first?Math.round(first-tOff):null,msgs,errs}));await b.close();
