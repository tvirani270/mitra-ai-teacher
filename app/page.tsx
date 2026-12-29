"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {ArrowRight,ArrowUpRight,AudioLines,BookOpen,Box,Camera,Check,ChevronDown,ChevronRight,CircleHelp,FileText,FlaskConical,Globe,GraduationCap,GripHorizontal,Headphones,History,Home as HomeIcon,ImagePlus,Keyboard,Languages,Library,Lightbulb,ListChecks,LoaderCircle,Menu,MessageCircleQuestion,MessagesSquare,Mic,Moon,MoreVertical,Pause,Play,Plus,Expand,Minimize2,ShieldCheck,Shrink,ZoomIn,ZoomOut,MonitorUp,NotebookPen,Radio,RotateCcw,Settings2,Sparkles,Square,Star,Sun,Trash2,UserRound,Video,X,Sigma,Timer,BookMarked,ChartLine,WifiOff,Zap} from "lucide-react";
import {LiveTeacher} from "@/lib/live";
import {LANGUAGES,UI_LANGUAGES,Profile,replyHintFor,hintLangCode } from "@/lib/teacher";
let MdMod:any=null;let mdP:Promise<any>|null=null;
const loadMd=()=>mdP||(mdP=import("@/components/Md").then(m=>(MdMod=m.default)).catch(()=>{mdP=null}));
/** Lazy markdown+KaTeX: only needed once a chat has answers, so login/home don't download it. Plain text shows for the moment before it arrives. */
function Md({text}:{text:string}){const[,set]=useState(0);useEffect(()=>{if(!MdMod)loadMd()?.then(()=>set(1))},[]);if(MdMod){const C=MdMod;return <C text={text}/>}return <p style={{whiteSpace:"pre-wrap"}}>{text}</p>}
import Fallback2DVisual from "@/components/Fallback2DVisual";
import {normalizeMathMd} from "@/lib/mathFmt";
import {matchTopic,langCode,isMath,mathGeo} from "@/lib/topics";
import {setSayFix,setFastVoice,setOneVoice} from "@/lib/speech";
import {plan as depthPlan} from "@/lib/depth";
import {unlockAudio,speechText,stripMarkers,extractChips,fixBold,SegStream,SegmentPlayer,segments} from "@/lib/speech";
import {t18} from "@/lib/i18n18";
import Homework,{type SolveReq} from "@/components/v18/Homework";
import Syllabus,{type Pick,defaultMedium} from "@/components/v18/Syllabus";
import Exam,{type Q as ExamQ,type Mark as ExamMark} from "@/components/v18/Exam";
import Results from "@/components/v18/Results";
import LibraryV18 from "@/components/v18/Library";
import {QuizCard,SolveBar,SaveBtn,SaveCard,type GlossaryTerm} from "@/components/v18/Extras";
import {call as v18call,errText,V18Error} from "@/lib/v18api";
import {flagsGet,flagsPut,focusHint,markLesson,practiceAdd,resultsGet,focusSubjects,subjectKey,bookKey,sessionsLoad,sessionsMerge,sessionsDelete,profilesList,profileSaveSlot,profileDeleteSlot,mistakeAdd,reviewSchedule,sylGet,type SavedProfile,type MistakeItem} from "@/lib/v18store";
import {listLessons,putLesson,lessonId,cacheMedia,persist,type OfflineLesson} from "@/lib/offline";
import {bookFor,type Book} from "@/lib/syllabus";
const TEX=["earth","earth_clouds","jupiter","mars","mercury","moon","neptune","saturn","saturn_ring","sun","uranus","venus"].map(x=>`/tex/${x}.webp`);
let LIBMAP:Record<string,string>|null=null;
/** model key -> .glb file, read from the scene's own library.js (so a saved 3D lesson caches the right file). */
async function libMap(){if(LIBMAP)return LIBMAP;try{const t=await (await fetch("/library.js")).text();const m:Record<string,string>={};for(const x of t.matchAll(/^\s*"?([a-z0-9_-]+)"?\s*:\s*\{\s*file\s*:\s*"([^"]+)"/gim))m[x[1]]=x[2];LIBMAP=m}catch{LIBMAP={}}return LIBMAP}
import Avatar from "@/components/Avatar";import {visFromLevel,type Vis} from "@/lib/viseme";
import type {ChatMessage,SavedSession} from "@/lib/types";
import {t as i18n,uiLang,quickQsFor,type QuickQ} from "@/lib/i18n";
import {heuristicAdapt,nextMode,adaptHint,topicKey,isFollowUp,mentionsPart,subjectWords,type AdaptMode} from "@/lib/adapt";
type Phase="idle"|"ready"|"listening"|"connecting"|"transcribing"|"thinking"|"speaking"|"error";
type View="home"|"chat"|"textbook"|"tools"|"library"|"favs"|"history"|"syllabus"|"exam"|"results";
type Img={data:string,mimeType:string};
const uid=()=>`${Date.now()}-${Math.random().toString(36).slice(2)}`;
const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms));
const GU_FIX:Record<string,string>={"\u090E":"\u0A8F","\u0912":"\u0A93","\u0929":"\u0AA8","\u0931":"\u0AB0","\u0934":"\u0AB3","\u0946":"\u0AC7","\u094A":"\u0ACB","\u0964":".","\u0965":"."};
/** Live sometimes writes Gujarati speech in Devanagari letters; the two scripts map 1:1 (offset 0x180). */
/** v16 Live 3D: always render a realistic interactive 3D scene instead of 2D SVG diagrams or flat box drawings. */
/** Multi-tab safe session persistence (#29). */
function saveSess(ss:SavedSession[]){sessionsMerge(ss)}
/** Topics where animated 3D hero kits in kit3d.js teach better than a static .glb asset. */
const LIVE3D_FIRST=/day and night|day & night|rotation of (the )?earth|earth'?s rotation|earth rotates|axis of (the )?earth|earth'?s (axis|tilt)|tilt of (the )?earth|દિવસ (અને|ને) રાત|દિવસ-રાત|રાત અને દિવસ|પૃથ્વીનું (ધરી)?ભ્રમણ|પૃથ્વીની ધરી|दिन (और|व) रात|दिन-रात|पृथ्वी (का|की) (घूर्णन|अक्ष)|solar system|સૌર ?મંડળ|સૂર્યમંડળ|सौर ?मंडल|saur ?mandal|field lines?|magnetic field|iron filings|bohr|electron(ic)? (shell|config|arrangement|distribution)|shells?\b|valency|layers of (the )?earth|earth'?s (layers|interior|core|crust)|interior of (the )?earth|ચુંબકીય ક્ષેત્ર|ક્ષેત્ર રેખા|ઇલેક્ટ્રોન (રચના|વિતરણ)|કક્ષા|કવચ|પૃથ્વીના સ્તર|પૃથ્વીની આંતરિક|चुंबकीय क्षेत्र|क्षेत्र रेखा|इलेक्ट्रॉन (विन्यास|वितरण)|कोश|पृथ्वी की (परत|आंतरिक)|vidhan\s*sabha|vidhansabha|parliament|legislative assembly|વિધાનસભા|સંસદ|विधानसभा|संसद|electric circuit|simple circuit|series circuit|parallel circuit|bulb and (switch|battery)|battery and bulb|વિદ્યુત ?પરિપથ|વિદ્યુત પરિપથ|विद्युत ?परिपथ|water ?cycle|hydrolog\w* cycle|જળ ?ચક્ર|જળચક્ર|પાણીનું ચક્ર|जल ?चक्र|photosynth|chloroplast|stomata|પ્રકાશ ?સંશ્લેષણ|પ્રકાશસંશ્લેષણ|હરિતકણ|प्रकाश ?संश्लेषण|ક્લોરોપ્લાસ્ટ|glass prism|dispersion of light|refract|convex lens|concave lens|converging lens|diverging lens|પ્રિઝમ|વક્રીભવન|બહિર્ગોળ લેન્સ|અંતર્ગોળ લેન્સ|प्रिज्म|अपवर्तन|उत्तल लेंस|अवतल लेंस|\bhelicopters?\b|chopper|rotorcraft|હેલિકોપ્ટર|हेलीकॉप्टर|\b(dslr|digital\s+camera|camera\s+lens|how does a camera)\b|કેમેરા|कैमरा|\bsubmarines?\b|ballast\s+tank|સબમરીન|पनडुब्बी|\b(dry cell|electric cell|batter(?:y|ies)|pulleys?|levers?|fulcrum|flowering plants?|parts of (a )?plant)\b|બેટરી|ગરગડી|ઉચ્ચાલન|ફૂલછોડ|बैटरी|घिरनी|उत्तोलक|पौधे के भाग/i;
const NOT_VISUAL_TXT=/^(hi|hello|hey|namaste|kem cho|good (morning|afternoon|evening)|thanks?|thank you|ok|okay|yes|no)\W*$/i;
const vcache={get(k:string){try{const e=JSON.parse(localStorage.getItem("mitra-vc12")||"{}")[k];return e&&Date.now()-e.t<7*864e5?e.v:null}catch{return null}},set(k:string,v:any){try{const o=JSON.parse(localStorage.getItem("mitra-vc12")||"{}");o[k]={t:Date.now(),v};const ks=Object.keys(o);if(ks.length>40)for(const x of ks.sort((a,b)=>o[a].t-o[b].t).slice(0,ks.length-40))delete o[x];localStorage.setItem("mitra-vc12",JSON.stringify(o))}catch{}}};
const toGujarati=(t:string)=>t.replace(/[\u0900-\u097F]/g,c=>GU_FIX[c]??String.fromCharCode(c.charCodeAt(0)+0x180));
/** Chemical formulas in chat maths are set upright (CO₂, H₂O), like a textbook; variables in normal maths stay italic. */
const CHEM_ARROW=/\\(?:x?rightarrow|longrightarrow|rightleftharpoons|leftrightarrow|to)\b|→|⟶/;
function chemUpright(c:string){if(!(/[A-Z][a-z]?_\{?\d/.test(c)||(c.trim().length>1&&/^\s*(?:[A-Z][a-z]?(?:_\{?\d+\}?)?)+(?:\^\{?\d*[+-]\}?)?\s*$/.test(c))||(CHEM_ARROW.test(c)&&/[A-Z]/.test(c))))return c;
 return c.replace(/\\xrightarrow\{([^{}\\]+)\}/g,"\\xrightarrow{\\text{$1}}").replace(/(?<![\\a-zA-Z{])((?:[A-Z][a-z]?(?:_\{\d+\}|_\d)?)+)(?![a-z])/g,(t:string)=>t.replace(/[A-Za-z]+/g,"\\mathrm{$&}"))}
/** v16.3: thousands separators inside maths ("2,300", "1,00,000") are set as {,} so KaTeX doesn't print "2, 300" (a comma in TeX maths is punctuation with a space after it). */
const numComma=(c:string)=>c.replace(/(\d),(?=\d{2,3}(?!\d))/g,"$1{,}");
const chemMath=(t:string)=>t.replace(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g,(m,a,b)=>a!==undefined?"$$"+numComma(chemUpright(a))+"$$":"$"+numComma(chemUpright(b))+"$");
/* v22: a LaTeX thousands separator (4{,}200) written outside maths showed literally */
const md=(t:string)=>normalizeMathMd(chemMath(fixBold(stripMarkers(t.replace(/(\d)\{,\}(?=\d)/g,"$1,")))));
function MitraLogo({size=32}:{size?:number}){
 return <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
  <rect x="2" y="2" width="36" height="36" rx="11" fill="url(#ml_bg)" stroke="rgba(255,170,51,0.34)" strokeWidth="1.2"/>
  <path d="M11.5 27.5V15.5C11.5 13.8 12.9 12.5 14.5 12.8L20 15.2L25.5 12.8C27.1 12.5 28.5 13.8 28.5 15.5V27.5" stroke="#F8FAFC" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"/>
  <path d="M20 15.2V28" stroke="rgba(255,255,255,0.45)" strokeWidth="1.7" strokeLinecap="round"/>
  <circle cx="20" cy="10.2" r="2.2" fill="#FFAA33"/>
  <defs>
   <linearGradient id="ml_bg" x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
    <stop stopColor="#16294E"/>
    <stop offset="1" stopColor="#091326"/>
   </linearGradient>
  </defs>
 </svg>;
}
export default function Home(){
 const[theme,setTheme]=useState<"dark"|"light">("dark");
 const[qpIdx,setQpIdx]=useState(0),[qpPick,setQpPick]=useState<number|null>(null),[qpRound,setQpRound]=useState(0),[qpScore,setQpScore]=useState<{q:string,ok:boolean}[]>([]),[qpDone,setQpDone]=useState(false);
 const homeIn=useRef<HTMLInputElement>(null);
 useEffect(()=>{try{const th=localStorage.getItem("mitra-theme");if(th==="light"||th==="dark"){setTheme(th);document.documentElement.setAttribute("data-theme",th)}}catch{}},[]);
 const toggleTheme=()=>{const nx=theme==="dark"?"light":"dark";setTheme(nx);try{localStorage.setItem("mitra-theme",nx);document.documentElement.setAttribute("data-theme",nx)}catch{}};
 const[profile,setProfile]=useState<Profile>({name:"",grade:"9",board:"GSEB",language:"Gujarati",uiLanguage:"English"}),[ready,setReady]=useState(false),[hasProf,setHasProf]=useState(false),[profiles,setProfiles]=useState<SavedProfile[]>([]),[sceneOn,setSceneOn]=useState(false),[settings,setSettings]=useState(false),[history,setHistory]=useState(false),[moreMenu,setMoreMenu]=useState(false),[messages,setMessages]=useState<ChatMessage[]>([]),[sessions,setSessions]=useState<SavedSession[]>([]),[phase,setPhase]=useState<Phase>("idle"),[mode,setMode]=useState<"live"|"classic">("live"),[input,setInput]=useState(""),[error,setError]=useState(""),[image,setImage]=useState<{data:string,mimeType:string,url:string}>(),[recording,setRecording]=useState(false),[partial,setPartial]=useState(""),[sPartial,setSPartial]=useState(""),[micOn,setMicOn]=useState(false),[level,setLevel]=useState(0),[shot,setShot]=useState<MediaStream>(),[spec,setSpec]=useState<any>(),[vis,setVis]=useState<"none"|"loading"|"ready">("none"),[toast,setToast]=useState(""),[mobile,setMobile]=useState(false),[panel,setPanel]=useState(false),[big,setBig]=useState(false),[paused,setPaused]=useState(false),[pos,setPos]=useState({x:-1,y:90}),[sel,setSel]=useState<{x0:number,y0:number,x1:number,y1:number}>();const wd=useRef(0),wdAck=useRef(false),sceneOk=useRef(false),deadTries=useRef(0),bootSeq=useRef(0),pendingSpec=useRef<any>(null),liveVisTurn=useRef(0),liveVisDone=useRef(0);const [dead,setDead]=useState(false),[fk,setFk]=useState(0);useEffect(()=>{if(!sceneOn||dead)return;sceneOk.current=false;bootSeq.current++},[sceneOn,fk,dead]);useEffect(()=>{if(!big)return;const f=(e:KeyboardEvent)=>{if(e.key==="Escape")setBig(false)};addEventListener("keydown",f);return()=>removeEventListener("keydown",f)},[big]);useEffect(()=>{try{localStorage.removeItem("mitra-vc")}catch{}/* v19: drop visuals cached before the accuracy fixes */const u=()=>unlockAudio();window.addEventListener("pointerdown",u,{capture:true});window.addEventListener("keydown",u,{capture:true});return()=>{window.removeEventListener("pointerdown",u,{capture:true});window.removeEventListener("keydown",u,{capture:true})}},[]);
 useEffect(()=>{visRef.current=vis},[vis]);
 const deferVis=useRef(-1);const discardRec=useRef(false);const [prep,setPrep]=useState<{t:string,ex:string,tile?:boolean}|null>(null);const prepRef=useRef(prep);prepRef.current=prep;const chatIn=useRef<HTMLInputElement>(null);const visualRef=useRef<any>(null),hiddenAt=useRef(0),cancelled=useRef(false),drawSeq=useRef(0),ansSeq=useRef(0),ansAbort=useRef<AbortController|null>(null),visRef=useRef("none"),lastFrame=useRef<string>(""),liveBusy=useRef(false),lastLiveAsk=useRef(""),adaptTopic=useRef(""),adaptUsed=useRef<AdaptMode[]>([]),adaptAttempts=useRef(0),topicText=useRef(""),lastAnswer=useRef(""),pageText=useRef(""),curModel=useRef(""),failed=useRef(new Set<string>()),retryRef=useRef<(()=>void)|undefined>(undefined),messagesRef=useRef<ChatMessage[]>([]),profileRef=useRef(profile),fx=useRef<any>({}),savedLang=useRef("");const frame=useRef<HTMLIFrameElement>(null),scan=useRef<HTMLInputElement>(null),vid=useRef<HTMLVideoElement>(null);
 const live=useRef<LiveTeacher|undefined>(undefined),rec=useRef<MediaRecorder|undefined>(undefined),chunks=useRef<Blob[]>([]),stream=useRef<MediaStream|undefined>(undefined),bottom=useRef<HTMLDivElement>(null),file=useRef<HTMLInputElement>(null);
 const [view,setView]=useState<View>("home");const uiRef=useRef(i18n("en"));
 /* v18 */
 const [flags,setFlags]=useState<Record<string,boolean>>({});const [online,setOnline]=useState(true);const [hw,setHw]=useState(false);const [extras,setExtras]=useState<Record<string,any>>({});
 const [tryFb,setTryFb]=useState<Record<string,{ok:boolean,msg:string}>>({});
 const [sylStart,setSylStart]=useState<{pick:Pick,ch?:number,n:number}|null>(null);const [examStart,setExamStart]=useState<{pick:Pick,ch:number}|null>(null);const [examRun,setExamRun]=useState(false);
 const [resultsTab,setResultsTab]=useState<"plan"|"prog"|"mistakes">("plan");
 const [saveSt,setSaveSt]=useState<{id:string,title:string,pack?:"text"|"pic"|"voice",msg?:ChatMessage,rows:{k:"text"|"scene"|"voice",st:"done"|"go"|"skip"|"fail",sz?:number,p?:number}[],saving?:boolean}|null>(null);
 const saveAbort=useRef<{id:string,cancelled:boolean}|null>(null);
 const [savedIds,setSavedIds]=useState<Set<string>>(new Set());const [libTick,setLibTick]=useState(0);const [chSave,setChSave]=useState<{key:string,done:number,total:number}|null>(null);const [solBusy,setSolBusy]=useState(false);
 const sidebarRef=useRef<HTMLElement>(null),historyModalRef=useRef<HTMLElement>(null),lastFocus=useRef<HTMLElement|null>(null);
 useEffect(()=>{setSayFix(flags.sayFix!==false);setFastVoice(flags.fastVoice!==false);setOneVoice(flags.oneVoice!==false)},[flags]);
 /* v22: open the voice connection before the first answer (on load and when the student starts typing), so the first sentence is not slowed by connection setup. */
 const warmAt=useRef(0);
 useEffect(()=>{if(flags.fastVoice===false)return;const warm=()=>{const n=Date.now();if(n-warmAt.current<60000)return;warmAt.current=n;const L=profileRef.current?.language;const l=L==="Gujarati"?"gu":L==="Hindi"?"hi":"en";fetch("/api/tts",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({warm:true,lang:l})}).catch(()=>{})};
  const t=setTimeout(warm,1500);const f=(e:FocusEvent)=>{const x=e.target as HTMLElement|null;if(x&&/^(INPUT|TEXTAREA)$/.test(x.tagName))warm()};document.addEventListener("focusin",f);return()=>{clearTimeout(t);document.removeEventListener("focusin",f)}},[flags]);
 useEffect(()=>{const c=flagsGet();if(c)setFlags(c);fetch("/api/features",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(f=>{if(f&&typeof f==="object"){setFlags(f);flagsPut(f)}}).catch(()=>{});
  /* v22: back online clears the "you are offline" note so the student can simply ask again */const on=()=>{setOnline(true);setPhase(ph=>{if(ph==="error"){setError("");return"idle"}return ph})},off=()=>setOnline(false);setOnline(navigator.onLine!==false);addEventListener("online",on);addEventListener("offline",off);return()=>{removeEventListener("online",on);removeEventListener("offline",off)}},[]);
 /* D: the service worker only runs while FEATURE_OFFLINE is on; switching it off removes it (saved lessons stay in IndexedDB but are hidden). */
 useEffect(()=>{if(!("serviceWorker" in navigator))return;if(flags.offline===true){navigator.serviceWorker.register("/sw.js?v="+encodeURIComponent(process.env.NEXT_PUBLIC_BUILD||"v18"),{scope:"/"}).catch(()=>{})}else if(flags.offline===false){navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister())).catch(()=>{})}},[flags.offline]);
 useEffect(()=>{if(flags.offline)listLessons().then(a=>setSavedIds(new Set(a.map(x=>x.id)))).catch(()=>{})},[flags.offline,libTick]);
 messagesRef.current=messages;profileRef.current=profile;
 /* The 3D scene (three.js from CDN), the avatar and the maths renderer are not needed for login or the home screen: load them when the panel first opens, or once the app has been idle for a moment. */
 useEffect(()=>{if(panel)setSceneOn(true)},[panel]);
 /* Coming back to the site = a fresh chat, like other AI apps. Android Chrome keeps the tab (and its old lesson, even a stuck "speaking" bar) alive in memory or in the back/forward cache, so a reopened tab never reloads by itself:
    - restored from the back/forward cache -> fresh chat;
    - tab hidden for more than 3 minutes -> fresh chat (the old one stays in History);
    - the site was updated since this tab loaded -> reload to the new version. */
 const freshRef=useRef<()=>void>(()=>{});freshRef.current=()=>{stopAll();if(messagesRef.current.length||visRef.current!=="none"||panel)newChat();setHistory(false);setView("home")};
 useEffect(()=>{const B=process.env.NEXT_PUBLIC_BUILD||"";const check=async()=>{try{const r=await fetch("/api/version",{cache:"no-store"});const d=await r.json();if(d.v&&B&&d.v!==B){location.reload();return true}}catch{}return false};
  const vis=()=>{if(document.visibilityState==="hidden"){hiddenAt.current=Date.now();return}const away=hiddenAt.current?Date.now()-hiddenAt.current:0;hiddenAt.current=0;if(away>180000){freshRef.current();check()}else if(away>20000&&!messagesRef.current.length)check()};
  const show=(e:PageTransitionEvent)=>{if(e.persisted){freshRef.current();check()}};
  document.addEventListener("visibilitychange",vis);addEventListener("pageshow",show);const iv=setInterval(()=>{if(document.visibilityState==="visible"&&!messagesRef.current.length)check()},30*60000);
  return()=>{document.removeEventListener("visibilitychange",vis);removeEventListener("pageshow",show);clearInterval(iv)}},[]);
 /* The speaking bar only shows while this session is really playing (or paused by the user). */
 useEffect(()=>{if(phase!=="speaking")return;const iv=setInterval(()=>{const p=player.current;const playing=(p&&!p.stopped)||!!live.current?.speaking;if(!playing){setPaused(false);setPhase("idle")}},1500);return()=>clearInterval(iv)},[phase]);
 useEffect(()=>{if(spec&&spec.type&&spec.type!=="loading"){const big=spec.type==="image"&&String(spec.url||"").length>450000;visualRef.current=big?null:spec}else if(spec?.type==="loading")visualRef.current=null},[spec]);
 useEffect(()=>{if(!ready||!hasProf||settings)return;const t=setTimeout(()=>{loadMd();setSceneOn(true)},400);return()=>clearTimeout(t)},[ready,hasProf,settings]);
 useEffect(()=>{try{const w=window as any;w.__hyd=true;document.documentElement.classList.remove("booting");try{window.history.scrollRestoration="manual"}catch{}const p=localStorage.getItem("mitra-profile");if(p){const pp=JSON.parse(p);const m={uiLanguage:"English",...pp};setProfile(m);savedLang.current=m.language}
  /* Typed/selected on the static setup screen before the JS arrived: keep it, and finish the "Start learning" press. */
  let early=false;if(!p&&w.__mb&&(w.__mb.name||w.__mb.submit)){const b=w.__mb,sel=b.sel||[];const np={name:String(b.name||""),grade:sel[0]||"9",board:sel[1]||"GSEB",language:sel[2]||"Gujarati",uiLanguage:sel[3]||"English"} as Profile;setProfile(np);if(b.submit&&np.name.trim()){localStorage.setItem("mitra-profile",JSON.stringify(np));savedLang.current=np.language;early=true}}
  setHasProf(!!p||early);setProfiles(profilesList());let ss=sessionsLoad();
  /* Every visit opens a fresh, empty chat (like other AI apps). The previous chat is kept in History: if its last messages never made it into mitra-sessions (tab closed within the save debounce), add them now. */
  try{const c=localStorage.getItem("mitra-current");const cc=c&&JSON.parse(c);const ms:ChatMessage[]=Array.isArray(cc?.messages)?cc.messages.filter((m:ChatMessage)=>m&&m.text&&String(m.text).trim()):[];if(ms.length){const id=ms[0].id;ss=sessionsMerge([{id,title:String(ms[0].text).replace(/\s+/g," ").slice(0,64),at:ms[0].at||Date.now(),messages:ms,visual:cc.visual}])}}catch{}
  try{localStorage.removeItem("mitra-current")}catch{}setSessions(ss)}catch{}setReady(true)},[]);
 /* Cross-tab session & profile sync (#29, F08) */
 useEffect(()=>{const onSt=(e:StorageEvent)=>{if(e.key==="mitra-sessions")setSessions(sessionsLoad());if(e.key==="mitra-profiles")setProfiles(profilesList())};addEventListener("storage",onSt);return()=>removeEventListener("storage",onSt)},[]);
 /* Reset Home quick-practice when class or language changes (#10, #12) */
 useEffect(()=>{setQpIdx(0);setQpPick(null);setQpScore([]);setQpDone(false)},[profile.grade,profile.uiLanguage,profile.language]);
 useEffect(()=>{const last=messages.at(-1);if(last?.role==="teacher"){const els=document.querySelectorAll(".lesson .message.teacher:not(.partial)");const el=els[els.length-1] as HTMLElement|undefined;if(el){el.scrollIntoView({behavior:"smooth",block:"start"});return}}bottom.current?.scrollIntoView({behavior:"smooth",block:"end"})},[messages.length]);
 useEffect(()=>{if(messages.at(-1)?.role==="teacher")return;bottom.current?.scrollIntoView({behavior:"smooth",block:"end"})},[phase]);
 useEffect(()=>{const b=bottom.current;if(b&&b.getBoundingClientRect().top<innerHeight+260)b.scrollIntoView({block:"end"})},[sPartial,partial]);
 useEffect(()=>{if(!ready||cancelled.current)return;try{if(messages.length)localStorage.setItem("mitra-current",JSON.stringify({messages:messages.slice(-60),topic:topicText.current,visual:visualRef.current||undefined}));else localStorage.removeItem("mitra-current")}catch{}},[messages,ready]);
 /* v22: refresh / closing the tab mid-answer keeps the chat in History atomically across tabs (#29) */
 useEffect(()=>{const h=()=>{const ms=messagesRef.current;if(cancelled.current||ms.length<2||!ms.some(m=>m.role==="teacher"&&m.text.trim()))return;try{const id=ms[0].id;const existing=sessionsLoad().find(x=>x.id===id);sessionsMerge([{id,title:ms[0].text.replace(/\s+/g," ").slice(0,64),at:ms[0].at,messages:ms.filter(m=>m.text.trim()),visual:visualRef.current||existing?.visual}])}catch{}};addEventListener("pagehide",h);return()=>removeEventListener("pagehide",h)},[]);
 /** v22: write this chat into History now without losing sessions written by other open tabs (#29). */
 function saveChatNow(ms:ChatMessage[]){if(ms.length<2||!ms.some(m=>m.role==="teacher"&&m.text.trim()))return;const m0=ms[0].text;const title=(/^(📄|🖥️) /u.test(m0)&&pageText.current?m0.split(" ")[0]+" "+pageText.current:m0).replace(/\s+/g," ").slice(0,64);
  const id=ms[0].id;const next=sessionsMerge([{id,title,at:ms[0].at,messages:ms.filter(m=>m.text.trim()),visual:visualRef.current||undefined}]);setSessions(next)}
 useEffect(()=>{if(messages.length<2)return;const t=setTimeout(()=>{if(cancelled.current)return;const m0=messages[0].text;const title=(/^(📄|🖥️) /u.test(m0)&&pageText.current?m0.split(" ")[0]+" "+pageText.current:m0).replace(/\s+/g," ").slice(0,64);const id=messages[0].id;const next=sessionsMerge([{id,title,at:messages[0].at,messages:messages.filter(m=>m.text.trim()),visual:visualRef.current||undefined}]);setSessions(next)},600);return()=>clearTimeout(t)},[messages,spec]);
 const append=useCallback((role:ChatMessage["role"],text:string)=>{if(!text.trim())return;const msg={id:uid(),role,text:text.trim(),at:Date.now()};messagesRef.current=[...messagesRef.current,msg];setMessages(m=>[...m,msg])},[]);
 const L=uiLang(profile.uiLanguage||profile.language);const ui=i18n(L);uiRef.current=ui;
 function save(){const np={uiLanguage:"English" as const,...profile};setProfiles(profileSaveSlot(np));setHasProf(true);resetVisual();toTop();if(savedLang.current&&savedLang.current!==np.language){live.current?.close();live.current=undefined}savedLang.current=np.language;setSettings(false)}
 /** Fresh screens start at the top (the setup page or the last chat could leave the page scrolled, hiding the hero on phones). */
 function toTop(){requestAnimationFrame(()=>{scrollTo(0,0);document.querySelector(".lesson")?.scrollTo(0,0)})}
 function openSettings(){stopAll();setMoreMenu(false);setSettings(true)}
 /** Empty, idle visual panel: no old 3D model, board or picture is kept or replayed into a fresh scene. */
 function resetVisual(){++drawSeq.current;pendingSpec.current=null;setDead(false);visualRef.current=null;curModel.current="";(window as any).__mitraVisual=null;(window as any).__mitraRoute="";setSpec(undefined);setVis("none");visRef.current="none";setPanel(false);setReading(undefined);try{frame.current?.contentWindow?.postMessage({type:"clear"},"*")}catch{}}
 function cleanupClassic(){if(rec.current?.state==="recording"){discardRec.current=true;rec.current.stop()}stream.current?.getTracks().forEach(t=>t.stop());stream.current=undefined;stopSpeech()}
 async function ensureLive(){if(live.current?.open)return;live.current?.close();const l=new LiveTeacher;live.current=l;
  l.onStatus=s=>setPhase(s as Phase);l.onGhost=()=>{setPartial("");(window as any).__mitraGhost=((window as any).__mitraGhost||0)+1};l.onMic=setMicOn;l.onLevel=x=>setLevel(Math.min(1,x*12));l.onError=e=>{console.warn("live",e);setError(uiRef.current.liveErr);setPhase("error")};
  l.onTranscript=(role,text,final)=>{if(role==="student"){lastAsk.current=text;liveStale.current=false}else if(liveStale.current)return;setView(v=>v==="home"||v==="tools"||v==="library"||v==="favs"?"chat":v);
   if(role==="student"){const t=profileRef.current.language==="Gujarati"?toGujarati(text):text;if(final){if(t.trim()){const turn=++liveVisTurn.current;fx.current.append("student",t);fx.current.liveVisual(t.trim(),"",turn);liveDeep.current=depthPlan(t.trim(),matchTopic(t.trim())).deep?{q:t.trim(),n:0}:null;mergeNext.current=false}setSPartial("")}else setSPartial(t);return}
   frame.current?.contentWindow?.postMessage({type:"say",text:speechText(text).slice(-220)},"*");
   if(!final&&mergeNext.current){fx.current.extendTeacher(text,false);return}
   if(final){if(mergeNext.current){mergeNext.current=false;fx.current.extendTeacher(text,true)}else fx.current.append("teacher",text);{const d=liveDeep.current;const all=[...messagesRef.current].reverse().find(m=>m.role==="teacher")?.text||text;if(d&&d.n<3&&all.split(/\s+/).length<350&&!bookOn.current){d.n++;if(live.current?.open&&!live.current.micOn){mergeNext.current=true;live.current.sendTextQueued(contText(d.q))}else pendingCont.current=d.q}}setPartial("");lastAnswer.current=text;if((visRef.current==="none"||liveVisDone.current<liveVisTurn.current)&&!liveBusy.current)fx.current.liveVisual("",text,liveVisTurn.current);fx.current.unstick(text)}
   else setPartial(text)};
  /* Use Gemini Live's direct sub-300ms PCM voice audio so live voice never lags behind text. */
  l.extVoice=false;
  if(l.extVoice){
   const langOf=(d:string)=>{const L=profileRef.current?.language;const hl=lastAsk.current?hintLangCode(lastAsk.current,L||""):"";if(hl)return hl;return L==="Gujarati"?"gu":L==="Hindi"?"hi":L==="English"?"en":/[\u0A80-\u0AFF]/.test(d)?"gu":/[\u0900-\u097F]/.test(d)?"hi":"en"};
   const begin=(d:string)=>{const lang=langOf(d);const seg=new SegStream(lang as any);const {p,done}=startPlayer(lang,true);const sp={p,seg,lang,finished:false,endT:0 as any,after:"",afterEnd:false};liveSpk.current=sp;l.speaking=true;
    done.then(()=>{if(liveSpk.current!==sp)return;liveSpk.current=null;if(sp.after&&!p.stopped){const x=sp.after,e=sp.afterEnd;sp.after="";begin(x).add(x);if(e)l.onSpeakEnd();return}l.speaking=false;if(!p.stopped)setPhase(l.micOn?"listening":"ready")});
    return {add:(t:string)=>{seg.push(t);if(!p.stopped)p.add(seg.take())}}};
   l.onSpeak=d=>{const sp=liveSpk.current;if(sp&&!sp.p.stopped){clearTimeout(sp.endT);if(sp.finished){sp.after+=d;return}sp.seg.push(d);sp.p.add(sp.seg.take());return}begin(d).add(d)};
   l.onSpeakEnd=()=>{const sp=liveSpk.current;if(!sp||sp.p.stopped)return;if(sp.finished){if(sp.after)sp.afterEnd=true;return}sp.p.add(sp.seg.end());sp.seg=new SegStream(sp.lang as any);clearTimeout(sp.endT);
    /* a queued "next part" (deep topics) keeps the same player open so it follows on with no gap */
    sp.endT=setTimeout(()=>{if(liveSpk.current===sp&&!sp.finished){sp.finished=true;sp.p.finish()}},mergeNext.current?15000:600)};
   l.onSpeakStop=()=>{const sp=liveSpk.current;liveSpk.current=null;if(sp){clearTimeout(sp.endT);sp.p.stop()}l.speaking=false};
  }
  await l.connect(profileRef.current)}
 /** Called once per NEW student voice message (never re-run for the same message). */
 async function liveVisual(student:string,teacher:string,turn=liveVisTurn.current){if((liveBusy.current&&!student)||(!!student.trim()&&student.trim()===lastLiveAsk.current&&(liveBusy.current||visRef.current==="ready")))return;lastLiveAsk.current=student.trim();/* a new student request supersedes a slow earlier visual (draw() cancels the older one) */liveBusy.current=true;try{
  const kind=heuristicAdapt(student);const follow=!student||(!!topicText.current&&isFollowUp(student,topicText.current));
  if(student&&!follow){topicText.current=student;adaptTopic.current=topicKey(student);adaptUsed.current=[];adaptAttempts.current=0;if(vagueAsk(student)){curModel.current="";visRef.current="none";setVis("none");return}}
  else if(!topicText.current&&teacher){topicText.current=teacher.slice(0,160);adaptTopic.current=topicKey(teacher.slice(0,160))}
  const img=lastFrame.current&&bookOn.current?{data:lastFrame.current,mimeType:"image/jpeg"}:undefined;
  if(kind!=="none"){adaptAttempts.current+=1;const r=nextMode(adaptUsed.current,kind,adaptAttempts.current,adaptTopic.current);if(r.mode!=="diagnostic"&&!adaptUsed.current.includes(r.mode))adaptUsed.current=[...adaptUsed.current,r.mode];
   (window as any).__mitraAdapt={mode:r.mode,kind,used:[...adaptUsed.current],attempts:adaptAttempts.current};if(r.mode!=="diagnostic"){liveVisDone.current=turn;await draw({q:student,teacher,img,mode:r.mode})}return}
  if(follow&&visRef.current==="ready"&&liveVisDone.current>=turn){return}
  liveVisDone.current=turn;
  await draw({q:student||teacher.slice(0,200),teacher,img})}finally{liveBusy.current=false}}
 /** Live book: the student said "draw it"/"explain this" about the page and Live answered "what is your question?". Tell it once what was meant. */
 const nudged=useRef("");
 function unstick(text:string){const ASK=/what('?s| is) your question|what (would|do) you (like|want)|which (part|question)|tell me (your|the) question|please ask|ask (me )?your question|તમારો પ્રશ્ન|શું પૂછવું|કયો પ્રશ્ન|શું જાણવું|आपका (प्रश्न|सवाल)|क्या पूछना|कौन सा (प्रश्न|सवाल)|क्या जानना/i;
  /* only while a book/screen is really being shown: otherwise "what would you like to learn?" is a normal reply, not a stuck Live book */if(!bookOn.current||!lastFrame.current)return;
  const st=[...messagesRef.current].reverse().find(m=>m.role==="student");if(!st||!ASK.test(text)||nudged.current===st.id||!live.current?.open)return;nudged.current=st.id;
  const about=(pageText.current||topicText.current||"").slice(0,300);
  live.current.sendText(`My request was: "${st.text}". I mean the page I am showing you right now${about?` (it is about: ${about})`:""}. Do not ask what my question is; explain it fully now while the drawing appears.`)}
 async function toggleMic(){
  setError("");stopSpeech();if(typeof navigator!=="undefined"&&navigator.onLine===false&&!micOn&&!recording){flash(t18(uiLang(profileRef.current.uiLanguage||profileRef.current.language)).needNet);return}
  if(mode==="live"){
   try{if(live.current?.micOn){live.current.stopMic();return}await ensureLive();live.current!.interrupt();await live.current!.startMic();return}
   catch(e){const raw=e instanceof Error?e.message:String(e);if(/NotAllowedError|Permission denied|NotAllowed|not allowed/i.test(raw)){setError(ui.micDenied);setPhase("error");return}flash(ui.liveOff);setMode("classic")}
  }
  if(recording){rec.current?.stop();return}
  try{const s=await navigator.mediaDevices.getUserMedia({audio:true});stream.current=s;const types=["audio/webm;codecs=opus","audio/mp4","audio/webm"],mt=types.find(x=>MediaRecorder.isTypeSupported(x))||"";const r=new MediaRecorder(s,mt?{mimeType:mt}:undefined);rec.current=r;chunks.current=[];r.ondataavailable=e=>{if(e.data.size)chunks.current.push(e.data)};r.onstop=async()=>{setRecording(false);s.getTracks().forEach(t=>t.stop());if(discardRec.current){discardRec.current=false;setPhase(ph=>ph==="listening"?"idle":ph);return}const blob=new Blob(chunks.current,{type:r.mimeType});await classicVoiceTurn(blob)};r.start();discardRec.current=false;setRecording(true);setPhase("listening");setTimeout(()=>{if(r.state==="recording")r.stop()},90000);
  }catch{setError(ui.micDenied);setPhase("error")}
 }
 async function classicVoiceTurn(blob:Blob){
  setPhase("transcribing");const {data,mimeType}=await blobToData(blob);try{const r=await fetch("/api/transcribe",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({audio:data,mimeType})});const d=await r.json();if(!r.ok)throw new Error(d.error);let text=d.text||"";if(profile.language==="Gujarati")text=toGujarati(text);await ask(text,false)}catch{setError(ui.busy);setPhase("error")}
 }
 async function ask(text:string,voice=false){
  text=(text||"").trim();if(!text)return;if(typeof navigator!=="undefined"&&navigator.onLine===false){setError(t18(uiLang(profileRef.current.uiLanguage||profileRef.current.language)).offlineAsk);setPhase("error");return}{const pr=prepRef.current;if(pr){if(pr.tile&&!messagesRef.current.length)text=pr.t+": "+text;setPrep(null)}}ansSeq.current++;ansAbort.current?.abort();stopSpeech();setPaused(false);/* v22: a new question cancels the Live "continue" turns of the previous topic (cleared BEFORE interrupt: its flush must not queue another) */liveDeep.current=null;pendingCont.current="";live.current?.interrupt();mergeNext.current=false;liveStale.current=!(mode==="live"&&voice);setInput("");setError("");(window as any).__mitraT={t0:performance.now()};
  let follow=!!topicText.current&&(isFollowUp(text,topicText.current)||vagueAsk(text));
  {const lv=(window as any).__mitraVisual?.live3d;const pk=!follow&&visRef.current==="ready"&&lv?mentionsPart(text,lv.labels):null;if(pk){follow=true;frame.current?.contentWindow?.postMessage({type:"focus",part:pk},"*")}}
  let kind=heuristicAdapt(text);if(!follow&&kind!=="draw"&&kind!=="confused")kind="none";
  const pageAsk=/page|image|photo|screen|pic|above|question \d|પ્રશ્ન|પાનું|ફોટો|पन्ना|पेज|चित्र|प्रश्न/i.test(text);
  const keepImg=image&&(follow||pageAsk)?image:undefined;
  if(image&&!keepImg){setImage(undefined);pageText.current=""}
  if(!follow){topicText.current=text;adaptTopic.current=topicKey(text);adaptUsed.current=[];adaptAttempts.current=0}
  let amode:AdaptMode|undefined,diagnostic=false;
  if(kind!=="none"){adaptAttempts.current+=1;const r=nextMode(adaptUsed.current,kind,adaptAttempts.current,adaptTopic.current);amode=r.mode;diagnostic=r.diagnostic;if(!diagnostic&&!adaptUsed.current.includes(r.mode))adaptUsed.current=[...adaptUsed.current,r.mode]}
  (window as any).__mitraAdapt={mode:amode||"",kind,used:[...adaptUsed.current],attempts:adaptAttempts.current,diagnostic,follow};
  const hint=amode?adaptHint(amode,uiLang(profile.language,text)):"";
  if(amode&&!diagnostic)draw({q:text,mode:amode,img:keepImg});else if(!follow){/* a vague first message ("hello") gets no guessed picture; the panel stays empty until a real topic is asked */if(!vagueAsk(text))draw({q:text,img:keepImg});else if(visRef.current==="ready"){curModel.current="";visRef.current="none";setVis("none");post({type:"clear"})}}else if(visRef.current!=="ready"&&visRef.current!=="loading")draw({q:topicText.current,teacher:lastAnswer.current,img:keepImg});
  if(mode==="live"&&voice){lastAsk.current=text;try{await ensureLive();const guided=text+(hint?"\n("+hint+")":"")+((h=>h?"\n("+h+")":"")(replyHintFor(text,profileRef.current?.language||"")));if(keepImg)live.current!.sendImage(keepImg.data,keepImg.mimeType,guided);else live.current!.sendText(guided);return}catch{setMode("classic")}}
  const outgoing=[...messagesRef.current,{id:uid(),role:"student" as const,text,at:Date.now()}];setMessages(outgoing);setView("chat");
  await answer(outgoing,hint,diagnostic?"diagnostic":amode,0,keepImg)}
 async function answer(outgoing:ChatMessage[],hint:string,amode:string|undefined,attempt=0,imgOverride?:{data:string,mimeType:string}):Promise<void>{
  const my=++ansSeq.current;const mine=()=>my===ansSeq.current;
  setPhase("thinking");setError("");retryRef.current=undefined;const T=(window as any).__mitraT||((window as any).__mitraT={t0:performance.now()});
  const lang=hintLangCode(outgoing.at(-1)?.text||"",profile.language)||langCode(profile.language,outgoing.at(-1)?.text||"");let r:Response|undefined;let net=false;
  const fa=performance.now();const ac=new AbortController();ansAbort.current=ac;const kill=setTimeout(()=>ac.abort(),118000);
  const useImg=imgOverride!==undefined?imgOverride:image;
  try{r=await fetch("/api/answer",{signal:ac.signal,method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({profile,grade:profileRef.current.grade,messages:outgoing.map(({role,text})=>({role,text})),image:useImg&&{data:useImg.data,mimeType:useImg.mimeType},topic:useImg?null:matchTopic(topicText.current||""),adaptHint:hint,adaptMode:amode,context:pageText.current||undefined,focus:flags.results?focusHint(profile)||undefined:undefined})})}catch(e){net=!(e instanceof DOMException&&e.name==="AbortError")}
  if(!mine())return;
  if(!r?.ok||!r.body){clearTimeout(kill);/* v22: the AI key has a per-minute limit; a busy answer is retried a few times (about 15 s in all) before showing an error */if(ac.signal.aborted||!mine())return;if(!net&&attempt<3&&performance.now()-fa<30000){await sleep([1500,5000,9000][attempt]);if(!mine()||ac.signal.aborted)return;return answer(outgoing,hint,amode,attempt+1,imgOverride)}setPhase("error");setError(net||(typeof navigator!=="undefined"&&navigator.onLine===false)?ui.offline:ui.busy);retryRef.current=()=>answer(outgoing,hint,amode,0,imgOverride);return}
  const id=uid(),at=Date.now();let full="";const seg=new SegStream(lang as any);const {p,done}=startPlayer(lang,true);
  const reader=r.body.getReader(),dec=new TextDecoder();let lastUi=0;
  const show=()=>setMessages(m=>{const msg={id,role:"teacher" as const,text:full,at};const i=m.findIndex(x=>x.id===id);return i<0?[...m,msg]:m.map(x=>x.id===id?msg:x)});
  clearTimeout(kill);
  try{for(;;){const {done:d,value}=await reader.read();if(d)break;if(!mine()){p.stop();try{reader.cancel()}catch{};return}const chunk=dec.decode(value,{stream:true});if(!full)T.firstText=Math.round(performance.now()-T.t0);full+=chunk;seg.push(chunk);if(!p.stopped)p.add(seg.take());const now=performance.now();if(now-lastUi>120){lastUi=now;show()}}}catch{}
  if(!mine()){p.stop();return}
  show();p.add(seg.end());p.finish();lastAnswer.current=full;if(deferVis.current===ansSeq.current&&full.trim()){deferVis.current=-1;topicText.current=full.replace(/[*#_$`]/g,"").slice(0,160);adaptTopic.current=topicKey(topicText.current);draw({q:topicText.current,teacher:full})}T.textDone=Math.round(performance.now()-T.t0);
  if(!full.trim()){p.stop();if(attempt<1)return answer(outgoing,hint,amode,attempt+1);setPhase("error");setError(ui.busy);retryRef.current=()=>answer(outgoing,hint,amode,0);return}
  await done}
 const lastAsk=useRef("");const liveStale=useRef(false);const liveSpk=useRef<{p:SegmentPlayer,seg:SegStream,lang:string,finished:boolean,endT:any,after:string,afterEnd:boolean}|null>(null);
 const player=useRef<SegmentPlayer|undefined>(undefined);const [pointKey,setPointKey]=useState(0);
 const [beatKey,setBeatKey]=useState(0);const getViseme=useCallback(():Vis=>player.current&&!player.current.stopped?player.current.viseme:visFromLevel(live.current?.outLevel||0,performance.now()),[]);const getLevel=useCallback(()=>player.current&&!player.current.stopped?player.current.level:(live.current?.outLevel||0),[]);
 function stopSpeech(){const p=player.current;if(p&&!p.stopped){p.stop()}setPaused(false);setPhase(ph=>ph==="speaking"||ph==="thinking"?"idle":ph)}
 function togglePause(){
  const p=player.current;
  if(p&&!p.stopped){const next=p.togglePause();setPaused(next);return}
  if(live.current?.speaking){if(live.current.paused){live.current.resumeAudio();setPaused(false)}else{live.current.pauseAudio();setPaused(true)}}
 }
 /** v22: one voice per answer language. The language is locked for the whole answer (from the profile, or from the first spoken
  * piece when the profile says "match my speech"), so English terms or formulas inside a Gujarati/Hindi answer no longer switch to the English voice. */
 const voiceLang=useRef<string|null>(null);
 function voiceLangFor(t:string){if(!voiceLang.current)voiceLang.current=/[\u0A80-\u0AFF]/.test(t)?"gu":/[\u0900-\u097F]/.test(t)?"hi":"en";return voiceLang.current}
 async function fetchAudio(t:string){const c=new AbortController(),to=setTimeout(()=>c.abort(),25000);try{const r=await fetch("/api/tts",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({text:t,profile:profileRef.current,lang:voiceLangFor(t)}),signal:c.signal});if(!r.ok)return null;const d=await r.json();if(!d.audio)return null;
  const url=d.mimeType?.startsWith("audio/pcm")?await pcmWav(d.audio):URL.createObjectURL(new Blob([Uint8Array.from(atob(d.audio),ch=>ch.charCodeAt(0))],{type:d.mimeType}));return {url,engine:d.engine||"tts",words:d.words}}catch{return null}finally{clearTimeout(to)}}
 function startPlayer(lang:string,streaming:boolean,fa?:(t:string)=>Promise<any>){const old=player.current;old?.stop();setPaused(false);let first=true;voiceLang.current=flags.voiceLock===false?null:(profileRef.current?.language==="Gujarati"||profileRef.current?.language==="Hindi"||profileRef.current?.language==="English"?lang:null);
  const p=new SegmentPlayer([],fa||fetchAudio,(s)=>{if(first){first=false;const T=(window as any).__mitraT;if(T&&!T.firstAudio)T.firstAudio=Math.round(performance.now()-T.t0);setPhase("speaking")}setBeatKey(k=>k+1);const w=frame.current?.contentWindow;if(s.part){w?.postMessage({type:"focus",part:s.part},"*");setPointKey(k=>k+1)}else w?.postMessage({type:"say",text:s.text},"*")},lang,streaming,setPaused);
  player.current=p;(window as any).__mitraSync=p.log;(window as any).__mitraPlayer=p;
  const done=p.run().then(()=>{if(p.stopped)return;if(p.log.some(x=>x.ev==="start")&&!p.log.some(x=>x.engine&&x.engine!=="reading"&&x.engine!=="browser"))flash(ui.voiceBusy);if(player.current===p){setPaused(false);setPhase(ph=>ph==="error"?ph:"idle")}});return {p,done}}
 async function pick(f?:File){if(!f)return;if(f.size>10*1024*1024){setError(ui.bigImg);return}const {data,mimeType}=await blobToData(f);const url=URL.createObjectURL(f);await applyRegion(data,mimeType,url,"📄 "+ui.scanned)}
 async function readImage(data:string,mimeType:string){setPanel(true);setVis("ready");visRef.current="ready";curModel.current="";setReading({status:"reading"});const url=`data:${mimeType};base64,${data}`;++drawSeq.current;post({type:"image",url,title:ui.page});try{const d=await api("/api/read",{image:{data,mimeType}},40000);pageText.current=String(d.text||"");setReading({status:"done",text:d.text,question:d.question});frame.current?.contentWindow?.postMessage({type:"regions",regions:d.regions},"*");setSpec({type:"image",url,title:ui.page,regions:d.regions});if(!topicText.current||topicText.current.startsWith("[")){topicText.current=(d.question||d.text||"").slice(0,200);adaptTopic.current=topicKey(topicText.current)}}catch{setReading({status:"failed"});flash(ui.readFail)}}
 async function applyRegion(data:string,mimeType:string,url:string,note:string){stopSpeech();setImage({data,mimeType,url});topicText.current="";lastAnswer.current="";pageText.current="";adaptUsed.current=[];adaptAttempts.current=0;append("student",note);setView("chat");const q=L==="gu"?"આ પાનું ધ્યાનથી વાંચીને મને પગલે પગલે સમજાવો.":L==="hi"?"यह पन्ना ध्यान से पढ़कर मुझे क्रम से समझाइए.":"Read this page carefully and explain it to me step by step.";readImage(data,mimeType);if(mode==="live"){try{await ensureLive();live.current!.sendImage(data,mimeType,q);return}catch{setMode("classic")}}
  const outgoing=[...messagesRef.current];if(!outgoing.length||outgoing.at(-1)!.role!=="student")outgoing.push({id:uid(),role:"student",text:note,at:Date.now()});outgoing[outgoing.length-1]={...outgoing[outgoing.length-1],text:q};(window as any).__mitraT={t0:performance.now()};await answer(outgoing,"",undefined)}
 /** Home cards/tiles only open an empty chat with a hint — nothing is sent, the teacher waits for the student's own question. */
 function prepare(t:string,ex:string,tile:boolean){if(messagesRef.current.length)newChat();stopSpeech();setPrep({t,ex,tile});setInput("");setView("chat");toTop();if(window.matchMedia?.("(hover:hover)").matches)setTimeout(()=>chatIn.current?.focus(),60)}
 /** v21: the 3D frame did not start (or died). Reload it once; if it still fails, show an in-page card that does not need the frame. */
 function frameDied(why:string){console.warn("[visual] scene frame failed:",why);sceneOk.current=false;if(deadTries.current<1){deadTries.current++;setDead(false);setFk(k=>k+1)}else setDead(true)}
 /** Send visual spec to /scene.html; buffer in pendingSpec so slow iframe boots never drop the first model. */
 function post(m:any){pendingSpec.current=m;setSpec(m);if(m?.type!=="scene-dead")setDead(false);frame.current?.contentWindow?.postMessage(m,"*");const id=++wd.current;wdAck.current=false;
  if(m?.type!=="model"&&m?.type!=="live3d")return;
  setTimeout(()=>{if(wd.current===id&&!wdAck.current)frame.current?.contentWindow?.postMessage(pendingSpec.current||m,"*")},2000);
  setTimeout(()=>{if(wd.current===id&&!wdAck.current)frame.current?.contentWindow?.postMessage(pendingSpec.current||m,"*")},5500);
  setTimeout(()=>{if(wd.current===id&&!wdAck.current)frame.current?.contentWindow?.postMessage(pendingSpec.current||m,"*")},11000);
  setTimeout(()=>{if(wd.current!==id)return;wd.current++;const k=curModel.current;if(!k)return;console.warn("[visual] 3D load timed out");curModel.current="";frameDied("timeout")},15000)}
 function flash(t:string){setToast(t);setTimeout(()=>setToast(x=>x===t?"":x),4000)}
 async function api(path:string,body:any,ms=26000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(path,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body),signal:c.signal});const d=await r.json();if(!r.ok)throw new Error(d.error);return d}finally{clearTimeout(t)}}
 /** Always prioritizes rich 3D models (curated .glb -> interactive 3D hero kits -> high-detail custom_3d); never falls back to flat 2D diagrams. */
 async function draw(o:{q:string,teacher?:string,img?:Img,mode?:AdaptMode,no3d?:boolean}):Promise<void>{
  const my=++drawSeq.current;const alive=()=>my===drawSeq.current;setPanel(true);
  const lang0=langCode(profile.language,o.q+(o.teacher||""));/* v22: "match my speech" + a Latin-script question: labels follow the language the teacher is speaking */const lang=lang0==="en"&&profile.language!=="English"&&voiceLang.current&&voiceLang.current!=="en"&&!/[\u0900-\u0AFF]/.test(o.q)?voiceLang.current:lang0;const topicT=topicText.current||o.q;
  const img=o.img;
  const ctx={profile,question:o.q,topic:topicT.slice(0,200),teacher:(o.teacher||(o.mode?lastAnswer.current:"")).slice(0,1500),pageText:pageText.current.slice(0,1500),image:img};
  const ok=()=>{visRef.current="ready";setVis("ready")};
  const loading=(t?:string)=>{visRef.current="loading";setVis("loading");setDead(false);curModel.current="";(window as any).__mitraVisual=null;(window as any).__mitraRoute="";post({type:"loading",text:t})};
  const card=(title:string,items:string[])=>{if(!alive())return;const cd={template:"card",title,topic:title.toLowerCase(),items,note:items.length?undefined:ui.noPicture,steps:items.map((x,i)=>({id:"s"+(i+1),label:x,caption:x,keywords:x.toLowerCase().split(/\s+/)}))};post({type:"tpl",data:cd});(window as any).__mitraVisual=cd;ok()};
  const board=async(m:string)=>{try{const g=await api("/api/draw",{...ctx,mode:m},28000);if(alive()&&g?.primitives){curModel.current="";post({type:"draw",data:g});ok();(window as any).__mitraVisual=g;return true}}catch{}return false};
  let d:any=null;
  const qMath=(o.q||"")+" "+(o.q===topicT?"":topicT);
  const isPureMathEq=flags.mathBoard!==false&&!img&&isMath(qMath)&&!/\b(solid shapes?|faces|edges|vertices)\b/i.test(qMath);
  if(o.mode&&o.mode!=="diagnostic"){
   if(o.mode==="interactive"&&adaptTopic.current==="pythagoras"){curModel.current="";post({type:"interactive",data:{title:topicT,topic:"pythagoras",steps:[]}});ok();return}
  }
  if(isPureMathEq){
   /* Equation solving / worked maths calculation on the step board. */
   (window as any).__mitraRoute="math";
   if(curModel.current==="math"&&visRef.current==="ready"&&o.teacher)return;loading(ui.drawing);
   const mtpl=async()=>{try{d=await api("/api/visual",{...ctx,math:true},16000)}catch{d=null}if(!alive())return false;
    if(d?.template==="math"&&tplOk(d)){curModel.current="math";post({type:"tpl",data:d});ok();(window as any).__mitraVisual=d;return true}return false};
   if(mathGeo(qMath)){if(await board("numeric")){curModel.current="math";return}if(!alive())return;if(await mtpl())return}
   else{if(await mtpl())return;if(!alive())return;if(await board("numeric")){curModel.current="math";return}}
   if(!alive())return;d=null;
  }else{
   const q3=(o.q||"")+" "+(o.q===topicT?"":topicT);const want3d=!img&&!o.no3d&&!failed.current.has("live3d")&&!NOT_VISUAL_TXT.test(q3.trim());
   const live3d=async()=>{const k3="s3v9|"+lang+"|"+profile.grade+"|"+o.q.trim().toLowerCase()+"|"+topicT.trim().toLowerCase().slice(0,80);let r=vcache.get(k3);const T=(window as any).__mitraT;
    if(!r){loading();try{r=await api("/api/scene3d",{profile,question:o.q,topic:topicT.slice(0,200),teacher:(o.teacher||"").slice(0,600)},28000)}catch{r=null}if(!alive())return true;if(r&&!r.error)vcache.set(k3,{use3d:!!r.use3d,spec:r.spec})}
    (window as any).__mitraLive3d={...(r||{}),ms:r?.ms};if(r?.use3d&&r.spec){curModel.current="live3d";post({type:"live3d",data:r.spec,lang});ok();(window as any).__mitraVisual={live3d:r.spec};if(T&&!T.visual)T.visual=Math.round(performance.now()-T.t0);return true}return false};
   if(want3d&&LIVE3D_FIRST.test(q3)){if(curModel.current==="live3d"&&visRef.current==="ready"&&o.teacher)return;if(await live3d())return;if(!alive())return}
   const key=!img?(matchTopic(o.q)||(o.teacher&&!o.q?matchTopic(o.teacher.slice(0,300)):null)):null;
   if(key&&!failed.current.has(key)){if(curModel.current===key&&visRef.current==="ready")return;curModel.current=key;post({type:"model",key,lang});ok();(window as any).__mitraVisual={model:key};return}
   if(want3d&&!LIVE3D_FIRST.test(q3)){if(await live3d())return;if(!alive())return}
   loading(img?ui.readingPage:undefined);
   const vk="v|"+lang+"|"+profile.grade+"|"+o.q.trim().toLowerCase()+"|"+topicT.trim().toLowerCase().slice(0,80);const cached=!img&&!o.teacher?vcache.get(vk):null;
   if(cached&&!cached.svg)d=cached;
   if(!d){try{d=await api("/api/visual",{...ctx,image:img},20000)}catch{d=null}if(!alive())return}
   if(d&&!cached&&!img&&!o.teacher&&d.template&&d.template!=="diagram")vcache.set(vk,d);
   if(d&&d.template!=="diagram"){(window as any).__mitraVisual=d;const mk=!img?matchTopic(String(d.topic||"")+" "+(d.title||"")):null;
    if(mk&&!failed.current.has(mk)){curModel.current=mk;post({type:"model",key:mk,lang});ok();return}
    if(d.template&&tplOk(d)){curModel.current="";post({type:"tpl",data:d});ok();return}}
  }
  if(!alive())return;
  card(d?.title||topicT||ui.page,[])}
 /** A short message with no recognisable subject ("vadhu kaho", "and then?") — the visual must come from the answer, not be guessed from these words. */
/* v17: "vague" = no subject words left ("tell me more", "and then?", "why?", "hello"). A short question that names a subject ("Explain the solar system", "What is a noun?") is NOT vague and gets its own picture. */
function vagueAsk(t:string){const w=(t||"").trim().split(/\s+/).filter(Boolean);if(w.length>8)return false;if(matchTopic(t)||LIVE3D_FIRST.test(t))return false;const k=topicKey(t,"");return !["pythagoras","lever","refraction","onion-cell","photosynthesis","water-cycle","heart"].includes(k)&&subjectWords(t).length===0}
/** Chats saved before v17 show a scanned page as "[📄]": show it in words. */
function noteText(t:string,ui:any){return t==="[📄]"?"📄 "+ui.scanned:t==="[🖥️]"?"🖥️ "+ui.screenArea:t}
function tplOk(d:any){const n=(x:any)=>Array.isArray(x)&&x.length>0;return d.template==="history"?n(d.places)||n(d.timeline):d.template==="math"?n(d.lines):d.template==="chemistry"?!!d.equation||n(d.species):d.template==="civics"?n(d.flow):d.template==="language"?!!d.passage:false}
 /** Live continuation of a too-short lesson: grows the last teacher message instead of adding a second one. */
 const contBase=useRef<{id:string,text:string}|null>(null);
 function extendTeacher(text:string,final:boolean){const ms=messagesRef.current;const i=ms.map(m=>m.role).lastIndexOf("teacher");if(i<0){append("teacher",text);return}/* v22: the student asked something since: never grow an older answer */if(i!==ms.length-1)return;if(!contBase.current||contBase.current.id!==ms[i].id)contBase.current={id:ms[i].id,text:ms[i].text};const next=ms.map((m,j)=>j===i?{...m,text:contBase.current!.text+"\n\n"+text.trim()}:m);messagesRef.current=next;setMessages(next);lastAnswer.current=next[i].text;if(final)contBase.current=null}
 fx.current={...fx.current,liveVisual,append,unstick,extendTeacher};
 const [reading,setReading]=useState<{status:string,text?:string,question?:string}|undefined>();
 const [book,setBook]=useState<{kind:string,stream:MediaStream,frames:number}|undefined>();const [drawer,setDrawer]=useState(false);const bookVid=useRef<HTMLVideoElement>(null),bookTimer=useRef<any>(undefined),bookOn=useRef(false);useEffect(()=>{bookOn.current=!!book},[book]);
 useEffect(()=>{const el=sidebarRef.current;if(!el)return;el.toggleAttribute("inert",!drawer);if(drawer){(el.querySelector(".drawer-close") as HTMLElement|null)?.focus()}else if(el.contains(document.activeElement)){(document.querySelector(".burger") as HTMLElement|null)?.focus()}},[drawer,hasProf,settings,ready]);
 useEffect(()=>{if(!history){lastFocus.current?.focus();lastFocus.current=null;return}lastFocus.current=document.activeElement as HTMLElement;const modal=historyModalRef.current;if(!modal)return;const fEls=()=>Array.from(modal.querySelectorAll<HTMLElement>("button,[href],input,select,textarea,[tabindex]:not([tabindex='-1'])")).filter(x=>!x.hasAttribute("disabled"));fEls()[0]?.focus();const trap=(e:KeyboardEvent)=>{if(e.key!=="Tab")return;const list=fEls();if(!list.length)return;const first=list[0],last=list[list.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}};modal.addEventListener("keydown",trap);return()=>modal.removeEventListener("keydown",trap)},[history]);
 async function startBook(kind:"camera"|"screen"){setError("");stopSpeech();let st:MediaStream;try{st=kind==="camera"?await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:720}},audio:false}):await navigator.mediaDevices.getDisplayMedia({video:true,audio:false})}catch{setError(kind==="camera"?ui.camDenied:ui.busy);return}
  setBook({kind,stream:st,frames:0});setView("chat");st.getVideoTracks()[0].onended=()=>stopBook();topicText.current="";lastAnswer.current="";pageText.current="";
  try{setMode("live");await ensureLive();const l=live.current!;l.continuous=true;await l.startMic()}catch(e){console.warn("live book",e);const raw=e instanceof Error?e.message:String(e);stopBook();setPhase("idle");setError(/NotAllowedError|Permission denied|NotAllowed|not allowed/i.test(raw)?ui.micDenied:ui.liveBookOff);return}
  const c=document.createElement("canvas");let sent=0;const intro=(kind==="camera"?"I am now showing you my book live through my camera.":"I am now sharing my screen live.")+" Watch the video frames. First tell me in one or two sentences what you can see on the page (its title or topic), then wait for me. When I then say something short like 'draw it', 'explain this', 'what is this', 'aa samjhavo' or 'ye samjhao', I mean this page: explain it fully right away. Never ask me what my question is. Speak in "+(profile.language==="Match my speech"?"the language I speak (Gujarati, Hindi or English only)":profile.language)+" only.";clearInterval(bookTimer.current);bookTimer.current=setInterval(()=>{const v=bookVid.current;if(!v||!v.videoWidth||!live.current?.open)return;const sc=Math.min(1,640/Math.max(v.videoWidth,v.videoHeight));c.width=Math.round(v.videoWidth*sc);c.height=Math.round(v.videoHeight*sc);c.getContext("2d")!.drawImage(v,0,0,c.width,c.height);const fr=c.toDataURL("image/jpeg",.7).split(",")[1];lastFrame.current=fr;live.current.sendFrame(fr);if(++sent===3){live.current.sendText(intro);curModel.current="";liveBusy.current=true;draw({q:"",img:{data:fr,mimeType:"image/jpeg"},teacher:"(reading the page shown on camera)"}).finally(()=>liveBusy.current=false)}setBook(b=>b&&{...b,frames:b.frames+1})},1000)}
 function stopBook(){clearInterval(bookTimer.current);setBook(b=>{b?.stream.getTracks().forEach(t=>t.stop());return undefined});if(live.current){live.current.continuous=false;live.current.stopMic();live.current.stopAudio()}stopSpeech()}
 /* when the teacher finishes speaking, a model zoomed on the last-named part returns to the whole view (so "all organs" ends showing all organs) */useEffect(()=>{document.documentElement.lang=L==="gu"?"gu":L==="hi"?"hi":"en"},[L]);const liveDeep=useRef<{q:string,n:number}|null>(null),mergeNext=useRef(false),pendingCont=useRef("");
 const contText=(q:string)=>`Continue the SAME lesson for my question "${q}" without greeting and without repeating what you already said: explain the NEXT main parts that you have not covered yet, each fully with its function and an example (at least 150 words), in order; give the short summary only when every main part is covered. Speak in the same language AND script as before${/[\u0900-\u097F]/.test(q)?" (Hindi in Devanagari script, never in English letters)":/[\u0A80-\u0AFF]/.test(q)?" (Gujarati script, never in English letters)":""}.`;
 const prevPhase=useRef<string>("");useEffect(()=>{const was=prevPhase.current;prevPhase.current=phase;if(was==="speaking"&&phase!=="speaking"&&pendingCont.current&&live.current?.open&&!live.current.micOn){const q=pendingCont.current;pendingCont.current="";mergeNext.current=true;live.current.sendText(contText(q));return}if(was==="speaking"&&phase!=="speaking"&&pendingCont.current&&live.current?.micOn){/* the student is talking again: drop the continuation */pendingCont.current=""}if(was==="speaking"&&phase!=="speaking"){const t=setTimeout(()=>frame.current?.contentWindow?.postMessage({type:"reset"},"*"),1200);return ()=>clearTimeout(t)}},[phase]);
 useEffect(()=>{if(book&&bookVid.current&&bookVid.current.srcObject!==book.stream){bookVid.current.srcObject=book.stream;bookVid.current.play().catch(()=>{})}},[book]);
 function stopAll(){++ansSeq.current;ansAbort.current?.abort();ansAbort.current=null;liveDeep.current=null;pendingCont.current="";mergeNext.current=false;if(book)stopBook();live.current?.stopAll();cleanupClassic();setPaused(false);setRecording(false);setMicOn(false);setPhase(live.current?.open?"ready":"idle")}
 async function shareScreen(){setError("");if(mobile||!navigator.mediaDevices?.getDisplayMedia){scan.current?.click();return}try{const st=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false});st.getVideoTracks()[0].onended=()=>setShot(undefined);setShot(st);setSel(undefined)}catch{}}
 function cropSelection(){const v=vid.current;if(!v||!sel)return;const r=v.getBoundingClientRect(),sx=v.videoWidth/r.width,sy=v.videoHeight/r.height;const x=Math.min(sel.x0,sel.x1),y=Math.min(sel.y0,sel.y1),w=Math.abs(sel.x1-sel.x0),h=Math.abs(sel.y1-sel.y0);if(w<12||h<12)return;const c=document.createElement("canvas"),scale=Math.min(1,1600/(w*sx));c.width=w*sx*scale;c.height=h*sy*scale;c.getContext("2d")!.drawImage(v,x*sx,y*sy,w*sx,h*sy,0,0,c.width,c.height);const url=c.toDataURL("image/jpeg",.88);shot?.getTracks().forEach(t=>t.stop());setShot(undefined);setSel(undefined);applyRegion(url.split(",")[1],"image/jpeg",url,"🖥️ "+ui.screenArea)}
 function newChat(){const ms=messagesRef.current;if(ms.length>=2&&ms.at(-1)!.role==="teacher"&&!cancelled.current)saveChatNow(ms);if(ms.length&&ms.at(-1)!.role==="student"){/* the answer to this question is being cancelled: don't leave it dangling in History */const id=ms[0].id,keep=ms.slice(0,-1).filter(m=>m.text.trim());cancelled.current=true;setSessions(keep.some(m=>m.role==="teacher")?sessionsMerge([{id,title:keep[0].text.replace(/\s+/g," ").slice(0,64),at:keep[0].at,messages:keep}]):sessionsDelete(id))}
 if(book)stopBook();cleanupClassic();++ansSeq.current;ansAbort.current?.abort();ansAbort.current=null;player.current?.stop();setView("home");setDrawer(false);curModel.current="";topicText.current="";lastAnswer.current="";pageText.current="";adaptTopic.current="";adaptUsed.current=[];adaptAttempts.current=0;retryRef.current=undefined;resetVisual();live.current?.close();live.current=undefined;setMessages([]);messagesRef.current=[];setExtras({});setPrep(null);setPartial("");setSPartial("");setImage(undefined);setPhase("idle");setError("");setHistory(false);try{localStorage.removeItem("mitra-current")}catch{}toTop();setTimeout(()=>{cancelled.current=false},0)}
 function openSession(s:SavedSession){newChat();setMessages(s.messages);if(s.visual&&s.visual.type){const v=s.visual;setTimeout(()=>{visualRef.current=v;curModel.current=v.type==="model"?String(v.key||""):"";visRef.current="ready";setVis("ready");setPanel(true);setSpec(v);frame.current?.contentWindow?.postMessage(v,"*");if(v.regions)setTimeout(()=>frame.current?.contentWindow?.postMessage({type:"regions",regions:v.regions},"*"),50)},0)}topicText.current=(()=>{const st=s.messages.filter(m=>m.role==="student").map(m=>m.text);for(let i=st.length-1;i>=0;i--){if(i===0||!isFollowUp(st[i],st[i-1]||""))return st[i]}return ""})();adaptTopic.current=topicKey(topicText.current);lastAnswer.current=[...s.messages].reverse().find(m=>m.role==="teacher")?.text||"";setView("chat");setHistory(false);setDrawer(false)}
 /* ================= v18 features ================= */
 const d18=t18(L);
 function speak(text:string,lang:string,fa?:(t:string)=>Promise<any>){const {p,done}=startPlayer(lang,true,fa);p.add(segments(text,420,lang as any));p.finish();return done}
 function fresh(){if(messagesRef.current.length||visRef.current!=="none")newChat();messagesRef.current=[]}
 function pushTeacher(text:string,extra?:any){const id=uid();const msg={id,role:"teacher" as const,text,at:Date.now()};messagesRef.current=[...messagesRef.current,msg];setMessages(m=>[...m,msg]);if(extra)setExtras(x=>({...x,[id]:extra}));lastAnswer.current=text;return id}
 /* ---- A: homework ---- */
 function solText(sol:any,shown:number,mode:string,variant?:string,revealAll=false){const h=d18.hw;const total=sol.steps.length;let t=variant==="similar"&&sol.question?`> ${sol.question.replace(/\n/g,"\n> ")}\n\n`:"";if(sol.title)t+=`### ${sol.title}\n\n`;
  if(sol.student)t+=(sol.student.correct?`**${h.correct}** `:`**${h.wrong}.** `)+(sol.student.where||"")+"\n\n";
  sol.steps.slice(0,shown).forEach((st:any,i:number)=>{t+=`[[part:${st.id}]] **${mode==="hints"&&!revealAll?h.hintN(i+1,total)+":":(i+1)+"."}** ${st.text}${st.tex&&!/\$/.test(st.text)?`\n\n$$${st.tex}$$`:""}\n\n`});
  const showAns=(mode!=="hints"||revealAll)&&shown>=total;
  if(showAns&&sol.answer)t+=`**${h.answer}:** ${sol.answer}\n\n`;if(showAns&&sol.verified===false)t+=`> ⚠️ ${h.verify}\n`;return t.trim()}
 const sayOf=(sol:any,from:number,to:number,withAns:boolean)=>sol.steps.slice(from,to).map((st:any)=>`[[part:${st.id}]] ${st.say||st.text}`).join("\n")+(withAns&&sol.answer?`\n${d18.hw.answer}: ${sol.answer}`:"");
 function solBoard(sol:any,shown:number){const lines=sol.steps.slice(0,shown).filter((x:any)=>x.tex);
  if((sol.subject==="maths"||sol.subject==="physics"||sol.subject==="chemistry")&&lines.length){++drawSeq.current;setPanel(true);curModel.current="math";const data={template:"math",title:sol.title||"",topic:sol.title||"",lines:lines.map((x:any)=>({step:x.id,latex:x.tex,note:""})),steps:sol.steps.slice(0,shown).map((x:any)=>{const c=String(x.say||x.text).replace(/\$/g,"");return {id:x.id,label:c.slice(0,60),caption:c,keywords:[]}})};post({type:"tpl",data});(window as any).__mitraVisual=data;visRef.current="ready";setVis("ready");return}
  if(shown<=1||visRef.current!=="ready")draw({q:sol.question||sol.title,teacher:sol.steps.map((x:any)=>x.text).join(" ").slice(0,800)})}
 async function solveHw(req:SolveReq,variant?:"similar"|"another",prev?:any,again=false){if(!navigator.onLine){flash(d18.needNet);return}setHw(false);stopSpeech();
  const lang=langCode(profile.language,req.question);
  if(!variant&&!again){fresh();topicText.current=req.question.slice(0,200);adaptTopic.current=topicKey(topicText.current);append("student",`${d18.hw.note}\n\n${req.question}${req.mode==="check"&&req.answer?`\n\n${d18.hw.yourAns}: ${req.answer}`:""}`)}
  else if(variant&&!again)append("student",variant==="similar"?d18.hw.similar:d18.hw.another);
  setView("chat");setPhase("thinking");setError("");retryRef.current=undefined;setSolBusy(true);if(!variant){setPanel(true);visRef.current="loading";setVis("loading");post({type:"loading"})}
  try{const sol=await v18call("/api/solve",{body:{stage:"solve",question:req.question,subject:req.subject,mode:variant?"full":req.mode,answer:variant?undefined:req.answer,variant,prevMethod:prev?.method,lang,profile},ms:95000});
   if(!sol?.steps?.length)throw new V18Error("busy");const mode=variant?"full":req.mode;const total=sol.steps.length;const shown=mode==="hints"?1:total;const revealAll=mode!=="hints";
   pushTeacher(solText(sol,shown,mode,variant,revealAll),{kind:"solve",sol,mode,shown,revealAll,variant,req:{...req,question:variant==="similar"&&sol.question?sol.question:req.question},lang});
   setPhase("idle");solBoard(sol,shown);if(req.speak)speak(sayOf(sol,0,shown,revealAll&&shown>=total),lang)}
  catch(e){setPhase("error");setError(errText(e,d18));retryRef.current=e instanceof V18Error&&(e.code==="cap"||e.code==="off")?undefined:()=>solveHw(req,variant,prev,true);if(visRef.current==="loading")resetVisual()}finally{setSolBusy(false)}}
 function hintMore(id:string,all:boolean){const x=extras[id];if(!x)return;const total=x.sol.steps.length;const shown=all?total:Math.min(total,x.shown+1);const revealAll=all||x.revealAll||x.mode!=="hints";const text=solText(x.sol,shown,x.mode,x.variant,revealAll);
  setExtras(e=>({...e,[id]:{...x,shown,revealAll}}));setMessages(m=>m.map(y=>y.id===id?{...y,text}:y));lastAnswer.current=text;solBoard(x.sol,shown);if(x.req.speak)speak(sayOf(x.sol,x.shown,shown,revealAll&&shown>=total),x.lang)}
 /** F03: Check student's answer inline while still in Hints mode without spoiling final solution (#13). */
 async function checkHintTry(id:string,attempt:string){const x=extras[id];if(!x||!navigator.onLine)return;setSolBusy(true);
  try{const res=await v18call("/api/solve",{body:{stage:"solve",question:x.req.question,subject:x.req.subject,mode:"check",answer:attempt,lang:x.lang,profile},ms:60000});
   const ok=!!res?.student?.correct;
   setTryFb(prev=>({...prev,[id]:{ok,msg:res?.student?.where||(ok?d18.hw.correct:d18.hw.wrong)}}));
   if(!ok){mistakeAdd(profile,{id:`hw:${x.req.question.slice(0,28)}`,subject:x.req.subject||"maths",q:x.req.question,yourAns:attempt,correctAns:x.sol?.answer||"",why:res?.student?.where||"",kind:"wrong"})}}
  catch(e){setTryFb(prev=>({...prev,[id]:{ok:false,msg:errText(e,d18)}}))}finally{setSolBusy(false)}}
 /* ---- B: syllabus lessons ---- */
 const lessonUrl=(p:Pick,ch:number,sec:string)=>`/api/lesson?board=${p.board}&cls=${p.cls}&medium=${p.medium}&subject=${p.subject}&ch=${ch}&sec=${encodeURIComponent(sec)}`;
 async function openLesson(pk:Pick,book:Book,ch:number,sec:string,again=false){if(!navigator.onLine){flash(d18.needNet);return}const C=book.chapters.find(c=>c.n===ch),S=C?.sections.find(x=>x.n===sec);if(!C||!S)return;const tt=(x:{title:Record<string,string>})=>x.title[pk.medium]||x.title.en;
  stopSpeech();if(!again){fresh();markLesson(profile,bookKey(pk.board,pk.cls,pk.medium,pk.subject),ch,sec,"now");dispatchEvent(new Event("mitra-progress"));append("student",`📘 ${d18.syl.chapterN(ch)} · ${tt(C)}\n\n${sec} ${tt(S)}`);topicText.current=S.title.en;adaptTopic.current=topicKey(S.title.en)}
  setView("chat");setPhase("thinking");setError("");retryRef.current=undefined;
  try{const r=await v18call(lessonUrl(pk,ch,sec),{ms:95000});if(!r?.md)throw new V18Error("busy");pushTeacher(r.md,{kind:"lesson",quiz:Array.isArray(r.quiz)?r.quiz:[],glossary:Array.isArray(r.glossary)?r.glossary:[],pick:pk,book,ch,sec});setPhase("idle");
   draw({q:r.visual||S.title.en,teacher:String(r.md).slice(0,800)});speak(r.md,pk.medium)}
  catch(e){setPhase("error");setError(e instanceof V18Error&&e.code==="cap"?d18.syl.capLesson:errText(e,d18));retryRef.current=e instanceof V18Error&&(e.code==="cap"||e.code==="off")?undefined:()=>openLesson(pk,book,ch,sec,true)}}
 function nextLessonOf(x:any){const b:Book=x.book;const ci=b.chapters.findIndex(c=>c.n===x.ch);const C=b.chapters[ci];const si=C.sections.findIndex(s=>s.n===x.sec);if(si+1<C.sections.length)return {ch:C.n,sec:C.sections[si+1].n};const N=b.chapters[ci+1];return N?{ch:N.n,sec:N.sections[0].n}:null}
 function quizDone(id:string,got:number,of:number){const x=extras[id];if(!x)return;const q=`${got}/${of}`;markLesson(profile,bookKey(x.pick.board,x.pick.cls,x.pick.medium,x.pick.subject),x.ch,x.sec,"done",q);practiceAdd(profile,{subject:x.pick.subject,ch:x.ch,sec:x.sec,got,max:of,at:Date.now(),src:"quiz"});dispatchEvent(new Event("mitra-progress"));setExtras(e=>({...e,[id]:{...x,done:q}}))}
 function scheduleLessonReview(id:string,days:number){const x=extras[id];if(!x)return;const C=x.book?.chapters?.find((c:any)=>c.n===x.ch);const S=C?.sections?.find((s:any)=>s.n===x.sec);const title=S?`${x.sec} ${S.title?.[x.pick.medium]||S.title?.en}`:`${x.sec}`;const bk=bookKey(x.pick.board,x.pick.cls,x.pick.medium,x.pick.subject);reviewSchedule(profile,{id:`${bk}|${x.ch}|${x.sec}`,book:bk,ch:x.ch,sec:x.sec,title,days,quiz:x.quiz})}
 function handleAskSubject(pk:Pick){fresh();const q=L==="gu"?`ધોરણ ${pk.cls} (${pk.board}) માં ${pk.subject} વિશે મુખ્ય મુદ્દા સમજાવો.`:L==="hi"?`कक्षा ${pk.cls} (${pk.board}) में ${pk.subject} के मुख्य विषय समझाइए.`:`Introduce key topics of ${pk.subject} for Class ${pk.cls} (${pk.board}).`;setTimeout(()=>ask(q,false),0)}
 function handlePracticeMistake(m:MistakeItem){fresh();const q=L==="gu"?`મારી આ ભૂલ સમજાવીને તેના જેવો એક સરળ પ્રશ્ન આપો:\n${m.q}${m.correctAns?`\n(સાચો જવાબ: ${m.correctAns})`:""}`:L==="hi"?`मेरी इस गलती को समझाकर एक आसान समान सवाल दें:\n${m.q}${m.correctAns?`\n(सही उत्तर: ${m.correctAns})`:""}`:`Explain what I missed here and give one similar practice question:\n${m.q}${m.correctAns?`\n(Correct answer: ${m.correctAns})`:""}`;setTimeout(()=>ask(q,false),0)}
 /* ---- C: exam ---- */
 function examFeedback(q:ExamQ,m:ExamMark,lang:string){if(q.figure){draw({q:q.figure,no3d:true})}const t=[m.summary,m.tip].filter(Boolean).join(". ");if(t)speak(t,lang)}
 function examAsk(q:ExamQ,_m:ExamMark|undefined,ans:string){fresh();const t=`${d18.hw.another}: ${q.q}${ans?`\n\n${d18.hw.yourAns}: ${ans}`:""}`;setTimeout(()=>ask(t,false),0)}
 const pickFor=(subject:string):Pick=>{const m=defaultMedium(profile.language);return {board:["GSEB","CBSE"].includes(profile.board)?profile.board:"GSEB",cls:String(profile.grade),medium:m==="hi"?"gu":m,subject}};
 const resNow=flags.results?resultsGet(profile):null;const focusList=resNow?focusSubjects(resNow).map(m=>subjectKey(m.subject)):[];
 const focusCh:Record<string,number[]>={};for(const k of focusList){const b=bookFor("GSEB",String(profile.grade),"gu",k);if(b)focusCh[k]=b.chapters.filter(c=>c.core).map(c=>c.n)}
 /* ---- D: offline (#30 explicit failure/cancel/retry + F07 data-saver packs) ---- */
 async function saveOffline(m:ChatMessage,pack:"text"|"pic"|"voice"="voice"){if(!navigator.onLine){flash(d18.needNet);return}const i=messages.findIndex(x=>x.id===m.id);const st=[...messages.slice(0,i)].reverse().find(x=>x.role==="student");
  const lastT=[...messages].reverse().find(x=>x.role==="teacher");const visual=(pack!=="text"&&lastT?.id===m.id&&visRef.current==="ready")?visualRef.current:null;const lang=langCode(profile.language,m.text);
  const title=(st?noteText(st.text,ui):m.text).replace(/^[📘📷]\s*/u,"").replace(/[*#>$_]/g,"").replace(/\s+/g," ").trim().slice(0,90);const id=lessonId(m.text);
  const tok={id,cancelled:false};saveAbort.current=tok;
  const tb=new Blob([m.text]).size;const wantVoice=pack==="voice";
  const rows:{k:"text"|"scene"|"voice",st:"done"|"go"|"skip"|"fail",sz?:number,p?:number}[]=[{k:"text",st:"done",sz:tb},{k:"scene",st:visual?"go":"skip"},{k:"voice",st:wantVoice?"go":"skip",p:0}];
  const up=(saving=true)=>setSaveSt({id,title,pack,msg:m,rows:rows.map(r=>({...r})),saving});up(true);persist();
  try{let sb=0;if(visual&&!tok.cancelled){const urls:string[]=[];if(visual.type==="model"){const lm=await libMap();if(lm[visual.key])urls.push(`/m/${lm[visual.key]}.glb`)}if(visual.type==="live3d")urls.push(...TEX);sb=await cacheMedia(urls).catch(()=>0);sb+=new Blob([JSON.stringify(visual)]).size;rows[1]={k:"scene",st:"done",sz:sb};up(true)}
   const segs=wantVoice?segments(m.text,420,lang as any):[];const audio:OfflineLesson["audio"]=[];let ab=0,miss=0;
   for(let k=0;k<segs.length;k++){if(tok.cancelled)break;const a=await fetchAudio(segs[k].text);if(tok.cancelled)break;if(a){const blob=await (await fetch(a.url)).blob();URL.revokeObjectURL(a.url);audio.push({text:segs[k].text,part:segs[k].part,mime:blob.type,data:blob,words:a.words,engine:a.engine});ab+=blob.size}else miss++;rows[2]={k:"voice",st:"go",p:(k+1)/segs.length,sz:ab};up(true)}
   if(tok.cancelled){setSaveSt(null);return}
   rows[2]=wantVoice?{k:"voice",st:miss>0?"fail":"done",sz:ab}:{k:"voice",st:"skip",sz:0};up(false);
   const msgs=[...(st?[{role:"student" as const,text:st.text}]:[]),{role:"teacher" as const,text:m.text}];
   await putLesson({id,title,lang,at:Date.now(),messages:msgs,visual:visual||undefined,audio,bytes:tb+sb+ab,complete:miss===0,durationMs:Math.round(stripMarkers(m.text).length*65)});
   setSavedIds(x=>new Set([...x,id]));setLibTick(t=>t+1);if(miss===0)setTimeout(()=>setSaveSt(x=>x?.id===id?null:x),1800)}
  catch(e:any){rows[2]={k:"voice",st:"fail",sz:0};up(false);flash(e?.name==="QuotaExceededError"?d18.ol.full:d18.ol.fail)}}
 function cancelSave(){if(saveAbort.current)saveAbort.current.cancelled=true;setSaveSt(null)}
 async function retryOfflineLesson(l:OfflineLesson){if(!navigator.onLine){flash(d18.needNet);return}const tMsg=l.messages.find(x=>x.role==="teacher")?.text;if(!tMsg)return;const segs=segments(tMsg,420,l.lang as any);const map=new Map(l.audio.map(a=>[a.text,a]));const nextAudio=[...l.audio];let ab=nextAudio.reduce((a,x)=>a+x.data.size,0),miss=0;const rows:{k:"text"|"scene"|"voice",st:"done"|"go"|"skip"|"fail",sz?:number,p?:number}[]=[{k:"text",st:"done",sz:new Blob([tMsg]).size},{k:"scene",st:l.visual?"done":"skip"},{k:"voice",st:"go",p:0,sz:ab}];setSaveSt({id:l.id,title:l.title,rows,saving:true});
  for(let k=0;k<segs.length;k++){if(map.has(segs[k].text))continue;const a=await fetchAudio(segs[k].text);if(a){const blob=await (await fetch(a.url)).blob();URL.revokeObjectURL(a.url);const item={text:segs[k].text,part:segs[k].part,mime:blob.type,data:blob,words:a.words,engine:a.engine};nextAudio.push(item);ab+=blob.size}else miss++;setSaveSt(s=>s?{...s,rows:[s.rows[0],s.rows[1],{k:"voice",st:"go",p:(k+1)/segs.length,sz:ab}]}:s)}
  await putLesson({...l,audio:nextAudio,bytes:new Blob([tMsg]).size+ab,complete:miss===0,at:Date.now()});setLibTick(t=>t+1);setSaveSt(s=>s?{...s,saving:false,rows:[s.rows[0],s.rows[1],{k:"voice",st:miss>0?"fail":"done",sz:ab}]}:s);if(miss===0)setTimeout(()=>setSaveSt(x=>x?.id===l.id?null:x),1500)}
 async function saveChapter(pk:Pick,book:Book,ch:number){const C=book.chapters.find(c=>c.n===ch);if(!C)return;const key=`${bookKey(pk.board,pk.cls,pk.medium,pk.subject)}|${ch}`;let done=0;setChSave({key,done,total:C.sections.length});persist();const tt=(x:{title:Record<string,string>})=>x.title[pk.medium]||x.title.en;
  for(const S of C.sections){try{const r=await v18call(lessonUrl(pk,ch,S.n),{ms:95000});const segs=segments(r.md,420,pk.medium as any);const audio:OfflineLesson["audio"]=[];let ab=0,miss=0;
    for(const sg of segs){const a=await fetchAudio(sg.text);if(a){const blob=await (await fetch(a.url)).blob();URL.revokeObjectURL(a.url);audio.push({text:sg.text,part:sg.part,mime:blob.type,data:blob,words:a.words,engine:a.engine});ab+=blob.size}else miss++}
    await putLesson({id:lessonId(r.md),title:`${S.n} ${tt(S)}`,lang:pk.medium,at:Date.now(),messages:[{role:"student",text:`📘 ${d18.syl.chapterN(ch)} · ${tt(C)}\n\n${S.n} ${tt(S)}`},{role:"teacher",text:r.md}],audio,bytes:new Blob([r.md]).size+ab,complete:miss===0,durationMs:Math.round(String(r.md).length*65),pack:key});done++;setChSave({key,done,total:C.sections.length})}
   catch(e:any){if(e?.name==="QuotaExceededError"){flash(d18.ol.full);break}if(e instanceof V18Error&&(e.code==="cap"||e.code==="quota"||e.code==="offline")){flash(d18.ol.pending(C.sections.length-done));break}}}
  setLibTick(t=>t+1);setTimeout(()=>setChSave(null),2500)}
 function playOffline(l:OfflineLesson){newChat();messagesRef.current=[];setTimeout(()=>{const ms=l.messages.map(m=>({id:uid(),role:m.role,text:m.text,at:Date.now()}));messagesRef.current=ms;setMessages(ms);setView("chat");lastAnswer.current=l.messages.filter(m=>m.role==="teacher").map(m=>m.text).join("\n\n");
   if(l.visual){const v=l.visual;visualRef.current=v;curModel.current=v.type==="model"?String(v.key||""):"";visRef.current="ready";setVis("ready");setPanel(true);setSpec(v);frame.current?.contentWindow?.postMessage(v,"*")}
   const map=new Map(l.audio.map(a=>[a.text,a]));const fa=async(t:string)=>{const a=map.get(t);if(a)return {url:URL.createObjectURL(a.data),engine:a.engine,words:a.words};return navigator.onLine?fetchAudio(t):null};
   speak(lastAnswer.current,l.lang,fa)},0)}
 const active=micOn||phase==="connecting"||recording;
 const kb=useRef<(e:KeyboardEvent)=>void>(()=>{});kb.current=e=>{const t=e.target as HTMLElement;if(e.key==="Escape"){if(moreMenu){setMoreMenu(false);return}if(history){setHistory(false);return}if(settings&&hasProf){fx.current.closeSettings?.();return}if(drawer){setDrawer(false);return}e.preventDefault();if(shot){shot.getTracks().forEach(x=>x.stop());setShot(undefined)}stopAll();return}if(e.key==="/"&&!t.closest?.("button,a,input,textarea,select,[contenteditable]")&&ready&&hasProf&&!settings&&!history){const el=view==="chat"?chatIn.current:homeIn.current;if(el){e.preventDefault();el.focus();return}}if(e.code==="Space"&&!e.repeat&&!t.closest?.("button,a,input,textarea,select,[contenteditable],[role=button]")&&!shot&&ready&&hasProf&&!settings&&!history){e.preventDefault();toggleMic()}};
 useEffect(()=>{const h=(e:KeyboardEvent)=>kb.current(e);addEventListener("keydown",h);return()=>removeEventListener("keydown",h)},[]);
 useEffect(()=>{frame.current?.contentWindow?.postMessage({type:phase==="speaking"&&!paused?"play":"pause"},"*")},[phase,paused]);
 const onMsg=useRef<(e:MessageEvent)=>void>(()=>{});onMsg.current=e=>{if(e.source!==frame.current?.contentWindow)return;if(e.data?.type==="spec-ack")wdAck.current=true;if(e.data?.type==="scene-ready"){sceneOk.current=true;bootSeq.current++;setDead(false)}if(e.data?.type==="scene-dead")frameDied(String(e.data.error||"dead"));if(["model-ready","model-failed","live3d-failed"].includes(e.data?.type))wd.current++;
  if(e.data?.type==="model-failed"){const k=String(e.data.key||"");const first=!failed.current.has(k);failed.current.add(k);if(first&&curModel.current===k){curModel.current="";visRef.current="none";draw({q:topicText.current||k,teacher:lastAnswer.current})}}
  if(e.data?.type==="live3d-failed"&&curModel.current==="live3d"){curModel.current="";visRef.current="none";failed.current.add("live3d");draw({q:topicText.current||"",teacher:lastAnswer.current})}
  if(e.data?.type==="scene-ready"){const pm=pendingSpec.current||spec;if(pm){frame.current?.contentWindow?.postMessage(pm,"*");if(pm.regions)setTimeout(()=>frame.current?.contentWindow?.postMessage({type:"regions",regions:pm.regions},"*"),50)}}};
 useEffect(()=>{const h=(e:MessageEvent)=>onMsg.current(e);addEventListener("message",h);return()=>removeEventListener("message",h)},[]);
 useEffect(()=>{setMobile(/Android|iPhone|iPad|Mobi/i.test(navigator.userAgent)||!navigator.mediaDevices?.getDisplayMedia)},[]);
 useEffect(()=>{if(shot&&vid.current)vid.current.srcObject=shot},[shot]);
 function dragStart(e:React.PointerEvent){if(innerWidth>900)return;const el=(e.currentTarget.parentElement as HTMLElement).getBoundingClientRect(),ox=e.clientX-el.left,oy=e.clientY-el.top;const mv=(ev:PointerEvent)=>setPos({x:Math.max(0,Math.min(innerWidth-120,ev.clientX-ox)),y:Math.max(0,Math.min(innerHeight-60,ev.clientY-oy))});const up=()=>{removeEventListener("pointermove",mv);removeEventListener("pointerup",up)};addEventListener("pointermove",mv);addEventListener("pointerup",up)}
 function micIcon(sz=22){if(phase==="connecting")return <LoaderCircle className="spin" size={sz}/>;return <Mic size={sz}/>}
 const inChat=view==="chat";
 const statusTxt=!online?d18.offlineNow:paused?ui.paused:micOn?ui.listening:phase==="speaking"?ui.speaking:phase==="listening"?ui.listening:phase==="thinking"||phase==="transcribing"||phase==="connecting"?ui.thinking:ui.online;
 /* The setup ("login") screen is rendered into the static HTML, so it shows as soon as the page arrives instead of after ~1-2 s of JavaScript. Returning students get the loading cover instead (html.has-prof is set by an inline script before paint). */
 const editing=hasProf&&settings;const closeSettings=()=>{try{const sp=localStorage.getItem("mitra-profile");if(sp)setProfile({uiLanguage:"English",...JSON.parse(sp)})}catch{}resetVisual();setSettings(false)};
 const continueGuest=()=>{const gp:Profile={name:ui.student,grade:profile.grade||"9",board:profile.board||"GSEB",language:profile.language||"English",uiLanguage:profile.uiLanguage||"English"};setProfile(gp);try{localStorage.setItem("mitra-profile",JSON.stringify(gp));document.documentElement.classList.add("has-prof")}catch{}savedLang.current=gp.language;setHasProf(true);setSettings(false);toTop()};
 const changeLang=(language:string)=>{const np={...profile,language};setProfile(np);if(savedLang.current&&savedLang.current!==language){live.current?.close();live.current=undefined}savedLang.current=language;try{localStorage.setItem("mitra-profile",JSON.stringify(np))}catch{}};
 const changeUiLang=(uiLanguage:"English"|"Gujarati"|"Hindi")=>{const np={...profile,uiLanguage};setProfile(np);try{localStorage.setItem("mitra-profile",JSON.stringify(np))}catch{}};
 const setupEl=<div className="setup-wrap">
  <div className="setup-top-ctrls">
   <button type="button" className="theme-pill" onClick={toggleTheme}>{theme==="dark"?<Sun size={16}/>:<Moon size={16}/>}{theme==="dark"?ui.lightMode:ui.darkMode}</button>
   {hasProf&&<button className="close-settings" onClick={closeSettings} aria-label={ui.close}><X size={16}/></button>}
  </div>
  <main className={editing?"setup settings-mode":"setup"} role={editing?"dialog":undefined} aria-modal={editing?true:undefined} aria-label={editing?ui.settings:ui.welcomeTitle}>
   <div className="setup-intro">
    <div className="setup-photo"><img src="/ui/hero-study.png" alt=""/></div>
    <div className="setup-brand"><MitraLogo size={34}/><span>{ui.brand}</span></div>
    <div className="setup-hero-copy">
     <h1>{ui.line1}<span>{ui.line2}</span></h1>
     <p>{ui.desc}</p>
     <div className="language-row">
      {UI_LANGUAGES.map(lg=><button key={lg} type="button" className={(profile.uiLanguage||"English")===lg?"on":""} onClick={()=>setProfile({...profile,uiLanguage:lg})}>{lg==="Gujarati"?"ગુજરાતી":lg==="Hindi"?"हिन्दी":"English"}</button>)}
     </div>
    </div>
   </div>
   <form className="setup-card" onSubmit={e=>{e.preventDefault();if(profile.name.trim())save()}}>
    <h2>{editing?ui.settings:ui.welcomeTitle}</h2>
    <p>{editing?ui.settingsSub:ui.welcomeSub}</p>
    {profiles.length>0&&<div className="prof-bar" aria-label={ui.profilesH}>
     <span className="note" style={{width:"100%",margin:0}}>{ui.profilesH}</span>
     {profiles.map(sp=>{const on=sp.name===profile.name&&String(sp.grade)===String(profile.grade);return <span key={sp.id} className={`prof-pill ${on?"on":""}`}>
      <button type="button" onClick={()=>{const {id:_i,color:_c,...raw}=sp;setProfile(raw);setProfiles(profileSaveSlot(raw));setHasProf(true);setSettings(false);savedLang.current=raw.language}} style={{display:"inline-flex",alignItems:"center",gap:6}}>
       <span className="prof-dot" style={{background:sp.color}}>{sp.name.slice(0,1).toUpperCase()}</span>
       <span>{sp.name} · {ui.cls} {sp.grade}</span>
      </button>
      {profiles.length>1&&<button type="button" aria-label={ui.delProfile} title={ui.delProfile} onClick={()=>setProfiles(profileDeleteSlot(sp.id))} style={{opacity:.7,marginLeft:2}}><X size={12}/></button>}
     </span>})}
    </div>}
    <label htmlFor="prof-name">{ui.nameLabel}</label>
    <div className="input-wrap"><UserRound size={17}/><input id="prof-name" value={profile.name} onChange={e=>setProfile({...profile,name:e.target.value})} placeholder={ui.namePh} required autoFocus={!editing}/></div>
    <div className="twocol">
     <div><label htmlFor="prof-grade">{ui.cls}</label><select id="prof-grade" value={profile.grade} onChange={e=>setProfile({...profile,grade:e.target.value})}>{Array.from({length:12},(_,i)=>i+1).map(g=><option key={g} value={String(g)}>{g}</option>)}</select></div>
     <div><label htmlFor="prof-board">{ui.boardL}</label><select id="prof-board" value={profile.board} onChange={e=>setProfile({...profile,board:e.target.value})}><option>GSEB</option><option>CBSE</option><option>ICSE</option><option>Other</option></select></div>
    </div>
    <div className="twocol">
     <div><label htmlFor="prof-uilang">{ui.uiLangL}</label><select id="prof-uilang" value={profile.uiLanguage||"English"} onChange={e=>setProfile({...profile,uiLanguage:e.target.value as any})}>{UI_LANGUAGES.map(l=><option key={l} value={l}>{l==="Gujarati"?"ગુજરાતી (Gujarati)":l==="Hindi"?"हिन्दी (Hindi)":"English"}</option>)}</select></div>
     <div><label htmlFor="prof-ailang">{ui.aiLangL}</label><select id="prof-ailang" value={profile.language} onChange={e=>setProfile({...profile,language:e.target.value})}>{LANGUAGES.map(l=><option key={l} value={l}>{l==="Gujarati"?"ગુજરાતી":l==="Hindi"?"हिन्दी":l}</option>)}</select></div>
    </div>
    <button className={`primary ${!editing&&!profile.name.trim()?"empty":""}`} type="submit">{editing?ui.save:ui.startBtn} <ArrowRight size={17}/></button>
    {!editing&&<button type="button" className="guest-btn" onClick={continueGuest}>{ui.guest}</button>}
    <p className="local-note"><ShieldCheck size={15}/><span>{ui.localNote}</span></p>
   </form>
  </main>
 </div>;
 if(!ready)return <>{setupEl}<div className="loading boot-cover"><span className="logo"><MitraLogo size={34}/></span></div></>;
 fx.current.closeSettings=closeSettings;
 if(!hasProf||settings)return setupEl;
 const go=(v:View)=>{setDrawer(false);setMoreMenu(false);if(v==="history"){setHistory(true);return}if(v==="home"){if(messagesRef.current.length&&!confirm(ui.confirmHome))return;newChat();return}if(v==="chat"){if(!messagesRef.current.length){setPrep(null);setView("chat");setTimeout(()=>chatIn.current?.focus(),60);return}setView("chat");toTop();return}if(v==="textbook"){startBook("camera").catch(()=>{});return}if(v==="syllabus")setSylStart(null);if(v==="exam")setExamStart(null);stopSpeech();if(["syllabus","exam","results","library"].includes(v))setPanel(false);setView(v);toTop()};
 const openHw=()=>{setDrawer(false);stopSpeech();setHw(true)};
 const Nav=({id,icon,label,neu}:{id:View,icon:any,label:string,neu?:boolean})=><button className={`nav-btn ${view===id||(id==="history"&&history)?"active":""}`} onClick={()=>go(id)}>{icon}{label}{neu&&<span className="nav-new">{d18.nav.neu}</span>}</button>;
 const toolTiles=<div className="tiles">{ui.tiles.map((c,i)=><button key={i} className="tile" onClick={()=>prepare(c.t,c.p,true)}>{i===0?<CircleHelp size={18}/>:i===1?<NotebookPen size={18}/>:i===2?<ListChecks size={18}/>:i===3?<BookOpen size={18}/>:<Sparkles size={18}/>}{c.t}</button>)}</div>;
 const when=(at:number)=>{try{return new Date(at).toLocaleString(L==="gu"?"gu-IN":L==="hi"?"hi-IN":"en-IN",{day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit"})}catch{return new Date(at).toLocaleString()}};
 const delSession=(s:SavedSession)=>{if(!confirm(ui.confirmDelete))return;if(messagesRef.current[0]?.id===s.id)newChat();setSessions(sessionsDelete(s.id));setHistory(true)};
 const sessionList=sessions.length===0?<p style={{color:"var(--muted)"}}>{ui.noSessions}</p>:<div style={{display:"grid",gap:8,marginTop:8}}>{sessions.map(s=><div key={s.id} className="session-row"><button className="session" onClick={()=>openSession(s)}><strong>{noteText(s.title,ui)}</strong><div style={{fontSize:12,color:"var(--muted)"}}>{when(s.at)}</div></button><button type="button" className="session-del" onClick={()=>delSession(s)} aria-label={ui.deleteChat} title={ui.deleteChat}><Trash2 size={15}/></button></div>)}</div>;
 const qpRawList=quickQsFor(L,profile.grade);
 const qpBase=qpRawList[qpIdx%qpRawList.length];
 const qp=((q:QuickQ)=>{const perms=[[1,2,0],[2,0,1],[0,2,1],[1,0,2]];const perm=perms[(q.q.length+qpIdx+qpRound)%perms.length];return {q:q.q,opts:perm.map(idx=>q.opts[idx]),ans:perm.indexOf(q.ans),why:q.why}})(qpBase);
 const sylLast=sylGet(profile).last;
 const sylLastBook=sylLast?(()=>{const[b,c,m,sub]=sylLast.book.split("|");return bookFor(b,c,m,sub)?{pick:{board:b,cls:c,medium:m,subject:sub},book:bookFor(b,c,m,sub)!,ch:sylLast.ch,sec:sylLast.sec}:null})():null;
 const langShort=profile.language==="Gujarati"?"ગુજ":profile.language==="Hindi"?"हिन्दी":"Eng";
 return <main className={`app ${drawer?"drawer-open":""} ${inChat?"chat-on":"home-on"} ${["syllabus","exam","results","library"].includes(view)?"feat-on":""} ${examRun?"exam-run":""} ${online?"":"is-offline"} ${panel?"panel-open":""} ${book?"book-on":""}`}>
 {drawer&&<div className="drawer-bg" onClick={()=>setDrawer(false)}/>}
 <aside ref={sidebarRef} className="sidebar" aria-hidden={!drawer} aria-label={ui.menu}>
  <div className="drawer-top"><a className="brand" href="#" onClick={e=>{e.preventDefault();go("home")}}><MitraLogo size={30}/><span>{ui.brand}</span></a><button type="button" className="drawer-close" onClick={()=>setDrawer(false)} aria-label={ui.close}><X size={18}/></button></div>
  <button className="drawer-cta" onClick={()=>newChat()}><Plus size={18}/>{ui.newChat}</button>
  <Nav id="home" icon={<HomeIcon size={18}/>} label={ui.home}/>
  {messages.length>0&&<Nav id="chat" icon={<MessagesSquare size={18}/>} label={ui.current}/>}
  <Nav id="history" icon={<History size={18}/>} label={ui.history}/>
  <div className="nav-sec">{ui.studySec}</div>
  {flags.solver&&<button className={`nav-btn ${hw?"active":""}`} onClick={openHw}><NotebookPen size={18}/>{d18.nav.homework}<span className="nav-new">{d18.nav.neu}</span></button>}
  {flags.syllabus&&<Nav id="syllabus" icon={<BookMarked size={18}/>} label={d18.nav.syllabus} neu/>}
  {flags.exam&&<Nav id="exam" icon={<Timer size={18}/>} label={d18.nav.exam} neu/>}
  {flags.results&&<Nav id="results" icon={<ChartLine size={18}/>} label={d18.nav.results} neu/>}
  <div className="nav-sec">{ui.toolsSec}</div>
  {flags.offline&&<Nav id="library" icon={<Library size={18}/>} label={d18.nav.library} neu/>}
  <Nav id="tools" icon={<FlaskConical size={18}/>} label={ui.tools}/>
  <Nav id="textbook" icon={<BookOpen size={18}/>} label={ui.textbook}/>
  <div className="side-foot"><button className="user-chip" onClick={()=>{setDrawer(false);openSettings()}}><span className="av">{(profile.name||"M").slice(0,1).toUpperCase()}</span><span style={{flex:1,textAlign:"left"}}><strong>{profile.name||ui.student}</strong><small>{ui.cls} {profile.grade} · {profile.board}</small></span><ChevronDown size={14}/></button></div>
 </aside>
 <section className="main">
  <header className="topbar">
   <div className="topbar-in">
    <button className="burger" onClick={()=>setDrawer(o=>!o)} aria-label={ui.menu} aria-expanded={drawer}><Menu size={20}/></button>
    <a className="top-brand" href="#" onClick={e=>{e.preventDefault();go("home")}}><MitraLogo size={32}/><span>{ui.brand}</span></a>
    {inChat&&<><span className="top-status-sep"/><span className="top-status"><i className={paused?"paused":micOn?"listen":phase==="speaking"?"speak":""}/>{statusTxt}</span></>}
    <nav className="topnav" aria-label="Main navigation">
     <button type="button" className={`topnav-btn ${view==="home"?"active":""}`} onClick={()=>go("home")}><HomeIcon size={17}/><span>{ui.home}</span></button>
     {flags.syllabus&&<button type="button" className={`topnav-btn ${view==="syllabus"?"active":""}`} onClick={()=>go("syllabus")}><BookOpen size={17}/><span>{ui.syllabusNav}</span></button>}
     <button type="button" className={`topnav-btn ask-cta ${view==="chat"?"active":""}`} onClick={()=>go("chat")}><Sparkles size={16}/><span>{ui.askNav}</span></button>
     {flags.exam&&<button type="button" className={`topnav-btn ${view==="exam"?"active":""}`} onClick={()=>go("exam")}><Timer size={17}/><span>{ui.examsNav}</span></button>}
    </nav>
    <div className="top-actions">
     <button type="button" className="lang-pill" onClick={()=>setMoreMenu(o=>!o)} title={ui.aiLangL} aria-label={ui.replyIn(langShort)}><Languages size={14}/><span>{langShort}</span></button>
     <button type="button" className="mob-ask" onClick={()=>go("chat")}><Sparkles size={14}/><span>{ui.askShort}</span></button>
     <button type="button" className="top-av" onClick={openSettings} title={ui.settings} aria-label={ui.settings}>{(profile.name||"A").slice(0,1).toUpperCase()}</button>
     <button type="button" className="dots-btn" aria-label={ui.moreOptions} title={ui.moreOptions} aria-expanded={moreMenu} onClick={()=>setMoreMenu(o=>!o)}><MoreVertical size={18}/></button>
     {moreMenu&&<><div className="more-bg" onClick={()=>setMoreMenu(false)}/><div className="more-menu" role="menu">
      <div className="more-lang">
       <small>{ui.uiLangL}</small>
       <div className="more-pills">
        {UI_LANGUAGES.map(lg=><button key={lg} type="button" className={(profile.uiLanguage||"English")===lg?"on":""} onClick={()=>changeUiLang(lg)}>{lg==="Gujarati"?"ગુજરાતી":lg==="Hindi"?"हिन्दी":"English"}</button>)}
       </div>
      </div>
      <div className="more-lang">
       <small>{ui.aiLangL}</small>
       <select aria-label={ui.aiLangL} value={LANGUAGES.includes(profile.language as any)?profile.language:"English"} onChange={e=>changeLang(e.target.value)}>{LANGUAGES.map(l=><option key={l} value={l}>{l==="Gujarati"?"ગુજરાતી":l==="Hindi"?"हिन्दी":l}</option>)}</select>
      </div>
      <div className="more-div"/>
      <button type="button" className="more-item" role="menuitem" onClick={()=>{setMoreMenu(false);go("history")}}><History size={16}/><span>{ui.history}</span></button>
      <button type="button" className={`more-item ${micOn?"on":""}`} role="menuitem" onClick={()=>{setMoreMenu(false);toggleMic()}}><Mic size={16}/><span>{ui.live}</span><span className="badge-s">{micOn?ui.listening:ui.liveBadge}</span></button>
      <button type="button" className="more-item" role="menuitem" onClick={()=>{setMoreMenu(false);toggleTheme()}}>{theme==="dark"?<Sun size={16}/>:<Moon size={16}/>}<span>{theme==="dark"?ui.lightMode:ui.darkMode}</span></button>
      {flags.solver&&<button type="button" className="more-item" role="menuitem" onClick={()=>{setMoreMenu(false);openHw()}}><NotebookPen size={16}/><span>{d18.nav.homework}</span></button>}
      {flags.results&&<button type="button" className="more-item" role="menuitem" onClick={()=>{setMoreMenu(false);go("results")}}><ChartLine size={16}/><span>{d18.nav.results}</span></button>}
      {flags.offline&&<button type="button" className="more-item" role="menuitem" onClick={()=>{setMoreMenu(false);go("library")}}><Library size={16}/><span>{d18.nav.library}</span></button>}
      <div className="more-div"/>
      <button type="button" className="more-item" role="menuitem" onClick={openSettings}><Settings2 size={16}/><span>{ui.settings}</span></button>
     </div></>}
    </div>
   </div>
  </header>
  <div className="lesson">
   {!online&&view!=="library"&&<div className="offline top-off"><WifiOff size={18}/><div>{flags.offline?d18.offlineAsk:d18.needNet}{flags.offline&&<button className="btn sm" onClick={()=>go("library")}>{d18.nav.library}</button>}</div></div>}
   {view==="home"&&<div className="home">
    <div className="greet-row">
     <h1>{ui.hello(profile.name)}</h1>
     <button type="button" className="grade-pill" onClick={openSettings}><GraduationCap size={17}/><span>{ui.cls} {profile.grade} · {profile.board}</span><ChevronRight size={14}/></button>
    </div>
    <form className="askbar" onSubmit={e=>{e.preventDefault();ask(input,false)}}>
     <Sparkles className="spark" size={22}/>
     <input ref={homeIn} value={input} onChange={e=>setInput(e.target.value)} placeholder={ui.ph} aria-label={ui.ph}/>
     <span className="kbd-slash" aria-hidden="true">/</span>
     <div className="tools">
      <button type="button" className="ask-tool" title={ui.scan} aria-label={ui.scan} onClick={()=>scan.current?.click()}><Camera size={18}/><span>{ui.scan}</span></button>
      <button type="button" className="ask-tool" title={ui.upload} aria-label={ui.upload} onClick={()=>file.current?.click()}><ImagePlus size={18}/><span>{ui.upload}</span></button>
      <button type="button" className={`ask-talk ${micOn||recording?"on":""}`} title={ui.mic} aria-label={ui.mic} onClick={toggleMic} aria-pressed={micOn||recording}><AudioLines size={17}/><span>{micOn?ui.listening:ui.liveBadge}</span></button>
     </div>
     <button className={`ask-send ${input.trim()?"ready":""}`} type="submit" disabled={!input.trim()} aria-label={ui.send}><ArrowRight size={18}/></button>
    </form>
    <div className="f01-bar" aria-label={ui.f01Title}>
     <div className="f01-meta">
      <span>{ui.f01Title}</span>
      <span className="pill">{ui.cls} {profile.grade} · {profile.board}</span>
      <span className="pill">{ui.replyIn(langShort)}</span>
     </div>
     <div className="f01-acts">
      <button type="button" className="f01-btn pri" onClick={()=>go("chat")}><Sparkles size={14}/> {ui.f01Ask}</button>
      {sylLastBook&&<button type="button" className="f01-btn" onClick={()=>openLesson(sylLastBook.pick,sylLastBook.book,sylLastBook.ch,sylLastBook.sec)}><BookOpen size={14}/> {ui.f01Continue}</button>}
      <button type="button" className="f01-btn" onClick={()=>{document.querySelector(".qp-card")?.scrollIntoView({behavior:"smooth",block:"center"})}}><Zap size={14}/> {ui.f01Practice}</button>
      {Number(profile.grade)<=5&&<button type="button" className="f01-btn" onClick={()=>ask(ui.f01CountPrompt,false)}>{ui.f01CountEx}</button>}
     </div>
    </div>
    <div className="desk-grid">
     <div className="hero-banner">
      <img src="/ui/hero-study.png" alt=""/>
      <div className="hero-tag"><BookOpen size={15}/><span>{ui.heroTag}</span><span className="dot"/><span>{ui.heroDur}</span></div>
      <h2>{ui.heroTitle1}<br/>{ui.heroTitle2}</h2>
      <button type="button" className="hero-cta" onClick={()=>ask(Number(profile.grade)<=5?ui.heroPrimaryPrompt:ui.heroPrompt,false)}>{ui.startLesson} <ArrowRight size={16}/></button>
     </div>
     <div className="tools-panel">
      <div className="panel-head"><h3>{ui.studyTools}</h3><button type="button" className="panel-link" onClick={()=>go("tools")}>{ui.allTools} <ChevronRight size={14}/></button></div>
      <div className="tools-2x2">
       <button type="button" className="tool-tile t1" onClick={openHw}><img src="/ui/tool-homework.png" alt="" width={62} height={62}/><span>{d18.nav.homework}</span></button>
       <button type="button" className="tool-tile t2" onClick={()=>go("syllabus")}><img src="/ui/tool-syllabus.png" alt="" width={62} height={62}/><span>{d18.nav.syllabus}</span></button>
       <button type="button" className="tool-tile t3" onClick={()=>go("exam")}><img src="/ui/tool-exams.png" alt="" width={62} height={62}/><span>{ui.examsNav}</span></button>
       <button type="button" className="tool-tile t4" onClick={()=>{setResultsTab("plan");go("results")}}><img src="/ui/tool-results.png" alt="" width={62} height={62}/><span>{d18.nav.results}</span></button>
      </div>
     </div>
    </div>
    <div className="desk-grid">
     <div className="qp-card">
      <div className="qp-top">
       <span className="qp-title"><Zap size={18}/>{ui.quickPractice}</span>
       <span className="qp-count">{qpDone?`${qpScore.filter(r=>r.ok).length} / ${qpRawList.length}`:`${(qpIdx%qpRawList.length)+1} / ${qpRawList.length}`}</span>
      </div>
      <div className="qp-bars">{qpRawList.map((_,i)=><span key={i} className={qpDone||i<(qpIdx%qpRawList.length)?"done":i===(qpIdx%qpRawList.length)?"cur":""}/>)}</div>
      {qpDone?<div className="qp-done-box" role="status" aria-live="polite">
        <div className="qp-done-score">
         <div className="big">{qpScore.filter(r=>r.ok).length}/{qpRawList.length}</div>
         <div><strong>{ui.quizDoneTitle}</strong><div style={{fontSize:13.5,color:"var(--text-soft)",marginTop:3}}>{ui.quizScoreText(qpScore.filter(r=>r.ok).length,qpRawList.length)}</div></div>
        </div>
        <div className="qp-done-list">{qpScore.map((r,ri)=><div key={ri} className={`qp-done-row ${r.ok?"ok":"bad"}`}><span>{r.ok?"✓":"✕"}</span><span>{r.q}</span></div>)}</div>
        <button type="button" className="btn pri sm" style={{alignSelf:"flex-start"}} onClick={()=>{setQpDone(false);setQpIdx(0);setQpPick(null);setQpScore([]);setQpRound(r=>r+1)}}><RotateCcw size={14}/> {ui.tryAgainQ}</button>
       </div>
      :<>
       <div className="qp-q">{qp.q}</div>
       <div className="qp-opts" role="radiogroup" aria-label={qp.q}>
        {qp.opts.map((opt,oi)=>{const isRight=oi===qp.ans,isPick=qpPick===oi;return <button key={oi} type="button" role="radio" aria-checked={isPick} disabled={qpPick!==null} className={`qp-opt ${qpPick===null?"":isRight?"ok":isPick?"bad":""}`} onClick={()=>{if(qpPick!==null)return;setQpPick(oi);setQpScore(sc=>[...sc,{q:qp.q,ok:oi===qp.ans}])}}><span className="badge">{String.fromCharCode(65+oi)}</span><span>{opt}</span>{qpPick!==null&&(isRight||isPick)&&<span className="qp-status-tag">{isRight?d18.ex.correct:d18.ex.wrongAns}</span>}</button>})}
       </div>
       <div className="qp-foot" aria-live="polite">
        <span>{qpPick===null?ui.pickWhy:qp.why}</span>
        {qpPick!==null&&<button type="button" className="qp-next" onClick={()=>{const cur=(qpIdx%qpRawList.length);if(cur===qpRawList.length-1){setQpDone(true);setQpPick(null)}else{setQpPick(null);setQpIdx(i=>i+1)}}}>{qpIdx%qpRawList.length===qpRawList.length-1?ui.seeResultQ:ui.nextQ} <ArrowRight size={14}/></button>}
       </div>
      </>}
     </div>
     <div className="explore-card">
      <h3>{ui.exploreQ}</h3>
      {ui.exploreList.map((item,i)=><button key={i} type="button" className="explore-row" onClick={()=>ask(item.p,false)}><span className="explore-ic">{i===0?<Lightbulb size={17}/>:i===1?<Sparkles size={17}/>:<Globe size={17}/>}</span><span className="txt">{item.t}</span><ArrowUpRight className="arr" size={16}/></button>)}
     </div>
    </div>
    {(active||phase==="speaking"||paused||phase==="thinking")&&<div className="mic-dock"><div className={`mic-halo ${active?"active":""} ${phase==="speaking"&&!paused?"speaking":""}`}><div className="wave"><i/><i/><i/><i/><i/><i/><i/></div><button type="button" className={`mic ${active?"active":""}`} onClick={toggleMic} aria-label={ui.mic}>{micIcon(22)}</button></div><div className="mic-copy"><strong>{paused?ui.paused:micOn||recording?ui.listening:phase==="speaking"?ui.speaking:phase==="thinking"||phase==="connecting"||phase==="transcribing"?ui.thinking:ui.micHint}</strong></div>{(phase==="speaking"||paused)&&<button type="button" className={`pause-btn ${paused?"paused":""}`} onClick={togglePause}>{paused?<><Play size={12}/> {ui.resume}</>:<><Pause size={12}/> {ui.pause}</>}</button>}{(micOn||phase==="speaking"||phase==="thinking"||paused)&&<button type="button" className="stop-btn" onClick={stopAll}><Square size={12}/> {ui.stop}</button>}</div>}
    <p className="disclaimer">{ui.disclaimer} · <a href="/credits">{ui.credits}</a></p>
   </div>}
   {view==="syllabus"&&flags.syllabus&&<Syllabus d={d18} L={L} profile={profile} online={online} start={sylStart} focusSubjects={focusList} onLesson={(p,b,ch,sec)=>openLesson(p,b,ch,sec)} onExam={(p,ch)=>{setExamStart({pick:p,ch});setView("exam");toTop()}} onAskSubject={handleAskSubject} onSaveChapter={flags.offline?saveChapter:undefined} saving={chSave}/>}
   {view==="exam"&&flags.exam&&<Exam d={d18} L={L} profile={profile} online={online} start={examStart} focusCh={focusCh} onFeedback={examFeedback} onAsk={examAsk} onOpenLesson={(p,b,ch,sec)=>openLesson(p,b,ch,sec)} onAskSubject={handleAskSubject} onTimerRun={setExamRun}/>}
   {view==="results"&&flags.results&&<Results d={d18} L={L} profile={profile} startTab={resultsTab} onLearn={(sub,ch)=>{setSylStart({pick:pickFor(sub),ch,n:Date.now()});setView("syllabus");toTop()}} onExam={(sub,ch)=>{setExamStart({pick:pickFor(sub),ch:ch||1});setView("exam");toTop()}} onPracticeMistake={handlePracticeMistake}/>}
   {view==="library"&&flags.offline&&<LibraryV18 d={d18} L={L} online={online} onPlay={playOffline} onRetryIncomplete={retryOfflineLesson} history={sessionList} tick={libTick}/>}
   {(view==="tools"||(view==="library"&&!flags.offline)||view==="favs")&&<div className="home" style={{paddingTop:24}}><h1 style={{fontSize:28}}>{view==="tools"?ui.tools:view==="library"?ui.library:ui.favs}</h1><p style={{color:"#9a9a9a",marginTop:12,marginBottom:18}}>{view==="tools"?ui.placeholderTools:view==="library"?ui.placeholderLib:ui.placeholderFav}</p>{view==="tools"&&toolTiles}{view==="library"&&sessionList}{view==="favs"&&<div className="cards" style={{marginTop:8}}>{ui.cards.map((c,i)=><button key={i} className="card" onClick={()=>prepare(c.t,c.p,false)}><div className="row"><span className="ic"><Star size={16}/></span><span className="go"><ChevronRight size={14}/></span></div><strong>{c.t}</strong><span>{c.q}</span></button>)}</div>}</div>}
   {inChat&&<div className="chat">
     {!messages.length&&!prep&&!sPartial&&!partial&&<div className="empty-chat-guide">
      <h2>{ui.emptyChatTitle}</h2>
      <p>{ui.emptyChatSub}</p>
      <div className="empty-starters">
       {ui.exploreList.map((item,ei)=><button key={ei} type="button" onClick={()=>ask(item.p,false)}>{item.t}</button>)}
       {Number(profile.grade)<=5&&<button type="button" onClick={()=>ask(ui.f01CountPrompt,false)}>{ui.f01CountEx}</button>}
      </div>
     </div>}
     {prep&&!messages.length&&<div className="prep-hint"><strong>{prep.t}</strong><span>{L==="gu"?"તમારો પ્રશ્ન લખો અથવા માઈક દબાવીને બોલો. મિત્ર તમારા પ્રશ્નની રાહ જુએ છે.":L==="hi"?"अपना सवाल लिखें या माइक दबाकर बोलें. मित्र आपके सवाल का इंतज़ार कर रहे हैं.":"Type your question or tap the mic. Mitra is waiting for your question."}</span><small>{(L==="gu"?"ઉદા. ":L==="hi"?"जैसे ":"e.g. ")+prep.ex}</small></div>}
    {reading&&<div className="reading-box">{reading.status==="reading"?ui.readingPage:reading.status==="failed"?ui.readFail:<details><summary>{ui.extracted}</summary><pre style={{whiteSpace:"pre-wrap"}}>{reading.text}</pre></details>}</div>}
    {messages.map((m,mi)=>{const x=extras[m.id];const lastT=mi===messages.length-1||!messages.slice(mi+1).some(y=>y.role==="teacher");const ch=m.role==="teacher"&&lastT&&phase!=="thinking"&&phase!=="transcribing"?extractChips(m.text):[];const chips=m.role==="teacher"&&lastT&&phase!=="thinking"&&phase!=="transcribing"?(ch.length?ch:ui.quickReplies):[];return <div key={m.id} className={`message ${m.role}`}><div className="who">{m.role==="student"?ui.you:ui.mitra}</div>{m.role==="teacher"?<div className="md"><Md text={md(m.text)}/></div>:(m.text.includes("$")?<div className="md"><Md text={md(m.text)}/></div>:noteText(m.text,ui))}
     {m.role==="teacher"&&phase!=="thinking"&&phase!=="transcribing"&&<div className="f02-row">
      <button type="button" className="f02-btn" onClick={()=>ask(ui.simplerPrompt,false)}>{ui.simplerBtn}</button>
      <button type="button" className="f02-btn" onClick={()=>ask(ui.picturePrompt,false)}>{ui.pictureBtn}</button>
      <button type="button" className="f02-btn" onClick={()=>ask(ui.tryOnePrompt,false)}>{ui.tryOneBtn}</button>
     </div>}
     {chips.length>0&&<div className="msg-chips">{chips.map((c,ci)=><button key={ci} type="button" className="msg-chip" onClick={()=>ask(c,false)}>{c}</button>)}</div>}
     {x?.kind==="solve"&&lastT&&<SolveBar d={d18} mode={x.mode} shown={x.shown} total={x.sol.steps.length} revealAll={x.revealAll} online={online} busy={solBusy} verified={x.sol.verified} tryFeedback={tryFb[m.id]||null} onNextHint={()=>hintMore(m.id,false)} onCheckTry={att=>checkHintTry(m.id,att)} onAll={()=>hintMore(m.id,true)} onSimilar={()=>solveHw({...x.req,mode:"full"},"similar",x.sol)} onAnother={()=>solveHw({...x.req,mode:"full"},"another",x.sol)}/>}
     {x?.kind==="lesson"&&x.quiz.length>0&&<QuizCard d={d18} L={L} quiz={x.quiz} glossary={x.glossary} done={x.done} hasNext={!!nextLessonOf(x)} onDone={(g,o)=>quizDone(m.id,g,o)} onMistake={(q,picked)=>mistakeAdd(profile,{id:`quiz:${x.pick.subject}:${x.ch}:${x.sec}:${q.q.slice(0,24)}`,subject:x.pick.subject,ch:x.ch,sec:x.sec,q:q.q,yourAns:q.options[picked]||"",correctAns:q.options[q.answer]||"",why:q.why,kind:"wrong"})} onScheduleReview={days=>scheduleLessonReview(m.id,days)} onNext={()=>{const n=nextLessonOf(x);if(n)openLesson(x.pick,x.book,n.ch,n.sec)}}/>}
     {m.role==="teacher"&&flags.offline&&(online||savedIds.has(lessonId(m.text)))&&<div className="msg-acts"><SaveBtn d={d18} state={savedIds.has(lessonId(m.text))?"saved":saveSt?.id===lessonId(m.text)?"saving":"idle"} onClick={()=>saveOffline(m)} onPickPack={pk=>saveOffline(m,pk)}/></div>}</div>})}
    {sPartial&&<div className="message student partial"><div className="who">{ui.you}</div>{sPartial}</div>}
    {partial&&<div className="message teacher partial"><div className="who">{ui.mitra}</div>{partial}</div>}
    {(phase==="thinking"||phase==="transcribing")&&!partial&&messages.at(-1)?.role!=="teacher"&&<div className="message teacher typing"><div className="who">{ui.mitra}</div><span className="dots"><i/><i/><i/></span></div>}
    <div ref={bottom}/>
   </div>}
  </div>
  <div className="composer-wrap"><div className="compose-tools">{mobile?<button type="button" onClick={()=>scan.current?.click()}><Camera size={16}/> {ui.scan}</button>:<button type="button" onClick={shareScreen}><MonitorUp size={16}/> {ui.screen}</button>}<button type="button" className={book?"live-on":""} onClick={()=>book?stopBook():startBook("camera")}><Video size={16}/> {book?ui.stopLive:ui.liveBook}</button>{!mobile&&<button type="button" className={book&&book.kind==="screen"?"live-on":""} onClick={()=>book?stopBook():startBook("screen")}><Radio size={16}/> {ui.liveScreen}</button>}<button type="button" onClick={()=>file.current?.click()}><ImagePlus size={16}/> {ui.upload}</button><button type="button" title={ui.showPanel} aria-label={ui.showPanel} onClick={()=>setPanel(p=>!p)}><Box size={16}/></button><input ref={scan} type="file" accept="image/*" capture="environment" hidden onChange={e=>{pick(e.target.files?.[0]);e.target.value=""}}/><input ref={file} type="file" accept="image/*" hidden onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(!f)return;if(f.type==="application/pdf"){flash(ui.pdfNote);return;}pick(f);}}/><form className="text-entry" onSubmit={e=>{e.preventDefault();ask(input,false)}}><Keyboard size={14}/><input ref={chatIn} aria-label={ui.ph} value={input} onChange={e=>setInput(e.target.value)} placeholder={prep&&!messages.length?(L==="gu"?"ઉદા. ":L==="hi"?"जैसे ":"e.g. ")+prep.ex:ui.ph}/><button type="submit" disabled={!input.trim()} aria-label={ui.send}><ChevronRight size={16}/></button></form></div><div className="mic-area"><div className={`mic-halo ${active?"active":""} ${phase==="speaking"&&!paused?"speaking":""}`}><div className="wave"><i/><i/><i/><i/><i/></div><button type="button" className={`mic ${active?"active":""}`} onClick={toggleMic} aria-label={ui.mic}>{micIcon(22)}</button></div><div className="mic-copy"><strong>{paused?<span className="mic-live">{ui.paused}</span>:micOn?<span className="mic-live"><i/>{ui.micOn}</span>:recording?<span className="mic-live"><i/>{ui.listening}</span>:phase==="speaking"?ui.speaking:phase==="thinking"||phase==="transcribing"||phase==="connecting"?ui.thinking:ui.ready}</strong></div>{(phase==="speaking"||paused)&&<button type="button" className={`pause-btn ${paused?"paused":""}`} onClick={togglePause}>{paused?<><Play size={12}/> {ui.resume}</>:<><Pause size={12}/> {ui.pause}</>}</button>}{(micOn||phase==="speaking"||phase==="thinking"||paused)&&<button type="button" className="stop-btn" onClick={stopAll}><Square size={12}/>{ui.stop}</button>}</div>{book&&<div className="livebook"><video ref={bookVid} muted playsInline autoPlay/><div className="lb-bar"><span className="lb-chip"><i/>{ui.liveBadge}</span><small>{book.frames} {ui.frames}</small><button type="button" onClick={stopBook} aria-label={ui.stopLive}><Square size={12}/></button></div></div>}<p className="disclaimer">{ui.disclaimer} · <a href="/credits">{ui.credits}</a></p></div>
 </section>
 <div className={`float-panel ${panel?"":"hidden"} ${big?"max":""}`} style={pos.x<0?{right:24,top:pos.y}:{left:pos.x,top:pos.y}}><div className="fp-head" onPointerDown={dragStart}><GripHorizontal size={16}/><span className={`fp-dot ${phase==="speaking"&&!paused?"speaking":phase==="listening"||phase==="thinking"?phase:""}`}/><strong>{ui.mitra}</strong><small>{paused?ui.paused:micOn?ui.listening:phase==="speaking"?ui.explaining:phase==="thinking"?ui.thinking:ui.ready}</small>{(phase==="speaking"||paused)&&<button className={`fp-btn ${paused?"on":""}`} onPointerDown={e=>e.stopPropagation()} onClick={togglePause} aria-label={paused?ui.resume:ui.pause} title={paused?ui.resume:ui.pause}>{paused?<Play size={14}/>:<Pause size={14}/>}</button>}{sceneOn&&<><button className="fp-btn" onPointerDown={e=>e.stopPropagation()} onClick={()=>frame.current?.contentWindow?.postMessage({type:"zoom",f:.8},"*")} aria-label={ui.zoomIn} title={ui.zoomIn}><ZoomIn size={14}/></button><button className="fp-btn" onPointerDown={e=>e.stopPropagation()} onClick={()=>frame.current?.contentWindow?.postMessage({type:"zoom",f:1.25},"*")} aria-label={ui.zoomOut} title={ui.zoomOut}><ZoomOut size={14}/></button></>}<button className="fp-btn" onPointerDown={e=>e.stopPropagation()} onClick={()=>setBig(v=>!v)} aria-label={big?ui.exitFull:ui.full} title={big?ui.exitFull:ui.full} aria-pressed={big}>{big?<Shrink size={14}/>:<Expand size={14}/>}</button><button className="fp-btn" onPointerDown={e=>e.stopPropagation()} onClick={()=>{setBig(false);setPanel(false)}} aria-label={ui.minimize} title={ui.minimize}><Minimize2 size={14}/></button></div>{sceneOn&&<><iframe key={(online||!flags.offline?"sb":"sb-off")+fk} ref={frame} src="/scene.html" sandbox={online||!flags.offline?"allow-scripts":"allow-scripts allow-same-origin"} title="explanation"/>{dead&&(()=>{const lb=(spec as any)?.data?.labels;const it=lb&&typeof lb==="object"?Object.values(lb).map((v:any)=>typeof v==="string"?v:(v?.[L]||v?.en||"")).filter(Boolean).slice(0,6):[];return <Fallback2DVisual title={String((spec as any)?.data?.title||topicText.current||ui.mitra)} query={topicText.current||lastAnswer.current||""} labels={it} lang={L} retryText={ui.retry3d} noteText={ui.sceneFail} onRetry={()=>{deadTries.current=0;setDead(false);setFk(k=>k+1)}}/>})()}<Avatar name={ui.mitra} getViseme={getViseme} getLevel={getLevel} speaking={phase==="speaking"&&!paused} pointKey={pointKey} beatKey={beatKey}/></>}{vis==="none"&&<div className="fp-empty">{ui.emptyPanel}</div>}</div>
 {shot&&<div className="snip"><div className="snip-bar"><MonitorUp size={16}/> {ui.dragBox} <button disabled={!sel} onClick={cropSelection}><Check size={15}/> {ui.explainSel}</button><button aria-label={ui.cancel} onClick={()=>{shot.getTracks().forEach(t=>t.stop());setShot(undefined)}}><X size={14}/></button></div><video ref={vid} autoPlay muted playsInline onPointerDown={e=>{const r=e.currentTarget.getBoundingClientRect();setSel({x0:e.clientX-r.left,y0:e.clientY-r.top,x1:e.clientX-r.left,y1:e.clientY-r.top});const mv=(ev:PointerEvent)=>setSel(s=>s&&({...s,x1:ev.clientX-r.left,y1:ev.clientY-r.top}));const up=()=>{removeEventListener("pointermove",mv);removeEventListener("pointerup",up)};addEventListener("pointermove",mv);addEventListener("pointerup",up)}}/>{sel&&<div className="sel" style={{left:Math.min(sel.x0,sel.x1),top:Math.min(sel.y0,sel.y1),width:Math.abs(sel.x1-sel.x0),height:Math.abs(sel.y1-sel.y0)}}/>}</div>}
 {history&&<div className="modal-bg" onClick={()=>setHistory(false)}><section ref={historyModalRef} className="history-modal" role="dialog" aria-modal="true" aria-label={ui.history} onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">{ui.history}</span><h2>{ui.history}</h2></div><button onClick={()=>setHistory(false)} aria-label={ui.close}><X/></button></div>{sessionList}</section></div>}
 {hw&&flags.solver&&<Homework d={d18} lang={langCode(profile.language,"")} L={L} profile={profile} online={online} onSolve={r=>solveHw(r)} onClose={()=>setHw(false)}/>}
 {saveSt&&(inChat||view==="library"||view==="syllabus")&&<SaveCard d={d18} title={saveSt.title} rows={saveSt.rows} saving={saveSt.saving} hasFail={saveSt.rows.some(r=>r.st==="fail")} onCancel={cancelSave} onRetry={()=>{if(saveSt.msg)saveOffline(saveSt.msg,saveSt.pack||"voice")}} onClose={()=>setSaveSt(null)}/>}
 {toast&&<div className="toast">{toast}</div>}{error&&<div className="error">{error}{retryRef.current&&<button className="retry" onClick={()=>{const f=retryRef.current;setError("");f?.()}}><RotateCcw size={14}/> {ui.retry}</button>}<button onClick={()=>setError("")} aria-label={ui.close}><X size={14}/></button></div>}
 <nav className="mnav" aria-label="Mobile navigation">
  <button type="button" className={`mnav-btn ${view==="home"?"active":""}`} onClick={()=>go("home")}><HomeIcon size={20}/><span>{ui.home}</span></button>
  {flags.syllabus&&<button type="button" className={`mnav-btn ${view==="syllabus"?"active":""}`} onClick={()=>go("syllabus")}><BookOpen size={20}/><span>{ui.syllabusNav}</span></button>}
  <button type="button" className={`mnav-btn mnav-ask ${view==="chat"?"active":""}`} onClick={()=>go("chat")}><span className="mnav-bubble"><Sparkles size={20}/></span><span>{ui.askNav}</span></button>
  {flags.exam&&<button type="button" className={`mnav-btn ${view==="exam"?"active":""}`} onClick={()=>go("exam")}><Timer size={20}/><span>{ui.examsNav}</span></button>}
  <button type="button" className={`mnav-btn ${history?"active":""}`} onClick={()=>go("history")}><History size={20}/><span>{ui.history}</span></button>
 </nav>
 </main>
}

async function blobToData(b:Blob){return new Promise<{data:string,mimeType:string}>((resolve,reject)=>{const r=new FileReader;r.onload=()=>resolve({data:(r.result as string).split(",")[1],mimeType:b.type});r.onerror=reject;r.readAsDataURL(b)})}
async function pcmWav(b64:string){const raw=atob(b64),pcm=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)pcm[i]=raw.charCodeAt(i);const h=new ArrayBuffer(44),v=new DataView(h);const w=(o:number,s:string)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};w(0,"RIFF");v.setUint32(4,36+pcm.length,true);w(8,"WAVE");w(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,24000,true);v.setUint32(28,48000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,"data");v.setUint32(40,pcm.length,true);return URL.createObjectURL(new Blob([h,pcm],{type:"audio/wav"}))}
