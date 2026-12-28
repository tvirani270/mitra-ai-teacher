export const TOPIC_RX:[string,RegExp][]=[
 ["body",/human body|our body|(your|the|whole) body (work|function)|how (does|do) (the |our |your )?body|body (organs?|systems?)|organ systems?|internal organs|organs of (the )?(human )?body|major organs|(all|main|major|important|various|different|vital|internal|human|body|our)( the)? organs|organs (of|in) (the |our |a |your )?(human )?body|body parts|parts of (the |our |a )?(human )?body|organs?\b(?=[^.?!]*\b(3d|three.?d|layout|model|position|location|placed|where)\b)|^\s*(all |the )?organs\b|(સૌથી|બધા|બધાં|તમામ|મુખ્ય|મહત્વના|મહત્ત્વના|આંતરિક|શરીરના|શરીરનાં|માનવ|આપણા|આપણાં)\s*(અંગો|આંગો|અંગ|અવયવો)|(અંગો|આંગો|અવયવો)\s*(વિશે|વિષે|ની|નું|ના|નાં|કયા|ક્યાં|3D|3ડી|ત્રણ ડી)|^\s*(અંગો|આંગો|અવયવો)|શરીર\S*\s*(રચના|ના ભાગ|નાં ભાગ|ના અંગ|નાં અંગ)|બોડી|ઓર્ગન|(सभी|सारे|मुख्य|प्रमुख|महत्वपूर्ण|आंतरिक|मानव|हमारे|शरीर के)\s*(अंगों|अंग)|(अंगों|अंग)\s*(के बारे|की जानकारी|का स्थान|कहाँ|3D|3डी|थ्री डी)|शरीर\S*\s*(की रचना|के भाग|के अंग|के तंत्र|कैसे)|बॉडी|ऑर्गन|માનવ શરીર|આપણું શરીર|શરીર કેવી|શરીરના અંગ|શરીરનાં અંગ|અંગતંત્ર|मानव शरीर|हमारा शरीर|शरीर कैसे|शरीर के अंग|अंग तंत्र/i],
 ["fan",/\belectric fans?\b|\bceiling fans?\b|\btable fans?\b|\bfans?\b(?!\s+(of|club|following))|પંખ|पंख|पंखा/i],["heart",/heart|cardi|blood circulation|હૃદય|હ્રદય|दिल|हृदय/i],["brain",/brain|cerebr|મગજ|मस्तिष्क|दिमाग/i],
 ["eye",/\beyes?\b|retina|આંખ|નેત્ર|आँख|आंख|नेत्र/i],["ear",/\bears?\b|eardrum|cochlea|human hearing|કાન|कान/i],["lungs",/lung|respirat|breath|ફેફસ|શ્વસન|फेफड|श्वसन/i],
 ["kidney",/kidney|excret|nephron|મૂત્રપિંડ|ઉત્સર્જન|वृक्क|गुर्द|उत्सर्जन/i],["digestive",/digest|intestin|પાચન|आंत|पाचन/i],["stomach",/stomach|gastric|જઠર|आमाशय/i],
 ["skeleton",/skeleton|skeletal|bones?\b|કંકાલ|હાડક|कंकाल|हड्डी/i],["neuron",/neuron|nerve cell|nervous system|ચેતાકોષ|ચેતાતંત્ર|तंत्रिका/i],["blood",/blood cell|\brbc|\bwbc|platelet|રક્તકણ|रक्त कोशिका/i],
 ["virus",/\bvirus\w*|corona|વાઇરસ|विषाणु|वायरस/i],["plantcell",/plant cell|વનસ્પતિ કોષ|पादप कोशिका/i],["dna",/\bdna\b|double helix|\bgenes?\b|\bgenetics?\b|ડીએનએ|डीएनए|જનીન|जीन/i],
 ["solarpanel",/solar (panel|cell|energy)|સૌર|सौर (ऊर्जा|पैनल)/i],["battery",/battery|electric cell|dry cell|\bcells? and|બેટરી|बैटरी|विद्युत सेल/i],
 ["cell",/\bcells?\b|કોષ|कोशिका/i],["generator",/generator|dynamo|electromagnetic induction|જનરેટર|जनित्र|जनरेटर/i],["motor",/\bmotor\b(?! (neuron|nerve|skill|vehicle|car|cycle|bike))|electric motor|dc motor|વિદ્યુત મોટર|મોટર(?!\s*કાર)|विद्युत मोटर|मोटर(?!\s*कार)/i],
 ["magnet",/magnet|ચુંબક|चुंबक/i],["pulley",/pulley|ગરગડી|घिरनी/i],["lever",/lever|fulcrum|see-?saw|ઉચ્ચાલન|उत्तोलक/i],
 ["solar",/solar system|planets?\b|સૂર્યમંડળ|ગ્રહો|सौर मंडल|सौरमंडल|ग्रह/i],["earth",/earth|globe|rotation|revolution|day and night|seasons|પૃથ્વી|ઋતુ|पृथ्वी|ऋतु/i],
 ["atom",/\batoms?\b|electron|proton|પરમાણુ|परमाणु/i],["plant",/photosynth|\bplants?\b|\bflower|\bleaf|leaves|પ્રકાશસંશ્લેષણ|છોડ|પાંદડ|ફૂલ|प्रकाश संश्लेषण|पौध|पत्ती|फूल/i],
 ["microscope",/microscope|સૂક્ષ્મદર્શક|माइक्रोस्कोप|सूक्ष्मदर्शी/i],["telescope",/telescope|દૂરબીન|दूरबीन/i],["volcano",/volcan|જ્વાળામુખી|ज्वालामुखी/i],
 ["windturbine",/wind (turbine|mill|energy)|windmill|પવનચક્કી|पवन चक्की/i],
 ["engine",/car engine|internal combustion|\bpiston\b|cylinder engine|\bengines?\b|એન્જિન|પિસ્ટન|इंजन|पिस्टन/i],
 ["car",/\bcars?\b|automobile|vehicle|sedan|sports car|jeep|suv|hatchback|કાર|મોટર ?કાર|ગાડી|વાહન|कार|गाड़ी|वाहन/i],
 ["airplane",/airplane|aeroplane|aircraft|jet engine|boeing|\bflight\b|વિમાન|પ્લેન|विमान|हवाई जहाज/i],
 ["rocket",/rocket|spacecraft|launch vehicle|pslv|gslv|રોકેટ|અવકાશયાન|रॉकेट|अंतरिक्ष यान/i],
 ["tajmahal",/taj\s*mahal|તાજ\s*મહેલ|તાજમહેલ|ताज\s*महल|ताजमहल/i],
 ["indiagate",/india\s*gate|ઇન્ડિયા ગેટ|इंडिया गेट/i],
 ["eiffel",/eiffel tower|એફિલ ટાવર|एफिल टॉवर/i],
 ["bridge",/suspension bridge|golden gate|\bbridges?\b|પુલ|બ્રિજ|पुल|ब्रिज/i],
 ["colosseum",/colosseum|amphitheatre|કોલોસિયમ|कोलोसियम/i],
 ["liberty",/statue of liberty|સ્ટેચ્યુ ઓફ લિબર્ટી|स्टैच्यू ऑफ लिबर्टी/i],
 ["train",/\btrains?\b|locomotive|railway|રેલવે|ટ્રેન|रेलगाड़ी|ट्रेन/i],
 ["robot",/\brobots?\b|robotics|રોબોટ|रोबोट/i],
 ["astronaut",/astronaut|spacesuit|અવકાશયાત્રી|अंतरिक्ष यात्री/i],
 ["laptop",/laptop|macbook|computer hardware|notebook pc|લેપટોપ|કમ્પ્યુટર|लैपटॉप|कंप्यूटर/i],
 ["drone",/\bdrones?\b|quadcopter|uav|ડ્રોન|ड्रोन/i],
 ["guitar",/\bguitars?\b|acoustic string|ગિટાર|गिटार/i],
 ["horse",/\bhorses?\b|equus|ઘોડ[ોા]|घोड़ा|घोड़े/i],
 ["truck",/\btrucks?\b|lorry|ટ્રક|ट्रक/i],
 ["burj",/burj\s*khalifa|skyscraper|બુર્જ ખલીફા|बुर्ज खलीफा/i],
 ["parthenon",/parthenon|doric temple|પાર્થેનોન|पार्थेनन/i],
 ["opera",/opera house|સિડની ઓપેરા|ओपेरा हाउस/i],
 ["pyramid",/great pyramid|giza|egypt\w*\s+pyramid|પિરામિડ|पिरामिड/i],
 ["ship",/\bships?\b|naval vessel|ocean liner|steamship|cargo ship|sailboat|જહાજ|નાવ|जहाज़|जहाज|नौका/i]];

