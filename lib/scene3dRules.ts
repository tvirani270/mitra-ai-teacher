/** Rule-based + high-detail 3D topic matcher for well-known 3D-friendly science, engineering, vehicle, and architecture topics. */
type L3="en"|"gu"|"hi";
export type RuleSpec={preset:string,title:string,params:Record<string,unknown>,labels:Record<string,string>};
export function langOf(language:string|undefined,text:string):L3{
 if(language==="Gujarati")return "gu";if(language==="Hindi")return "hi";if(language==="English")return "en";
 if(/[\u0A80-\u0AFF]/.test(text))return "gu";if(/[\u0900-\u097F]/.test(text))return "hi";return "en"}
const LBL:Record<string,Record<"gu"|"hi",Record<string,string>>>={
 planet:{gu:{earth:"પૃથ્વી",moon:"ચંદ્ર",axis:"ધરી (23.5° નમેલી)",atmosphere:"વાતાવરણ"},hi:{earth:"पृथ्वी",moon:"चंद्रमा",axis:"अक्ष (23.5° झुका)",atmosphere:"वायुमंडल"}},
 solar_system:{gu:{sun:"સૂર્ય",mercury:"બુધ",venus:"શુક્ર",earth:"પૃથ્વી",mars:"મંગળ",jupiter:"ગુરુ",saturn:"શનિ",uranus:"યુરેનસ",neptune:"નેપ્ચ્યુન",orbit:"કક્ષા"},
  hi:{sun:"सूर्य",mercury:"बुध",venus:"शुक्र",earth:"पृथ्वी",mars:"मंगल",jupiter:"बृहस्पति",saturn:"शनि",uranus:"अरुण",neptune:"वरुण",orbit:"कक्षा"}},
 bohr_atom:{gu:{nucleus:"ન્યુક્લિયસ",proton:"પ્રોટોન",neutron:"ન્યુટ્રોન",electron:"ઇલેક્ટ્રોન",shell_1:"K કક્ષા",shell_2:"L કક્ષા",shell_3:"M કક્ષા",shell_4:"N કક્ષા"},
  hi:{nucleus:"नाभिक",proton:"प्रोटॉन",neutron:"न्यूट्रॉन",electron:"इलेक्ट्रॉन",shell_1:"K कोश",shell_2:"L कोश",shell_3:"M कोश",shell_4:"N कोश"}},
 molecule:{gu:{hydrogen:"હાઇડ્રોજન (H)",oxygen:"ઓક્સિજન (O)",carbon:"કાર્બન (C)",nitrogen:"નાઇટ્રોજન (N)",chlorine:"ક્લોરિન (Cl)",sodium:"સોડિયમ (Na)",bond:"સહસંયોજક બંધ"},
  hi:{hydrogen:"हाइड्रोजन (H)",oxygen:"ऑक्सीजन (O)",carbon:"कार्बन (C)",nitrogen:"नाइट्रोजन (N)",chlorine:"क्लोरीन (Cl)",sodium:"सोडियम (Na)",bond:"सहसंयोजी बंध"}},
 dc_motor:{gu:{magnet_n:"ઉત્તર ધ્રુવ (N)",magnet_s:"દક્ષિણ ધ્રુવ (S)",coil:"ગૂંચળું",split_ring:"વિભાજિત વલય",axle:"ધરી",brush:"બ્રશ",battery:"બેટરી",current:"વિદ્યુત પ્રવાહ",field:"ચુંબકીય ક્ષેત્ર"},
  hi:{magnet_n:"उत्तरी ध्रुव (N)",magnet_s:"दक्षिणी ध्रुव (S)",coil:"कुंडली",split_ring:"विभक्त वलय",axle:"धुरी",brush:"ब्रश",battery:"बैटरी",current:"विद्युत धारा",field:"चुंबकीय क्षेत्र"}},
 bar_magnet:{gu:{north_pole:"ઉત્તર ધ્રુવ",south_pole:"દક્ષિણ ધ્રુવ",magnet:"ગજિયો ચુંબક",field_line:"ચુંબકીય ક્ષેત્ર રેખા",iron_filings:"લોખંડનો ભૂકો",compass:"હોકાયંત્ર"},
  hi:{north_pole:"उत्तरी ध्रुव",south_pole:"दक्षिणी ध्रुव",magnet:"छड़ चुंबक",field_line:"चुंबकीय क्षेत्र रेखा",iron_filings:"लोहे का बुरादा",compass:"दिक्सूचक"}},
 volcano:{gu:{crater:"જ્વાળામુખનું મુખ",magma_chamber:"મેગ્મા કોઠી",vent:"નળી (વેન્ટ)",lava:"લાવા",ash_cloud:"રાખનું વાદળ",rock_layers:"ખડકનાં સ્તરો"},
  hi:{crater:"क्रेटर",magma_chamber:"मैग्मा कक्ष",vent:"निकास नली",lava:"लावा",ash_cloud:"राख का बादल",rock_layers:"चट्टान की परतें"}},
 earth_layers:{gu:{crust:"પોપડો",mantle:"મેન્ટલ (પ્રાવાર)",outer_core:"બાહ્ય કોર",inner_core:"આંતરિક કોર"},hi:{crust:"भूपर्पटी",mantle:"मेंटल",outer_core:"बाहरी कोर",inner_core:"आंतरिक कोर"}},
 solid:{gu:{vertex:"શિરોબિંદુ",face:"પૃષ્ઠ",edge:"ધાર",length:"લંબાઈ",breadth:"પહોળાઈ",height:"ઊંચાઈ",radius:"ત્રિજ્યા",slant_height:"ત્રાંસી ઊંચાઈ",base:"પાયો"},
  hi:{vertex:"शीर्ष",face:"फलक",edge:"किनारा",length:"लंबाई",breadth:"चौड़ाई",height:"ऊँचाई",radius:"त्रिज्या",slant_height:"तिर्यक ऊँचाई",base:"आधार"}},
 car:{gu:{engine:"એન્જિન (પિસ્ટન)",radiator:"રેડિયેટર",battery:"બેટરી",wheels:"પૈડાં અને રિમ",brakes:"ડિસ્ક બ્રેક",cabin:"કેબિન અને સ્ટીયરિંગ",chassis:"ચેસિસ બોડી",lights:"LED હેડલાઇટ્સ",exhaust:"એક્ઝોસ્ટ"},
  hi:{engine:"इंजन (पिस्टन)",radiator:"रेडिएटर",battery:"बैटरी",wheels:"पहिये और रिम",brakes:"डिस्क ब्रेक",cabin:"केबिन और स्टीयरिंग",chassis:"चेसिस बॉडी",lights:"LED हेडलाइट्स",exhaust:"एग्ज़ॉस्ट"}},
 vidhansabha:{gu:{dome:"મધ્ય ગુંબજ",chamber:"વિધાનસભા ગૃહ",portico:"સ્તંભોવાળો પ્રવેશદ્વાર",wings:"વિભાગીય કચેરીઓ",steps:"ભવ્ય પગથિયાં",flag:"રાષ્ટ્રધ્વજ અને કળશ",plinth:"ચોગાન અને આધાર"},
  hi:{dome:"मुख्य गुंबद",chamber:"विधानसभा कक्ष",portico:"स्तंभ युक्त प्रवेश द्वार",wings:"प्रशासनिक विंग",steps:"भव्य सीढ़ियाँ",flag:"राष्ट्रीय ध्वज और कलश",plinth:"चबूतरा और प्रांगण"}},
 rocket:{gu:{nose:"પેલોડ નોઝ કોન",stage2:"બીજો તબક્કો",stage1:"મુખ્ય બૂસ્ટર",boosters:"સાઇડ બૂસ્ટર્સ",nozzle:"રોકેટ નોઝલ અને એક્ઝોસ્ટ",fins:"સ્થિરતા પાંખો"},
  hi:{nose:"पेलोड नोज़ कोन",stage2:"द्वितीय चरण",stage1:"मुख्य बूस्टर",boosters:"स्ट्रैप-ऑन बूस्टर",nozzle:"नोज़ल और थ्रस्ट",fins:"स्थिरता पंख"}},
 airplane:{gu:{cockpit:"કોકપિટ",fuselage:"ફ્યુઝલાજ (મુખ્ય બોડી)",wings:"મુખ્ય પાંખો",engines:"ટર્બોફેન એન્જિન",tail:"પૂંછડી (સ્ટેબિલાઇઝર)",gear:"લેન્ડિંગ ગિયર"},
  hi:{cockpit:"कॉकपिट",fuselage:"मुख्य ढाँचा (फ्यूज़लाज)",wings:"पंख (विंग्स)",engines:"टर्बोफैन इंजन",tail:"टेल स्टेबिलाइज़र",gear:"लैंडिंग गियर"}},
 taj_mahal:{gu:{dome:"મધ્ય સંગેમરમર ગુંબજ",arch:"મુખ્ય પ્રવેશ મેહરાબ",minaret:"ચાર મિનારા",chhatri:"છત્રી ગુંબજ",plinth:"સંગેમરમરનો ચબૂતરો",pool:"પરાવર્તક જળકુંડ"},
  hi:{dome:"मुख्य संगमरमर गुंबद",arch:"मुख्य मेहराब",minaret:"चार मीनारें",chhatri:"छतरी गुंबद",plinth:"संगमरमर चबूतरा",pool:"प्रतिबिंब कुंड"}},
 electric_circuit:{gu:{battery:"બેટરી સેલ (+ / -)",switch:"સ્વીચ (કળ)",bulb:"ગ્લોઇંગ બલ્બ અને ફિલામેન્ટ",wire:"તાંબાનો વાયર",current:"વિદ્યુત પ્રવાહ (ઇલેક્ટ્રોન)"},
  hi:{battery:"बैटरी सेल (+ / -)",switch:"स्विच (कुंजी)",bulb:"बल्ब और फिलामेंट",wire:"ताँबे का तार",current:"विद्युत धारा (इलेक्ट्रॉन)"}},
 water_cycle:{gu:{sun:"સૂર્યની ગરમી",ocean:"મહાસાગર (જળસંગ્રહ)",evaporation:"બાષ્પીભવન",cloud:"વાદળ અને ઘનીભવન",rain:"વરસાદ (વર્ષા)",river:"નદી અને પર્વતીય પ્રવાહ"},
  hi:{sun:"सूर्य की ऊष्मा",ocean:"महासागर",evaporation:"वाष्पीकरण",cloud:"बादल और संघनन",rain:"वर्षा (बारिश)",river:"नदी और सतही प्रवाह"}},
 photosynthesis:{gu:{sun:"સૂર્યપ્રકાશ",leaf:"પર્ણની સપાટી",chloroplast:"હરિતકણ (ક્લોરોપ્લાસ્ટ)",co2:"કાર્બન ડાયોક્સાઇડ (CO₂)",water:"મૂળ દ્વારા પાણી (H₂O)",oxygen:"ઓક્સિજન (O₂) મુક્તિ"},
  hi:{sun:"सूर्य का प्रकाश",leaf:"पत्ती की संरचना",chloroplast:"हरितलवक (क्लोरोप्लास्ट)",co2:"कार्बन डाइऑक्साइड (CO₂)",water:"जड़ों द्वारा जल (H₂O)",oxygen:"ऑक्सीजन (O₂) निष्कासन"}},
 optics:{gu:{source:"પ્રકાશ સ્રોત",lens:"કાચનો લેન્સ / પ્રિઝમ",incident:"આપાત કિરણ",refracted:"વક્રીભવન કિરણ / વર્ણપટ",focus:"કેન્દ્ર બિંદુ (ફોકસ)"},
  hi:{source:"प्रकाश स्रोत",lens:"काँच का लेंस / प्रिज्म",incident:"आपतित किरण",refracted:"अपवर्तित किरण / वर्णक्रम",focus:"फोकस बिंदु"}},
 helicopter:{gu:{rotor:"મુખ્ય રોટર બ્લેડ",cabin:"કોકપિટ અને ફ્યુઝલાજ",tail_boom:"ટેલ બૂમ અને ટેલ રોટર",skids:"લેન્ડિંગ સ્કિડ્સ",engine:"ટર્બાઇન એન્જિન"},
  hi:{rotor:"मुख्य रोटर ब्लेड",cabin:"कॉकपिट और केबिन",tail_boom:"टेल बूम और टेल रोटर",skids:"लैंडिंग स्किड्स",engine:"टर्बाइन इंजन"}},
 camera:{gu:{body:"કેમેરા બોડી અને ગ્રિપ",lens:"ઓપ્ટિકલ લેન્સ બેરલ",shutter:"શટર અને સેન્સર",viewfinder:"પેન્ટાપ્રિઝમ વ્યૂફાઇન્ડર"},
  hi:{body:"कैमरा बॉडी और ग्रिप",lens:"ऑप्टिकल लेंस बैरल",shutter:"शटर और सेंसर",viewfinder:"पेंटाप्रिज़्म व्यूफ़ाइंडर"}},
 submarine:{gu:{hull:"દબાણ હલ (પ્રેશર હલ)",ballast:"બેલાસ્ટ ટાંકીઓ (ડૂબવું/તરવું)",tower:"કૉનિંગ ટાવર અને પેરિસ્કોપ",propeller:"પ્રોપેલર અને રડર"},
  hi:{hull:"दबाव पतवार (प्रेशर हल)",ballast:"बैलास्ट टैंक (उत्प्लावन)",tower:"कॉनिंग टॉवर और पेरिस्कोप",propeller:"प्रोपेलर और रडर"}},
 speaker:{gu:{magnet:"કાયમી ચુંબક",coil:"તાંબાનું વૉઇસ કોઇલ",cone:"ડાયાફ્રામ શંકુ",basket:"સ્પીકર ફ્રેમ",spider:"સ્પાઇડર સસ્પેન્શન"},
  hi:{magnet:"स्थायी चुंबक",coil:"ताँबे की वॉयस कॉइल",cone:"डायाफ्राम शंकु",basket:"स्पीकर फ्रेम",spider:"स्पाइडर सस्पेंशन"}},
 wind_turbine:{gu:{blades:"રોટર બ્લેડ્સ (પાંખિયા)",hub:"રોટર હબ",gearbox:"ગિયરબોક્સ અને શાફ્ટ",generator:"જનરેટર અને કોઇલ",tower:"ટાવર અને આધાર"},
  hi:{blades:"रोटर ब्लेड",hub:"रोटर हब",gearbox:"गियरबॉक्स और शाफ़्ट",generator:"विद्युत जनरेटर",tower:"टावर और आधार"}},
 battery:{gu:{casing:"ઝીંક પાત્ર (−)",rod:"કાર્બન સળિયો (+)",cap:"પિત્તળ કેપ (+)",paste:"ઇલેક્ટ્રોલાઇટ પેસ્ટ",current:"ઇલેક્ટ્રોન પ્રવાહ"},
  hi:{casing:"ज़िंक पात्र (−)",rod:"कार्बन छड़ (+)",cap:"पीतल कैप (+)",paste:"इलेक्ट्रोलाइट पेस्ट",current:"विद्युत प्रवाह"}},
 pulley:{gu:{wheel:"ખાંચવાળી ગરગડી",axle:"ધરી અને ફ્રેમ",rope:"દોરડું",load:"ભાર (વજન)",effort:"પ્રયત્ન બળ"},
  hi:{wheel:"खाँचेदार पहिया",axle:"धुरी और फ़्रेम",rope:"रस्सी",load:"भार",effort:"प्रयास बल"}},
 lever:{gu:{fulcrum:"આધારબિંદુ (ફલ્ક્રમ)",beam:"ઉચ્ચાલન દંડ",load:"ભાર",effort:"પ્રયત્ન બળ"},
  hi:{fulcrum:"आलंब",beam:"उत्तोलक दंड",load:"भार",effort:"प्रयास बल"}},
 plant:{gu:{roots:"મૂળ (પાણી શોષણ)",stem:"પ્રકાંડ (થડ)",leaves:"પાંદડાં",flower:"ફૂલ અને પુંકેસર"},
  hi:{roots:"जड़ें (जल)",stem:"तना",leaves:"पत्तियाँ",flower:"फूल और पुंकेसर"}},
};
const TITLE:Record<string,Record<L3,string>>={
 planet:{en:"Earth: rotation, day and night",gu:"પૃથ્વીનું ધરીભ્રમણ: દિવસ અને રાત",hi:"पृथ्वी का घूर्णन: दिन और रात"},
 solar_system:{en:"The Solar System",gu:"સૌર મંડળ",hi:"सौर मंडल"},
 bohr_atom:{en:"Bohr Model of the Atom",gu:"બોહરનું પરમાણુ મોડેલ",hi:"बोर का परमाणु मॉडल"},
 molecule:{en:"Molecule",gu:"અણુની રચના",hi:"अणु की संरचना"},
 dc_motor:{en:"Electric Motor",gu:"વિદ્યુત મોટર",hi:"विद्युत मोटर"},
 bar_magnet:{en:"Magnetic Field Lines",gu:"ચુંબકીય ક્ષેત્ર રેખાઓ",hi:"चुंबकीय क्षेत्र रेखाएँ"},
 volcano:{en:"Volcano",gu:"જ્વાળામુખી",hi:"ज्वालामुखी"},
 earth_layers:{en:"Layers of the Earth",gu:"પૃથ્વીના સ્તરો",hi:"पृथ्वी की परतें"},
 solid:{en:"Solid Shape",gu:"ઘન આકાર",hi:"ठोस आकृति"},
 car:{en:"Automobile (Car)",gu:"મોટર કારની રચના",hi:"मोटर कार की संरचना"},
 vidhansabha:{en:"Vidhansabha (Legislative Assembly)",gu:"વિધાનસભા ભવન",hi:"विधानसभा भवन"},
 rocket:{en:"Space Launch Rocket",gu:"અવકાશ રોકેટ",hi:"अंतरिक्ष रॉकेट"},
 airplane:{en:"Commercial Aircraft",gu:"વિમાન (એરક્રાફ્ટ)",hi:"विमान (हवाई जहाज़)"},
 taj_mahal:{en:"Taj Mahal",gu:"તાજમહાલ",hi:"ताजमहल"},
 electric_circuit:{en:"Electric Circuit",gu:"વિદ્યુત પરિપથ",hi:"विद्युत परिपथ"},
 water_cycle:{en:"The Water Cycle",gu:"જળચક્ર (પાણીનું ચક્ર)",hi:"जल चक्र"},
 photosynthesis:{en:"Photosynthesis in Leaf",gu:"પ્રકાશસંશ્લેષણ",hi:"प्रकाश संश्लेषण"},
 optics:{en:"Refraction & Optics",gu:"પ્રકાશનું વક્રીભવન",hi:"प्रकाश का अपवर्तन"},
 helicopter:{en:"Helicopter Rotorcraft",gu:"હેલિકોપ્ટર",hi:"हेलीकॉप्टर"},
 camera:{en:"DSLR Camera Optics",gu:"DSLR કેમેરા અને લેન્સ",hi:"DSLR कैमरा और लेंस"},
 submarine:{en:"Submarine & Buoyancy",gu:"સબમરીન (બૅલાસ્ટ ટાંકી)",hi:"पनडुब्बी (बैलास्ट टैंक)"},
 speaker:{en:"Loudspeaker (Voice Coil)",gu:"લાઉડસ્પીકર (વૉઇસ કોઇલ)",hi:"लाउडस्पीकर (वॉयस कॉइल)"},
 wind_turbine:{en:"Wind Turbine & Generator",gu:"પવનચક્કી (વિન્ડ ટર્બાઇન)",hi:"पवन टरबाइन और जनरेटर"},
 battery:{en:"Dry Cell Battery (Cutaway)",gu:"સૂકો વિદ્યુત કોષ (બેટરી)",hi:"शुष्क सेल (बैटरी)"},
 pulley:{en:"Simple Pulley Mechanism",gu:"ગરગડી (પુલી)",hi:"घिरनी (पुली)"},
 lever:{en:"First-Class Lever",gu:"ઉચ્ચાલન (લીવર)",hi:"उत्तोलक (लीवर)"},
 plant:{en:"Flowering Plant Anatomy",gu:"ફૂલછોડની રચના",hi:"पुष्पीय पौधे की संरचना"},
};
const ELNAME:[RegExp,string][]=[[/hydrogen|હાઇડ્રોજન|हाइड्रोजन/,"H"],[/helium|હિલિયમ|हीलियम/,"He"],[/lithium|લિથિયમ|लिथियम/,"Li"],[/beryllium/,"Be"],[/boron|બોરોન|बोरॉन/,"B"],[/carbon|કાર્બન|कार्बन/,"C"],[/nitrogen|નાઇટ્રોજન|नाइट्रोजन/,"N"],[/oxygen|ઓક્સિજન|ऑक्सीजन/,"O"],[/fluorine|ફ્લોરિન|फ्लोरीन/,"F"],[/neon|નિયોન|नियॉन/,"Ne"],
 [/sodium|સોડિયમ|सोडियम/,"Na"],[/magnesium|મેગ્નેશિયમ|मैग्नीशियम/,"Mg"],[/alumin|એલ્યુમિનિયમ|एल्युमिनियम/,"Al"],[/silicon|સિલિકોન|सिलिकॉन/,"Si"],[/phosphorus|ફોસ્ફરસ|फॉस्फोरस/,"P"],[/sulph|sulfur|સલ્ફર|गंधक|सल्फर/,"S"],[/chlorine|ક્લોરિન|क्लोरीन/,"Cl"],[/argon|આર્ગોન|आर्गन/,"Ar"],[/potassium|પોટેશિયમ|पोटैशियम/,"K"],[/calcium|કેલ્શિયમ|कैल्शियम/,"Ca"]];
