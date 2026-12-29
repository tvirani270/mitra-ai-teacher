export type Lang="gu"|"hi"|"en";
export function uiLang(language:string,sample=""){
 if(/[\u0A80-\u0AFF]/.test(sample)||language==="Gujarati")return"gu";
 if(/[\u0900-\u097F]/.test(sample)||language==="Hindi")return"hi";
 if(language==="English")return"en";
 const nav=typeof navigator!=="undefined"?navigator.language||"":"";
 return /^gu/i.test(nav)?"gu":/^hi/i.test(nav)?"hi":"en"}
const T={
 gu:{
  brand:"Mitra",brandTag:"AI અભ્યાસ સાથી",sub:"વ્યક્તિગત AI શિક્ષક",home:"હોમ",newChat:"નવી વાતચીત",history:"ઈતિહાસ",textbook:"લાઈવ પુસ્તક",tools:"ટૂલ્સ",library:"મારી લાઈબ્રેરી",favs:"મારા પસંદીદા",
  teacher:"તમારો AI શિક્ષક",online:"તૈયાર · પૂછવા માટે તૈયાર",live:"લાઈવ વૉઇસ",
  hello:(n:string)=>`નમસ્તે, ${n||"વિદ્યાર્થી"}`,line1:"ઊંડાણથી સમજો.",line2:"સ્પષ્ટતા સાથે શીખો.",
  desc:"લખીને, બોલીને કે પુસ્તકનું પાનું બતાવીને ઇન્ટરેક્ટિવ 3D મોડલ્સ અને માર્ગદર્શન સાથે શીખો.",
  ph:"કંઈ પણ પૂછો… (જેમ કે કારનું એન્જિન, હૃદય, વિધાનસભા)",
  more:"વધુ વિકલ્પો",seeAll:"બધાં સાધનો",micHint:"બોલવા માટે માઈક પર ટેપ કરો",
  lightMode:"લાઇટ મોડ",darkMode:"ડાર્ક મોડ",welcomeTitle:"મિત્રમાં સ્વાગત છે",welcomeSub:"તમારો અંગત અભ્યાસ ડેસ્ક સેટ કરો. આ વિગતો ગમે ત્યારે બદલી શકાય છે.",
  nameLabel:"તમારું નામ",namePh:"જેમ કે આર્યા",startBtn:"આગળ વધો",guest:"મહેમાન તરીકે જોડાઓ",localNote:"પ્રોફાઇલ આ બ્રાઉઝરમાં રહે છે. સમજાવવા માટે તમારો પ્રશ્ન અને પસંદ કરેલો ફોટો AIને મોકલાય છે.",
  heroTag:"અભ્યાસ માર્ગદર્શિકા",heroDur:"2 મિનિટ",heroTitle1:"વાંચેલું લાંબો સમય",heroTitle2:"કેવી રીતે યાદ રાખવું?",heroPrompt:"વાંચેલું લાંબા સમય સુધી કેવી રીતે યાદ રાખવું? સરળ વૈજ્ઞાનિક પદ્ધતિઓ સમજાવો.",heroPrimaryPrompt:"પુસ્તક બંધ કરીને વાંચેલું એક વાતમાં યાદ કેવી રીતે રાખવું? ધોરણ 1–5 માટે એક સરળ રમત જેવી પ્રવૃત્તિ આપો.",startLesson:"પાઠ શરૂ કરો",
  studyTools:"અભ્યાસનાં સાધનો",allTools:"બધાં સાધનો",quickPractice:"ઝડપી અભ્યાસ",pickWhy:"સમજૂતી માટે જવાબ પસંદ કરો.",nextQ:"આગળ",seeResultQ:"પરિણામ જુઓ",tryAgainQ:"ફરી પ્રયાસ કરો",quizDoneTitle:"ઝડપી અભ્યાસ પરિણામ",quizScoreText:(a:number,b:number)=>`${b}માંથી ${a} જવાબ સાચા`,yourChoice:(l:string)=>`તમારો જવાબ ${l}`,rightChoice:(l:string)=>`સાચો જવાબ ${l}`,exploreQ:"પૂછી જુઓ",
  askNav:"મિત્રને પૂછો",askShort:"પૂછો",syllabusNav:"પાઠ્યક્રમ",examsNav:"પરીક્ષા",studySec:"અભ્યાસ",toolsSec:"સાધનો",langEn:"English",langGu:"ગુજરાતી",langHi:"हिन्दी",
  uiLangL:"વેબસાઇટની ભાષા",aiLangL:"AI વાતચીતની ભાષા",moreOptions:"વધુ વિકલ્પો",
  replyIn:(l:string)=>`જવાબ ${l}માં`,explainIn:(l:string)=>`${l}માં સમજાવો`,
  f01Title:"આજે શું ભણવું છે?",f01Ask:"પ્રશ્ન પૂછું",f01Continue:"છેલ્લો પાઠ ચાલુ કરું",f01Practice:"5 મિનિટ અભ્યાસ કરું",f01CountEx:"૨ અને ૩ ગણી બતાવો",f01CountPrompt:"૨ અને ૩નો સરવાળો વસ્તુઓ ગણીને સમજાવો",
  simplerBtn:"વધુ સરળ",simplerPrompt:"આ વાત હજી વધુ સરળ શબ્દોમાં સમજાવો",pictureBtn:"ચિત્રથી",picturePrompt:"આ વાત ચિત્ર અને 3D ઉદાહરણથી સમજાવો",tryOneBtn:"મને અજમાવવા દો",tryOnePrompt:"મને જાતે પ્રયાસ કરવા માટે આના જેવો એક સરળ પ્રશ્ન આપો",
  emptyChatTitle:"આજે શું શીખવું છે?",emptyChatSub:"તમારો પ્રશ્ન લખો, બોલીને પૂછો અથવા નીચેથી કોઈ એક ઉદાહરણ પસંદ કરો:",
  profilesH:"પ્રોફાઇલ્સ (આ ફોન પર)",addProfile:"નવી પ્રોફાઇલ",newProfilePh:"વિદ્યાર્થીનું નામ",switchProfile:"પ્રોફાઇલ બદલો",delProfile:"પ્રોફાઇલ કાઢો",
  quickReplies:["સરળ શબ્દોમાં સમજાવો","રોજિંદુ ઉદાહરણ આપો","મને એક પ્રશ્ન પૂછો"],
  quickQsPrimary:[
   {q:"તમારી પાસે 2 સફરજન છે અને મિત્ર 3 આપે, તો કુલ કેટલા થાય?",opts:["4","5","6"],ans:1,why:"2 અને 3 સાથે ગણતાં 1, 2, 3, 4, 5 — કુલ 5 સફરજન થાય."},
   {q:"ત્રિકોણને કેટલી બાજુઓ હોય છે?",opts:["3","4","5"],ans:0,why:"ત્રિકોણ (Triangle) ને હંમેશા 3 બાજુઓ અને 3 ખૂણા હોય છે."},
   {q:"આપણને અજવાળું અને ગરમી મુખ્યત્વે શેમાંથી મળે છે?",opts:["ચંદ્ર","વાદળ","સૂર્ય"],ans:2,why:"સૂર્ય આપણો સૌથી મોટો પ્રકાશ અને ગરમીનો સ્ત્રોત છે."},
   {q:"છોડને ઊગવા માટે નીચેમાંથી શું જરૂરી છે?",opts:["ફક્ત પ્લાસ્ટિક","પાણી અને સૂર્યપ્રકાશ","ફક્ત બરફ"],ans:1,why:"છોડને ઊગવા માટે પાણી, હવા અને સૂર્યપ્રકાશની જરૂર પડે છે."}
  ],
  quickQsMid:[
   {q:"1/2 + 1/2 બરાબર કેટલું થાય?",opts:["1","2","1/4"],ans:0,why:"બે અડધા ભાગ ભેગા થતાં 1 પૂર્ણ ભાગ બને છે."},
   {q:"ચુંબકને કેટલા ધ્રુવ હોય છે?",opts:["1","2","4"],ans:1,why:"દરેક ચુંબકને ઉત્તર (N) અને દક્ષિણ (S) એમ 2 ધ્રુવ હોય છે."},
   {q:"લોહીને શરીરમાં પંપ કરવાનું કામ કોણ કરે છે?",opts:["ફેફસાં","જઠર","હૃદય"],ans:2,why:"હૃદય પંપની જેમ આખા શરીરમાં લોહી પહોંચાડે છે."},
   {q:"1 કિલોમીટરમાં કેટલા મીટર હોય છે?",opts:["1000","100","10"],ans:0,why:"1 કિલોમીટર = 1000 મીટર થાય છે."}
  ],
  quickQs:[
   {q:"80 ના 25% કેટલા થાય?",opts:["20","15","25"],ans:0,why:"25% એટલે 1/4 ભાગ, અને 80 ÷ 4 = 20 થાય."},
   {q:"પાણીનું રાસાયણિક સૂત્ર શું છે?",opts:["CO₂","NaCl","H₂O"],ans:2,why:"પાણીના એક અણુમાં 2 હાઇડ્રોજન (H) અને 1 ઓક્સિજન (O) હોય છે."},
   {q:"ત્રિકોણના ત્રણેય ખૂણાઓનો સરવાળો કેટલો થાય?",opts:["90°","180°","360°"],ans:1,why:"કોઈપણ ત્રિકોણના અંદરના ખૂણાઓનો સરવાળો હંમેશા 180° થાય છે."},
   {q:"વનસ્પતિ ખોરાક કઈ પ્રક્રિયાથી બનાવે છે?",opts:["પ્રકાશસંશ્લેષણ","શ્વસન","બાષ્પીભવન"],ans:0,why:"સૂર્યપ્રકાશ, પાણી અને CO₂ ની મદદથી પાંદડાં પ્રકાશસંશ્લેષણ દ્વારા ખોરાક બનાવે છે."}
  ],
  exploreList:[
   {t:"કાર કેવી રીતે કામ કરે છે? (3D)",p:"કાર કેવી રીતે કામ કરે છે અને તેના મુખ્ય ભાગો 3Dમાં સમજાવો"},
   {t:"વિધાનસભા શું છે? (3D મોડલ)",p:"ભારતમાં વિધાનસભા ભવન અને તેની કામગીરી 3Dમાં સમજાવો"},
   {t:"સૂર્યમંડળ 3Dમાં બતાવો",p:"સૂર્યમંડળ અને ગ્રહો વિશે 3Dમાં સમજાવો"}
  ],
  cards:[
   {t:"કોઈ વિષય સમજાવો",q:"\"હૃદય કેવી રીતે કામ કરે છે?\"",p:"હૃદય કેવી રીતે કામ કરે છે?"},
   {t:"સમજ વધુ મજબૂત બનાવો",q:"\"પ્રકાશ સંશ્લેષણ સમજાવો\"",p:"પ્રકાશ સંશ્લેષણ સમજાવો"},
   {t:"સરળ રીતે સમજાવો",q:"\"અપૂર્ણાંક (Fraction) સમજાવો\"",p:"અપૂર્ણાંક (Fraction) સરળ રીતે સમજાવો"}
  ],
  tiles:[
   {t:"શંકા દૂર કરો",p:"મારી શંકા દૂર કરો: હૃદય કેવી રીતે કામ કરે છે?"},
   {t:"નોંધો સંક્ષેપમાં બનાવો",p:"પ્રકાશ સંશ્લેષણની નોંધો સંક્ષેપમાં બનાવો"},
   {t:"ક્વિઝ બનાવો",p:"હૃદય વિશે એક ક્વિઝ બનાવો"},
   {t:"પાઠ્યપુસ્તકમાંથી અભ્યાસ કરો",p:"પાઠ્યપુસ્તકમાંથી વિદ્યુત પ્રવાહનો અભ્યાસ કરાવો"},
   {t:"ઉદાહરણ સાથે સમજાવો",p:"અપૂર્ણાંકને ઉદાહરણ સાથે સમજાવો"}
  ],
  explaining:"સમજાવી રહ્યા છીએ",listening:"સાંભળી રહ્યા છીએ",thinking:"વિચારી રહ્યા છીએ",ready:"તૈયાર",speaking:"બોલી રહ્યા છીએ",
  placeholderLib:"તમારી સાચવેલી વાતચીતો.",placeholderFav:"ઝડપી શરૂઆત માટે પસંદગીના પાઠ.",placeholderTools:"એક ટૂલ પસંદ કરો.",
  newLesson:"નવી વાતચીત",settings:"સેટિંગ્સ",stop:"રોકો",pause:"થોભાવો",resume:"ચાલુ કરો",paused:"થોભાવેલ",
  you:"તમે",mitra:"મિત્ર",scan:"સ્કેન",screen:"સ્ક્રીન",liveBook:"લાઈવ પુસ્તક",stopLive:"લાઈવ બંધ",liveScreen:"લાઈવ સ્ક્રીન",upload:"અપલોડ",
  readingPage:"તમારું પાનું વાંચી રહ્યા છીએ…",readFail:"આ વખતે લખાણ વાંચી શકાયું નહીં.",extracted:"વાંચેલું લખાણ",emptyPanel:"કોઈ પણ વિષય પૂછો — અહીં 3D મોડલ કે ચિત્ર દેખાશે.",
  micOn:"માઈક ચાલુ",busy:"મિત્ર અત્યારે વ્યસ્ત છે. ફરી પ્રયત્ન કરો.",retry:"ફરી પ્રયત્ન",micDenied:"કૃપા કરીને બ્રાઉઝરમાં માઈક્રોફોનની પરવાનગી આપો.",
  confirmHome:"આ વાતચીત બંધ કરીને હોમ પર જવું છે? (વાતચીત ઈતિહાસમાં સચવાયેલી રહેશે)",drawing:"3D મોડલ અને ચિત્ર તૈયાર થઈ રહ્યું છે…",liveBadge:"બોલો",frames:"ફ્રેમ",voiceBusy:"અવાજ અત્યારે વ્યસ્ત છે — લખાણ ચાલુ છે.",
  liveOff:"લાઈવ અવાજ ઉપલબ્ધ નથી — સામાન્ય માઈક વાપરીએ છીએ.",camDenied:"કૅમેરાની પરવાનગી ન મળી અથવા કૅમેરા નથી.",disclaimer:"AI ભૂલ કરી શકે છે.",credits:"ક્રેડિટ્સ",noSessions:"હજુ કોઈ વાતચીત નથી.",
  pdfNote:"PDF માટે હમણાં પાનાનો ફોટો અપલોડ કરો.",bigImg:"10 MB કરતાં નાનો ફોટો પસંદ કરો.",page:"તમારું પાનું",cls:"ધોરણ",student:"વિદ્યાર્થી",showPanel:"ચિત્ર બતાવો/છુપાવો",current:"ચાલુ વાતચીત",settingsSub:"તમારી વિગતો, વેબસાઇટની ભાષા અને AIની ભાષા બદલો.",yourName:"તમારું નામ",boardL:"બોર્ડ",languageL:"AI ભાષા",save:"સાચવો",offline:"ઇન્ટરનેટ જોડાણ નથી.",liveErr:"લાઈવ અવાજ બંધ થઈ ગયો. ફરી દબાવો.",liveBookOff:"લાઈવ પુસ્તક માટે 'સ્કેન' વાપરો.",scanned:"સ્કેન કરેલું પાનું",screenArea:"સ્ક્રીનનો ભાગ",noPicture:"આ વખતે ચિત્ર બની શક્યું નહીં — સમજૂતી ચાલુ છે.",deleteChat:"વાતચીત કાઢી નાખો",confirmDelete:"આ વાતચીત ઈતિહાસમાંથી કાઢી નાખવી છે?",send:"મોકલો",mic:"માઈક",close:"બંધ કરો",minimize:"નાનું કરો",sceneFail:"આ ઉપકરણ પર 3D ચિત્ર ખૂલી શક્યું નહીં. સમજૂતી ચાલુ છે.",retry3d:"ફરી પ્રયાસ કરો",zoomIn:"મોટું જુઓ",zoomOut:"દૂરથી જુઓ",full:"આખી સ્ક્રીન",exitFull:"આખી સ્ક્રીન બંધ",menu:"મેનુ",model3d:"3D મોડલ",dragBox:"સમજવા માટેના ભાગ પર બોક્સ દોરો",explainSel:"સમજાવો",cancel:"રદ કરો"
 },
 hi:{
  brand:"Mitra",brandTag:"AI अध्ययन साथी",sub:"व्यक्तिगत AI शिक्षक",home:"होम",newChat:"नई बातचीत",history:"इतिहास",textbook:"लाइव किताब",tools:"टूल्स",library:"मेरी लाइब्रेरी",favs:"मेरे पसंदीदा",
  teacher:"आपके AI शिक्षक",online:"तैयार · पूछने के लिए तैयार",live:"लाइव वॉइस",
  hello:(n:string)=>`नमस्ते, ${n||"विद्यार्थी"}`,line1:"गहराई से समझें.",line2:"स्पष्टता से सीखें.",
  desc:"लिखकर, बोलकर या किताब दिखाकर इंटरैक्टिव 3D मॉडल और मार्गदर्शन के साथ सीखें.",
  ph:"कुछ भी पूछें… (जैसे कार इंजन, मानव हृदय, विधानसभा)",
  more:"और विकल्प",seeAll:"सभी टूल्स",micHint:"बोलने के लिए माइक टैप करें",
  lightMode:"लाइट मोड",darkMode:"डार्क मोड",welcomeTitle:"मित्र में आपका स्वागत है",welcomeSub:"अपना निजी अध्ययन डेस्क सेट करें. विवरण कभी भी बदल सकते हैं.",
  nameLabel:"आपका नाम",namePh:"जैसे आर्या",startBtn:"शुरू करें",guest:"अतिथि के रूप में जुड़ें",localNote:"प्रोफ़ाइल इस ब्राउज़र में रहती है. समझाने के लिए आपका सवाल और चुना हुआ फ़ोटो AI को भेजा जाता है.",
  heroTag:"अध्ययन कौशल",heroDur:"2 मिनट",heroTitle1:"पढ़ा हुआ लंबे समय",heroTitle2:"कैसे याद रखें?",heroPrompt:"पढ़ा हुआ लंबे समय तक कैसे याद रखें? आसान तरीके समझाएँ.",heroPrimaryPrompt:"किताब बंद करके एक बात कैसे याद रखें? कक्षा 1–5 के लिए एक आसान खेल जैसी गतिविधि दें.",startLesson:"पाठ शुरू करें",
  studyTools:"अध्ययन उपकरण",allTools:"सभी टूल्स",quickPractice:"त्वरित अभ्यास",pickWhy:"समझने के लिए उत्तर चुनें.",nextQ:"अगला",seeResultQ:"परिणाम देखें",tryAgainQ:"फिर कोशिश करें",quizDoneTitle:"त्वरित अभ्यास परिणाम",quizScoreText:(a:number,b:number)=>`${b} में से ${a} सही`,yourChoice:(l:string)=>`आपका जवाब ${l}`,rightChoice:(l:string)=>`सही जवाब ${l}`,exploreQ:"इन्हें आज़माएँ",
  askNav:"मित्र से पूछें",askShort:"पूछें",syllabusNav:"पाठ्यक्रम",examsNav:"परीक्षा",studySec:"अध्ययन",toolsSec:"टूल्स",langEn:"English",langGu:"ગુજરાતી",langHi:"हिन्दी",
  uiLangL:"वेबसाइट की भाषा",aiLangL:"AI बातचीत की भाषा",moreOptions:"और विकल्प",
  replyIn:(l:string)=>`जवाब ${l} में`,explainIn:(l:string)=>`${l} में समझाएँ`,
  f01Title:"आज क्या पढ़ना है?",f01Ask:"सवाल पूछूँ",f01Continue:"पिछला पाठ जारी रखूँ",f01Practice:"5 मिनट अभ्यास करूँ",f01CountEx:"2 और 3 गिनकर बताओ",f01CountPrompt:"2 और 3 को जोड़ना वस्तुएँ गिनकर समझाएँ",
  simplerBtn:"और सरल",simplerPrompt:"इसे और भी आसान शब्दों में समझाएँ",pictureBtn:"चित्र से",picturePrompt:"इसे चित्र और 3D उदाहरण से समझाएँ",tryOneBtn:"मुझे कोशिश करने दें",tryOnePrompt:"मुझे ख़ुद हल करने के लिए ऐसा ही एक आसान सवाल दें",
  emptyChatTitle:"आज क्या सीखना चाहते हैं?",emptyChatSub:"अपना सवाल लिखें, माइक से पूछें या नीचे से कोई एक शुरुआत चुनें:",
  profilesH:"प्रोफ़ाइल (इस फ़ोन पर)",addProfile:"नई प्रोफ़ाइल",newProfilePh:"विद्यार्थी का नाम",switchProfile:"प्रोफ़ाइल बदलें",delProfile:"हटाएँ",
  quickReplies:["सरल शब्दों में समझाएँ","दैनिक उदाहरण दें","मुझसे एक सवाल पूछें"],
  quickQsPrimary:[
   {q:"आपके पास 2 सेब हैं और दोस्त 3 और दे दे, तो कुल कितने हुए?",opts:["4","5","6"],ans:1,why:"2 और 3 मिलाकर गिनने पर 1, 2, 3, 4, 5 — कुल 5 सेब होते हैं."},
   {q:"त्रिभुज की कितनी भुजाएँ होती हैं?",opts:["3","4","5"],ans:0,why:"किसी भी त्रिभुज (Triangle) में हमेशा 3 भुजाएँ होती हैं."},
   {q:"हमें दिन में रोशनी और गर्मी मुख्य रूप से किससे मिलती है?",opts:["चाँद","बादल","सूर्य"],ans:2,why:"सूर्य रोशनी और ऊष्मा का सबसे बड़ा प्राकृतिक स्रोत है."},
   {q:"पौधे के उगने के लिए इनमें से क्या ज़रूरी है?",opts:["केवल प्लास्टिक","पानी और धूप","केवल बर्फ़"],ans:1,why:"पौधे को बढ़ने के लिए पानी, हवा और सूर्य के प्रकाश की ज़रूरत होती है."}
  ],
  quickQsMid:[
   {q:"1/2 + 1/2 का मान कितना होता है?",opts:["1","2","1/4"],ans:0,why:"दो आधे भाग मिलकर 1 पूरा भाग बनाते हैं."},
   {q:"एक चुंबक में कितने ध्रुव होते हैं?",opts:["1","2","4"],ans:1,why:"हर चुंबक के 2 ध्रुव होते हैं — उत्तरी (N) और दक्षिणी (S)."},
   {q:"पूरे शरीर में रक्त पंप करने का काम कौन करता है?",opts:["फेफड़े","पेट","हृदय"],ans:2,why:"हृदय पंप की तरह पूरे शरीर में रक्त पहुँचाता है."},
   {q:"1 किलोमीटर में कितने मीटर होते हैं?",opts:["1000","100","10"],ans:0,why:"1 किलोमीटर = 1000 मीटर होते हैं."}
  ],
  quickQs:[
   {q:"80 का 25% कितना होता है?",opts:["20","15","25"],ans:0,why:"25% का मतलब एक-चौथाई (1/4) होता है, और 80 ÷ 4 = 20 होता है."},
   {q:"पानी का रासायनिक सूत्र क्या है?",opts:["CO₂","NaCl","H₂O"],ans:2,why:"पानी के एक अणु में 2 हाइड्रोजन (H) और 1 ऑक्सीजन (O) परमाणु होते हैं."},
   {q:"त्रिभुज के तीनों कोणों का योग कितना होता है?",opts:["90°","180°","360°"],ans:1,why:"किसी भी त्रिभुज के आंतरिक कोणों का योग हमेशा 180° होता है."},
   {q:"पौधे अपना भोजन किस प्रक्रिया से बनाते हैं?",opts:["प्रकाश संश्लेषण","श्वसन","वाष्पीकरण"],ans:0,why:"पौधे सूर्य के प्रकाश, पानी और CO₂ से प्रकाश संश्लेषण द्वारा भोजन बनाते हैं."}
  ],
  exploreList:[
   {t:"कार कैसे काम करती है? (3D)",p:"कार कैसे काम करती है और इसके मुख्य भाग 3D में समझाएँ"},
   {t:"विधानसभा क्या है? (3D मॉडल)",p:"भारत में विधानसभा भवन और इसकी कार्यप्रणाली 3D में समझाएँ"},
   {t:"सौरमंडल 3D में देखें",p:"सौरमंडल और ग्रहों को 3D में समझाएँ"}
  ],
  cards:[
   {t:"कोई विषय समझाएं",q:"\"हृदय कैसे काम करता है?\"",p:"हृदय कैसे काम करता है?"},
   {t:"समझ को और मज़बूत बनाएं",q:"\"प्रकाश संश्लेषण समझाएं\"",p:"प्रकाश संश्लेषण समझाएं"},
   {t:"आसान तरीके से समझाएं",q:"\"भिन्न (Fraction) समझाएं\"",p:"भिन्न (Fraction) आसान तरीके से समझाएं"}
  ],
  tiles:[
   {t:"शंका दूर करें",p:"मेरी शंका दूर करें: हृदय कैसे काम करता है?"},
   {t:"नोट्स संक्षेप में बनाएं",p:"प्रकाश संश्लेषण के नोट्स संक्षेप में बनाएं"},
   {t:"क्विज़ बनाएं",p:"हृदय पर एक क्विज़ बनाएं"},
   {t:"पाठ्यपुस्तक से अभ्यास",p:"पाठ्यपुस्तक से विद्युत धारा का अभ्यास कराएं"},
   {t:"उदाहरण से समझाएं",p:"भिन्न को उदाहरण के साथ समझाएं"}
  ],
  explaining:"समझा रहे हैं",listening:"सुन रहे हैं",thinking:"सोच रहे हैं",ready:"तैयार",speaking:"बोल रहे हैं",
  placeholderLib:"आपकी सहेजी गई बातचीत.",placeholderFav:"जल्दी शुरू करने के लिए चुने हुए पाठ.",placeholderTools:"एक टूल चुनें.",
  newLesson:"नई बातचीत",settings:"सेटिंग्स",stop:"रोकें",pause:"रोकें",resume:"जारी रखें",paused:"रुका हुआ",
  you:"आप",mitra:"मित्र",scan:"स्कैन",screen:"स्क्रीन",liveBook:"लाइव किताब",stopLive:"लाइव बंद",liveScreen:"लाइव स्क्रीन",upload:"अपलोड",
  readingPage:"आपका पन्ना पढ़ रहे हैं…",readFail:"इस बार लिखावट पढ़ी नहीं जा सकी.",extracted:"पढ़ा गया पाठ",emptyPanel:"कोई भी विषय पूछें — यहाँ 3D मॉडल या चित्र दिखेगा.",
  micOn:"माइक चालू",busy:"मित्र अभी व्यस्त हैं. फिर से कोशिश करें.",retry:"फिर कोशिश",micDenied:"कृपया माइक्रोफ़ोन की अनुमति दें.",
  confirmHome:"बातचीत बंद करके होम पर जाएँ? (इतिहास में सहेजा रहेगा)",drawing:"3D मॉडल तैयार हो रहा है…",liveBadge:"बोलें",frames:"फ़्रेम",voiceBusy:"आवाज़ अभी व्यस्त है.",
  liveOff:"लाइव आवाज़ उपलब्ध नहीं — सामान्य माइक चालू है.",camDenied:"कैमरा उपलब्ध नहीं है.",disclaimer:"AI गलती कर सकता है.",credits:"क्रेडिट्स",noSessions:"अभी कोई बातचीत नहीं.",
  pdfNote:"PDF के लिए पन्ने की फ़ोटो अपलोड करें.",bigImg:"10 MB से छोटी फ़ोटो चुनें.",page:"आपका पन्ना",cls:"कक्षा",student:"विद्यार्थी",showPanel:"चित्र दिखाएँ/छिपाएँ",current:"चालू बातचीत",settingsSub:"अपनी प्रोफ़ाइल, वेबसाइट भाषा और AI भाषा बदलें.",yourName:"आपका नाम",boardL:"बोर्ड",languageL:"AI भाषा",save:"सहेजें",offline:"इंटरनेट कनेक्शन नहीं है.",liveErr:"लाइव आवाज़ रुक गई. माइक फिर दबाएँ.",liveBookOff:"लाइव किताब के लिए 'स्कैन' इस्तेमाल करें.",scanned:"स्कैन किया गया पन्ना",screenArea:"स्क्रीन का हिस्सा",noPicture:"इस बार चित्र नहीं बन सका — समझाना जारी है.",deleteChat:"हटाएँ",confirmDelete:"यह बातचीत इतिहास से हटानी है?",send:"भेजें",mic:"माइक",close:"बंद करें",minimize:"छोटा करें",sceneFail:"इस डिवाइस पर 3D खुल नहीं सका. समझाना जारी है.",retry3d:"फिर कोशिश करें",zoomIn:"ज़ूम इन",zoomOut:"ज़ूम आउट",full:"पूरी स्क्रीन",exitFull:"सामान्य स्क्रीन",menu:"मेनू",model3d:"3D मॉडल",dragBox:"समझने वाले हिस्से पर बॉक्स बनाएँ",explainSel:"समझाएँ",cancel:"रद्द करें"
 },
 en:{
  brand:"Mitra",brandTag:"AI Study Studio",sub:"Personal AI Tutor",home:"Home",newChat:"New chat",history:"History",textbook:"Live book",tools:"Tools",library:"Library",favs:"Saved",
  teacher:"Mitra Tutor",online:"Ready when you are",live:"Live voice",
  hello:(n:string)=>`Hello, ${n||"Student"}`,line1:"Think deeper.",line2:"Master every concept.",
  desc:"Ask by voice, text, or camera — explore interactive 3D models and guided conversations.",
  ph:"Ask anything — car, Vidhansabha, heart…",
  more:"More options",seeAll:"Explore tools",micHint:"Tap to speak in your language",
  lightMode:"Light",darkMode:"Dark",welcomeTitle:"Welcome to Mitra",welcomeSub:"Personalise your study workspace. Adjust anytime in settings.",
  nameLabel:"Your name",namePh:"e.g. Arya",startBtn:"Enter workspace",guest:"Continue as guest",localNote:"Profile stays in this browser. Your question and selected photo go to AI for tutoring.",
  heroTag:"Featured Method",heroDur:"2 min read",heroTitle1:"Retain everything",heroTitle2:"you study today",heroPrompt:"Teach me science-backed techniques to remember what I study for exams.",heroPrimaryPrompt:"How do I remember one thing after closing my book? Give one fun activity for Class 1-5.",startLesson:"Begin session",
  studyTools:"Study Suite",allTools:"All tools",quickPractice:"Quick Check",pickWhy:"Select an option to reveal why.",nextQ:"Next",seeResultQ:"See result",tryAgainQ:"Try again",quizDoneTitle:"Quick Check Result",quizScoreText:(a:number,b:number)=>`You got ${a} of ${b} right`,yourChoice:(l:string)=>`Your answer ${l}`,rightChoice:(l:string)=>`Correct answer ${l}`,exploreQ:"Try a 3D lesson",
  askNav:"Ask Mitra",askShort:"Ask",syllabusNav:"Syllabus",examsNav:"Exams",studySec:"LEARN",toolsSec:"WORKSPACE",langEn:"English",langGu:"ગુજરાતી",langHi:"हिन्दी",
  uiLangL:"Website language",aiLangL:"Mitra AI voice & reply language",moreOptions:"More options",
  replyIn:(l:string)=>`Reply in ${l}`,explainIn:(l:string)=>`Explain in ${l}`,
  f01Title:"What shall we study today?",f01Ask:"Ask a question",f01Continue:"Continue last lesson",f01Practice:"5-min quick practice",f01CountEx:"Add 2 and 3",f01CountPrompt:"Teach me how to add 2 and 3 by counting objects step by step",
  simplerBtn:"Even simpler",simplerPrompt:"Explain this even more simply",pictureBtn:"With a picture",picturePrompt:"Explain this with a picture or 3D visual example",tryOneBtn:"Let me try one",tryOnePrompt:"Give me one easy practice question like this to try myself",
  emptyChatTitle:"What would you like to learn?",emptyChatSub:"Type your question, use the mic, or pick one quick starter below:",
  profilesH:"Profiles on this device",addProfile:"Add profile",newProfilePh:"Student name",switchProfile:"Switch profile",delProfile:"Delete",
  quickReplies:["Explain simpler","Give a real example","Ask me a question"],
  quickQsPrimary:[
   {q:"If you have 2 apples and get 3 more, how many in total?",opts:["4","5","6"],ans:1,why:"Counting 2 and 3 together gives 1, 2, 3, 4, 5 apples in all."},
   {q:"How many sides does a triangle have?",opts:["3","4","5"],ans:0,why:"Every triangle always has 3 sides and 3 corners."},
   {q:"What gives Earth most of its light and warmth during the day?",opts:["Moon","Clouds","Sun"],ans:2,why:"The Sun is Earth's primary source of daylight and heat."},
   {q:"What does a plant need to grow well?",opts:["Only plastic","Water and sunlight","Only ice"],ans:1,why:"Plants need water, air, and sunlight to stay healthy and grow."}
  ],
  quickQsMid:[
   {q:"What is 1/2 + 1/2?",opts:["1","2","1/4"],ans:0,why:"Two halves join together to make 1 whole."},
   {q:"How many poles does a magnet have?",opts:["1","2","4"],ans:1,why:"Every magnet has 2 poles: North (N) and South (S)."},
   {q:"Which organ pumps blood through our body?",opts:["Lungs","Stomach","Heart"],ans:2,why:"The heart acts like a pump sending blood everywhere in the body."},
   {q:"How many metres are in 1 kilometre?",opts:["1000","100","10"],ans:0,why:"1 kilometre equals 1000 metres."}
  ],
  quickQs:[
   {q:"What is 25% of 80?",opts:["20","15","25"],ans:0,why:"25% equals one-quarter (1/4), and 80 ÷ 4 = 20."},
   {q:"What is the chemical formula of water?",opts:["CO₂","NaCl","H₂O"],ans:2,why:"Each water molecule bonds 2 hydrogen (H) atoms to 1 oxygen (O) atom."},
   {q:"What is the sum of the interior angles of a triangle?",opts:["90°","180°","360°"],ans:1,why:"All three interior angles in any Euclidean triangle always add up to 180°."},
   {q:"Which process do green plants use to make food?",opts:["Photosynthesis","Respiration","Evaporation"],ans:0,why:"Plants convert sunlight, water, and CO₂ into glucose via photosynthesis."}
  ],
  exploreList:[
   {t:"How does a car work? (3D)",p:"Explain how a car works with its main parts in 3D"},
   {t:"Explore Vidhansabha building (3D)",p:"Explain what the Vidhansabha is and show its architecture in 3D"},
   {t:"Tour the Solar System (3D)",p:"Show me the solar system in 3D and explain the planets"}
  ],
  cards:[
   {t:"Explain a topic",q:"\"How does the heart work?\"",p:"How does the heart work?"},
   {t:"Build deep clarity",q:"\"Explain photosynthesis\"",p:"Explain photosynthesis"},
   {t:"Break it down simply",q:"\"Explain fractions\"",p:"Explain fractions simply"}
  ],
  tiles:[
   {t:"Clear a doubt",p:"Clear my doubt: how does the heart work?"},
   {t:"Concise notes",p:"Make short notes on photosynthesis"},
   {t:"Practice quiz",p:"Quiz me on the human heart"},
   {t:"Textbook walkthrough",p:"Help me study electric current step by step"},
   {t:"Real-world examples",p:"Explain fractions using daily-life examples"}
  ],
  explaining:"Teaching",listening:"Listening",thinking:"Thinking",ready:"Ready",speaking:"Speaking",
  placeholderLib:"Your saved sessions.",placeholderFav:"Quick lessons to launch.",placeholderTools:"Choose a workspace tool.",
  newLesson:"New chat",settings:"Preferences",stop:"Stop",pause:"Pause",resume:"Resume",paused:"Paused",
  you:"You",mitra:"Mitra",scan:"Scan",screen:"Screen",liveBook:"Live book",stopLive:"End live",liveScreen:"Share screen",upload:"Upload",
  readingPage:"Reading your page…",readFail:"Could not read text clearly.",extracted:"Extracted text",emptyPanel:"Ask about any object, structure, or topic to explore it in 3D.",
  micOn:"Mic active",busy:"Mitra is momentarily busy. Please retry.",retry:"Retry",micDenied:"Please enable microphone access in your browser.",
  confirmHome:"Return Home? Your conversation remains saved in History.",drawing:"Preparing 3D & visual board…",liveBadge:"Voice",frames:"frames",voiceBusy:"Voice is busy — continuing visually.",
  liveOff:"Using standard microphone.",camDenied:"Camera permission unavailable.",disclaimer:"AI can make mistakes.",credits:"Credits",noSessions:"No saved chats yet.",
  pdfNote:"Upload a page photo for best results.",bigImg:"Please pick an image under 10 MB.",page:"Your page",cls:"Class",student:"Student",showPanel:"Toggle 3D stage",current:"Current chat",settingsSub:"Choose your interface language and AI tutoring language.",yourName:"First name or nickname",boardL:"Board",languageL:"AI teaching language",save:"Save changes",offline:"You are offline.",liveErr:"Live voice disconnected. Tap mic to reconnect.",liveBookOff:"Use Scan to capture a page photo.",scanned:"Scanned page",screenArea:"Screen region",noPicture:"Continuing verbally without visual.",deleteChat:"Delete session",confirmDelete:"Remove this chat from History?",send:"Send",mic:"Mic",close:"Close",minimize:"Minimize",sceneFail:"3D stage paused on this device.",retry3d:"Reload 3D",zoomIn:"Zoom in",zoomOut:"Zoom out",full:"Fullscreen",exitFull:"Exit fullscreen",menu:"Menu",model3d:"3D view",dragBox:"Drag around the section to explain",explainSel:"Explain area",cancel:"Cancel"
 }
} as const;
export type Dict=(typeof T)[Lang];
export type QuickQ={q:string,opts:readonly string[],ans:number,why:string};
export function t(lang:Lang):Dict{return T[lang]}
export function quickQsFor(lang:Lang,grade:string|number):QuickQ[]{const g=Number(grade)||9;const d=T[lang];if(g>=1&&g<=5)return d.quickQsPrimary as unknown as QuickQ[];if(g>=6&&g<=8)return d.quickQsMid as unknown as QuickQ[];return d.quickQs as unknown as QuickQ[]}
