/** Shared math/formula normalizer, readable Unicode fallback, ARIA speech label builder, and exam/quiz validator (#04, #05, #06). */

const SUP_MAP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "+": "⁺", "-": "⁻", "n": "ⁿ" };
const SUB_MAP: Record<string, string> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉" };

function toSup(s: string) {
  return [...s].map((c) => SUP_MAP[c] || c).join("");
}
function toSub(s: string) {
  return [...s].map((c) => SUB_MAP[c] || c).join("");
}

/** Wraps unwrapped LaTeX commands (\sqrt{5}, \rightarrow, \frac{1}{2}, a^2b^2) in $...$ so KaTeX renders them identically everywhere. */
export function normalizeMathMd(input: string): string {
  const s = String(input ?? "");
  if (!s || (!s.includes("\\") && !s.includes("^") && !s.includes("_"))) return s;
  const parts = s.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|`[^`\n]+?`)/g);
  return parts
    .map((seg, idx) => {
      if (idx % 2 === 1) return seg; // already inside $...$, $$...$$, or `...`
      // Protect URLs from caret/underscore matching
      return seg
        .replace(/\\(?:[dt]?frac)\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, (_, a, b) => `$\\frac{${a}}{${b}}$`)
        .replace(/\\sqrt\s*\{([^{}]+)\}/g, (_, x) => `$\\sqrt{${x}}$`)
        .replace(/\\(x?rightarrow|longrightarrow|leftrightarrow|rightleftharpoons|times|div|pm|cdot|approx|leq|geq|neq|pi|theta|alpha|beta|gamma|Delta|delta|degree|circ)\b(?:\{([^{}]*)\})?/g, (m) => `$${m}$`)
        .replace(/(?<![\w/\\])([A-Za-z0-9]+(?:\^(?:\{[^{}\n]+\}|[A-Za-z0-9+\-]+)|_(?:\{[0-9]+\}|[0-9]+))+[A-Za-z0-9^*(+\-\/]*)(?![A-Za-z0-9/])/g, (m) => {
          // Avoid false positives on snake_case URLs/identifiers when only single underscore with lowercase words
          if (!m.includes("^") && /_[a-z]/i.test(m)) return m;
          return `$${m}$`;
        });
    })
    .join("");
}

/** Clean plain-text Unicode rendering of LaTeX expressions for pre-hydration or fallback display. */
export function mathPlainFallback(input: string): string {
  let t = String(input ?? "").replace(/\$\$?/g, "");
  for (let i = 0; i < 4 && /\\([dt]?frac|sqrt|mathrm|text)/.test(t); i++) {
    t = t
      .replace(/\\(?:mathrm|text)\{([^{}]*)\}/g, "$1")
      .replace(/\\sqrt\s*\{([A-Za-z0-9]+)\}/g, "√$1")
      .replace(/\\sqrt\s*\{([^{}]+)\}/g, "√($1)")
      .replace(/\\[dt]?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, "$1/$2");
  }
  return t
    .replace(/\\(?:x?rightarrow|longrightarrow|to)\b(?:\{([^{}]*)\})?/g, (_, x) => (x ? ` —${x}→ ` : "→"))
    .replace(/\\(?:leftrightarrow|rightleftharpoons)\b/g, "⇌")
    .replace(/\\times\b/g, "×")
    .replace(/\\div\b/g, "÷")
    .replace(/\\cdot\b/g, "·")
    .replace(/\\pm\b/g, "±")
    .replace(/\\approx\b/g, "≈")
    .replace(/\\leq\b/g, "≤")
    .replace(/\\geq\b/g, "≥")
    .replace(/\\neq\b/g, "≠")
    .replace(/\\pi\b/g, "π")
    .replace(/\\theta\b/g, "θ")
    .replace(/\\alpha\b/g, "α")
    .replace(/\\beta\b/g, "β")
    .replace(/\\Delta\b/g, "Δ")
    .replace(/\^\{\\circ\}|\\circ\b|\\degree\b/g, "°")
    .replace(/\^\{([0-9+\-n]+)\}/g, (_, x) => toSup(x))
    .replace(/\^([0-9n])/g, (_, x) => toSup(x))
    .replace(/_\{([0-9]+)\}/g, (_, x) => toSub(x))
    .replace(/_([0-9])/g, (_, x) => toSub(x));
}

/** Accessible screen-reader label so equations read meaningfully ("root 5", "a squared b squared", "yields"). */
export function mathAriaLabel(input: string, lang = "en"): string | undefined {
  const s = String(input ?? "");
  if (!/[\\^_√²³→⇌]/.test(s)) return undefined;
  const isGu = lang === "gu", isHi = lang === "hi";
  let out = s.replace(/\$\$?/g, "");
  out = out
    .replace(/\\sqrt\s*\{([^{}]+)\}/g, (_, x) => isGu ? ` વર્ગમૂળમાં ${x} ` : isHi ? ` वर्गमूल ${x} ` : ` square root of ${x} `)
    .replace(/\\[dt]?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, (_, a, b) => isGu ? ` ${a} ભાગ્યા ${b} ` : isHi ? ` ${a} बटा ${b} ` : ` ${a} over ${b} `)
    .replace(/\\(?:x?rightarrow|longrightarrow|to)\b|→/g, isGu ? " થી બને છે (તીર) " : isHi ? " से बनता है (तीर) " : " yields arrow ")
    .replace(/\\leftrightarrow|\\rightleftharpoons|⇌/g, isGu ? " બંને બાજુ તીર " : isHi ? " उत्क्रमणीय तीर " : " reversible reaction arrow ")
    .replace(/\^\{?2\}?|²/g, isGu ? " નો વર્ગ " : isHi ? " का वर्ग " : " squared ")
    .replace(/\^\{?3\}?|³/g, isGu ? " નો ઘન " : isHi ? " का घन " : " cubed ")
    .replace(/\^\{?([A-Za-z0-9+\-]+)\}?/g, (_, e) => isGu ? ` ની ${e} ઘાત ` : isHi ? ` की घात ${e} ` : ` to the power ${e} `)
    .replace(/\\times/g, isGu ? " ગુણ્યા " : isHi ? " गुणा " : " times ")
    .replace(/\\div/g, isGu ? " ભાગ્યા " : isHi ? " बटा " : " divided by ")
    .replace(/\\(?:mathrm|text)\{([^{}]*)\}/g, "$1")
    .replace(/[{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return out || undefined;
}

const TYPO_FIXES: [RegExp, string][] = [
  [/\bSubraction\b/g, "Subtraction"],
  [/\bsubraction\b/g, "subtraction"],
  [/\bPhotosyntheis\b/g, "Photosynthesis"],
  [/\bphotosyntheis\b/g, "photosynthesis"],
  [/\bEquivelent\b/g, "Equivalent"],
  [/\bequivelent\b/g, "equivalent"],
  [/\bChemcial\b/g, "Chemical"],
  [/\bchemcial\b/g, "chemical"],
  [/\bMolucule\b/g, "Molecule"],
  [/\bmolucule\b/g, "molecule"],
  [/\bReactent\b/g, "Reactant"],
  [/\breactent\b/g, "reactant"],
  [/\bEqation\b/g, "Equation"],
  [/\beqation\b/g, "equation"],
];

export function cleanGeneratedSpelling(s: string): string {
  let out = String(s ?? "");
  for (const [rx, rep] of TYPO_FIXES) out = out.replace(rx, rep);
  return out;
}

/** Ensures variable prime HCF/LCM MCQs explicitly specify distinct primes (#05). */
export function ensureDistinctPrimes(qText: string, lang = "en"): string {
  const s = String(qText ?? "");
  if (!/(hcf|lcm|ગુ\.?સા\.?અ\.?|લ\.?સા\.?અ\.?|म\.?स\.?|ल\.?स\.?)/i.test(s)) return s;
  if (!/(prime|અવિભાજ્ય|अभाज्य)/i.test(s)) return s;
  if (/(distinct|different|જુદ[ાી]|અલગ|भिन्न|अलग)/i.test(s)) return s;
  if (lang === "gu" || /[\u0A80-\u0AFF]/.test(s)) {
    return s.replace(/(અવિભાજ્ય\s*સંખ્યાઓ?)/i, "જુદી $1");
  }
  if (lang === "hi" || /[\u0900-\u097F]/.test(s)) {
    return s.replace(/(अभाज्य\s*संख्याएँ?)/i, "भिन्न $1");
  }
  return s.replace(/(prime\s+(?:numbers?|integers?))/i, "distinct $1");
}

export function cleanTextRecord(val: any, lang = "en"): any {
  if (typeof val === "string") return cleanGeneratedSpelling(val);
  if (Array.isArray(val)) return val.map((x) => cleanTextRecord(x, lang));
  if (val && typeof val === "object") {
    const out: any = {};
    for (const [k, v] of Object.entries(val)) out[k] = cleanTextRecord(v, lang);
    if (typeof out.q === "string") out.q = ensureDistinctPrimes(out.q, lang);
    return out;
  }
  return val;
}
