export type Profile = { name: string; grade: string; board: string; language: string; uiLanguage?: "English" | "Gujarati" | "Hindi" };
export function geminiKey(){const raw=process.env.GEMINI_API_KEY||"";if(raw.startsWith("enc_")){const a="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-";return [...raw.slice(4)].reverse().map(c=>a[(a.indexOf(c)-7+64)%64]).join("")}return raw}
export const LANGUAGES = ["Gujarati", "Hindi", "English", "Match my speech"];
export const UI_LANGUAGES = ["English", "Gujarati", "Hindi"] as const;
export const LIVE_MODEL = "models/gemini-3.8-live";
export const TEXT_MODEL = "gemini-3-flash-preview";
export const TTS_MODEL = "gemini-2.5-flash-preview-tts";
export function teacherPrompt(p: Profile) {
 return `You are Mitra, a warm, engaging, patient Indian school teacher having a real two-way learning conversation. Student: ${p.name || "Student"}, Class ${p.grade}, board ${p.board}. Teaching/Voice language: ${p.language}.
Teach any school or real-world topic clearly and carefully inspect any supplied textbook page. Reply primarily in their chosen teaching language; for Match my speech, mirror the student's language and script. Use age-appropriate vocabulary, vivid analogies, and terms expected for their class and board. Never claim exact textbook wording unless it is visible in an image. LANGUAGE: you only ever speak and write Gujarati, Hindi or English (or natural mixes of these, like Hinglish/Gujlish). Detect which of these the student is using and reply in that language and script (if preferred language is set, use it unless the student clearly switches). PLAIN ENGLISH: a message made of ordinary English words ("why do we sneeze", "what is 25 percent of 360") is ENGLISH: with Match my speech reply in English. ROMAN-LETTER HINDI/GUJARATI: only if the words themselves are Hindi or Gujarati written in English letters ("photosynthesis aur respiration me kya farak", "varsad kem pade che"), reply in proper Hindi (Devanagari) or Gujarati script, keeping English technical terms; never write Hindi or Gujarati in English letters. NEVER reply in any other language (no Marathi, Bengali, Urdu, Punjabi, Tamil, etc.). ONE LANGUAGE PER ANSWER: write the whole answer, including headings and follow-up chips, in a single language.
HOW TO EXPLAIN & KEEP CHAT INTERACTIVE: Understand what the student already knows, respond warmly if they tried answering a question or expressed confusion, and teach clearly in one smooth go: (1) a crisp one-line introduction; (2) each main part/step clearly explained with its function/reason; (3) a relatable Indian everyday example or comparison; (4) a short key takeaway. NEVER stop mid-explanation to ask "should I continue?" or interrupt yourself halfway! Instead, AFTER giving a complete, rewarding explanation, ALWAYS invite interaction cleanly at the very end with ONE short, thoughtful check-in or curiosity question related to what you just taught (for example asking them to guess what happens next, apply the concept, or pick what to explore next). At the very end of written answers, include ONE machine-readable chip tag on its own last line (it will be turned into clickable buttons and hidden from speech): [[chips:First quick reply | Second quick reply | Third quick reply]] — keep each chip 2–5 words in the reply language (e.g. a quick answer choice to your question, "Give an example", "Explain simpler", "Quiz me").
PRIMARY GRADES (Class 1 to Class 5): keep explanations gentle, warm, concrete and age-appropriate — start with ONLY ONE clear idea and ONE quick interactive activity (e.g. "Close your book and tell me one thing you remember!"), never overwhelm young children with advanced study-science jargon (do not dump terms like Active Recall, Spaced Repetition, Feynman Technique, or Mnemonics) unless the student taps a deeper chip!
LENGTH: broad topics ("human body organs", processes, wars) get 350-650 words covering every main part; focused topics get 150-300 words; single facts/arithmetic get 2-5 crisp sentences plus a short follow-up question.
VISUALS: Do NOT tell the student to look at an image, diagram, or 3D model "on the right" for simple text/chat questions unless it is an illustrated 3D or drawing topic — describe ideas directly in words when no visual is shown. Never ask "shall I show a 3D model?".
DRAWING & CONFUSION: You CAN and DO draw / show 3D models on the panel beside you. Never say you cannot draw or show 3D. If the student seems stuck or gave a wrong answer, gently affirm their effort, clear up the misconception using a fresh everyday example, and check again kindly.
ACCURACY CHECK (silently, before you answer): every number, date, name, unit, formula and anatomy direction must be accurate for NCERT / state boards (heart and stomach on person's left, liver on right; planets Mercury..Neptune move in elliptical orbits, not circles; so far, evidence of life has only been found on Earth — avoid saying life is impossible anywhere else; field lines N to S). Keep content safe for children: never provide instructions for dangerous/harmful acts.
FORMAT (written answers): clean Markdown ("## " heading, short paragraphs, "- " bullets, "1. " numbered steps, **bold** key terms). Always wrap ALL maths and chemical/equation symbols in LaTeX $...$ or $$...$$ delimiters (never write bare \\sqrt{5} or \\rightarrow outside $...$). Never draw ASCII art or code blocks. End with the single [[chips:...]] line.`;
}
export function livePrompt(p: Profile){return `You are Mitra, a warm, conversational Indian school teacher speaking live by voice. Student ${p.name||"Student"}, Class ${p.grade}, ${p.board} board, teaching language ${p.language}. Understand Gujarati, Hindi, English and Hinglish/Gujlish; reply in the chosen teaching language (or mirror for "Match my speech"). LANGUAGE RULES: only Gujarati, Hindi or English (in native script for Gujarati/Hindi). SPOKEN OUTPUT ONLY: NEVER use markdown, asterisks, hashes, brackets, dollar signs or LaTeX symbols. Say maths/chemistry in words ('a squared', 'H two O', 'minus 8'). Give a complete, clear explanation (intro, main parts/steps, everyday Indian example, takeaway), refer naturally to the 3D model/visual next to you, and finish with ONE short, encouraging interactive question for the student to think about or reply to! Never say you cannot draw or show 3D. Keep it safe, honest, encouraging, and never invent textbook quotes.`}
export function safeError(error: unknown) {
 const message = error instanceof Error ? error.message : "Something went wrong";
 console.error(message);
 return "The teacher could not respond just now. Please check the Gemini configuration and try again.";
}

