/** Models sometimes slip a Bengali-script letter into Gujarati or Hindi text (e.g. "উચ્ચાલન").
 *  The Indic blocks share one layout, so map the stray letter to the lesson's script. */
const BN=/[\u0980-\u09FF]/g;
export function fixScript(t:string,ctx=""):string{
 if(!t||!/[\u0980-\u09FF]/.test(t))return t;
 const s=ctx+t;const gu=(s.match(/[\u0A80-\u0AFF]/g)||[]).length,hi=(s.match(/[\u0900-\u097F]/g)||[]).length;
 const off=gu>=hi?0x100:-0x80;
 return t.replace(BN,c=>String.fromCharCode(c.charCodeAt(0)+off));
}
/** v22: the lesson language is fixed (Gujarati or Hindi): letters of the other Indian script are mapped to it (the blocks share one layout),
 *  so a label never shows half Gujarati, half Devanagari. */
const GU_FIX:Record<string,string>={"\u090E":"\u0A8F","\u0912":"\u0A93","\u0929":"\u0AA8","\u0931":"\u0AB0","\u0934":"\u0AB3","\u0946":"\u0AC7","\u094A":"\u0ACB","\u0964":".","\u0965":"."};
export function toScript(t:string,language?:string){if(!t)return t;if(language==="Gujarati"&&/[\u0900-\u097F]/.test(t))return t.replace(/[\u0900-\u097F]/g,c=>GU_FIX[c]??String.fromCharCode(c.charCodeAt(0)+0x180));
 if(language==="Hindi"&&/[\u0A80-\u0AFF]/.test(t))return t.replace(/[\u0A80-\u0AFF]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x180));return t}
export const fixScriptJson=<T,>(d:T,language?:string):T=>{try{return JSON.parse(toScript(fixScript(JSON.stringify(d)),language))}catch{return d}};
