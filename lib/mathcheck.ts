/** v18: code checks for the homework solver and exam marking, so the AI can't mark a wrong number right.
 * - evalExpr: a tiny, safe evaluator (+ - * / ^, brackets, implicit multiplication, sqrt, pi) that also reads simple LaTeX.
 * - checkEquation: substitute the claimed roots back into a one-variable equation.
 * - numbersMatch: a student's numeric answer vs the expected value, ±1 %, with unit check. */
export function texToPlain(s:string){let t=String(s||"").replace(/\$+/g,"").replace(/\\left|\\right|\\,|\\;|\\!|\\quad/g,"").replace(/\\(cdot|times)/g,"*").replace(/\\div/g,"/").replace(/\\pi/g,"pi").replace(/−|–/g,"-").replace(/×|·/g,"*").replace(/÷/g,"/").replace(/√\s*(\d+(?:\.\d+)?|[a-z])/gi,"sqrt($1)").replace(/²/g,"^2").replace(/³/g,"^3");
 for(let i=0;i<10&&/\\([dt]?frac|sqrt)/.test(t);i++)t=t.replace(/\\sqrt\s*\{([^{}]*)\}/g,"sqrt($1)").replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g,"(($1)/($2))");
 t=t.replace(/\^\s*\{([^{}]*)\}/g,"^($1)").replace(/[{}]/g,m=>m==="{"?"(":")").replace(/\\[a-z]+/gi,"?").replace(/\b(sin|cos|tan|cot|sec|cosec|log|ln)\b/gi,"?");
 return t.trim()}
type Tok={k:"n",v:number}|{k:"id",v:string}|{k:"op",v:string};
function lex(s:string):Tok[]|null{const out:Tok[]=[];let i=0;while(i<s.length){const c=s[i];if(/\s/.test(c)){i++;continue}
 const m=/^(\d+(?:\.\d+)?|\.\d+)/.exec(s.slice(i));if(m){out.push({k:"n",v:parseFloat(m[1])});i+=m[1].length;continue}
 const w=/^(sqrt|pi|[a-z])/i.exec(s.slice(i));if(w){out.push({k:"id",v:w[1].toLowerCase()});i+=w[1].length;continue}
 if("+-*/^()".includes(c)){out.push({k:"op",v:c});i++;continue}return null}
 /* implicit multiplication: 2x, 2(…), )(, x(…), )x */
 const r:Tok[]=[];for(const t of out){const p=r[r.length-1];if(p&&((p.k==="n"||p.k==="id"&&p.v!=="sqrt"||p.k==="op"&&p.v===")")&&(t.k==="n"||t.k==="id"||t.k==="op"&&t.v==="(")))if(!(p.k==="n"&&t.k==="n"))r.push({k:"op",v:"*"});r.push(t)}return r}
export function evalExpr(src:string,vars:Record<string,number>={}):number|null{const lx=lex(texToPlain(src));if(!lx||!lx.length)return null;const toks:Tok[]=lx;let i=0;
 const peek=()=>toks[i];const eat=(v:string)=>{const t=toks[i];if(t&&t.k==="op"&&t.v===v){i++;return true}return false};
 function prim():number{const t=toks[i++];if(!t)throw 0;if(t.k==="n")return t.v;if(t.k==="id"){if(t.v==="pi")return Math.PI;if(t.v==="sqrt"){const a=unary();if(a<0)throw 0;return Math.sqrt(a)}if(t.v in vars)return vars[t.v];throw 0}
  if(t.v==="("){const v=add();if(!eat(")"))throw 0;return v}throw 0}
 function pow():number{const b=prim();if(eat("^")){const e=unary();return Math.pow(b,e)}return b}
 function unary():number{if(eat("-"))return -unary();if(eat("+"))return unary();return pow()}
 function mul():number{let v=unary();for(;;){if(eat("*"))v*=unary();else if(eat("/")){const d=unary();if(d===0)throw 0;v/=d}else return v}}
 function add():number{let v=mul();for(;;){if(eat("+"))v+=mul();else if(eat("-"))v-=mul();else return v}}
 try{const v=add();if(i!==toks.length||!Number.isFinite(v))return null;void peek;return v}catch{return null}}
