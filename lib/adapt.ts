/** Adaptive re-explanation: detect confusion / draw / example requests and pick the next representation. */
export type AdaptKind="none"|"draw"|"example"|"simpler"|"reallife"|"steps"|"numeric"|"confused";
export type AdaptMode="drawing"|"analogy"|"numeric"|"story"|"interactive"|"diagnostic";

// "I don't understand" in gu / hi / en / Hinglish / Gujlish. NOTE: bare समझ / સમજ are NOT confusion (समझाइए = explain).
const CONFUSED=new RegExp([
 "don'?t understand","do not understand","didn'?t understand","did not understand","can'?t understand","cannot understand","not understood","not clear","unclear","i'?m (still )?confused","\\bconfused\\b","makes no sense","still (don'?t|not|no)","lost me",
 "samajh?\\s*(me\\s*)?(nahi|nahin|na)\\b","samaj\\s*(nathi|na\\s*padi|nahi)","nahi samajh?","nai samaj","samjha nahi","samjhi nahi","samajhm?a?i?ya nahi","samjayu nathi","samjatu nathi","samajatu nathi","khabar na padi",
 "समझ\\s*(में\\s*)?नहीं","नहीं\\s*समझ","समझ\\s*ना\\s*आ","समझा\\s*नहीं","समझाया\\s*नहीं","समझाई\\s*नहीं","समझी\\s*नहीं","कुछ समझ नहीं","अब भी समझ नहीं","अभी भी समझ नहीं","उलझन",
 "સમજાયું\\s*નહીં","સમજાયુ\\s*નહી","સમજાયું\\s*નથી","સમજાતું\\s*નથી","સમજાતુ\\s*નથી","સમજ\\s*ન\\s*પડી","સમજ\\s*નથી\\s*પડતી","ખબર\\s*ન\\s*પડી","નથી\\s*સમજાતું","નથી\\s*સમજાયું","હજુ\\s*પણ\\s*નથી","ગૂંચવ"
].join("|"),"i");
const DRAW=/\bdraw\b|\bdrawing\b|\bdiagram\b|\bsketch\b|\bpicture\b|visuali[sz]|whiteboard|show (me )?(a |the )?(figure|diagram|picture)|chitra|\bdor(o|i|ine|ine ne)\b|banake dikha|bana kar dikha|चित्र|आकृति बना|बनाकर दिखा|बना कर दिखा|खींच|ચિત્ર|દોરી|દોરો|દોરીને|આકૃતિ દોર/i;
const EXAMPLE=/\bexamples?\b|udaharan|उदाहरण|ઉદાહરણ|દાખલો|દાખલા/i;
const SIMPLER=/\b(simpler|easier)\b|more simply|in simple words|easy words|आसान (भाषा|शब्दों|तरीके)|सरल (भाषा|शब्दों)|સરળ (ભાષા|શબ્દો|રીતે)|aasan bhasha|saral bhasha|saral shabd/i;
const REAL=/real[\s-]*life|daily life|everyday|analogy|રોજિંદા|रोज़मर्रा|रोजमर्रा|as a story|with a story|कहानी (से|के)|વાર્તા(થી| દ્વારા| સાથે)/i;
const STEPS=/step[\s-]*by[\s-]*step|one by one|कदम[\s-]*दर[\s-]*कदम|एक-एक करके|પગલે[\s-]*પગલે|એક પછી એક/i;
const NUMERIC=/with numbers|using numbers|numeric(al)? example|solve (it|one)|calculat|સંખ્યા(ઓ)?\s*(થી|સાથે)|ગણતરી (કરીને|સાથે)|संख्या(ओं)?\s*(से|के साथ)|गणना (करके|से)|\d+\s*(and|और|અને)\s*\d+/i;

export function heuristicAdapt(text:string):AdaptKind{
 const t=(text||"").trim();
 if(!t)return"none";
 if(CONFUSED.test(t))return DRAW.test(t)?"draw":"confused";
 if(DRAW.test(t))return"draw";
 if(NUMERIC.test(t))return"numeric";
 if(EXAMPLE.test(t))return"example";
 if(REAL.test(t))return"reallife";
 if(SIMPLER.test(t))return"simpler";
 if(STEPS.test(t))return"steps";
 return"none"}

import {matchTopic} from "@/lib/topics";