// Topics whose animated 3D hero presets in kit3d.js replace the older static .glb asset:
const NOT_REALISTIC=new Set(["volcano","motor","solar","earth","atom","battery","pulley","lever","plant"]);
/** A question about a whole SYSTEM must not be shown as one organ (nervous system != one neuron, excretory system != one kidney). Only these models show a whole system. */
export const SYSTEM_OK=new Set(["body","digestive","skeleton","lungs"]);
export const SYSTEMY=/\bsystems?\b|તંત્ર|तंत्र|\bour body\b|human body|શરીર|शरीर/i;
/** "organs" of a plant/flower, sense or reproductive organs are not the whole-body model. */
export const NOT_BODY=/plant|flower|leaf|sense organs?|reproductive|vegetative|vestigial|homologous|analogous|water body|celestial|વનસ્પતિ|છોડ|ફૂલ|પુષ્પ|ઇન્દ્રિય|પ્રજનન|सम?मूलक|पौध|फूल|पुष्प|इंद्रिय|इन्द्रिय|प्रजनन|समजात/i;
export function matchTopic(q:string){for(const [k,r] of TOPIC_RX)if(r.test(q)){if(k==="body"&&NOT_BODY.test(q))continue;if(k==="lungs"&&/cellular|anaerobic|aerobic/i.test(q))continue;if(k==="cell"&&/\b(solar|electric|dry|galvanic|voltaic|fuel|prison|excel)\s+cell/i.test(q))continue;if(NOT_REALISTIC.has(k))return null;if(SYSTEMY.test(q)&&!SYSTEM_OK.has(k)&&!/\b(heart|brain|eye|ear|kidney|stomach)\b/i.test(q.replace(/system/ig,"")))return null;return k}return null}
export function langCode(language:string,q=""){if(language==="Gujarati")return"gu";if(language==="Hindi")return"hi";if(language==="English")return"en";return /[\u0A80-\u0AFF]/.test(q)?"gu":/[\u0900-\u097F]/.test(q)?"hi":"en"}