/** One-variable equation check. Returns true/false when it could check, null when it couldn't read the equation. */
export function checkEquation(eq:string,variable:string,values:string[]):boolean|null{const plain=texToPlain(eq);const parts=plain.split("=");if(parts.length!==2||!values?.length)return null;const x=(variable||"x").trim().toLowerCase().slice(0,1);
 for(const raw of values){const v=evalExpr(String(raw).replace(/^\s*[a-z]\s*=\s*/i,""));if(v==null)return null;const l=evalExpr(parts[0],{[x]:v}),r=evalExpr(parts[1],{[x]:v});if(l==null||r==null)return null;const scale=Math.max(1,Math.abs(l),Math.abs(r));if(Math.abs(l-r)>1e-6*scale)return false}return true}
/** Expression check: does the claimed value equal the expression? */
export function checkExpression(expr:string,value:string):boolean|null{const a=evalExpr(expr),b=evalExpr(String(value).replace(/^\s*[a-z]\s*=\s*/i,""));if(a==null||b==null)return null;return Math.abs(a-b)<=1e-6*Math.max(1,Math.abs(a))}
const UNIT_ALIASES:Record<string,string>={ohm:"ω",ohms:"ω","Ω":"ω",amp:"a",amps:"a",ampere:"a",amperes:"a",volt:"v",volts:"v",watt:"w",watts:"w",joule:"j",joules:"j",metre:"m",meter:"m",metres:"m",meters:"m",second:"s",seconds:"s",sec:"s",kilogram:"kg",kilograms:"kg",gram:"g",grams:"g",newton:"n",newtons:"n",cm:"cm",km:"km",mm:"mm","m/s":"m/s","ms-1":"m/s","m/s2":"m/s2","m/s^2":"m/s2"};
const normUnit=(u:string)=>{const k=String(u||"").trim().replace(/\s+/g,"").replace(/\.$/,"");const lk=k.toLowerCase();return UNIT_ALIASES[k]||UNIT_ALIASES[lk]||lk};
/** All numbers a student wrote (12/5 counts as 2.4; Gujarati/Devanagari digits are read too). */
export function numbersIn(s:string){const t=String(s||"").replace(/[\u0AE6-\u0AEF]/g,c=>String(c.charCodeAt(0)-0x0AE6)).replace(/[\u0966-\u096F]/g,c=>String(c.charCodeAt(0)-0x0966)).replace(/(\d),(?=\d{3}\b)/g,"$1");const out:number[]=[];
 for(const m of t.matchAll(/(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)|(-?\d+(?:\.\d+)?)/g)){if(m[1]){const d=parseFloat(m[2]);if(d)out.push(parseFloat(m[1])/d)}else out.push(parseFloat(m[3]))}return out}
/** Does the student's final answer contain the expected value (±1 %) and, when a unit is expected, that unit? */
/** The student's FINAL value: the number written just before the expected unit ("… = 2.5 A"), else the last number they wrote. Working such as "6/2.4" no longer counts as the answer. */
export function numbersMatch(answer:string,expected:number,unit?:string):{value:boolean,unit:boolean|null}{const ns=numbersIn(answer);const close=(n:number)=>Math.abs(n-expected)<=Math.max(.01*Math.abs(expected),1e-9);
 let cands:number[]=[];if(unit){const t=String(answer||"").replace(/[\u0AE6-\u0AEF]/g,c=>String(c.charCodeAt(0)-0x0AE6)).replace(/[\u0966-\u096F]/g,c=>String(c.charCodeAt(0)-0x0966));const esc=unit.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  for(const m of t.matchAll(new RegExp("(-?\\d+(?:\\.\\d+)?)\\s*(?:"+esc+(normUnit(unit)==="ω"?"|ohm|Ω|ω":"")+")(?![a-z])","gi")))cands.push(parseFloat(m[1]))}
 const value=cands.length?cands.some(close):ns.length?close(ns[ns.length-1]):false;
 if(!unit)return {value,unit:null};const u=normUnit(unit);const a=String(answer||"").toLowerCase().replace(/Ω/g,"ω");
 const words=a.replace(/[\d.,/=+\-*()]/g," ").split(/\s+/).filter(Boolean).map(normUnit);const unitOk=words.includes(u)||a.replace(/\s+/g,"").includes(u)||(u==="ω"&&/ohm|ઓહ્મ|ओम/.test(a));
 return {value,unit:unitOk}}