const SHAPE:[RegExp,string][]=[[/hemisphere|અર્ધગોળ|अर्धगोल/,"hemisphere"],[/frustum|શંકુ ?આકાર ?છેદ|छिन्नक/,"frustum"],[/cuboid|લંબઘન|घनाभ/,"cuboid"],[/\bcubes?\b|સમઘન|(^|\s)घन(\s|$)/,"cube"],[/cylind|નળાકાર|बेलन/,"cylinder"],[/\bcones?\b|શંકુ|शंकु/,"cone"],[/sphere|ગોળો|ગોળા|गोला|गोले/,"sphere"],[/pyramid|પિરામિડ|पिरामिड/,"pyramid"],[/prism|પ્રિઝમ|प्रिज्म/,"prism"]];
const D="(\\d+(?:\\.\\d+)?)";
function dimsOf(t:string,shape:string){const g=(re:RegExp)=>{const m=t.match(re);return m?+m[1]:undefined};const o:Record<string,number>={};
 const r=g(new RegExp("(?:radius|ત્રિજ્યા|त्रिज्या|\\br\\s*=)\\D{0,12}"+D));const h=g(new RegExp("(?:height|ઊંચાઈ|ऊँचाई|ऊंचाई|\\bh\\s*=)\\D{0,12}"+D));
 const a=g(new RegExp("(?:side|edge|બાજુ|ધાર|भुजा|\\ba\\s*=)\\D{0,12}"+D));const l=g(new RegExp("(?:length|લંબાઈ|लंबाई|\\bl\\s*=)\\D{0,12}"+D));const b=g(new RegExp("(?:breadth|width|પહોળાઈ|चौड़ाई|\\bb\\s*=)\\D{0,12}"+D));
 if(shape==="cube"&&a)o.a=a;if(r)o.r=r;if(h)o.h=h;if(l)o.l=l;if(b)o.b=b;for(const k in o)o[k]=Math.min(100,Math.max(.1,o[k]));return o}
