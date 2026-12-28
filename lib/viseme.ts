/** Viseme timing: maps text (Gujarati / Devanagari / Latin) to mouth shapes and times them over word boundaries or audio duration. */
export type Vis="X"|"A"|"E"|"I"|"O"|"U"|"M";
export type Word=[number,number,string]; // startMs, durMs, text
export type Cue={t:number,v:Vis};
const LAB=/[પફબભમपफबभमpbm]/i, A_=/[ાઆઅआअ]/, E_=/[િીેૈઇઈએઐिीेैइईएऐ]/, O_=/[ોૌઓઔॉोौओऔ]/, U_=/[ુૂઉઊुूउऊ]/, CONS=/[\u0A95-\u0AB9\u0915-\u0939]/, SKIP=/[્्ંંःઃँઁ\u0ABC\u093C]/;
/** Sequence of visemes for one word (syllable-ish). */
export function wordVis(w:string):Vis[]{const out:Vis[]=[];const s=w.toLowerCase();
 for(let i=0;i<s.length;i++){const c=s[i],n=s[i+1]||"";
  if(/[0-9]/.test(c)){out.push("E","A");continue}
  if(CONS.test(c)){if(LAB.test(c))out.push("M");else if(/[ફf]/.test(c))out.push("I");
   if(n&&(A_.test(n)||E_.test(n)||O_.test(n)||U_.test(n)||SKIP.test(n)))continue;out.push("A");continue}
  if(A_.test(c)){out.push("A");continue}if(E_.test(c)){out.push("E");continue}if(O_.test(c)){out.push("O");continue}if(U_.test(c)){out.push("U");continue}
  if(/[a-z]/.test(c)){if(/[mbp]/.test(c))out.push("M");else if(/[fv]/.test(c))out.push("I");else if(c==="a")out.push("A");else if(/[eiy]/.test(c))out.push("E");else if(c==="o")out.push("O");else if(/[uw]/.test(c))out.push("U");else if(/[sztdnlrckgjhxq]/.test(c)&&!/[aeiou]/.test(n))out.push("I")}}
 const d:Vis[]=[];for(const v of out)if(d[d.length-1]!==v)d.push(v);return d.length?d:["A"]}
/** Cue list (ms from audio start) from word boundaries. Mouth closes between words with gaps > 90 ms. */
export function cuesFromWords(words:Word[]):Cue[]{const c:Cue[]=[{t:0,v:"X"}];let prevEnd=0;
 for(const [st,du,tx] of words){if(st-prevEnd>90)c.push({t:prevEnd,v:"X"});const vs=wordVis(tx);const step=Math.max(45,du/vs.length);vs.forEach((v,i)=>c.push({t:st+i*step,v}));prevEnd=st+du}
 c.push({t:prevEnd,v:"X"});return c}
/** No word timings (Gemini audio): spread text visemes across duration; words split proportional to length. */
export function cuesFromText(text:string,durMs:number):Cue[]{const ws=text.replace(/[\[\]*#_`]/g," ").split(/\s+/).filter(Boolean);const tot=ws.reduce((a,w)=>a+w.length+1,0)||1;let t=60;const words:Word[]=[];
 for(const w of ws){const d=(w.length+1)/tot*(durMs-120);words.push([t,d*.88,w]);t+=d;if(/[.!?।,]$/.test(w))t+=0}return cuesFromWords(words)}
export function visAt(c:Cue[]|undefined,ms:number):Vis{if(!c||!c.length)return"X";let lo=0,hi=c.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(c[m].t<=ms)lo=m;else hi=m-1}return c[lo].v}
/** Live-audio fallback: amplitude + a rotating vowel so the mouth shape varies naturally. */
let rot=0,lastSw=0;const CYC:Vis[]=["A","E","O","I","A","U","E"];
export function visFromLevel(l:number,now:number):Vis{if(l<.05)return"X";if(now-lastSw>110){lastSw=now;rot=(rot+1)%CYC.length;if(l<.12)return"M"}const v=CYC[rot];return l>.3?v:(v==="A"?"I":v)}