/** v22: maths questions never go to the 3D screen. They go to the step board (worked lines, graph, or a numbered sketch). */
const MATH_STRONG=/\d\s*[+\-×x*\/÷^=]\s*\(?-?\d|[a-z)]\s*[²³]|[a-z]\^\d|\b[a-z]\s*=\s*-?\d|\d\s*%|\b(lcm|hcf|gcd|l\.c\.m|h\.c\.f)\b|\b(sin|cos|tan|cot|sec|cosec)\s*\(?\s*\d|\blim\b|\bd\/dx|\bdx\b|\bintegrat|\bdifferentiat|\bderivative|\bquadratic|\bpolynomial|\bsimultaneous|\blinear equation|\bsolve for|\bfactori[sz]|\bpythagoras|\bhypotenuse|\bprobability|\bstandard deviation|\bmedian\b|\bmatri(x|ces)\b|\bdeterminant|\btrigonometr|\barithmetic progression|\bnumber line|\bsquare root|\bcube root|\bprime factor|સમીકરણ|બીજ શોધો|સરવાળો|બાદબાકી|ગુણાકાર|ભાગાકાર|અપૂર્ણાંક|દશાંશ|ટકા|ગુણોત્તર|સરેરાશ|મધ્યક|મધ્યસ્થ|બહુલક|સંભાવના|ક્ષેત્રફળ|પરિમિતિ|ઘનફળ|પૃષ્ઠફળ|ત્રિજ્યા|કર્ણ|ત્રિકોણમિતિ|સંખ્યારેખા|પૂર્ણાંક|વર્ગમૂળ|ઘનમૂળ|લસાઅ|ગુસાઅ|અવયવ|બહુપદી|દ્વિઘાત|પ્રમેય|समीकरण|हल (कीजिए|करें|करो)|प्रतिशत|अनुपात|औसत|माध्यिका|बहुलक|प्रायिकता|क्षेत्रफल|परिमाप|आयतन|पृष्ठीय|त्रिज्या|त्रिकोणमिति|संख्या रेखा|पूर्णांक|वर्गमूल|घनमूल|लघुत्तम|महत्तम|गुणनखंड|बहुपद|द्विघात|विविक्तकर|मानक विचलन|प्रमेय|सूत्र.{0,12}सिद्ध|\b(jodo|ghatao|guna|ketla thay|kitna hoga)\b|जोड़ो|घटाओ|गुणा करो|भाग दो|સરવાળો કરો|બાદ કરો|ગુ\.?\s?સા\.?\s?અ|લ\.?\s?સા\.?\s?અ|म\.?\s?स\.?\s?प|ल\.?\s?स\.?\s?प/i;
const MATH_WORD=/\b(area|perimeter|volume|surface area|circumference|radius|diameter|triangle|angles?|circle|cone|cylinder|sphere|hemisphere|cube|cuboid|prism|pyramid|fraction|decimal|percent(age)?|ratio|average|mean|mode|graph of|slope|coordinate|integer|exponent|venn|sets?|algebra|geometry|mensuration|statistics|marbles|bigger|smaller|add|subtract|multiply|divide)\b|ત્રિકોણ|ખૂણ|વર્તુળ|નળાકાર|શંકુ|ગોળો|ગોળા|અર્ધગોળ|સમઘન|લંબઘન|त्रिभुज|कोण|वृत्त|बेलन|शंकु|गोला|गोले|अर्धगोला|घनाभ|जोड़ो|घटाओ|गुणा|बड़ा है|छोटा है/i;
const NOT_MATH=/\b(atom|molecule|electron|reaction|acid|alkali|element|compound|force|velocity|acceleration|current|voltage|resistance|lens|mirror|refract|reflect|incidence|light|planet|earth|sun|moon|cell|organ|blood|heart|battle|war|empire|king|river|mountain|rain|soil|parliament|gdp|inflation|demand|binary|python|loop|ram|rom)\b|પરમાણુ|અણુ|પ્રકાશ|અરીસ|લેન્સ|પૃથ્વી|કોષ|परमाणु|अणु|प्रकाश|दर्पण|लेंस|पृथ्वी|कोशिका|बाइनरी/i;
const NOT_MATH_HARD=/\b(atom|molecule|electron|reaction|element|compound|cell|organ|blood|battle|war|empire|binary|python)\b|પરમાણુ|અણુ|કોષ|परमाणु|अणु|कोशिका/i;
export function isMath(q:string){const s=(q||"").slice(0,400).replace(/[\u0AE6-\u0AEF]/g,c=>String(c.charCodeAt(0)-0x0AE6)).replace(/[\u0966-\u096F]/g,c=>String(c.charCodeAt(0)-0x0966));/* chemistry formulas (6CO2, H2O) are not maths */if(/\b\d*(?:[A-Z][a-z]?\d*){2,}\b/.test(s.replace(/\b(HCF|LCM|GCD|AP|GP)\b/g,""))&&/[A-Z][a-z]?\d/.test(s))return false;/* a word problem: two or more numbers and a 'find / how much' ask */if((s.match(/\d+(\.\d+)?/g)||[]).length>=2&&/\b(find|calculate|how (far|many|much|long|tall|high)|what is the (total|sum|difference|product|area|volume|perimeter|length|cost|price))\b|શોધો|કેટલ[ુાી]|गणना|ज्ञात|कितन[ाेी]|निकाल/i.test(s)&&!NOT_MATH_HARD.test(s))return true;if(MATH_STRONG.test(s))return !/\b(binary|python|loop)\b|बाइनरी/i.test(s)&&!/\b[A-Z][a-z]?\d*\s*\+\s*[A-Z][a-z]?\d*\s*(->|→|=)/.test(s);return MATH_WORD.test(s)&&!NOT_MATH.test(s)&&/\d|how (to|do i) (find|calculate)|formula|prove|સૂત્ર|સાબિત|सूत्र|सिद्ध|શોધો|निकाल/i.test(s)}
/** Geometry and mensuration: a numbered sketch plus the steps reads better than formula lines alone. */
export function mathGeo(q:string){return /\b(area|perimeter|volume|surface area|circumference|radius|diameter|triangle|angle|circle|cone|cylinder|sphere|hemisphere|cube|cuboid|prism|pyramid|pythagoras|hypotenuse|shadow|tower|height of)\b|ક્ષેત્રફળ|પરિમિતિ|ઘનફળ|પૃષ્ઠફળ|ત્રિજ્યા|ત્રિકોણ|ખૂણ|વર્તુળ|નળાકાર|શંકુ|ગોળ|સમઘન|લંબઘન|ટાવર|છાયા|क्षेत्रफल|परिमाप|आयतन|पृष्ठीय|त्रिज्या|त्रिभुज|कोण|वृत्त|बेलन|शंकु|गोल|घनाभ|मीनार|छाया/i.test(q||"")}
