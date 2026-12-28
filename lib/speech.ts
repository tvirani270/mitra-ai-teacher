import { cuesFromText, cuesFromWords, visAt, visFromLevel, type Cue, type Vis, type Word } from "./viseme";
export type Seg = { text: string, part?: string };
export type SyncLog = { t: number, i: number, ev: string, part?: string, engine?: string, text?: string };
const MARK = /\[\[\s*part\s*:\s*([a-z0-9_-]+)\s*\]\]/gi;
const CHIPS_RX = /[ \t]*\[\[\s*chips\s*:[\s\S]*?\]\][ \t]*/gi;
/** Extract clickable quick-reply chips emitted at the end of a teacher answer. */
export function extractChips(t: string): string[] { const m = String(t || "").match(/\[\[\s*chips\s*:([\s\S]*?)\]\]/i); if (!m) return []; return m[1].split("|").map(x => x.replace(/[*_`]/g, "").trim()).filter(Boolean).slice(0, 4) }
/** Remove [[part:x]] and [[chips:...]] markers for display. Keeps spacing intact so Markdown bold (**x**) still works and words never glue. */
export const stripMarkers = (t: string) => t.replace(CHIPS_RX, "").replace(/[ \t]*\[\[\s*part\s*:\s*[a-z0-9_-]+\s*\]\][ \t]*/gi, " ").replace(/^ +/gm, "").replace(/^(#+)\s{2,}/gm, "$1 ").trim();
/** Make **bold** render even when it touches Gujarati/Hindi letters or ends in punctuation (CommonMark flanking rules). Uses a hair space (U+200A). */
export function fixBold(md: string) {
  return md.split("\n").map(line => {
    const p = line.split("**"); if (p.length < 3) return line; let out = p[0];
    for (let i = 1; i < p.length; i++) {
      if (i % 2 === 1 && i < p.length - 1) {
        const inner = p[i].trim(); if (!inner) { out += "**" + p[i]; continue } const prev = out.slice(-1), next = (p[i + 1] || "").slice(0, 1);
        const pre = /[\p{L}\p{M}\p{N}]/u.test(prev) && /[\p{P}\p{S}]/u.test(inner[0]) ? "\u200A" : ""; const post = /[\p{L}\p{M}\p{N}]/u.test(next) && /[\p{P}\p{S}]/u.test(inner.slice(-1)) ? "\u200A" : "";
        out += pre + "**" + inner + "**" + post; i++; out += p[i]
      } else out += "**" + p[i]
    } return out
  }).join("\n")
}
type L = "gu" | "hi" | "en";
const W = {
  gu: { sq: " નો વર્ગ", cube: " નો ઘન", pow: " ની ઘાત", deg: " અંશ", times: " ગુણ્યા ", eq: " બરાબર ", plus: " વત્તા ", minus: " ઓછા ", over: " ભાગ્યા ", root: " નું વર્ગમૂળ", arrow: " થી બને છે ", pi: " પાઇ ", approx: " લગભગ ", le: " થી ઓછું અથવા બરાબર ", ge: " થી વધુ અથવા બરાબર ", lt: " થી ઓછું ", gt: " થી વધુ ", pct: " ટકા" },
  hi: { sq: " का वर्ग", cube: " का घन", pow: " की घात", deg: " डिग्री", times: " गुणा ", eq: " बराबर ", plus: " जमा ", minus: " घटा ", over: " बटा ", root: " का वर्गमूल", arrow: " से बनता है ", pi: " पाई ", approx: " लगभग ", le: " से कम या बराबर ", ge: " से अधिक या बराबर ", lt: " से कम ", gt: " से अधिक ", pct: " प्रतिशत" },
  en: { sq: " squared", cube: " cubed", pow: " to the power", deg: " degrees", times: " times ", eq: " equals ", plus: " plus ", minus: " minus ", over: " over ", root: "", arrow: " gives ", pi: " pi ", approx: " approximately ", le: " less than or equal to ", ge: " greater than or equal to ", lt: " less than ", gt: " greater than ", pct: " percent" }
};
const LET: Record<"gu" | "hi", Record<string, string>> = {
  gu: { A: "એ", B: "બી", C: "સી", D: "ડી", E: "ઈ", F: "એફ", G: "જી", H: "એચ", I: "આઈ", J: "જે", K: "કે", L: "એલ", M: "એમ", N: "એન", O: "ઓ", P: "પી", Q: "ક્યૂ", R: "આર", S: "એસ", T: "ટી", U: "યુ", V: "વી", W: "ડબલ્યુ", X: "એક્સ", Y: "વાય", Z: "ઝેડ" },
  hi: { A: "ए", B: "बी", C: "सी", D: "डी", E: "ई", F: "एफ", G: "जी", H: "एच", I: "आई", J: "जे", K: "के", L: "एल", M: "एम", N: "एन", O: "ओ", P: "पी", Q: "क्यू", R: "आर", S: "एस", T: "टी", U: "यू", V: "वी", W: "डब्ल्यू", X: "एक्स", Y: "वाई", Z: "ज़ेड" }
};
const NUMW: Record<string, string[]> = { gu: ["", "વન", "ટૂ", "થ્રી", "ફોર", "ફાઇવ", "સિક્સ", "સેવન", "એઇટ", "નાઇન", "ટેન", "ઇલેવન", "ટ્વેલ્વ"], hi: ["", "वन", "टू", "थ्री", "फ़ोर", "फ़ाइव", "सिक्स", "सेवन", "एट", "नाइन", "टेन", "इलेवन", "ट्वेल्व"], en: ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"] };
const SUB: Record<string, string> = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9" };
export function langOfText(t: string, fallback: L = "en"): L { if (/[\u0A80-\u0AFF]/.test(t)) return "gu"; if (/[\u0900-\u097F]/.test(t)) return "hi"; return fallback }
function chem(formula: string, l: L) {// "H2O" -> "એચ ટૂ ઓ" / "H two O"
  const parts = formula.match(/[A-Z][a-z]?|\d+/g) || [];
  return " " + parts.map(p => /\d/.test(p) ? (NUMW[l][+p] || p) : (l === "en" ? (SAYFIX && p.length > 1 ? p[0] + " " + p[1].toUpperCase() : p) : (p.split("").map((c, i) => i === 0 ? (LET[l][c] || c) : (LET[l][c.toUpperCase()] || c)).join(" ")))).join(" ") + " "
}
/* v19: units after a number are read as words, never letter by letter ("100 m/s" -> "100 metres per second"). */
const UNITS: [string, string, string, string][] = [["m²|m\\^2|m\\^\\{2\\}", "square metres", "वर्ग मीटर", "ચોરસ મીટર"], ["cm²|cm\\^2|cm\\^\\{2\\}", "square centimetres", "वर्ग सेंटीमीटर", "ચોરસ સેન્ટીમીટર"], ["km²|km\\^2", "square kilometres", "वर्ग किलोमीटर", "ચોરસ કિલોમીટર"], ["m³|m\\^3|m\\^\\{3\\}", "cubic metres", "घन मीटर", "ઘન મીટર"], ["cm³|cm\\^3|cm\\^\\{3\\}", "cubic centimetres", "घन सेंटीमीटर", "ઘન સેન્ટીમીટર"], ["m/s²|m/s\\^2|m/s\\^\\{2\\}", "metres per second squared", "मीटर प्रति सेकंड वर्ग", "મીટર પ્રતિ સેકન્ડ વર્ગ"], ["m/s", "metres per second", "मीटर प्रति सेकंड", "મીટર પ્રતિ સેકન્ડ"], ["km/h|km/hr|kmph", "kilometres per hour", "किलोमीटर प्रति घंटा", "કિલોમીટર પ્રતિ કલાક"], ["kWh", "kilowatt hours", "किलोवाट घंटा", "કિલોવૉટ કલાક"],
["°C|ºC|\\^\\{?\\\\circ\\}?\\s*C", "degrees Celsius", "डिग्री सेल्सियस", "ડિગ્રી સેલ્સિયસ"], ["km", "kilometres", "किलोमीटर", "કિલોમીટર"], ["cm", "centimetres", "सेंटीमीटर", "સેન્ટીમીટર"], ["mm", "millimetres", "मिलीमीटर", "મિલીમીટર"], ["kg", "kilograms", "किलोग्राम", "કિલોગ્રામ"], ["mg", "milligrams", "मिलीग्राम", "મિલિગ્રામ"], ["mL|ml", "millilitres", "मिलीलीटर", "મિલીલીટર"],
["kW", "kilowatts", "किलोवाट", "કિલોવૉટ"], ["Hz", "hertz", "हर्ट्ज़", "હર્ટ્ઝ"], ["Ω|ohms?", "ohms", "ओम", "ઓહ્મ"], ["Pa", "pascals", "पास्कल", "પાસ્કલ"], ["mol", "moles", "मोल", "મોલ"], ["min", "minutes", "मिनट", "મિનિટ"], ["hrs?", "hours", "घंटे", "કલાક"], ["sec", "seconds", "सेकंड", "સેકન્ડ"],
["m", "metres", "मीटर", "મીટર"], ["g", "grams", "ग्राम", "ગ્રામ"], ["L|l", "litres", "लीटर", "લિટર"], ["W", "watts", "वाट", "વૉટ"], ["V", "volts", "वोल्ट", "વોલ્ટ"], ["A", "amperes", "एम्पियर", "ઍમ્પિયર"], ["N", "newtons", "न्यूटन", "ન્યૂટન"], ["J", "joules", "जूल", "જૂલ"], ["s", "seconds", "सेकंड", "સેકન્ડ"], ["h", "hours", "घंटे", "કલાક"]];
const UNIT_RX = UNITS.map(([u, ...w]) => [new RegExp("(?<!(?:class|std|standard|grade|section|room|roll|no|ધોરણ|વર્ગ|कक्षा|कक्षा)\\.?\\s*\\d*)(?<=[\\d}]|illion|thousand|hundred|lakh|crore|લાખ|કરોડ|હજાર|लाख|करोड़|हज़ार|हजार)(?:\\s|\\\\,|\\\\;|\\\\ )?(?:\\\\(?:text|mathrm)\\{)?(?:" + u + ")\\}?(?![\\p{L}\\p{N}])", "gu"), w] as [RegExp, string[]]);
function sayUnits(s: string, l: L) { const i = l === "en" ? 0 : l === "hi" ? 1 : 2; for (const [r, w] of UNIT_RX) s = s.replace(r, " " + w[i]); return s }
/* ===== v22 sayFix: maths, science and abbreviations read the way an Indian teacher says them (kill switch FEATURE_SAYFIX) ===== */
let SAYFIX = true; export function setSayFix(on: boolean) { SAYFIX = on }
/** v22 fastVoice: the first spoken piece is one short sentence, so the voice starts sooner (kill switch FEATURE_FASTVOICE). */
let FAST = true;/* v22 oneVoice: never use another voice (device voice) for a piece; retry the teacher voice instead. */
let ONE = true; export function setOneVoice(on: boolean) { ONE = on }
export function setFastVoice(on: boolean) { FAST = on }
const SUP: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-", "⁺": "+", "ⁿ": "n" };
const V = {
  en: {
    neg: "minus ", minus: " minus ", lim: (v: string, a: string) => ` the limit as ${v} tends to ${a} of `, int: " the integral of ", sum: " the sum of ", bar: " bar", inv: " inverse", dash: " dash ", d: "d ", ratio: " is to ", to: " to ", ion: { "-": " minus", "+": " plus" }, base2: " in base 2", of: " of ",
    trig: { sin: "sine", cos: "cos", tan: "tan", cot: "cot", sec: "sec", cosec: "cosec", csc: "cosec", log: "log", ln: "natural log" } as Record<string, string>,
    sym: { "∠": " angle ", "∥": " is parallel to ", "⊥": " is perpendicular to ", "≅": " is congruent to ", "∼": " is similar to ", "≠": " is not equal to ", "∈": " belongs to ", "∉": " does not belong to ", "∪": " union ", "∩": " intersection ", "⊂": " is a subset of ", "∞": " infinity ", "∴": " therefore ", "∵": " because ", "∝": " is proportional to ", "&": " and ", "△": " triangle " } as Record<string, string>,
    abbr: [[/\be\.g\.(?=\s|,|$)/gi, "for example"], [/\bi\.e\.(?=\s|,|$)/gi, "that is"], [/\betc\./gi, "and so on"], [/\bvs\.?(?=\s)/gi, "versus"], [/\bDr\.(?=\s)/g, "Doctor"], [/\bMr\.(?=\s)/g, "Mister"], [/\bMrs\.(?=\s)/g, "Missus"], [/\bNo\.\s*(?=\d)/g, "number "]] as [RegExp, string][]
  },
  gu: {
    neg: "માઇનસ ", minus: " ઓછા ", lim: (v: string, a: string) => ` ${v} જ્યારે ${a} તરફ જાય ત્યારે લિમિટ `, int: " ઇન્ટિગ્રલ ", sum: " સરવાળો ", bar: " બાર", inv: " ઇન્વર્સ", dash: " ડેશ ", d: "ડી ", ratio: " ગુણોત્તર ", to: " થી ", ion: { "-": " માઇનસ", "+": " પ્લસ" }, base2: " દ્વિઅંકી પદ્ધતિમાં", of: " ",
    trig: { sin: "સાઇન", cos: "કોસ", tan: "ટેન", cot: "કોટ", sec: "સેક", cosec: "કોસેક", csc: "કોસેક", log: "લૉગ", ln: "નેચરલ લૉગ" } as Record<string, string>,
    sym: { "∠": " ખૂણો ", "∥": " સમાંતર ", "⊥": " લંબ ", "≅": " એકરૂપ ", "∼": " સમરૂપ ", "≠": " બરાબર નથી ", "∈": " નો સભ્ય ", "∉": " નો સભ્ય નથી ", "∪": " યોગ ", "∩": " છેદ ", "⊂": " નો ઉપગણ ", "∞": " અનંત ", "∴": " તેથી ", "∵": " કારણ કે ", "∝": " ના સમપ્રમાણમાં ", "&": " અને ", "△": " ત્રિકોણ " } as Record<string, string>,
    abbr: [[/\be\.g\.(?=\s|,|$)/gi, "ઉદાહરણ તરીકે"], [/\bi\.e\.(?=\s|,|$)/gi, "એટલે કે"], [/\betc\./gi, "વગેરે"], [/\bvs\.?(?=\s)/gi, "વિરુદ્ધ"], [/\bDr\.(?=\s)/g, "ડૉક્ટર"], [/\bMr\.(?=\s)/g, "શ્રી"], [/\bMrs\.(?=\s)/g, "શ્રીમતી"], [/\bNo\.\s*(?=\d)/g, "નંબર "], [/ડૉ\.\s*/g, "ડૉક્ટર "]] as [RegExp, string][]
  },
  hi: {
    neg: "माइनस ", minus: " घटा ", lim: (v: string, a: string) => ` जब ${v} ${a} की ओर जाए तब लिमिट `, int: " इंटीग्रल ", sum: " योग ", bar: " बार", inv: " इनवर्स", dash: " डैश ", d: "डी ", ratio: " अनुपात ", to: " से ", ion: { "-": " माइनस", "+": " प्लस" }, base2: " बाइनरी में", of: " ",
    trig: { sin: "साइन", cos: "कॉस", tan: "टैन", cot: "कॉट", sec: "सेक", cosec: "कोसेक", csc: "कोसेक", log: "लॉग", ln: "नेचुरल लॉग" } as Record<string, string>,
    sym: { "∠": " कोण ", "∥": " समांतर ", "⊥": " लंब ", "≅": " सर्वांगसम ", "∼": " समरूप ", "≠": " बराबर नहीं ", "∈": " का सदस्य ", "∉": " का सदस्य नहीं ", "∪": " सम्मिलन ", "∩": " सर्वनिष्ठ ", "⊂": " का उपसमुच्चय ", "∞": " अनंत ", "∴": " इसलिए ", "∵": " क्योंकि ", "∝": " के समानुपाती ", "&": " और ", "△": " त्रिभुज " } as Record<string, string>,
    abbr: [[/\be\.g\.(?=\s|,|$)/gi, "उदाहरण के लिए"], [/\bi\.e\.(?=\s|,|$)/gi, "यानी"], [/\betc\./gi, "आदि"], [/\bvs\.?(?=\s)/gi, "बनाम"], [/\bDr\.(?=\s)/g, "डॉक्टर"], [/\bMr\.(?=\s)/g, "श्री"], [/\bMrs\.(?=\s)/g, "श्रीमती"], [/\bNo\.\s*(?=\d)/g, "नंबर "], [/डॉ\.\s*/g, "डॉक्टर "]] as [RegExp, string][]
  }
};
const GREEK: Record<string, [string, string, string]> = { alpha: ["alpha", "આલ્ફા", "अल्फ़ा"], beta: ["beta", "બીટા", "बीटा"], gamma: ["gamma", "ગામા", "गामा"], delta: ["delta", "ડેલ્ટા", "डेल्टा"], Delta: ["delta", "ડેલ્ટા", "डेल्टा"], theta: ["theta", "થીટા", "थीटा"], lambda: ["lambda", "લેમ્ડા", "लैम्डा"], mu: ["mu", "મ્યૂ", "म्यू"], sigma: ["sigma", "સિગ્મા", "सिग्मा"], Sigma: ["sigma", "સિગ્મા", "सिग्मा"], omega: ["omega", "ઓમેગા", "ओमेगा"], Omega: ["omega", "ઓમેગા", "ओमेगा"], rho: ["rho", "રો", "रो"], phi: ["phi", "ફાઇ", "फ़ाई"], epsilon: ["epsilon", "એપ્સિલોન", "एप्सिलॉन"] };
const GREEK_U: Record<string, string> = { "α": "alpha", "β": "beta", "γ": "gamma", "θ": "theta", "λ": "lambda", "μ": "mu", "σ": "sigma", "ω": "omega", "ρ": "rho", "φ": "phi", "ε": "epsilon", "Σ": "Sigma" };
const KEEP_EN = new Set("an is of to in on at by the and for are was it as or if be we he so no do go up my me us am not but can you all one two six ten has had its how why who our out new now see use way day may any few get got let put say she her him his own too yes yet off old big end far few lot man men run set sun top try war why air art bad bed box boy car cat cut dog dry eat egg eye fan fat fit fly fun gas hot ice job key kid law leg lie low map mix net oil pen pet pot red row sad sea sit sky son tea toy van web wet win zoo ok hi hey".split(" "));
const WORD_ACR: Record<string, [string, string]> = { RAM: ["રેમ", "रैम"], ROM: ["રોમ", "रोम"], ISRO: ["ઇસરો", "इसरो"], NASA: ["નાસા", "नासा"], UNESCO: ["યુનેસ્કો", "यूनेस्को"], LASER: ["લેસર", "लेज़र"], NATO: ["નાટો", "नाटो"], AIDS: ["એડ્સ", "एड्स"], SONAR: ["સોનાર", "सोनार"], RADAR: ["રડાર", "रडार"], UNICEF: ["યુનિસેફ", "यूनिसेफ"] };
function letters(tok: string, l: "gu" | "hi") { return tok.split("").map(c => LET[l][c.toUpperCase()] || c).join(" ") }
function sayFixPre(s: string, l: L) {
  if (!SAYFIX) return s; const v = V[l], gi = l === "en" ? 0 : l === "gu" ? 1 : 2;
  s = s.replace(/[₀-₉]/g, c => SUB[c]);
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ⁿ]+/g, m => "^{" + m.split("").map(c => SUP[c]).join("") + "}");
  s = s.replace(/\u2212/g, "-");
  for (const [r, w] of v.abbr) s = s.replace(r, w);
  // ions: CO3^{2-}, Na^{+}
  s = s.replace(/(?<=[A-Za-z\d\])])\^\{(\d?)([+-])\}/g, (m, n, sg) => " " + (n ? (l === "en" ? n : NUMW[l][+n] || n) : "") + v.ion[sg as "+" | "-"] + " ");
  // Ca(OH)2 -> spoken group
  s = s.replace(/\(((?:[A-Z][a-z]?\d*){1,4})\)_?\{?(\d)\}?/g, (m, g, n) => " " + chem(g, l).trim() + " " + (NUMW[l][+n] || n) + " ");
  s = s.replace(/\(([01]{2,})\)_?\{?2\}?/g, "$1" + v.base2);
  s = s.replace(/\\lim_?\{?\s*([a-z])\s*(?:\\to|\\rightarrow|→|->)\s*([^}\s]+)\s*\}?/g, (m, a, b) => v.lim(a, b)).replace(/\blim\s*([a-z])\s*(?:→|->)\s*(\S+)/g, (m, a, b) => v.lim(a, b));
  s = s.replace(/\\int(?:_\{?[^}\s]*\}?\^\{?[^}\s]*\}?)?/g, v.int).replace(/∫/g, v.int).replace(/\\sum(?:_\{[^}]*\}(?:\^\{?[^}\s]*\}?)?)?/g, v.sum).replace(/∑/g, v.sum);
  s = s.replace(/\\(?:bar|overline)\{([^{}]*)\}/g, "$1" + v.bar).replace(/\\vec\{([^{}]*)\}/g, (l === "en" ? "vector " : l === "gu" ? "સદિશ " : "सदिश ") + "$1");
  s = s.replace(/\\?\b(sin|cos|tan|cot|sec|cosec|csc)\s*\^\{?-1\}?/g, (m, f) => " " + v.trig[f] + v.inv + " ");
  s = s.replace(/\\(sin|cos|tan|cot|sec|cosec|csc|log|ln)\b/g, (m, f) => " " + v.trig[f] + " ").replace(/(?<![A-Za-z])(sin|cos|tan|cot|sec|cosec|log)(?![A-Za-z])(?=\s*[\d(a-zθαβ^\\{])/g, (m, f) => v.trig[f] + " ");
  s = s.replace(/\\(alpha|beta|gamma|delta|Delta|theta|lambda|mu|sigma|Sigma|omega|Omega|rho|phi|epsilon)\b/g, (m, g) => " " + GREEK[g][gi] + " ");
  s = s.replace(/[αβγθλμσωρφεΣ]/g, c => " " + GREEK[GREEK_U[c]][gi] + " ");
  s = s.replace(/[Δ△](?=\s?[A-Z]{3}\b)/g, v.sym["△"]).replace(/Δ/g, " " + GREEK.delta[gi] + " ");
  s = s.replace(/[∠∥⊥≅∼≠∈∉∪∩⊂∞∴∵∝]/g, c => v.sym[c]).replace(/(?<=\s)&(?=\s)/g, v.sym["&"]);
  s = s.replace(/\b([a-zA-Z])'\(([a-z])\)/g, "$1" + v.dash + "$2").replace(/\b([fgh])\(([a-z])\)/g, l === "en" ? "$1 of $2" : "$1 $2");
  s = s.replace(/(?<![A-Za-z\\])d([xyt])\b/g, v.d + "$1");
  s = s.replace(/(?<![\d:.])(\d{1,3})\s*:\s*(\d{1,3})(?![\d:])/g, (m, a, b, o, str) => /\b(am|pm|o'clock)\b|વાગ્ય|बजे|time|સમય|समय/i.test(str.slice(Math.max(0, o - 20), o + m.length + 8)) && b.length === 2 ? m : a + v.ratio + b);
  s = s.replace(/(\d)\s*-\s*(?=\d+\s*=)/g, "$1" + v.minus).replace(/(=\s*\d+)\s*-\s*(?=\d)/g, "$1" + v.minus);
  s = s.replace(/(?<=\d)\s*–\s*(?=\d)/g, v.to).replace(/(?<![\d.=+\-×*\/]\s?)(\b\d{1,4})-(\d{1,4}\b)(?!\s*[=+×*\/^])/g, (m, a, b, o, str) => /[=+×*\/]/.test(str.slice(Math.max(0, o - 6), o)) ? m : a + v.to + b);
  // unary minus: start, after ( = , or an operator word
  s = s.replace(/(^|[\s(=,:])-(?=\d|[a-z]\b|\()/g, "$1" + v.neg);
  // binary minus between maths tokens
  s = s.replace(/(?<=(?:^|[^\p{L}])[a-z])-(?=[a-z\d](?![\p{L}]))|(?<=(?:^|[^\p{L}\d])\d+)-(?=[a-z](?![\p{L}]))/gu, v.minus);
  s = s.replace(/(?<=[\p{L}\p{N})\]}]\s)-(?=\s[\p{L}\p{N}(\\])/gu, v.minus);
  return s
}
function sayFixPost(s: string, l: L) {
  if (!SAYFIX) return s; s = s.replace(/(^|[\s(])-(?=\d)/g, "$1" + V[l].neg); if (l === "en") return s; const k = l === "gu" ? 0 : 1;
  return s.replace(/(?<![\p{L}\p{M}\d])(\d*)([A-Za-z]{1,6})(?![\p{L}\p{M}])/gu, (m, d, w, o, str) => {
    if (KEEP_EN.has(w.toLowerCase()) && !d && w.length > 1) return m; if (w === "a" && !d && /^\s+[A-Za-z]{3,}/.test(str.slice(o + m.length))) return m; if (WORD_ACR[w]) return d + WORD_ACR[w][k];
    if (/^[A-Z]{2,6}$/.test(w) || /^[a-zA-Z]{1,3}$/.test(w) || (d && w.length <= 3) || /^p[HO]H?$/.test(w)) return (d ? d + " " : "") + letters(w, l); return m
  })
}
/** Text safe for voice and captions, spoken naturally in the lesson language: no markdown, LaTeX, markers or symbol names. */
export function speechText(t: string, lang?: L) {
  t = t.replace(/(\d)\{,\}(?=\d)/g, "$1,"); let s = t.replace(/(?<=\d)[ \t]*(?<!\*)\*(?!\*)[ \t]*(?=\d)/g, " × "); const l: L = lang || langOfText(t, "en"); const w = W[l];
  s = s.replace(/\[\[[^\]]*\]\]/g, " ").replace(/```[\s\S]*?```/g, " ").replace(/\$\$?([^$]*)\$\$?/g, " $1 ");
  s = s.replace(/(\d)\{,\}(?=\d)/g, "$1,"); s = sayFixPre(s, l);
  s = s.replace(/([^\s.!?।॥:;,])[ \t]*\n/g, "$1.\n");/* v19: a heading or list line ends with a full stop so it is not run into the next sentence */
  s = sayUnits(s, l);/* v16.3: LaTeX thousands separator 2{,}300 -> 2,300 */
  s = s.replace(/[₀-₉]/g, c => SUB[c]).replace(/_\{?(\d+)\}?/g, "$1");
  // chemistry tokens (must contain a digit): H2O, CO2, C6H12O6, 2H2
  s = s.replace(/(?<![\p{L}\d])(\d*)((?:[A-Z][a-z]?\d*){1,8})(?![\p{L}\d])/gu, (m, co, f) => /\d/.test(f) && /[A-Z]/.test(f) ? (co ? co + " " : "") + chem(f, l) : m);
  for (let i = 0; i < 3; i++)s = s.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, `$1${w.over}$2`).replace(/\\sqrt\{([^{}]*)\}/g, l === "en" ? " square root of $1 " : `$1${w.root}`);
  s = s.replace(/\\text\{([^{}]*)\}/g, "$1").replace(/\\mathrm\{([^{}]*)\}/g, "$1");
  s = s.replace(/(?:\^\{?\\circ\}?|°)\s*(?=[CFK]\b)/g, w.deg + " ").replace(/\^\{?\\circ\}?|°/g, w.deg).replace(/\^\{?2\}?|²/g, w.sq).replace(/\^\{?3\}?|³/g, w.cube).replace(/\^\{([^{}]*)\}|\^(\w)/g, (m, a, b) => `${w.pow} ${a || b}`);
  s = s.replace(/\\(times|cdot)|×|·(?=\s*\d)/g, w.times).replace(/\\div|÷/g, l === "en" ? " divided by " : w.over).replace(/\\pm|±/g, l === "en" ? " plus or minus " : " ± ").replace(/\\(rightarrow|to|longrightarrow|Rightarrow)|→|⟶|⇒/g, w.arrow).replace(/\\pi|π/g, w.pi).replace(/\\approx|≈/g, w.approx).replace(/\\(leq|le)\b|≤/g, w.le).replace(/\\(geq|ge)\b|≥/g, w.ge);
  s = s.replace(/√\s*\(?(\w+)\)?/g, l === "en" ? " square root of $1 " : `$1${w.root}`);
  s = s.replace(/\\(left|right|quad|qquad|,|;|!)/g, " ").replace(/\\[a-zA-Z]+/g, " ");
  // operators between maths tokens only (keep hyphenated words)
  s = s.replace(/(?<=[\p{L}\p{N}\p{M})\]]\s*)=(?=\s*[\p{L}\p{N}(\-])/gu, w.eq).replace(/(?<=[\p{L}\p{N}\p{M})]\s*)\+(?=\s*[\p{L}\p{N}(])/gu, w.plus).replace(/(?<=\d)\s+[−–-]\s+(?=\d)|(?<=\d)−(?=\d)/g, w.minus).replace(/(?<=\d)\s*\/\s*(?=\d)/g, w.over).replace(/(?<=\d)\s*%/g, w.pct).replace(/(?<=\w\s)<(?=\s\w)/g, w.lt).replace(/(?<=\w\s)>(?=\s\w)/g, w.gt);
  s = s.replace(/^\s*([-*+•]|\d+[.)])\s+/gm, "").replace(/[*#_`$\\{}<>|~•▪●=^]/g, " ").replace(/(તારક ચિહ્ન|તારાંકન|तारांकन चिह्न|तारांकन|asterisk|hashtag)/gi, " ").replace(/\(\s*\)/g, " ").replace(/[ \t]{2,}/g, " ").replace(/ +([,.!?।])/g, "$1");
  return sayFixPost(s, l).replace(/[ \t]{2,}/g, " ").trim()
}
export const hasMarkers = (t: string) => /\[\[\s*part\s*:/i.test(t);
const SPLIT = /(?<=[.!?।॥])\s+|\n+/;
/** Split a full answer into speakable segments; each carries the part it talks about. First segment kept short so voice starts fast. */
export function segments(answer: string, max = 240, lang?: L): Seg[] { const s = new SegStream(lang, max); s.push(answer); return [...s.take(), ...s.end()] }
/** Incremental splitter for streamed answers: push text chunks, take() complete sentences as segments. */
export class SegStream {
  private buf = ""; private part?: string; private out: Seg[] = []; private n = 0; constructor(private lang?: L, private max = 240) { }
  push(chunk: string) { this.buf += chunk; this.drain(false) }
  private cleanBuf() {/* hold incomplete trailing [[chips:... while streaming so partial tag isn't read aloud */const idx = this.buf.lastIndexOf("[["); return idx >= 0 && this.buf.indexOf("]]", idx) < 0 }
  private emit(raw: string) {
    const cleaned = raw.replace(CHIPS_RX, " "); const sents = speechText(cleaned, this.lang).replace(/\r/g, "").split(SPLIT).map(x => x.trim()).filter(x => x.replace(/[\s\-,.]/g, "").length > 1);
    let b = ""; for (const x of sents) { const lim = this.n === 0 ? (FAST ? 65 : 110) : this.max; if (b && b.length + x.length > lim) { this.out.push({ text: b, part: this.part }); this.n++; b = "" } b += (b ? " " : "") + x } if (b) { this.out.push({ text: b, part: this.part }); this.n++ }
  }
  private drain(final: boolean) {
    if (!final && this.cleanBuf()) return; for (; ;) {
      MARK.lastIndex = 0; const m = MARK.exec(this.buf);// complete text before a marker
      const cut = m ? m.index : -1; let upto = -1;
      if (cut >= 0) { upto = cut } else { const re = /[.!?।॥](\s|$)|\n/g; let mm, last = -1; while ((mm = re.exec(this.buf))) last = mm.index + mm[0].length; if (final) last = this.buf.length; upto = last }
      if (upto <= 0 && !(cut === 0)) { if (final && this.buf.trim()) this.emit(this.buf), this.buf = ""; return }
      if (!final && cut < 0 && upto < (this.n === 0 ? (FAST ? 20 : 80) : Math.min(this.max, 140))) return;/* emit smaller chunks quickly so voice never lags behind streamed text */
      const head = this.buf.slice(0, upto); if (head.trim()) this.emit(head);
      if (cut >= 0 && m && upto === cut) { this.part = m[1].toLowerCase(); this.buf = this.buf.slice(cut + m[0].length); continue }
      this.buf = this.buf.slice(upto); if (!final) return
    }
  }
  take() { const o = this.out; this.out = []; return o }
  end() { this.drain(true); return this.take() }
}
let ctx: AudioContext | undefined;
/** Create/resume the shared AudioContext inside a user gesture (iOS/Chrome autoplay rules). */
export function unlockAudio() { try { ctx ??= new AudioContext(); if (ctx.state !== "running") ctx.resume().catch(() => { }) } catch { } }
/** v19: shorten long silences inside synthesized speech: lead -> 30 ms, tail -> 60 ms, any pause longer than 0.42 s -> 0.34 s. Returns the new buffer and a time map (ms -> ms) for word timings. */
export function squeeze(c: BaseAudioContext, b: AudioBuffer) {
  const sr = b.sampleRate, d = b.getChannelData(0), F = Math.round(sr * .01), n = Math.floor(d.length / F); const sil: boolean[] = [];
  for (let i = 0; i < n; i++) { let q = 0; for (let j = i * F; j < (i + 1) * F; j++)q += d[j] * d[j]; sil.push(Math.sqrt(q / F) < .006) }
  const keep: [number, number][] = []; let i = 0; while (i < n && sil[i]) i++; const lead = Math.max(0, i - 3); let e = n; while (e > i && sil[e - 1]) e--; const tail = Math.min(n, e + 6);
  let st = lead; for (let k = i; k < e;) { if (!sil[k]) { k++; continue } let z = k; while (z < e && sil[z]) z++; const len = z - k; if (len > 42) { keep.push([st, k + 17]); st = z - 17 } k = z } keep.push([st, tail]);
  const total = keep.reduce((a, [x, y]) => a + (y - x), 0) * F; const out = c.createBuffer(b.numberOfChannels, Math.max(1, total), sr);
  for (let ch = 0; ch < b.numberOfChannels; ch++) { const src = b.getChannelData(ch), dst = out.getChannelData(ch); let o = 0; for (const [x, y] of keep) { dst.set(src.subarray(x * F, y * F), o); o += (y - x) * F } }
  const map = (ms: number) => { const f = ms / 10; let acc = 0; for (const [x, y] of keep) { if (f < x) return acc * 10; if (f <= y) return (acc + f - x) * 10; acc += y - x } return acc * 10 };
  return { buf: out, map }
}

/** Plays segments one after another. Segments can be appended while playing (streamed answers). */
export class SegmentPlayer {
  stopped = false; paused = false; level = 0; cues?: Cue[]; cueSrc = ''; log: SyncLog[] = []; done = false; private t0 = performance.now(); private audio?: HTMLAudioElement; private cueWords?: Word[]; private cueText = ''; private more?: () => void; private onPauseCb?: (p: boolean) => void; private resumer?: () => void; private pauser?: (p: boolean) => void;
  get viseme(): Vis { const au = this.audio; if (this.stopped || this.paused || !au || au.paused || au.ended) return this.level > .05 ? visFromLevel(this.level, performance.now()) : "X"; if (!this.cues) { if (this.cueWords?.length) { this.cues = cuesFromWords(this.cueWords); this.cueSrc = 'words' } else if (isFinite(au.duration) && au.duration > 0) { this.cues = cuesFromText(this.cueText, au.duration * 1000); this.cueSrc = 'text' } else return visFromLevel(this.level, performance.now()) } const v = visAt(this.cues, au.currentTime * 1000); return v !== "X" && this.level < .02 && this.cueSrc === 'text' ? "X" : v }
  private wake?: () => void;
  constructor(private segs: Seg[], private fetchAudio: (t: string) => Promise<{ url: string, engine: string, words?: Word[] } | null>, private onStart: (s: Seg, i: number) => void, private lang: string, streaming = false, onPauseChange?: (p: boolean) => void) { if (!streaming) this.done = true; this.onPauseCb = onPauseChange }
  private pre: Promise<{ url: string, engine: string, words?: Word[] } | null>[] = []; private curIdx = 0;
  private warmSeg(i: number) { const p = this.pre[i] ??= (i < this.segs.length ? this.fetchAudio(this.segs[i].text).catch(() => null) : Promise.resolve(null)); p.then(n => { if (n && !this.stopped && ctx?.state === "running" && !/pcm/.test(n.engine)) this.dec(n.url).catch(() => { }) }); return p }
  add(s: Seg[]) { if (!s.length || this.stopped) return; const start = this.segs.length; this.segs.push(...s); for (let j = start; j < Math.min(this.segs.length, this.curIdx + 4); j++)this.warmSeg(j); this.more?.() }
  finish() { this.done = true; this.more?.() }
  get segments() { return this.segs }
  private L(i: number, ev: string, extra: Partial<SyncLog> = {}) { this.log.push({ t: Math.round(performance.now() - this.t0), i, ev, ...extra }) }
  pause() { if (this.stopped || this.paused) return; this.paused = true; this.level = 0; this.pauser?.(true); try { if (ctx && ctx.state === "running") ctx.suspend().catch(() => { }) } catch { } try { this.audio?.pause() } catch { } try { if (typeof speechSynthesis !== "undefined") speechSynthesis.pause() } catch { } this.onPauseCb?.(true) }
  resume() { if (this.stopped || !this.paused) return; this.paused = false; try { if (ctx && ctx.state === "suspended") ctx.resume().catch(() => { }) } catch { } try { if (this.audio && typeof this.audio.play === "function" && this.audio.paused && !this.audio.ended) this.audio.play().catch(() => { }) } catch { } try { if (typeof speechSynthesis !== "undefined") speechSynthesis.resume() } catch { } this.pauser?.(false); this.resumer?.(); this.resumer = undefined; this.onPauseCb?.(false) }
  togglePause() { if (this.paused) this.resume(); else this.pause(); return this.paused }
  private waitResume() { if (!this.paused || this.stopped) return Promise.resolve(); return new Promise<void>(r => { this.resumer = r }) }
  stop() { this.stopped = true; this.paused = false; this.nextAt = 0; this.pauser = undefined; try { this.audio?.pause() } catch { } try { speechSynthesis.cancel() } catch { } try { if (ctx && ctx.state === "suspended") ctx.resume().catch(() => { }) } catch { } this.level = 0; this.resumer?.(); this.resumer = undefined; this.wake?.(); this.more?.(); this.onPauseCb?.(false) }
  private waitMore() { return new Promise<void>(r => { this.more = () => { this.more = undefined; r() } }) }
  async run() {
    for (let i = 0; !this.stopped; i++) {
      this.curIdx = i;
      if (this.paused) await this.waitResume();
      if (this.stopped) break;
      while (i >= this.segs.length && !this.done && !this.stopped) await this.waitMore();
      if (this.stopped || i >= this.segs.length) break;
      if (this.paused) await this.waitResume();
      if (this.stopped) break;
      for (let j = i + 1; j < Math.min(this.segs.length, i + 4); j++)this.warmSeg(j);
      const s = this.segs[i]; let a = await this.warmSeg(i); if (!a && !this.stopped) { this.pre[i] = this.fetchAudio(s.text).catch(() => null); a = await this.warmSeg(i) }
      if (!a && !this.stopped) for (const w of [350, 900]) { if (this.stopped) break; await this.sleep(w); if (this.stopped) break; if (this.paused) await this.waitResume(); if (this.stopped) break; this.pre[i] = this.fetchAudio(s.text).catch(() => null); a = await this.warmSeg(i); if (a) break }
      if (this.stopped) break;
      if (this.paused) await this.waitResume();
      if (this.stopped) break;
      if (a) { this.L(i, "audio-ready", { engine: a.engine }); this.cueWords = a.words; this.cueText = s.text; await this.playAudio(a.url, () => { this.L(i, "start", { part: s.part, engine: a.engine, text: s.text.slice(0, 40) }); this.onStart(s, i) }); continue }
      /* safety fallback: never stay silent mid-lesson if TTS had a transient outage */
      if (await this.browserSay(s.text, () => { this.L(i, "start", { part: s.part, engine: "browser", text: s.text.slice(0, 40) }); this.onStart(s, i) })) continue;
      this.L(i, "start", { part: s.part, engine: "reading", text: s.text.slice(0, 40) }); this.onStart(s, i); await this.sleepPausable(Math.min(14000, Math.max(2200, s.text.length * 60)))
    }
    this.level = 0; this.L(-1, "end")
  }
  private sleep(ms: number) { return new Promise<void>(r => { const t = setTimeout(r, ms); this.wake = () => { clearTimeout(t); r() } }) }
  private sleepPausable(ms: number) { return new Promise<void>(r => { let left = ms, t0 = performance.now(), t: any; const arm = () => { clearTimeout(t); if (this.stopped) { r(); return } if (this.paused) return; t0 = performance.now(); t = setTimeout(() => { this.pauser = undefined; r() }, Math.max(0, left)) }; this.pauser = (p) => { if (p) { clearTimeout(t); left = Math.max(0, left - (performance.now() - t0)) } else arm() }; this.wake = () => { clearTimeout(t); this.pauser = undefined; r() }; arm() }) }
  private nextAt = 0; private decs = new Map<string, Promise<{ buf: AudioBuffer, map: (ms: number) => number }>>();
  private dec(url: string) { let p = this.decs.get(url); if (!p) { p = (async () => { if (!ctx) throw new Error("no ctx"); const ab = await (await fetch(url)).arrayBuffer(); return squeeze(ctx, await ctx.decodeAudioData(ab)) })(); p.catch(() => { }); this.decs.set(url, p) } return p }
  /** v19: decode, squeeze long silences (Edge voices pause up to 4 s) and play back-to-back with no gap. Falls back to <audio> if Web Audio is unavailable. */
  private async playAudio(url: string, started: () => void): Promise<void> {
    try {
      ctx ??= new AudioContext(); if (ctx.state === "suspended" && !this.paused) await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 300))]); if (ctx.state !== "running" && !this.paused) throw new Error("ctx");
      const { buf, map } = await this.dec(url);
      if (this.paused) await this.waitResume();
      if (this.stopped) { URL.revokeObjectURL(url); return }
      if (this.cueWords?.length) this.cueWords = this.cueWords.map(w => { const a = map(w[0]), b = map(w[0] + w[1]); return [a, Math.max(20, b - a), w[2]] as any });
      const c = ctx; if (this.nextAt < c.currentTime) this.nextAt = 0; const src = c.createBufferSource(); src.buffer = buf; const an = c.createAnalyser(); an.fftSize = 512; src.connect(an); an.connect(c.destination);
      const at = Math.max(c.currentTime + .02, this.nextAt); this.nextAt = at + buf.duration; let ended = false, paused = false, begun = false;
      const shim: any = { get paused() { return paused || c.currentTime < at }, get ended() { return ended }, get currentTime() { return Math.max(0, c.currentTime - at) }, duration: buf.duration, pause() { paused = true; try { src.stop() } catch { } } };
      this.cues = undefined; const fb = new Float32Array(512); let raf = 0; const tick = () => { an.getFloatTimeDomainData(fb); let q = 0; for (const x of fb) q += x * x; this.level = this.paused ? 0 : Math.min(1, Math.sqrt(q / fb.length) * 6); if (!ended && !this.stopped) raf = requestAnimationFrame(tick) };
      await new Promise<void>(res => {
        let done = false, t1: any, t2: any;
        const arm = () => { clearTimeout(t1); clearTimeout(t2); if (done || this.paused || this.stopped) return; const now = c.currentTime; if (!begun) { const d1 = Math.max(0, (at - now) * 1000); t1 = setTimeout(() => { if (done || this.paused || this.stopped) return; begun = true; this.audio = shim; started(); tick() }, d1) } const d2 = Math.max(0, (at + buf.duration - now) * 1000 + 1200); t2 = setTimeout(() => { if (!this.paused) fin() }, d2) };
        const fin = () => { if (done) return; done = true; this.pauser = undefined; cancelAnimationFrame(raf); clearTimeout(t1); clearTimeout(t2); this.level = 0; URL.revokeObjectURL(url); res() };
        this.pauser = (p) => { if (p) { clearTimeout(t1); clearTimeout(t2); this.level = 0 } else arm() };
        src.onended = () => { ended = true; if (paused) this.nextAt = 0; fin() }; this.wake = () => { shim.pause(); this.nextAt = 0; fin() }; src.start(at); arm()
      });
      return
    }
    catch (e) { if (this.stopped) return }
    return this.playEl(url, started)
  }
  private playEl(url: string, started: () => void) {
    return new Promise<void>(res => {
      const au = new Audio(url); this.audio = au; this.cues = undefined; let an: AnalyserNode | undefined, src: MediaElementAudioSourceNode | undefined;
      try { ctx ??= new AudioContext(); if (!this.paused) ctx.resume().catch(() => { }); src = ctx.createMediaElementSource(au); an = ctx.createAnalyser(); an.fftSize = 512; src.connect(an); an.connect(ctx.destination) } catch { }
      const buf = new Float32Array(512); let raf = 0; const tick = () => { if (an && !this.paused) { an.getFloatTimeDomainData(buf); let s = 0; for (const x of buf) s += x * x; this.level = Math.min(1, Math.sqrt(s / buf.length) * 6) } else this.level = 0; if (!done) raf = requestAnimationFrame(tick) };
      let done = false; const fin = () => { if (done) return; done = true; cancelAnimationFrame(raf); this.level = 0; try { src?.disconnect(); an?.disconnect() } catch { } URL.revokeObjectURL(url); res() }; this.wake = () => { au.pause(); fin() };
      au.addEventListener("playing", () => { started(); tick() }, { once: true }); au.onended = fin; au.onerror = fin; if (!this.paused) au.play().catch(fin)
    })
  }
  private browserSay(text: string, started: () => void) {
    return new Promise<boolean>(res => {
      try {
        const vs = speechSynthesis.getVoices(); const v = vs.find(x => x.lang.toLowerCase().startsWith(this.lang)) || vs.find(x => x.lang.toLowerCase().endsWith("-in")); if (!v) { res(false); return }
        const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; let began = false; const to = setTimeout(() => { if (!began && !this.paused) { speechSynthesis.cancel(); res(false) } }, 4000);
        u.onstart = () => { began = true; clearTimeout(to); started() }; u.onboundary = () => { this.level = .7; setTimeout(() => this.level = .15, 120) }; u.onend = () => { this.level = 0; res(true) }; u.onerror = () => { clearTimeout(to); res(began) }; this.wake = () => { speechSynthesis.cancel(); res(true) }; speechSynthesis.speak(u)
      } catch { res(false) }
    })
  }
}