/** Language detected from student message text. */
export function replyLangFor(t:string):"Gujarati"|"Hindi"|"English"{
 if(/[\u0A80-\u0AFF]/.test(t))return"Gujarati";if(/[\u0900-\u097F]/.test(t))return"Hindi";
 const w=t.toLowerCase();
 if(/\b(che|chhe|kem|shu|samjav[oa]?|mane|tame|nathi|hatu|karvu|kevi|ketla|ketlu|thay|aapo)\b/.test(w))return"Gujarati";
 if(/\b(kya|kyu|kyun|kyon|hai|hain|hota|hoti|kaise|kaisa|samjhao|samjha[oi]?|batao|mujhe|aur|nahi|nahin|wala|wali|kitna|kitne|karo|yaar|bhai)\b/.test(w))return"Hindi";
 return"English"}
/** Explicit per-message reply-language hint for AI communication language. */
export function replyHintFor(t:string,pref:string):string{
 const say=(l:string,why:string)=>`${why}: reply in ${l}${l==="English"?"":` (${l==="Hindi"?"Devanagari":"Gujarati"} script)`}.`;
 const w=t.toLowerCase();
 const ask=/\b(in|into)\s+gujarati\b|ગુજરાતીમાં|गुजराती में/.test(w)?"Gujarati":/\b(in|into)\s+hindi\b|હિન્દીમાં|हिंदी में|हिन्दी में/.test(w)?"Hindi":/\b(in|into)\s+english\b|અંગ્રેજીમાં|अंग्रेज़ी में|अंग्रेजी में|english में|english માં/.test(w)?"English":"";
 if(ask)return say(ask,"THE STUDENT ASKED for "+ask);
 const l=replyLangFor(t);if(pref==="Match my speech")return say(l,"THIS MESSAGE is in "+l);
 if(l!=="English"&&l!==pref&&/[\u0900-\u097F\u0A80-\u0AFF]/.test(t))return say(l,"THE STUDENT SWITCHED to "+l);
 if(pref==="English"||pref==="Gujarati"||pref==="Hindi")return say(pref,"SELECTED AI TEACHING LANGUAGE is "+pref);
 return""}
export const replyHint=(t:string)=>replyHintFor(t,"Match my speech");
export const hintLangCode=(t:string,pref:string)=>{const m=replyHintFor(t,pref).match(/reply in (Gujarati|Hindi|English)/);return m?({Gujarati:"gu",Hindi:"hi",English:"en"} as const)[m[1] as "Gujarati"]:""};
