/** Summarise an outlier run: node analyse.mjs results.json */
import fs from "fs";
const R=JSON.parse(fs.readFileSync(process.argv[2],"utf8"));
const want=x=>x.lang==="gu"||x.lang==="mixgu"?"gu":x.lang==="hi"||x.lang==="mixhi"?"hi":"en";
const cnt=(t,re)=>(t.match(re)||[]).length;
const out={n:R.length,noAnswer:[],mathTo3d:[],mathNotBoard:[],bare:[],wrongScript:[],voiceMix:[],fa:[],words:[],tts:{},art:[]};
for(const x of R){const L=want(x);
 if(!x.words)out.noAnswer.push(x.id+" "+[...(x.api||[])].filter(a=>!/:200/.test(a)).join(",")+" kind="+x.kind);
 if(x.firstAudio)out.fa.push(x.firstAudio);if(x.words)out.words.push(x.words);
 const k=x.kind||"";const is3d=k==="3d";
 if(x.expect==="B"&&is3d)out.mathTo3d.push(x.id+" "+x.q.slice(0,40));
 if(x.expect==="B"&&!/board|tpl:board|svg/.test(k))out.mathNotBoard.push(x.id+" "+k);
 if(/tcard|card|empty|loading/.test(k)&&x.expect!=="N")out.bare.push(x.id+" "+k+" "+x.q.slice(0,30));
 const ft=(x.frameText||"").replace(/\b(cm|m|km|kg|g|s|x|y|z|r|h|a|b|c|n|pH|DNA|RNA|CO2|H2O|O2|N|S|E|W|AB|BC|CA)\b/g,"");
 const gu=cnt(ft,/[\u0A80-\u0AFF]/g),hi=cnt(ft,/[\u0900-\u097F]/g),la=cnt(ft.replace(/\\[a-z]+|[a-z]\^?\d/g,""),/[A-Za-z]{3,}/g);
 if(L==="gu"&&(hi>0||la>6&&la>gu/4))out.wrongScript.push(`${x.id} ${k} gu=${gu} hi=${hi} latinWords=${la} | ${(x.title||"").slice(0,30)}`);
 if(L==="hi"&&(gu>0||la>6&&la>hi/4))out.wrongScript.push(`${x.id} ${k} gu=${gu} hi=${hi} latinWords=${la} | ${(x.title||"").slice(0,30)}`);
 if(L==="en"&&(gu+hi>0))out.wrongScript.push(`${x.id} ${k} gu=${gu} hi=${hi} | ${(x.title||"").slice(0,30)}`);
 const eng=[...new Set((x.tts||[]).map(t=>t.engine).filter(Boolean))];for(const e of eng)out.tts[e]=(out.tts[e]||0)+1;
 const exp="edge-"+(L);if(eng.length>1||eng.some(e=>e!==exp))out.voiceMix.push(`${x.id} [${L}] ${eng.join(",")}`);
 for(const t of x.tts||[])if(/\\[a-z]+|\$|\^|_\{|[≤≥≠∠∥≅∴Δ]|\b(e\.g|i\.e|etc)\./.test(t.text))out.art.push(x.id+": "+t.text.slice(0,80))}
const med=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[Math.floor(s.length/2)]:null},p90=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[Math.floor(s.length*.9)]:null};
console.log(JSON.stringify({n:out.n,answered:out.n-out.noAnswer.length,noAnswer:out.noAnswer.length,mathTo3d:out.mathTo3d.length,mathNotBoard:out.mathNotBoard.length,bareCard:out.bare.length,wrongScript:out.wrongScript.length,voiceMixOrWrong:out.voiceMix.length,firstAudio:{median:med(out.fa),p90:p90(out.fa)},words:{median:med(out.words),min:Math.min(...out.words)},engines:out.tts,ttsArtifacts:out.art.length},null,0));
for(const k of ["noAnswer","mathTo3d","mathNotBoard","bare","wrongScript","voiceMix","art"])if(out[k].length)console.log("\n"+k+":\n  "+out[k].join("\n  "));
