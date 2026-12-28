"use client";
import type { Profile } from "./teacher";
import { livePrompt } from "./teacher";
const LANGS:Record<string,string[]>={Gujarati:["gu-IN"],Hindi:["hi-IN"],English:["en-IN"]};
/** Push-to-talk Live session. Local voice-activity detection decides when the student starts/stops talking
 *  (activityStart/activityEnd), so the teacher never answers half a sentence and never interrupts itself. */
/** Join streamed transcription chunks: keep the model's own spacing, but add a space where two
 *  chunks obviously belong to different words (sentence end, case change, script change). */
export function joinChunk(prev:string,chunk:string){
 if(!prev||!chunk||/\s$/.test(prev)||/^[\s.,!?;:)\]।]/.test(chunk))return prev+chunk;
 const a=prev.slice(-1),b=chunk[0];
 const latin=(c:string)=>/[A-Za-z]/.test(c),indic=(c:string)=>/[\u0900-\u0AFF]/.test(c);
 if(/[.!?।:;,]/.test(a)&&/[\p{L}\p{N}]/u.test(b))return prev+" "+chunk;
 if(/[a-z]/.test(a)&&/[A-Z]/.test(b))return prev+" "+chunk;
 if((latin(a)&&indic(b))||(indic(a)&&latin(b)))return prev+" "+chunk;
 return prev+chunk;
}
/** Restore hyphens the transcription drops in common compounds ("secondclass" -> "second-class"). */
export function fixGlued(t:string){
 return t.replace(/\b(first|second|third|fourth|fifth|one|two|three|four|half|high|low|well|self|right|left|long|short|full|part|non|multi|double|single)(class|angled|known|time|dimensional|way|term|hand|sided|cell|celled|step|digit|fold|made|like|life|level)\b/gi,"$1-$2");
}
export class LiveTeacher {
 ws?: WebSocket; stream?: MediaStream; source?: MediaStreamAudioSourceNode; input?: AudioContext; processor?: ScriptProcessorNode; playback?: AudioContext; next=0; userText=""; teacherText="";
 micOn=false; heard=false; lastVoice=0; micStart=0; speaking=false; silenceMs=1300; continuous=false; active=false; private loud=0; private pre:string[]=[]; private gotModel=false;
 onStatus:(s:string)=>void=()=>{}; onTranscript:(role:"student"|"teacher",text:string,final?:boolean)=>void=()=>{}; onError:(e:string)=>void=()=>{}; onMic:(on:boolean)=>void=()=>{}; onLevel:(l:number)=>void=()=>{}; onTurn:()=>void=()=>{};
 async connect(profile:Profile){
  this.onStatus("connecting");
  try{await this.openWs(profile,true)}catch(e){try{this.ws?.close()}catch{}await this.openWs(profile,false)}
  this.playback=new AudioContext({sampleRate:24000});this.onStatus("ready");
 }
 private async openWs(profile:Profile,hints:boolean){
  const tr=await fetch("/api/live-token",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(profile)});const td=await tr.json();if(!tr.ok)throw new Error(td.error);
  const ws=new WebSocket(`wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=${encodeURIComponent(td.token)}`);this.ws=ws;
  const codes=LANGS[profile.language]||["gu-IN","hi-IN","en-IN"];
  const setup:any={model:td.model,generationConfig:{responseModalities:["AUDIO"],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:"Kore"}}}},systemInstruction:{parts:[{text:livePrompt(profile)}]},inputAudioTranscription:hints?{languageCodes:codes}:{},outputAudioTranscription:{},realtimeInputConfig:{automaticActivityDetection:{disabled:true}},sessionResumption:{},contextWindowCompression:{slidingWindow:{}}};
  await new Promise<void>((resolve,reject)=>{const t=setTimeout(()=>reject(new Error("Live connection timed out")),15000);ws.onerror=()=>{clearTimeout(t);reject(new Error("Could not connect to Gemini Live"))};ws.onclose=(ev)=>{clearTimeout(t);reject(new Error("Live closed "+ev.code))};ws.onopen=()=>ws.send(JSON.stringify({setup}));ws.onmessage=async(e)=>{const d=JSON.parse(typeof e.data==="string"?e.data:await e.data.text());if(d.setupComplete){clearTimeout(t);resolve();return}this.receive(d)};});
  ws.onclose=()=>{this.stopMic();this.onStatus("idle")};
 }
 get open(){return this.ws?.readyState===1}
 private send(o:any){if(this.open)this.ws!.send(JSON.stringify(o))}
 async startMic(){
  if(this.micOn)return;
  this.stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
  this.input=new AudioContext({sampleRate:16000});await this.input.resume();this.playback?.resume();
  this.source=this.input.createMediaStreamSource(this.stream);this.processor=this.input.createScriptProcessor(2048,1,1);const silent=this.input.createGain();silent.gain.value=0;
  this.micOn=true;this.heard=false;this.active=false;this.loud=0;this.pre=[];this.micStart=this.lastVoice=performance.now();this.onMic(true);
  this.processor.onaudioprocess=(e)=>{if(!this.micOn||!this.open)return;const a=e.inputBuffer.getChannelData(0);let sum=0;const pcm=new Int16Array(a.length);for(let i=0;i<a.length;i++){const s=Math.max(-1,Math.min(1,a[i]));sum+=s*s;pcm[i]=s*32767}
   const rms=Math.sqrt(sum/a.length),now=performance.now();this.onLevel(rms);
   let b="";for(const x of new Uint8Array(pcm.buffer))b+=String.fromCharCode(x);const chunk=btoa(b);
   const thr=this.speaking?0.06:0.02;
   if(rms>thr){this.loud++;this.lastVoice=now}else this.loud=0;
   if(!this.active){this.pre.push(chunk);if(this.pre.length>4)this.pre.shift();
    if(this.loud>=3){this.active=true;this.fromText=false;this.heard=true;if(this.speaking)this.stopAudio();this.flushTeacher();this.muted=false;this.userText="";this.gotModel=false;this.send({realtimeInput:{activityStart:{}}});for(const c of this.pre)this.send({realtimeInput:{audio:{data:c,mimeType:"audio/pcm;rate=16000"}}});this.pre=[];this.onStatus("listening")}
    else if(!this.continuous&&!this.heard&&now-this.micStart>8000)this.stopMic();
    return}
   this.send({realtimeInput:{audio:{data:chunk,mimeType:"audio/pcm;rate=16000"}}});
   if(now-this.lastVoice>this.silenceMs){this.endActivity();if(!this.continuous)this.stopMic()}};
  this.source.connect(this.processor);this.processor.connect(silent);silent.connect(this.input.destination);this.onStatus("listening");
 }
 private endActivity(){if(!this.active)return;this.active=false;this.send({realtimeInput:{activityEnd:{}}});this.onStatus("thinking")}
 stopMic(){if(!this.micOn&&!this.stream)return;this.endActivity();this.micOn=false;try{this.processor?.disconnect();this.source?.disconnect()}catch{}this.stream?.getTracks().forEach(t=>t.stop());this.stream=undefined;this.input?.close().catch(()=>{});this.input=undefined;
  this.onMic(false);this.onLevel(0);if(!this.speaking)this.onStatus(this.heard?"thinking":"ready")}
 muted=false;contPending=false;
 /** v22 oneVoice (extVoice): Live still listens and thinks, but its own voice ("Kore") is not played. The answer text is handed to the
  *  page as it streams (onSpeak) and spoken by the same teacher voice as typed answers, so mic and typed sound like ONE person. */
 extVoice=false;private spoken=0;onSpeak:(delta:string)=>void=()=>{};onSpeakEnd:()=>void=()=>{};onSpeakStop:()=>void=()=>{};
 private speakMore(){if(!this.extVoice||this.ghost||this.muted)return;if(this.spoken>this.teacherText.length)this.spoken=0;const d=this.teacherText.slice(this.spoken);if(d){this.spoken=this.teacherText.length;this.onSpeak(d)}}
 fromText=false;ghost=false;ghostT:any=undefined;onGhost:()=>void=()=>{};
 /** Commit whatever the teacher said so far as its own message, so a new question never lands above it. */
 flushTeacher(){if(this.teacherText.trim())this.onTranscript("teacher",fixGlued(this.teacherText),true);this.teacherText="";this.spoken=0}
 receive(d:any){
  const c=d.serverContent;
  if(c&&(c.turnComplete||c.interrupted))this.contPending=false;
  if(this.muted&&c){if(c.turnComplete||c.interrupted){this.muted=false;this.teacherText="";this.spoken=0;this.gotModel=false}return}
  if(c?.interrupted){this.stopAudio();if(this.teacherText)this.onTranscript("teacher",fixGlued(this.teacherText),true);this.teacherText="";this.spoken=0}
  if(c?.inputTranscription?.text){this.userText=joinChunk(this.userText,c.inputTranscription.text);this.onTranscript("student",this.userText)}
  if(c?.inputTranscription?.text&&this.ghost){this.ghost=false;clearTimeout(this.ghostT)}
  if(c?.outputTranscription?.text&&!this.gotModel&&!this.fromText&&!this.userText.trim()&&!this.ghost){/* the model is answering a voice turn with no words heard (noise, a click, a cough): wait briefly for the student transcript, else drop the reply */this.ghost=true;clearTimeout(this.ghostT);this.ghostT=setTimeout(()=>{if(this.ghost&&!this.userText.trim()){this.ghost=false;this.muted=true;this.teacherText="";this.spoken=0;this.gotModel=false;this.stopAudio();this.onGhost()}else this.ghost=false},1800)}
  if(c?.outputTranscription?.text){if(!this.gotModel){this.gotModel=true;if(this.userText.trim())this.onTranscript("student",this.userText,true);this.userText=""}this.teacherText=joinChunk(this.teacherText,c.outputTranscription.text);if(!this.ghost)this.onTranscript("teacher",this.teacherText);this.speakMore()}
  if(c?.modelTurn?.parts)for(const p of c.modelTurn.parts)if(p.inlineData?.data)this.play(p.inlineData.data);
  if(c?.turnComplete&&this.ghost&&!this.userText.trim()){clearTimeout(this.ghostT);this.ghost=false;this.teacherText="";this.spoken=0;this.gotModel=false;this.stopAudio();this.onGhost();return}
  if(c?.turnComplete&&this.extVoice){this.speakMore();this.onSpeakEnd()}
  if(c?.turnComplete){if(this.userText.trim())this.onTranscript("student",this.userText,true);if(this.teacherText)this.onTranscript("teacher",fixGlued(this.teacherText),true);this.userText="";this.teacherText="";this.spoken=0;this.gotModel=false;this.onTurn();
   if(this.extVoice)return;const left=this.playback?Math.max(0,this.next-this.playback.currentTime):0;setTimeout(()=>{if(this.playback&&this.next<=this.playback.currentTime+0.05){this.speaking=false;this.onStatus(this.micOn?"listening":"ready")}},left*1000+80)}
  if(d.error)this.onError(d.error.message||"Live voice error");
 }
 play(b64:string){if(!this.playback||this.extVoice)return;
  const raw=atob(b64),a=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)a[i]=raw.charCodeAt(i);const pcm=new Int16Array(a.buffer),f=new Float32Array(pcm.length);for(let i=0;i<pcm.length;i++)f[i]=pcm[i]/32768;const buf=this.playback.createBuffer(1,f.length,24000);buf.getChannelData(0).set(f);const src=this.playback.createBufferSource();src.buffer=buf;if(!this.an||this.an.context!==this.playback){this.an=this.playback.createAnalyser();this.an.fftSize=512;this.an.connect(this.playback.destination)}src.connect(this.an);this.next=Math.max(this.playback.currentTime,this.next);src.start(this.next);this.next+=buf.duration;if(!this.speaking){this.speaking=true;this.onStatus("speaking")}}
 an?:AnalyserNode;private lb=new Float32Array(512);
 get outLevel(){if(!this.an||!this.speaking)return 0;this.an.getFloatTimeDomainData(this.lb);let s=0;for(const x of this.lb)s+=x*x;return Math.min(1,Math.sqrt(s/this.lb.length)*6)}
 stopAudio(){if(this.extVoice)this.onSpeakStop();this.next=0;const was=this.speaking;this.speaking=false;this.paused=false;this.playback?.close().catch(()=>{});this.playback=new AudioContext({sampleRate:24000});if(was)this.onStatus(this.micOn?"listening":"ready")}
 paused=false;
 pauseAudio(){if(this.paused)return;this.paused=true;if(!this.extVoice)this.playback?.suspend().catch(()=>{})}
 resumeAudio(){if(!this.paused)return;this.paused=false;if(!this.extVoice)this.playback?.resume().catch(()=>{})}
 sendFrame(data:string){this.send({realtimeInput:{video:{data,mimeType:"image/jpeg"}}})}
 /** v21: ask for the next part while the current answer is still being spoken; its audio is queued behind the current audio (no gap, no cut-off). */
 sendTextQueued(text:string){this.contPending=true;this.fromText=true;this.ghost=false;clearTimeout(this.ghostT);this.muted=false;this.gotModel=false;this.send({clientContent:{turns:[{role:"user",parts:[{text}]}],turnComplete:true}});if(!this.speaking)this.onStatus("thinking")}
 sendText(text:string){this.fromText=true;this.ghost=false;clearTimeout(this.ghostT);this.stopAudio();this.flushTeacher();this.muted=false;this.gotModel=false;this.send({clientContent:{turns:[{role:"user",parts:[{text}]}],turnComplete:true}});this.onStatus("thinking")}
 sendImage(data:string,mimeType:string,prompt:string){this.fromText=true;this.ghost=false;clearTimeout(this.ghostT);this.stopAudio();this.flushTeacher();this.muted=false;this.gotModel=false;this.send({clientContent:{turns:[{role:"user",parts:[{inlineData:{data,mimeType}},{text:prompt}]}],turnComplete:true}});this.onStatus("thinking")}
 /** v22: a "continue" turn queued for the previous topic is also dropped when the student asks something new */
 interrupt(){const busy=this.speaking||!!this.teacherText||this.contPending;this.contPending=false;this.stopAudio();this.flushTeacher();if(busy)this.muted=true}
 stopAll(){this.contPending=false;this.muted=true;this.teacherText="";this.spoken=0;this.gotModel=false;this.stopMic();this.stopAudio()}
 close(){this.stopAll();try{this.ws?.close()}catch{}this.playback?.close().catch(()=>{});this.onStatus("idle")}
}