/** Words that only express the request ("draw it", "I don't understand", "please") — what is left is the actual topic. */
const FILLER=/\b(i|me|my|it|this|that|the|a|an|please|pls|again|still|now|once|more|for|to|do|don'?t|not|understand|explain|draw|show|give|another|example|examples|simple|simpler|way|with|in|of|can|you|could|and|but|is|was|yet|diagram|picture|drawing|story|numbers?|real|life|step|by|it's|its|still|also)\b|samajh?\w*|nahi\w*|nathi|mane|mujhe|muje|abhi|bhi|hju|haju|pan|ne|ko|se|na|ka|ki|ke|aur|yeh|ye|aa|aane|chitra|dor\w*|bata\w*|dikha\w*|kar\w*|बना\w*|दिखा\w*|समझ\w*|नहीं|मुझे|अभी|भी|फिर|से|को|यह|इसे|इसको|चित्र|उदाहरण|और|एक|दूसरा|आसान|तरीके|कहानी|ज़रा|जरा|कृपया|हुआ|आया|आई|मैं|मैंने|ने|बताओ|बताइए|बताएं|बताएँ|दोरी|दो|में|का|की|के|કરીને|સમજ\S*|નહીં|નથી|મને|હજુ|પણ|આ|તેને|એને|ચિત્ર|દોર\S*|બતાવ\S*|ઉદાહરણ|બીજું|બીજો|સરળ|રીતે|વાર્તા|ફરીથી|થી|નું|ની|નો|ને|માં|એક|કૃપા|કરી|આવ્યું|પડ્યું/gi;
/** True when the message is a re-ask about the CURRENT topic (no new subject words). */
/** v15: "more / deeper / in detail / again" requests in English, Gujarati, Hindi — native script AND typed in Latin letters ("vadhu deep ma samjavo", "aur detail me samjhao"). */
const MORE=/^(dont|didnt|cant|not|no|nahi|nai|nathi|got|get|clear|understood|understand|confused|confusing|difficult|hard|easy|simple|simply|more|deep|deeper|depth|deeply|detail|details|detailed|detailly|elaborate|elaborately|further|fully|full|properly|clearly|briefly|brief|short|shortly|long|longer|thoroughly|completely|again|repeat|continue|next|ok|okay|yes|haa|ha|han|haan|ji|sir|madam|mam|teacher|vadhu|vadhare|vadhaare|vdhu|jara|jra|zara|thodu|thoda|thodi|bahu|khub|vishe|vise|ma|maa|mein|me|mai|thi|par|ane|aur|or|jyada|zyada|jaada|vistar\w*|vigat\w*|detai\w*|then|after|aage|pachhi|pachi|words?|language|terms|bhasha|bhasa|shabd\w*|samj\w*|samaj\w*|smj\w*|sam?jh\w*|bata\w*|kaho|kahe|kahi|kehjo|kahejo|bolo|samjav\w*|explain\w*|tell|say|teach|describe|વધુ|વધારે|થોડું|જરા|ઊંડ\S*|ઉંડ\S*|વિગત\S*|વિસ્તાર\S*|સમજ\S*|કહો|કહેશો|ફરી|હજુ|માં|મા|થી|પર|અને|ઓર|विस्तार\S*|गहर\S*|ज़्यादा|ज्यादा|और|अधिक|थोड़ा|ज़रा|जरा|समझ\S*|बता\S*|फिर|से|में|पर|विस्तृत)$/u;
/** v17: FILLER/MORE are matched against WHOLE words. (Matching FILLER inside words turned "layers" into "la rs", and the topic check
 *  matched "earth" inside "heart", so a new question was taken as a follow-up and the previous topic's picture stayed on screen.) */
