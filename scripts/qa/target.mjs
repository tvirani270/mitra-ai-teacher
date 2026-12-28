/** v22 test-target guard: QA must never burn the production Gemini quota by accident.
 *  - Default target is a PREVIEW: QA_URL (or the script's own env), else the URL saved in scripts/qa/.preview-url (git-ignored).
 *  - Previews use the separate testing key (Vercel env GEMINI_TEST_KEY_ENCODED, preview-scoped).
 *  - Pointing at production with AI work needs QA_ALLOW_PROD=1 and is capped (light smoke test only). */
import fs from "fs";import path from "path";import {fileURLToPath} from "url";
export const PROD_HOSTS=["mitra-ai-teacher.vercel.app"];
const here=path.dirname(fileURLToPath(import.meta.url));
export function qaTarget(explicit){let u=(explicit||process.env.QA_URL||"").trim();
 if(!u){try{u=fs.readFileSync(path.join(here,".preview-url"),"utf8").trim()}catch{}}
 if(!u){console.error("No test target. Set QA_URL (or the script's URL env) to a PREVIEW deployment, or write it to scripts/qa/.preview-url.");process.exit(2)}
 return u.replace(/\/$/,"")}
export const isProd=u=>{try{return PROD_HOSTS.includes(new URL(u).hostname)}catch{return false}};
/** Returns the max number of real-AI questions allowed against this target (Infinity on previews/local). */
export function aiBudget(u,want){if(!isProd(u))return Infinity;
 if(process.env.QA_ALLOW_PROD!=="1"){console.error(`Target is PRODUCTION (${new URL(u).hostname}). Real-AI checks are off to protect the production quota. Use a preview (testing key), or set QA_ALLOW_PROD=1 for a light smoke test.`);return 0}
 const cap=+(process.env.QA_PROD_MAX||5);console.error(`PRODUCTION smoke: at most ${cap} real-AI questions.`);return Math.min(cap,want??cap)}