const unitOf=(t:string)=>/\bmm\b/.test(t)?"mm":/\bm\b|મીટર|मीटर/.test(t)&&!/\bcm\b|સેમી|सेमी/.test(t)?"m":"cm";
export const NOT_BAR_MAGNET=/horseshoe|u[- ]?shaped magnet|electro ?magnet|solenoid|ઘોડાની નાળ|નાળ આકાર|વિદ્યુત ?ચુંબક|घोड़े की नाल|नाल (के )?आकार|विद्युत ?चुंबक/i;
export function ruleScene(q:string,topic:string,language?:string):RuleSpec|null{const r=ruleScene0(q,topic,language);return r&&r.preset==="bar_magnet"&&NOT_BAR_MAGNET.test(q+" "+(topic||""))?null:r}
function ruleScene0(q:string,topic:string,language?:string):RuleSpec|null{
 const t=(q+" "+(topic||"")).toLowerCase();const L=langOf(language,q);
 let preset="",params:Record<string,unknown>={},title="";const lab:Record<string,string>={};
 if(/solar system|સૌર ?મંડળ|સૂર્ય ?મંડળ|सौर ?(मंडल|परिवार)|saur ?mandal|order of (the )?planets|planets (of|in) (the|our) solar/.test(t))preset="solar_system";
 else if(/electric circuit|simple circuit|series circuit|parallel circuit|bulb and (switch|battery)|battery and bulb|વિદ્યુત ?પરિપથ|વિદ્યુત પરિપથ|विद्युत ?परिपथ|बिजली का परिपथ/.test(t))preset="electric_circuit";
 else if(/water ?cycle|hydrolog\w* cycle|evaporation.*condensation|જળ ?ચક્ર|જળચક્ર|પાણીનું ચક્ર|जल ?चक्र/.test(t))preset="water_cycle";
 else if(/photosynth|chloroplast|stomata|પ્રકાશ ?સંશ્લેષણ|પ્રકાશસંશ્લેષણ|હરિતકણ|प्रकाश ?संश्लेषण|क्लोरोप्लास्ट/.test(t))preset="photosynthesis";
 else if(/glass prism|dispersion of light|rainbow.*prism|refract|convex lens|concave lens|converging lens|diverging lens|પ્રિઝમ|વક્રીભવન|બહિર્ગોળ લેન્સ|અંતર્ગોળ લેન્સ|प्रिज्म|अपवर्तन|उत्तल लेंस|अवतल लेंस/.test(t)){preset="optics";params={mode:/prism|dispersion|rainbow|વર્ણપટ|પ્રિઝમ|प्रिज्म|वर्णक्रम/.test(t)?"prism":"lens"}}
 else if(/\bhelicopters?\b|chopper|rotorcraft|હેલિકોપ્ટર|हेलीकॉप्टर/.test(t))preset="helicopter";
 else if(/\b(dslr|digital\s+camera|camera\s+lens|how does a camera)\b|કેમેરા|कैमरा/.test(t))preset="camera";
 else if(/\bsubmarines?\b|ballast\s+tank|સબમરીન|पनडुब्बी/.test(t))preset="submarine";
 else if(/\b(loud ?speakers?|speakers?|voice coil|diaphragm cone)\b|લાઉડ ?સ્પીકર|સ્પીકર|लाउड ?स्पीकर|स्पीकर/.test(t))preset="speaker";
 else if(/\bwind\s+turbines?\b|\bwindmills?\b|પવન ?ચક્કી|વિન્ડ ?ટર્બાઇન|पवन ?चक्की|पवन ?टरबाइन/.test(t))preset="wind_turbine";
 else if(/\b(dry cell|galvanic cell|voltaic cell|electric cell|batter(?:y|ies))\b|બેટરી|વિદ્યુત ?કોષ|બૅટરી|बैटरी|विद्युत ?सेल|शुष्क सेल/.test(t))preset="battery";
 else if(/\bpulleys?\b|ગરગડી|પુલી|घिरनी|पुली/.test(t))preset="pulley";
 else if(/\blevers?\b|fulcrum|see-?saw|ઉચ્ચાલન|લીવર|उत्तोलक|लीवर/.test(t))preset="lever";
 else if(/\b(flowering plants?|parts of (a )?plant|plant anatomy|flower structure|rose plant|pistil|stamen)\b|ફૂલછોડ|છોડના ભાગ|પુષ્પ|पौधे के भाग|पुष्पीय पौध/.test(t))preset="plant";
 else if(/\bbohr|atomic (structure|model)|structure of (an? )?atom|electron(ic)? (shells?|config\w*|arrangement|distribution)|valency|પરમાણુ(ની| નું)? (રચના|બંધારણ|મોડેલ)|ઇલેક્ટ્રોન (રચના|વિતરણ)|परमाणु (की )?(संरचना|मॉडल)|इलेक्ट्रॉन (विन्यास|वितरण)/.test(t)){preset="bohr_atom";
  const e=ELNAME.find(([re])=>re.test(t));params={element:e?e[1]:"C"}}
 else if(/water molecule|molecule of water|\bh2o\b|પાણીના અણુ|પાણીનો અણુ|जल (का )?अणु|पानी (का )?अणु/.test(t)){preset="molecule";params={formula:"H2O"}}
 else if(/carbon dioxide|\bco2\b|કાર્બન ડાયોક્સાઇડ|कार्बन डाइऑक्साइड/.test(t)&&/molecule|structure|bond|shape|અણુ|રચના|अणु|संरचना/.test(t)){preset="molecule";params={formula:"CO2"}}
 else if(/methane|\bch4\b|મિથેન|मीथेन/.test(t)){preset="molecule";params={formula:"CH4"}}
 else if(/ammonia|\bnh3\b|એમોનિયા|अमोनिया/.test(t)&&/molecule|structure|shape|અણુ|अणु/.test(t)){preset="molecule";params={formula:"NH3"}}
 else if(/(sodium chloride|\bnacl\b).*(crystal|lattice|structure)|(crystal|lattice).*(sodium chloride|\bnacl\b)/.test(t)){preset="molecule";params={formula:"NaCl"}}
 else if(/(electric|dc|d\.c\.)\s*motor|\bmotor\b(?! (neuron|nerve|skill|vehicle|car))|વિદ્યુત મોટર|મોટર|विद्युत मोटर|मोटर/.test(t)&&!/generator|જનરેટર|जनित्र|जनरेटर/.test(t))preset="dc_motor";
 else if(/bar magnet|magnetic field lines?|field lines|iron filings|lines of (magnetic )?force|ગજિયો ચુંબક|ચુંબકીય ક્ષેત્ર|ક્ષેત્ર ?રેખા|છડ ચુંબક|छड़ चुंबक|चुंबकीय क्षेत्र|क्षेत्र रेखा/.test(t)){preset="bar_magnet";
  params=/repel|like poles|અપાકર્ષ|प्रतिकर्ष/.test(t)?{arrangement:"repel"}:/attract|unlike poles|આકર્ષ|आकर्ष/.test(t)?{arrangement:"attract"}:/compass|હોકાયંત્ર|दिक्सूचक|कम्पास/.test(t)?{compass:true}:{}}
 else if(/volcan|જ્વાળામુખી|ज्वालामुखी|jwalamukhi|\blava\b|\bmagma\b/.test(t))preset="volcano";
 else if(/day and night|day & night|rotation of (the )?earth|earth'?s rotation|earth rotates|spin of (the )?earth|axis of (the )?earth|earth'?s (axis|tilt)|tilt of (the )?earth|દિવસ (અને|ને) રાત|દિવસ-રાત|રાત અને દિવસ|પૃથ્વીનું (ધરી)?ભ્રમણ|પૃથ્વીની ધરી|दिन (और|व) रात|दिन-रात|पृथ्वी (का|की) (घूर्णन|अक्ष)/.test(t)){preset="planet";params={body:"earth"}}
 else if(/layers of (the )?earth|earth'?s (layers|interior|core|crust|structure)|interior of (the )?earth|(internal )?structure of (the )?earth|પૃથ્વીના (સ્તર|આંતરિક)|પૃથ્વીની (આંતરિક|રચના)|पृथ्वी की (परत|आंतरिक|संरचना)/.test(t))preset="earth_layers";
 else if(/\b(cars?|automobiles?|sedan|suv|car engine|internal combustion)\b|કાર(નું|ની| ના| નાં)?\b|ગાડી|મોટરકાર|(?<!\S)कार(ों| का| की| के)?(?!\S)|गाड़ी/.test(t))preset="car";
 else if(/vidhan\s*sabha|vidhansabha|legislative assembly|parliament( building| house)?|\bsansad\b|વિધાન\s*સભા|સંસદ\s*ભવન|विधान\s*सभा|संसद\s*भवन/.test(t))preset="vidhansabha";
 else if(/taj\s*mahal|તાજ\s*મહાલ|તાજમહાલ|ताज\s*महल|ताजमहल/.test(t))preset="taj_mahal";
 else if(/\b(rockets?|launch vehicle|spacecraft|pslv|gslv)\b|રોકેટ|અવકાશ યાન|रॉकेट|अंतरिक्ष यान/.test(t))preset="rocket";
 else if(/\b(aeroplanes?|airplanes?|aircrafts?|jetliner)\b|વિમાન|હવાઈ જહાજ|विमान|हवाई जहाज़|हवाई जहाज/.test(t))preset="airplane";
 else{const s=SHAPE.find(([re])=>re.test(t));if(s&&/volume|surface area|area|ઘનફળ|પૃષ્ઠફળ|ક્ષેત્રફળ|आयतन|पृष्ठीय|क्षेत्रफल|faces?|edges?|vertices|solid|shape|net\b|ઘન|ठोस|આકાર|आकृति/.test(t)){preset="solid";const dims=dimsOf(t,s[1]);params={shape:s[1],dims};
  const u=unitOf(t);if(dims.r)lab.radius="r = "+dims.r+" "+u;if(dims.h)lab.height="h = "+dims.h+" "+u;if(dims.a)lab.edge="a = "+dims.a+" "+u;if(dims.l)lab.length="l = "+dims.l+" "+u;if(dims.b)lab.breadth="b = "+dims.b+" "+u}}
 if(!preset)return null;
 title=TITLE[preset][L];if(preset==="molecule"&&L==="en")title={H2O:"Water Molecule (H₂O)",CO2:"Carbon Dioxide (CO₂)",CH4:"Methane (CH₄)",NH3:"Ammonia (NH₃)",NaCl:"Sodium Chloride Crystal"}[String(params.formula)]||title;
 if(preset==="solid"&&L==="en"){const sh=String(params.shape);title=sh.charAt(0).toUpperCase()+sh.slice(1)}
 const base=L==="en"?{}:LBL[preset][L];return {preset,title,params,labels:{...base,...lab}}}