const FILLER_W=new RegExp("^(?:"+FILLER.source+")$","iu");
const isFill=(w:string)=>FILLER_W.test(w);
const words=(t:string)=>(t||"").toLowerCase().replace(/['’]/g,"").replace(/[?.!,।:;"()\-]/g," ").split(/\s+/).filter(Boolean);
const SHORT_SUBJ=/^(ph|ac|dc|uv|ir|o2|h2|n2|co|kb|mb|gb|ai|ml|dna|rna|rbc|wbc|atp|gdp|lcm|hcf|gcd)$/i;
export function isFollowUp(text:string,topic=""){
 const toks=words(text);
 if(!toks.length)return false;
 if(/\d/.test(text)||toks.some(w=>SHORT_SUBJ.test(w)))return false;
 const mNew=matchTopic(text),mOld=topic?matchTopic(topic):null;
 if(mNew&&mNew!==mOld)return false;
 if(toks.length<=8&&toks.every(w=>MORE.test(w)||isFill(w)))return true;
 const left=toks.filter(w=>w.length>2&&!MORE.test(w)&&!isFill(w));
 if(left.length===0||left.length>1)return false;
 /* one subject word left ("photosynthesis vishe samjavo"): a follow-up only if it belongs to the current topic (word-start match, not anywhere inside a word) */
 if(topic){const w=left[0];const stem=w.slice(0,Math.max(4,w.length-2));if(!words(topic).some(x=>x.startsWith(stem))&&topicKey(text,"")!==topicKey(topic,""))return false;return true}
 return false}
const GREET=/^(hi|hii|hello|helo|hey|namaste|namaskar|thanks|thank|thankyou|bye|good|morning|evening|नमस्ते|नमस्कार|धन्यवाद|शुक्रिया|નમસ્તે|નમસ્કાર|આભાર)$/;
/** v17: the subject words of a message (question words, filler and "more/again" words removed). Empty = a vague ask like "tell me more" / "and then?". */
export function subjectWords(text:string){return words(text).filter(w=>(w.length>2||SHORT_SUBJ.test(w)||/\d/.test(w))&&!MORE.test(w)&&!isFill(w)&&!PART_STOP.test(w)&&!GREET.test(w))}

/** v16.1: "Tell me more about the outer core" while the live 3D scene already shows that part -> a follow-up on the SAME scene (focus the part),
 *  not a new topic that replaces the realistic 3D with a fresh 2D diagram. Only when nothing but the part name + filler words is left. */
const PART_STOP=/^(made|consist\w*|composed|contains?|tell|about|what|whats|how|why|where|which|who|are|does|do|work|works|working|role|function|job|part|parts|its|their|there|here|look|looks|like|see|zoom|focus|on|at|into|inside|happens|happen|is|was|the|a|an|me|more|explain|show|kya|kaise|kyu|kyon|shu|kem|kevi|rite|vishe|baare|bare|batao|kaho|kahe|kaam|karta|karti|kare|che|chhe|hai|हैं|है|क्या|कैसे|क्यों|बारे|काम|करता|करती|શું|કેવી|રીતે|કેમ|વિશે|વધુ|કહો|બતાવો|સમજાવો|છે|કામ|કરે)$/;
export function mentionsPart(text:string,labels?:Record<string,string>|null):string|null{
 if(!labels||!text)return null;const raw=" "+text.toLowerCase().replace(/['’]/g,"").replace(/[?.!,।:;"()\-]/g," ").replace(/\s+/g," ").trim()+" ";
 if(raw.trim().split(" ").length>12)return null;
 let best:string|null=null,bestLen=0,hit="";
 for(const [k,v] of Object.entries(labels)){for(const c of [String(v||"").toLowerCase().replace(/\(.*?\)/g,"").replace(/[?.!,।:;"\-]/g," ").replace(/\s+/g," ").trim(),k.toLowerCase().replace(/_/g," ")]){
  if(c.length<3)continue;if(raw.includes(" "+c+" ")&&c.length>bestLen){best=k;bestLen=c.length;hit=c}}}
 if(!best)return null;
 const rest=raw.replace(" "+hit+" "," ").split(" ").filter(w=>w.length>1&&!MORE.test(w)&&!PART_STOP.test(w)&&!isFill(w));
 return rest.length===0?best:null}

/** Escalation ladder — each NEW confused message moves one rung; never repeats a representation for the same topic. */
export function ladder(topic:string){return topic==="pythagoras"?(["drawing","analogy","numeric","interactive"] as AdaptMode[]):(["drawing","analogy","numeric"] as AdaptMode[])}
export function nextMode(used:AdaptMode[],kind:AdaptKind,attempts:number,topic=""):{mode:AdaptMode;diagnostic:boolean}{
 const L=ladder(topic);const unused=()=>L.find(m=>!used.includes(m));
 if(kind==="draw")return{mode:used.includes("drawing")?(unused()||"drawing"):"drawing",diagnostic:false};
 if(kind==="reallife")return{mode:used.includes("analogy")?(unused()||"analogy"):"analogy",diagnostic:false};
 if(kind==="numeric"||kind==="example")return{mode:used.includes("numeric")?(unused()||"numeric"):"numeric",diagnostic:false};
 if(kind==="steps")return{mode:used.includes("drawing")?(unused()||"drawing"):"drawing",diagnostic:false};
 if(kind==="simpler")return{mode:used.includes("story")?(unused()||"story"):"story",diagnostic:false};
 // general "don't understand": climb the ladder; once every representation was tried, ask ONE diagnostic question.
 const m=unused();if(m)return{mode:m,diagnostic:false};
 return{mode:"diagnostic",diagnostic:true}}

export function adaptHint(mode:AdaptMode,lang:string){
 const gu={
  drawing:"વિદ્યાર્થીએ ચિત્ર માંગ્યું છે અથવા સમજાયું નથી. બોર્ડ પર ચિત્ર દોરાઈ રહ્યું છે: 'ચાલો, હું તમારા માટે દોરીને બતાવું' કહીને દરેક ભાગ ક્રમમાં સમજાવો. ક્યારેય કહેશો નહીં કે તમે દોરી શકતા નથી.",
  analogy:"પહેલાનું સમજૂતી ફરી ન કહો. એક રોજિંદા ભારતીય જીવનની સરળ સરખામણી/નાની વાર્તા આપો (બોર્ડ પર તે વાર્તાના ચિત્રો દેખાય છે) અને પછી તેને વિષય સાથે જોડો.",
  numeric:"પહેલાનું સમજૂતી ફરી ન કહો. એક સ્પષ્ટ આંકડાકીય ઉદાહરણ પગલે પગલે ઉકેલો (બોર્ડ પર ગણતરી લખાય છે).",
  story:"સૌથી સરળ શબ્દોમાં, નાની વાર્તા સાથે સમજાવો. કોઈ જટિલ સૂત્ર નહીં.",
  interactive:"વિદ્યાર્થીને કહો કે તેઓ સ્લાઇડરથી a અને b બદલીને c બદલાતું જોઈ શકે છે.",
  diagnostic:"ફક્ત એક નાનો પ્રશ્ન પૂછો: આ વિષયનો કયો ભાગ મુશ્કેલ લાગે છે? બીજું કંઈ નહીં."
 };
 const hi={
  drawing:"विद्यार्थी ने चित्र माँगा है या समझ नहीं आया. बोर्ड पर चित्र बन रहा है: 'चलो, मैं आपके लिए बनाकर दिखाती हूँ' कहकर हर भाग क्रम से समझाएँ. कभी न कहें कि आप नहीं बना सकतीं.",
  analogy:"पिछली व्याख्या न दोहराएँ. रोज़मर्रा की भारतीय ज़िंदगी की एक आसान तुलना/छोटी कहानी दें (बोर्ड पर उसकी तस्वीरें दिखती हैं) और फिर विषय से जोड़ें.",
  numeric:"पिछली व्याख्या न दोहराएँ. एक साफ़ संख्या वाला उदाहरण कदम-दर-कदम हल करें (बोर्ड पर गणना लिखी जाती है).",
  story:"सबसे आसान शब्दों में, छोटी कहानी के साथ समझाएँ. कोई कठिन सूत्र नहीं.",
  interactive:"विद्यार्थी से कहें कि वे स्लाइडर से a और b बदलकर c बदलता देख सकते हैं.",
  diagnostic:"सिर्फ़ एक छोटा सवाल पूछें: इस विषय का कौन-सा हिस्सा मुश्किल लग रहा है? और कुछ नहीं."
 };
 const en={
  drawing:"The student asked for a drawing or did not understand. A drawing is appearing on the board: say 'Let me draw it for you' and explain each part in order. NEVER say you cannot draw.",
  analogy:"Do NOT repeat the earlier explanation. Give one simple everyday Indian-life analogy or tiny story (its pictures appear on the board), then connect it back to the topic.",
  numeric:"Do NOT repeat the earlier explanation. Solve one clear numeric worked example step by step (the working is written on the board).",
  story:"Explain in the simplest words with a tiny story. No dense formulas.",
  interactive:"Tell the student they can move the sliders for a and b and watch c change.",
  diagnostic:"Ask exactly ONE short question: which part of this topic feels difficult? Nothing else."
 };
 const pack=lang==="hi"?hi:lang==="gu"?gu:en;
 return pack[mode]||pack.drawing}

/** Stable topic key for a NEW question. Follow-ups keep the current topic (caller decides via isFollowUp). */
export function topicKey(text:string,fallback=""){
 const t=(text||"").toLowerCase();
 if(/pythag|પાયથાગોર|पाइथागोर|a\^?2\s*\+\s*b\^?2/.test(t))return"pythagoras";
 if(/\blever\b|fulcrum|ઉચ્ચાલન|ઉત્તોલક|उत्तोलक|लीवर|લીવર/.test(t))return"lever";
 if(/refract|વક્રીભવન|अपवर्तन|snell/.test(t))return"refraction";
 if(/onion|ડુંગળી|प्याज|cell wall|કોષદીવાલ|કોષ દીવાલ|कोशिका भित्ति/.test(t))return"onion-cell";
 if(/photosynth|પ્રકાશસંશ્લેષણ|પ્રકાશ સંશ્લેષણ|प्रकाश संश्लेषण|प्रकाश-संश्लेषण/.test(t))return"photosynthesis";
 if(/water cycle|જળચક્ર|જળ ચક્ર|जल चक्र|जल-चक्र/.test(t))return"water-cycle";
 if(/heart|હૃદય|हृदय|blood circulation|રુધિરાભિસરણ|रक्त परिसंचरण/.test(t))return"heart";
 const slug=t.replace(/[^\p{L}\p{M}\p{N}]+/gu," ").trim().split(/\s+/).slice(0,5).join("-");
 return slug||fallback||"topic"}
