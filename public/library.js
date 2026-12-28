// Real CC0 models (Grab3D, CC0 1.0). Parts: [key, [u,v] front-view anchor in model bbox (0..1), en, hi, gu, extra keywords]
const P=(k,uv,en,hi,gu,kw="")=>({k,uv,n:{en,hi,gu},kw:(en+"|"+hi+"|"+gu+(kw?"|"+kw:"")).toLowerCase().split("|").filter(Boolean)});
export const LIB={
heart:{file:"heart-real",title:{en:"Human heart",hi:"मानव हृदय",gu:"માનવ હૃદય"},parts:[
 P("ra",[.3,.6],"Right atrium","दायाँ अलिंद","જમણું કર્ણક","right atrium|दाहिना आलिंद|જમણું કર્ણક"),P("la",[.7,.62],"Left atrium","बायाँ अलिंद","ડાબું કર્ણક","left atrium|बाँया अलिंद"),
 P("rv",[.38,.35],"Right ventricle","दायाँ निलय","જમણું ક્ષેપક","right ventricle"),P("lv",[.63,.35],"Left ventricle","बायाँ निलय","ડાબું ક્ષેપક","left ventricle"),
 P("valve",[.52,.62],"Valves","वाल्व","વાલ્વ","valve|कपाट|વાલ્વ"),P("septum",[.5,.32],"Septum","पट","પડદો","septum|પટ"),
 P("aorta",[.55,.9],"Aorta","महाधमनी","મહાધમની","aorta"),P("pa",[.66,.74],"Pulmonary artery","फुफ्फुसीय धमनी","ફુપ્ફુસ ધમની","pulmonary|फेफड़|ફેફસ"),P("vc",[.3,.82],"Vena cava","महाशिरा","મહાશિરા","vena cava|शिरा|શિરા")]},
brain:{file:"brain",title:{en:"Human brain",hi:"मानव मस्तिष्क",gu:"માનવ મગજ"},parts:[
 P("cerebrum",[.35,.72],"Cerebrum (frontal lobe)","प्रमस्तिष्क (अग्र पालि)","મોટું મગજ (આગળનો ખંડ)","cerebrum|frontal|प्रमस्तिष्क|बड़ा मस्तिष्क|મોટું મગજ|આગળ"),P("parietal",[.62,.93],"Parietal lobe","पार्श्व पालि","પાર્શ્વ ખંડ","parietal"),
 P("temporal",[.12,.42],"Temporal lobe","शंख पालि","શંખ ખંડ","temporal"),P("cerebellum",[.3,.2],"Cerebellum","अनुमस्तिष्क","નાનું મગજ","cerebellum|अनुमस्तिष्क|નાનું મગજ"),
 P("stem",[.5,.1],"Brain stem (medulla)","मस्तिष्क स्तंभ (मेडुला)","મગજ પ્રકાંડ (લંબમજ્જા)","brain stem|brainstem|medulla|मेडुला|लंबमज्जा|લંબમજ્જા|પ્રકાંડ")]},
eye:{file:"eye",title:{en:"Human eye",hi:"मानव आँख",gu:"માનવ આંખ"},parts:[
 P("cornea",[.5,.6],"Cornea","कॉर्निया","પારદર્શક પટલ","cornea|स्वच्छ मंडल|કોર્નિયા"),P("iris",[.35,.5],"Iris","परितारिका","કનીનિકા","iris|आइरिस|આઇરિસ"),P("pupil",[.5,.5],"Pupil","पुतली","કીકી","pupil|पुतली|કીકી"),
 P("sclera",[.75,.25],"Sclera","श्वेत पटल","શ્વેતપટલ","sclera|सफेद|સફેદ"),P("muscle",[.1,.5],"Eye muscles","आँख की मांसपेशियाँ","આંખના સ્નાયુ","muscle|मांसपेशी|સ્નાયુ"),P("nerve",[.5,.95],"Optic nerve (back)","दृष्टि तंत्रिका","દૃષ્ટિ ચેતા","optic nerve|nerve|तंत्रिका|ચેતા|retina|रेटिना|નેત્રપટલ|lens|लेंस|નેત્રમણિ")]},
cell:{file:"cell",title:{en:"Animal cell",hi:"जंतु कोशिका",gu:"પ્રાણી કોષ"},parts:[
 P("membrane",[.92,.5],"Cell membrane","कोशिका झिल्ली","કોષરસપટલ","membrane|झिल्ली|પટલ"),P("nucleus",[.55,.6],"Nucleus","केंद्रक","કોષકેન્દ્ર","nucleus|केन्द्रक|કેન્દ્ર"),
 P("mito",[.22,.65],"Mitochondria","माइटोकॉन्ड्रिया","કણાભસૂત્ર","mitochondri|powerhouse|ऊर्जा घर|શક્તિઘર"),P("er",[.42,.45],"Endoplasmic reticulum","अंतर्द्रव्यी जालिका","અંતઃકોષરસ જાળ","reticulum|er |जालिका|જાળ"),
 P("golgi",[.65,.3],"Golgi body","गॉल्जी काय","ગોલ્ગીકાય","golgi|गॉल्जी|ગોલ્ગી"),P("cyto",[.3,.3],"Cytoplasm","कोशिका द्रव्य","કોષરસ","cytoplasm|कोशिकाद्रव्य|કોષરસ")]},
plantcell:{file:"plantcell",rx:1.5708,title:{en:"Plant cell",hi:"पादप कोशिका",gu:"વનસ્પતિ કોષ"},parts:[
 P("wall",[.5,.92],"Cell wall","कोशिका भित्ति","કોષદીવાલ","cell wall|भित्ति|દીવાલ"),P("nucleus",[.52,.82],"Nucleus","केंद्रक","કોષકેન્દ્ર","nucleus|केन्द्रक"),P("vacuole",[.52,.35],"Vacuole","रिक्तिका","રસધાની","vacuole|रसधानी|રસધાની"),
 P("chloro",[.22,.5],"Chloroplasts","हरितलवक","હરિતકણ","chloroplast|हरित|હરિત"),P("cyto",[.8,.55],"Cytoplasm","कोशिका द्रव्य","કોષરસ","cytoplasm")]},
dna:{file:"dna",title:{en:"DNA double helix",hi:"DNA द्वि-कुंडली",gu:"DNA દ્વિ-કુંડલી"},parts:[P("backbone",[.2,.62],"Sugar-phosphate backbone","शर्करा-फॉस्फेट रीढ़","શર્કરા-ફોસ્ફેટ કરોડ","backbone|sugar|phosphate|शर्करा|શર્કરા"),P("bases",[.5,.5],"Base pairs (A-T, G-C)","क्षार युग्म","બેઇઝ જોડ","base|adenine|thymine|guanine|cytosine|क्षार|બેઇઝ"),P("helix",[.7,.8],"Double helix","द्वि-कुंडली","દ્વિ-કુંડલી","helix|कुंडली|કુંડલી")]},
neuron:{file:"neuron",rx:1.5708,title:{en:"Neuron",hi:"तंत्रिका कोशिका",gu:"ચેતાકોષ"},parts:[P("dend",[.08,.45],"Dendrites","द्रुमिकाएँ","શિખાતંતુ","dendrite|द्रुमिका|શિખા"),P("body",[.25,.45],"Cell body","कोशिका काय","કોષકાય","cell body|cyton|कोशिका काय|કોષકાય"),P("axon",[.64,.6],"Axon","तंत्रिकाक्ष","અક્ષતંતુ","axon|तंत्रिकाक्ष|અક્ષ"),P("myelin",[.55,.6],"Myelin sheath","माइलिन आवरण","માયેલિન આવરણ","myelin|माइलिन|માયેલિન"),P("term",[.9,.85],"Axon terminals","तंत्रिका अंत","ચેતા છેડા","terminal|synapse|अंत|છેડા")]},
lungs:{file:"lungs",title:{en:"Human lungs",hi:"मानव फेफड़े",gu:"માનવ ફેફસાં"},parts:[P("trachea",[.5,.92],"Trachea (windpipe)","श्वासनली","શ્વાસનળી","trachea|windpipe|श्वासनली|શ્વાસનળી"),P("bronchi",[.5,.66],"Bronchi","श्वसनी","શ્વાસવાહિની","bronch|श्वसनी"),P("rlung",[.2,.45],"Right lung","दायाँ फेफड़ा","જમણું ફેફસું","right lung|lung|फेफड़|ફેફસ"),P("llung",[.8,.45],"Left lung","बायाँ फेफड़ा","ડાબું ફેફસું","left lung"),P("alv",[.25,.25],"Alveoli (air sacs)","वायुकोष","વાયુકોષ્ઠ","alveol|air sac|वायुकोष|વાયુકોષ")]},
kidney:{file:"kidney",title:{en:"Kidney",hi:"वृक्क (गुर्दा)",gu:"મૂત્રપિંડ"},parts:[P("cortex",[.12,.6],"Cortex","वल्कुट","બાહ્યક","cortex|वल्कुट|બાહ્યક"),P("medulla",[.35,.72],"Medulla (pyramids)","मध्यांश","મજ્જક","medulla|pyramid|मध्यांश|મજ્જક"),P("pelvis",[.55,.5],"Renal pelvis","वृक्क श्रोणि","મૂત્રપિંડ નિવાપ","pelvis|श्रोणि|નિવાપ"),P("artery",[.85,.55],"Renal artery & vein","वृक्क धमनी और शिरा","મૂત્રપિંડ ધમની-શિરા","artery|vein|blood|धमनी|ધમની"),P("ureter",[.6,.1],"Ureter","मूत्रवाहिनी","મૂત્રવાહિની","ureter|मूत्रवाहिनी|મૂત્રવાહિની|urine|मूत्र|મૂત્ર"),P("nephron",[.3,.45],"Nephrons (filters)","नेफ्रॉन","નેફ્રોન","nephron|नेफ्रॉन|નેફ્રોન|filter|छन|ગાળ")]},
body:{file:"body",mirror:true,title:{en:"Main organs of the human body (chest and abdomen)",hi:"मानव शरीर के मुख्य अंग (छाती और पेट)",gu:"માનવ શરીરનાં મુખ્ય અંગો (છાતી અને પેટ)"},parts:[
 {...P("trachea",[.5,.9],"Trachea (windpipe)","श्वासनली","શ્વાસનળી","trachea|windpipe|श्वासनली|શ્વાસનળી"),m:/Trache/i,side:1},
 {...P("lungs",[.3,.7],"Lungs","फेफड़े","ફેફસાં","lung|breath|respirat|फेफड|श्वसन|ફેફસ|શ્વસન"),m:/Right lung superior/i,side:-1},
 {...P("heart",[.55,.7],"Heart","हृदय","હૃદય","heart|blood|pump|हृदय|दिल|રક્ત|હૃદય"),m:/Heart ventricular/i,side:1},
 {...P("liver",[.4,.55],"Liver","यकृत","યકૃત","liver|bile|यकृत|जिगर|યકૃત|પિત્ત"),m:/Liver/i,off:[-.25,0],side:-1},
 {...P("stomach",[.6,.52],"Stomach","आमाशय","જઠર","stomach|digest|आमाशय|पेट|पाचन|જઠર|પાચન"),m:/Stomach/i,side:1},
 {...P("kidneys",[.6,.42],"Kidneys (at the back)","वृक्क (पीछे)","મૂત્રપિંડ (પાછળ)","kidney|urine|excret|वृक्क|गुर्द|मूत्र|મૂત્રપિંડ|મૂત્ર"),m:/Left kidney with/i,side:1},
 {...P("small",[.5,.25],"Small intestine","छोटी आँत","નાનું આંતરડું","small intestine|absorb|छोटी आँत|छोटी आंत|નાનું આંતરડું|શોષણ"),m:/small bowel/i,off:[.1,-.15],side:1},
 {...P("large",[.3,.25],"Large intestine","बड़ी आँत","મોટું આંતરડું","large intestine|colon|बड़ी आँत|बड़ी आंत|મોટું આંતરડું"),m:/Large intestine/i,off:[-.42,0],side:-1}]},
digestive:{file:"digestive",title:{en:"Digestive system",hi:"पाचन तंत्र",gu:"પાચનતંત્ર"},parts:[P("eso",[.515,.774],"Oesophagus (food pipe)","ग्रसिका (भोजन नली)","અન્નનળી","oesophagus|esophagus|food pipe|ग्रसिका|अन्ननली|અન્નનળી"),P("liver",[.35,.70],"Liver","यकृत","યકૃત","liver|यकृत|जिगर|યકૃત"),P("stomach",[.59,.64],"Stomach","आमाशय","જઠર","stomach|आमाशय|पेट|જઠર"),P("small",[.485,.384],"Small intestine","छोटी आँत","નાનું આંતરડું","small intestine|छोटी आंत|छोटी आँत|નાનું આંતરડું"),P("large",[.305,.42],"Large intestine","बड़ी आँत","મોટું આંતરડું","large intestine|बड़ी आंत|મોટું આંતરડું|colon")]},
skeleton:{file:"skeleton",title:{en:"Human skeleton",hi:"मानव कंकाल",gu:"માનવ કંકાલ"},parts:[P("skull",[.5,.95],"Skull","खोपड़ी","ખોપરી","skull|खोपड़ी|કપાળ|ખોપરી"),P("ribs",[.5,.74],"Rib cage","पसलियाँ","પાંસળીઓ","rib|पसली|પાંસળી"),P("spine",[.5,.6],"Backbone (spine)","मेरुदंड","કરોડરજ્જુ","spine|backbone|vertebra|मेरुदंड|रीढ़|કરોડ"),P("pelvis",[.5,.5],"Pelvis","श्रोणि","નિતંબ","pelvis|hip|श्रोणि|કૂલ્હા"),P("arm",[.15,.55],"Arm bones","भुजा की हड्डियाँ","હાથનાં હાડકાં","arm|humerus|hand|भुजा|हाथ|હાથ"),P("leg",[.45,.25],"Leg bones (femur)","टाँग की हड्डियाँ","પગનાં હાડકાં","leg|femur|knee|टाँग|पैर|પગ")]},
ear:{file:"ear",title:{en:"Human ear",hi:"मानव कान",gu:"માનવ કાન"},parts:[P("pinna",[.1,.6],"Outer ear (pinna)","कर्ण पल्लव","કર્ણપલ્લવ","pinna|outer ear|कर्ण पल्लव|બાહ્ય કાન"),P("canal",[.35,.5],"Ear canal","कर्ण नलिका","કર્ણનળી","canal|नलिका|નળી"),P("drum",[.5,.5],"Eardrum","कर्ण पटह","કર્ણપટલ","eardrum|ear drum|पटह|पर्दा|પડદો"),P("ossicle",[.6,.55],"Ossicles (tiny bones)","कर्ण अस्थियाँ","કર્ણાસ્થિઓ","ossicle|hammer|anvil|stirrup|अस्थि|હાડકાં"),P("cochlea",[.85,.45],"Cochlea","कर्णावर्त","કોક્લિઆ","cochlea|कर्णावर्त|કોક્લિ"),P("nerve",[.95,.55],"Auditory nerve","श्रवण तंत्रिका","શ્રવણ ચેતા","auditory nerve|nerve|तंत्रिका|ચેતા")]},
stomach:{file:"stomach",title:{en:"Stomach",hi:"आमाशय",gu:"જઠર"},parts:[P("eso",[.55,.95],"Oesophagus","ग्रसिका","અન્નનળી","oesophagus|esophagus|ग्रसिका|અન્નનળી"),P("body",[.3,.5],"Stomach wall (gastric juice)","आमाशय भित्ति","જઠરની દીવાલ","wall|gastric|acid|hcl|अम्ल|રસ"),P("pylorus",[.92,.25],"Pylorus → small intestine","जठरनिर्गम","જઠરદ્વાર","pylorus|small intestine|छोटी आँत|આંતરડ")]},
virus:{file:"virus",title:{en:"Virus",hi:"विषाणु",gu:"વાઇરસ"},parts:[P("spike",[.5,.97],"Spike proteins","स्पाइक प्रोटीन","સ્પાઇક પ્રોટીન","spike|protein|प्रोटीन|પ્રોટીન"),P("env",[.1,.5],"Envelope","आवरण","આવરણ","envelope|coat|capsid|आवरण|આવરણ"),P("rna",[.5,.5],"Genetic material (RNA)","आनुवंशिक पदार्थ (RNA)","જનીનદ્રવ્ય (RNA)","rna|dna|genetic|आनुवंशिक|જનીન")]},
blood:{file:"blood",title:{en:"Blood cells",hi:"रक्त कोशिकाएँ",gu:"રક્તકણો"},parts:[P("rbc",[.25,.25],"Red blood cells","लाल रक्त कोशिकाएँ","રક્તકણ","red blood|rbc|haemoglobin|hemoglobin|लाल रक्त|રક્તકણ"),P("wbc",[.3,.65],"White blood cell","श्वेत रक्त कोशिका","શ્વેતકણ","white blood|wbc|श्वेत|શ્વેતકણ"),P("plt",[.42,.3],"Platelets","बिंबाणु","ત્રાકકણ","platelet|clot|बिंबाणु|ત્રાકકણ")]},
fan:{file:"fan",fan:true,title:{en:"Electric fan",hi:"बिजली का पंखा",gu:"વીજ પંખો"},parts:[
 P("cap",[0,0],"Capacitor","संधारित्र (कैपेसिटर)","કેપેસિટર","capacitor|कैपेसिटर|संधारित्र|કેપેસિટર|કન્ડેન્સર"),P("coil",[0,0],"Copper coil (winding)","ताँबे की कुंडली","તાંબાનું ગૂંચળું","coil|winding|copper|current|कुंडली|ताँबे|धारा|ગૂંચળ|તાંબ|પ્રવાહ"),
 P("stator",[0,0],"Stator (magnetic field)","स्टेटर (चुंबकीय क्षेत्र)","સ્ટેટર (ચુંબકીય ક્ષેત્ર)","stator|magnetic field|electromagnet|स्टेटर|चुंबकीय|સ્ટેટર|ચુંબક"),P("rotor",[0,0],"Rotor","रोटर","રોટર","rotor|रोटर|રોટર|shaft|शाफ्ट|ધરી"),
 P("blades",[.65,.78],"Blades","पंखुड़ियाँ (ब्लेड)","પાંખિયાં","blade|पंखुड़ी|ब्लेड|પાંખ|air|हवा|હવા"),P("guard",[.12,.8],"Guard","जाली","જાળી","guard|cage|जाली|જાળી"),P("switch",[.55,.1],"Switch & base","स्विच और आधार","સ્વીચ અને આધાર","switch|plug|स्विच|સ્વીચ")]},
ceilingfan:{file:"ceilingfan",title:{en:"Ceiling fan",hi:"छत का पंखा",gu:"છતનો પંખો"},spin:{mesh:"ceiling-fan_rotor",axis:"y",speed:6},parts:[P("motor",[.5,.43],"Motor housing","मोटर आवरण","મોટર આવરણ","motor|मोटर|મોટર|coil|कुंडली|ગૂંચળ"),P("blades",[.15,.42],"Blades","ब्लेड","પાંખિયાં","blade|ब्लेड|પાંખ"),P("rod",[.5,.85],"Down-rod","डाउनरॉड","સળિયો","rod|रॉड|સળિયો"),P("light",[.5,.28],"Light","बत्ती","લાઇટ","light|बत्ती|લાઇટ")]},
microscope:{file:"microscope",title:{en:"Compound microscope",hi:"संयुक्त सूक्ष्मदर्शी",gu:"સંયુક્ત સૂક્ષ્મદર્શક"},parts:[P("eye",[.5,.95],"Eyepiece","नेत्रिका","નેત્રકાચ","eyepiece|ocular|नेत्रिका|નેત્રકાચ"),P("tube",[.5,.75],"Body tube","नली","નળી","tube|नली|નળી"),P("obj",[.5,.55],"Objective lens","अभिदृश्यक लेंस","વસ્તુકાચ","objective|अभिदृश्यक|વસ્તુકાચ"),P("stage",[.25,.43],"Stage (slide)","मंच","મંચ","stage|slide|मंच|स्लाइड|મંચ|સ્લાઇડ"),P("knob",[.27,.32],"Focus knob","फोकस घुंडी","ફોકસ ચક્ર","knob|focus|adjust|घुंडी|ચક્ર"),P("light",[.5,.12],"Light source","प्रकाश स्रोत","પ્રકાશ સ્રોત","light|mirror|lamp|प्रकाश|दर्पण|પ્રકાશ|અરીસો"),P("base",[.15,.05],"Base","आधार","આધાર","base|आधार|આધાર")]},
solar:{file:"solar",title:{en:"Solar system",hi:"सौरमंडल",gu:"સૂર્યમંડળ"},parts:[P("sun",[.47,.62],"Sun","सूर्य","સૂર્ય","sun|सूर्य|सूरज|સૂર્ય"),P("inner",[.6,.6],"Inner planets (Mercury–Mars)","आंतरिक ग्रह","આંતરિક ગ્રહો","mercury|venus|earth|mars|बुध|शुक्र|पृथ्वी|मंगल|બુધ|શુક્ર|પૃથ્વી|મંગળ"),P("outer",[.8,.65],"Outer planets","बाहरी ग्रह","બાહ્ય ગ્રહો","jupiter|uranus|neptune|बृहस्पति|गुरु|ગુરુ|યુરેનસ"),P("saturn",[.12,.72],"Saturn (rings)","शनि","શનિ","saturn|ring|शनि|શનિ"),P("orbit",[.5,.2],"Orbits","कक्षाएँ","કક્ષાઓ","orbit|revolve|कक्षा|परिक्रमा|કક્ષા|પરિક્રમા")]},
earth:{file:"earth",title:{en:"Earth (globe)",hi:"पृथ्वी (ग्लोब)",gu:"પૃથ્વી (ગોળો)"},spin:{mesh:"globe_sphere",axis:"y",speed:.5},parts:[P("earth",[.5,.65],"Earth","पृथ्वी","પૃથ્વી","earth|पृथ्वी|પૃથ્વી|continent|ocean|महाद्वीप|महासागर|ખંડ|મહાસાગર"),P("axis",[.78,.95],"Tilted axis","झुकी हुई धुरी","નમેલી ધરી","axis|tilt|rotation|धुरी|घूर्णन|ધરી|પરિભ્રમણ"),P("equator",[.5,.55],"Equator","भूमध्य रेखा","વિષુવવૃત્ત","equator|भूमध्य|વિષુવ")]},
atom:{file:"atom",title:{en:"Atom",hi:"परमाणु",gu:"પરમાણુ"},parts:[P("nucleus",[.5,.72],"Nucleus (protons + neutrons)","नाभिक","કેન્દ્ર (ન્યુક્લિયસ)","nucleus|proton|neutron|नाभिक|प्रोटॉन|न्यूट्रॉन|કેન્દ્ર|પ્રોટોન|ન્યુટ્રોન"),P("electron",[.88,.8],"Electrons","इलेक्ट्रॉन","ઇલેક્ટ્રોન","electron|इलेक्ट्रॉन|ઇલેક્ટ્રોન"),P("shell",[.15,.6],"Orbits / shells","कक्षाएँ / कोश","કક્ષાઓ","orbit|shell|कोश|कक्षा|કક્ષા")]},
magnet:{file:"magnet",rx:1.5708,title:{en:"Magnet",hi:"चुंबक",gu:"ચુંબક"},parts:[P("north",[.15,.25],"North pole","उत्तरी ध्रुव","ઉત્તર ધ્રુવ","north|उत्तर|ઉત્તર"),P("south",[.85,.4],"South pole","दक्षिणी ध्रुव","દક્ષિણ ધ્રુવ","south|दक्षिण|દક્ષિણ"),P("clip",[.6,.15],"Attracted iron clips","आकर्षित लोहे की पिन","આકર્ષાયેલી પિન","attract|iron|pin|आकर्षित|लोहा|આકર્ષ|લોખંડ"),P("bend",[.5,.92],"Horseshoe body","नाल चुंबक","નાળ ચુંબક","horseshoe|नाल|નાળ")]},
battery:{file:"battery",title:{en:"Battery (cells)",hi:"बैटरी (सेल)",gu:"બેટરી (કોષ)"},parts:[P("pos",[.34,.92],"Positive terminal (+)","धन सिरा (+)","ધન છેડો (+)","positive|+|धन|ધન"),P("neg",[.04,.25],"Negative terminal (−)","ऋण सिरा (−)","ઋણ છેડો (−)","negative|ऋण|ઋણ"),P("body",[.6,.2],"Chemicals inside","अंदर रसायन","અંદરનાં રસાયણો","chemical|electrolyte|रसायन|રસાયણ|energy|ऊर्जा|ઊર્જા")]},
generator:{file:"generator",title:{en:"Generator",hi:"जनित्र (जनरेटर)",gu:"જનરેટર"},parts:[P("engine",[.2,.4],"Engine (turns the coil)","इंजन","એન્જિન","engine|इंजन|એન્જિન|turn|घुमा|ફેરવ"),P("tank",[.5,.88],"Fuel tank","ईंधन टंकी","બળતણ ટાંકી","fuel|petrol|diesel|ईंधन|બળતણ"),P("alt",[.45,.5],"Coil & magnets (alternator)","कुंडली और चुंबक","ગૂંચળું અને ચુંબક","coil|magnet|induction|कुंडली|चुंबक|प्रेरण|ગૂંચળ|ચુંબક|પ્રેરણ"),P("out",[.72,.38],"Output sockets","आउटपुट सॉकेट","આઉટપુટ સોકેટ","socket|output|current|electricity|बिजली|धारा|વીજળી|પ્રવાહ")]},
pulley:{file:"pulley",title:{en:"Pulley",hi:"घिरनी",gu:"ગરગડી"},spin:{mesh:"pulley_rotor",axis:"z",speed:1},parts:[P("rim",[.5,.97],"Grooved rim (rope)","खाँचेदार किनारा (रस्सी)","ખાંચવાળી કિનારી (દોરડું)","rope|groove|rim|रस्सी|खाँचा|દોરડ|ખાંચ"),P("axle",[.5,.5],"Axle","धुरी","ધરી","axle|धुरी|ધરી"),P("spoke",[.3,.6],"Wheel","पहिया","પૈડું","wheel|spoke|पहिया|પૈડું")]},
motor:{file:"motor",title:{en:"Electric motor",hi:"विद्युत मोटर",gu:"વિદ્યુત મોટર"},parts:[P("body",[.35,.55],"Stator & coil inside","स्टेटर और कुंडली","સ્ટેટર અને ગૂંચળું","stator|coil|magnet|field|स्टेटर|कुंडली|चुंबक|ગૂંચળ|ચુંબક"),P("shaft",[.95,.5],"Shaft (rotor)","शाफ्ट (रोटर)","ધરી (રોટર)","shaft|rotor|armature|शाफ्ट|रोटर|आर्मेचर|ધરી|રોટર|આર્મેચર"),P("fins",[.3,.75],"Cooling fins","शीतलन पंख","ઠંડક પાંખ","fin|cool|ठंड|ઠંડ"),P("wires",[.45,.15],"Power wires","बिजली के तार","વીજ તાર","wire|current|supply|brush|commutator|तार|धारा|ब्रश|તાર|પ્રવાહ|બ્રશ")]},
plant:{file:"plant",title:{en:"Flowering plant",hi:"पुष्पीय पौधा",gu:"ફૂલછોડ"},parts:[P("flower",[.55,.95],"Flower","फूल","ફૂલ","flower|petal|फूल|પુષ્પ|ફૂલ"),P("leaf",[.15,.42],"Leaves (photosynthesis)","पत्तियाँ (प्रकाश संश्लेषण)","પાંદડાં (પ્રકાશસંશ્લેષણ)","leaf|leaves|chlorophyll|photosynth|पत्ती|पत्तियाँ|क्लोरोफिल|પાંદડ|હરિતદ્રવ્ય"),P("stem",[.5,.3],"Stem","तना","પ્રકાંડ","stem|तना|પ્રકાંડ|થડ"),P("root",[.5,.01],"Roots (water)","जड़ें (पानी)","મૂળ (પાણી)","root|water|जड़|पानी|મૂળ|પાણી")]},
telescope:{file:"telescope",title:{en:"Telescope",hi:"दूरबीन",gu:"દૂરબીન"},parts:[P("objective",[.85,.92],"Objective lens","अभिदृश्यक लेंस","વસ્તુકાચ","objective|lens|लेंस|કાચ"),P("eyepiece",[.08,.75],"Eyepiece","नेत्रिका","નેત્રકાચ","eyepiece|नेत्रिका|નેત્રકાચ"),P("finder",[.45,.86],"Finder scope","खोजक","શોધક","finder|खोजक"),P("tripod",[.2,.2],"Tripod","तिपाई","ત્રપાઈ","tripod|stand|तिपाई|ત્રપાઈ")]},
volcano:{file:"volcano",title:{en:"Volcano",hi:"ज्वालामुखी",gu:"જ્વાળામુખી"},parts:[P("crater",[.55,.98],"Crater","क्रेटर (मुख)","મુખ (ક્રેટર)","crater|vent|मुख|क्रेटर|મુખ"),P("lava",[.75,.5],"Lava flow","लावा","લાવા","lava|magma|लावा|मैग्मा|લાવા|મેગ્મા"),P("cone",[.3,.4],"Cone (layers of rock)","शंकु (चट्टानी परतें)","શંકુ (ખડકનાં સ્તર)","cone|rock|layer|ash|चट्टान|राख|ખડક|રાખ")]},
lever:{file:"lever",title:{en:"Lever (see-saw)",hi:"उत्तोलक (सी-सॉ)",gu:"ઉચ્ચાલન (સી-સૉ)"},parts:[P("fulcrum",[.5,.25],"Fulcrum","आलंब","આધારબિંદુ","fulcrum|pivot|आलंब|આધારબિંદુ"),P("effort",[.1,.38],"Effort","आयास","પ્રયત્ન","effort|force|push|आयास|बल|પ્રયત્ન|બળ"),P("load",[.9,.72],"Load","भार","ભાર","load|weight|भार|ભાર"),P("beam",[.65,.6],"Lever arm","उत्तोलक भुजा","ઉચ્ચાલન ભુજા","arm|beam|rod|भुजा|ભુજા")]},
windturbine:{file:"windturbine",title:{en:"Wind turbine",hi:"पवन चक्की",gu:"પવનચક્કી"},spin:{mesh:"wind-turbine_rotor",axis:"z",speed:1.5},parts:[P("blades",[.2,.62],"Blades","ब्लेड","પાંખિયાં","blade|wind|हवा|पवन|પવન|હવા"),P("hub",[.5,.65],"Hub & generator","हब और जनित्र","હબ અને જનરેટર","hub|generator|nacelle|जनित्र|जनरेटर|જનરેટર"),P("tower",[.5,.3],"Tower","मीनार","ટાવર","tower|मीनार|ટાવર")]},
solarpanel:{file:"solarpanel",title:{en:"Solar panel",hi:"सौर पैनल",gu:"સૌર પેનલ"},parts:[P("cells",[.5,.72],"Solar cells","सौर सेल","સૌર કોષો","cell|sunlight|photovoltaic|सौर|सूर्य|સૌર|સૂર્ય"),P("stand",[.15,.25],"Mounting stand","स्टैंड","સ્ટેન્ડ","stand|frame|स्टैंड|ફ્રેમ")]},
car:{file:"car",ry:-1.5708,cam:[.55,.32,.92],title:{en:"Automobile (Car)",hi:"कार (ऑटोमोबाइल)",gu:"કાર (મોટરકાર)"},parts:[
 P("wheel_f",[.74,.22],"Front wheel & disc brake","अगला पहिया और ब्रेक","આગળનું પૈડું અને બ્રેક","wheel|tire|tyre|brake|caliper|rim|पहिया|ब्रेक|પૈડું|બ્રેક"),
 P("hood",[.82,.42],"Front hood & grille","बोनट और ग्रिल","બોનેટ અને ગ્રિલ","hood|bonnet|radiator|bumper|grille|બોનેટ"),
 P("cabin",[.46,.70],"Cabin, seats & steering","केबिन और स्टीयरिंग","કેબિન અને સ્ટીયરિંગ","cabin|steering|seat|interior|windshield|glass|केबिन|સ્ટીયરિંગ"),
 P("engine",[.25,.52],"Mid-engine bay & vents","इंजन बे","એન્જિન બે","engine|इंजन|એન્જિન"),
 P("wheel_r",[.22,.22],"Rear axle & drive wheel","पिछला पहिया","પાછળનું પૈડું","axle|rear|drive|पिछला")]},
engine:{file:"engine",cam:[.62,.48,.86],title:{en:"Internal Combustion Engine",hi:"आंतरिक दहन इंजन",gu:"આંતરિક દહન એન્જિન"},parts:[
 P("cylinder",[.5,.8],"Cylinder heads & valves","सिलेंडर हेड और वाल्व","સિલિન્ડર અને વાલ્વ","cylinder|piston|valve|spark|सिलेंडर|पिस्टन|સિલિન્ડર|પિસ્ટન"),
 P("crank",[.5,.42],"Crankcase & crankshaft","क्रैंकशाफ्ट","ક્રેન્કશાફ્ટ","crank|shaft|torque|bearing|ક્રૅન્ક"),
 P("flywheel",[.18,.48],"Flywheel & timing gear","फ्लाईव्हील और गियर","ફ્લાયવ્હીલ અને ગિયર","flywheel|gear|belt|timing|गियर|ગિયર"),
 P("exhaust",[.82,.6],"Exhaust manifold","एग्ज़ॉस्ट मैनिफोल्ड","એક્ઝોસ્ટ","exhaust|manifold|smoke|एग्जॉस्ट")]},
airplane:{file:"airplane",cam:[.72,.48,.82],title:{en:"Commercial Jet Airplane",hi:"जेट विमान",gu:"વિમાન (જેટ એરક્રાફ્ટ)"},parts:[
 P("cockpit",[.86,.45],"Cockpit & nose cone","कॉकपिट","કોકપિટ","cockpit|pilot|nose|कॉकपिट|કોકપિટ"),
 P("wing",[.42,.42],"Aerofoil wings (lift)","पंख (लिफ्ट)","પાંખો (લિફ્ટ)","wing|lift|aileron|flap|पंख|પાંખ"),
 P("turbine",[.52,.28],"Turbofan jet engine","जेट टर्बाइन इंजन","જેટ એન્જિન","engine|turbine|thrust|jet|टर्बाइन|એન્જિન"),
 P("tail",[.12,.72],"Tail fin & stabilisers","पूंछ (स्टेबलाइज़र)","પૂંછડી (ફિન)","tail|rudder|elevator|stabiliser|पूंछ")]},
rocket:{file:"rocket",cam:[.55,.32,.90],fit:.95,title:{en:"Space Rocket",hi:"अंतरिक्ष रॉकेट",gu:"અવકાશ રોકેટ"},parts:[
 P("nose",[.28,.55],"Payload fairing (nose cone)","पेलोड शंकु","પેલોડ કોન","nose|payload|satellite|fairing|पेलोड"),
 P("body",[.52,.50],"Fuel & oxidiser tanks","ईंधन टैंक","બળતણ ટાંકી","fuel|oxidiser|tank|body|ईंधन|બળતણ"),
 P("nozzle",[.72,.36],"Rocket engine & nozzle","रॉकेट इंजन व नोजल","રોકેટ નોઝલ","nozzle|thrust|exhaust|fin|इंजन|નોઝલ")]},
tajmahal:{file:"tajmahal",cam:[.68,.38,.85],title:{en:"Taj Mahal Architecture",hi:"ताजमहल की वास्तुकला",gu:"તાજમહેલનું સ્થાપત્ય"},parts:[
 P("dome",[.5,.78],"Central onion dome & finial","मुख्य गुंबद","મુખ્ય ગુંબજ","dome|finial|marble|गुंबद|ગુંબજ"),
 P("iwan",[.5,.46],"Grand pishtaq (central arch)","मुख्य मेहराब","મુખ્ય કમાન","arch|iwan|pishtaq|entrance|मेहराब|કમાન"),
 P("minaret",[.16,.62],"Four corner minarets","चार मीनारें","ચાર મિનારા","minaret|tower|मीनार|મિનારા")]},
indiagate:{file:"indiagate",cam:[.58,.30,.88],fit:.40,title:{en:"India Gate",hi:"इंडिया गेट",gu:"ઇન્ડિયા ગેટ"},parts:[
 P("arch",[.5,.45],"Triumphal sandstone arch","मुख्य मेहराब","મુખ્ય કમાન","arch|sandstone|gate|मेहराब|કમાન"),
 P("cornice",[.5,.62],"Inscribed dome & cornice","शिखर और छतरी","શિખર","dome|cornice|inscription|नाम")]},
eiffel:{file:"eiffel",cam:[.62,.35,.88],title:{en:"Eiffel Tower",hi:"एफिल टॉवर",gu:"એફિલ ટાવર"},parts:[
 P("base",[.5,.2],"Four arched iron legs","चार लोहे के आधार स्तंभ","ચાર લોખંડના પાયા","base|arch|pillars|iron"),
 P("deck",[.5,.55],"Observation decks","अवलोकन डेक","ઓબ્ઝર્વેશન ડેક","deck|level|platform"),
 P("spire",[.5,.92],"Lattice spire & antenna","शीर्ष और एंटीना","શિખર અને એન્ટેના","spire|antenna|top")]},
bridge:{file:"bridge",cam:[.72,.32,.80],fit:.46,title:{en:"Suspension Bridge",hi:"झूला पुल (सस्पेंशन ब्रिज)",gu:"સસ્પેન્શન બ્રિજ (પુલ)"},parts:[
 P("towers",[.34,.66],"Steel pylons (towers)","मुख्य स्तंभ (टॉवर)","મુખ્ય ટાવર","tower|pylon|pillar|स्तंभ|ટાવર"),
 P("cables",[.52,.52],"Main suspension cables","मुख्य केबल","મુખ્ય કેબલ","cable|wire|tension|केबल|કેબલ"),
 P("deck",[.65,.34],"Roadway deck & suspenders","सड़क डेक","રોડવે ડેક","deck|road|span|सड़क|રોડ")]},
colosseum:{file:"colosseum",cam:[.68,.48,.82],title:{en:"Roman Colosseum",hi:"रोमन कोलोसियम",gu:"રોમન કોલોસિયમ"},parts:[
 P("facade",[.78,.58],"Tiered arched facade","मेहराबदार बाहरी दीवार","કમાનવાળી દીવાલ","arch|facade|columns|tier"),
 P("arena",[.5,.32],"Central arena & seating","अखाड़ा और दर्शक दीर्घा","અખાડો અને બેઠક","arena|seating|ellipse")]},
liberty:{file:"liberty",cam:[.45,.28,.92],title:{en:"Statue of Liberty",hi:"स्टैच्यू ऑफ लिबर्टी",gu:"સ્ટેચ્યુ ઓફ લિબર્ટી"},parts:[
 P("torch",[.45,.89],"Torch & raised arm","मशाल","મશાલ","torch|flame|freedom"),
 P("crown",[.52,.78],"Seven-ray crown","मुकुट","મુગટ","crown|rays|head"),
 P("pedestal",[.5,.22],"Granite pedestal","आधार स्तंभ","આધાર સ્તંભ","pedestal|base|tablet")]},
train:{file:"train",cam:[.75,.42,.82],title:{en:"Railway Locomotive",hi:"रेल इंजन (ट्रेन)",gu:"રેલવે ટ્રેન"},parts:[
 P("loco",[.72,.5],"Locomotive & boiler","रेल इंजन","એન્જિન","engine|locomotive|boiler|smoke"),
 P("wheels",[.5,.18],"Coupled steel wheels","लोहे के पहिए","લોખંડનાં પૈડાં","wheel|track|rail|axle")]},
robot:{file:"robot",cam:[.48,.28,.92],title:{en:"Robotics & Humanoid",hi:"रोबोटिक्स (रोबोट)",gu:"રોબોટ"},parts:[
 P("head",[.5,.85],"Sensors & vision head","सेंसर और कैमरा","સેન્સર અને કેમેરા","sensor|head|vision|camera"),
 P("joints",[.3,.55],"Servo actuators & arms","मोटर जोड़ (भुजाएँ)","રોબોટ હાથ","arm|servo|actuator|motor|joint")]},
astronaut:{file:"astronaut",cam:[.45,.28,.92],title:{en:"Space Suit (Astronaut)",hi:"अंतरिक्ष यात्री का सूट",gu:"અવકાશયાત્રીનો સૂટ"},parts:[
 P("helmet",[.5,.86],"Gold-tinted visor helmet","हेलमेट और वाइज़र","હેલ્મેટ અને વાઇઝર","helmet|visor|oxygen"),
 P("pack",[.25,.6],"Life support backpack","जीवन रक्षक प्रणाली","લાઇફ સપોર્ટ બેકપેક","backpack|plss|oxygen|suit")]},
laptop:{file:"laptop",cam:[.48,.42,.88],title:{en:"Laptop Computer",hi:"लैपटॉप कंप्यूटर",gu:"લેપટોપ કમ્પ્યુટર"},parts:[
 P("screen",[.5,.72],"Retina display screen","स्क्रीन (डिस्प्ले)","ડિસ્પ્લે સ્ક્રીન","screen|display|lcd|led|pixel|स्क्रीन|સ્ક્રીન"),
 P("keyboard",[.5,.32],"Keyboard & trackpad","कीबोर्ड और ट्रैकपैड","કીબોર્ડ અને ટ્રેકપેડ","keyboard|key|trackpad|cpu|ram|chip|कीबोर्ड|કીબોર્ડ")]},
drone:{file:"drone",cam:[.68,.46,.82],title:{en:"Quadcopter Drone",hi:"क्वाडकॉप्टर ड्रोन",gu:"ડ્રોન (ક્વાડકોપ્ટર)"},parts:[
 P("rotors",[.22,.62],"Brushless rotors & propellers","प्रोपेलर (पंख)","રોટર અને પ્રોપેલર","rotor|propeller|blade|motor|lift"),
 P("camera",[.5,.35],"Gimbal optical camera","कैमरा और सेंसर","કેમેરા અને સેન્સર","camera|gimbal|sensor|battery|battery")]},
guitar:{file:"guitar",fit:1.3,cam:[.48,.24,.94],title:{en:"Acoustic / Electric Guitar",hi:"गिटार (संगीत वाद्ययंत्र)",gu:"ગિટાર (સંગીત સાધન)"},parts:[
 P("body",[.5,.34],"Resonant body & bridge","गिटार बॉडी और ब्रिज","મુખ્ય બોડી અને બ્રિજ","body|resonance|vibration|sound|bridge|pickup"),
 P("neck",[.5,.78],"Fretboard, neck & strings","फ़्रेटबोर्ड और तार","ફ્રેટબોર્ડ અને તાર","neck|fret|string|chord|vibration|tuning")]},
horse:{file:"horse",fit:.62,cam:[.68,.26,.84],title:{en:"Equus (Horse Anatomy)",hi:"घोड़ा (शारीरिक संरचना)",gu:"ઘોડો (પ્રાણી રચના)"},parts:[
 P("head",[.78,.72],"Head, sensory organs & mane","सिर और गर्दन","માથું અને ગરદન","head|neck|mane|skull"),
 P("limbs",[.45,.28],"Hooves & muscular limbs","पैर और खुर","પગ અને સ્નાયુ","leg|limb|hoof|muscle|run")]},
truck:{file:"truck",cam:[.72,.38,.82],title:{en:"Heavy Utility Truck",hi:"ट्रक (भारी वाहन)",gu:"ટ્રક (ભારે વાહન)"},parts:[
 P("cab",[.28,.48],"Driver cabin & windshield","ड्राइवर केबिन","ડ્રાઇવર કેબિન","cab|cabin|steering|headlight"),
 P("cargo",[.68,.60],"Cargo body & chassis","कार्गो बॉडी","કાર્ગો બોડી","cargo|axle|wheel|suspension")]},
burj:{file:"burj",fit:.92,cam:[.55,.28,.90],title:{en:"Burj Khalifa Skyscraper",hi:"बुर्ज खलीफा",gu:"બુર્જ ખલીફા"},parts:[
 P("tiers",[.5,.42],"Y-shaped structural tiers","वाई-आकार संरचना","વાય-આકાર માળખું","tier|wind|concrete|core"),
 P("spire",[.5,.92],"Telescopic steel spire","स्टील शिखर","સ્ટીલ શિખર","spire|height|top|antenna")]},
parthenon:{file:"parthenon",cam:[.68,.38,.84],title:{en:"The Parthenon (Classical Temple)",hi:"पार्थेनन (प्राचीन वास्तुकला)",gu:"પાર્થેનોન સ્થાપત્ય"},parts:[
 P("columns",[.5,.46],"Doric colonnade & entablature","डोरिक स्तंभ","ડોરિક સ્તંભો","column|doric|pillar|portico"),
 P("pediment",[.5,.74],"Sculpted pediment & roof","त्रिकोणीय पेडिमेंट","ત્રિકોણાકાર શિખર","pediment|roof|marble|frieze")]},
opera:{file:"opera",cam:[.72,.44,.80],title:{en:"Sydney Opera House",hi:"सिडनी ओपेरा हाउस",gu:"સિડની ઓપેરા હાઉસ"},parts:[
 P("shells",[.5,.66],"Interlocking precast roof shells","सीपदार गुंबद छत","શંખ આકારની છત","shell|vault|arch|concrete"),
 P("podium",[.5,.26],"Granite harbour podium","आधार चबूतरा","આધાર મંચ","podium|base|stage|hall")]},
pyramid:{file:"pyramid",cam:[.70,.42,.82],title:{en:"Great Pyramid of Giza",hi:"गीज़ा का महान पिरामिड",gu:"ગિઝાનો મહાન પિરામિડ"},parts:[
 P("slope",[.5,.52],"Stepped limestone casing faces","चूना पत्थर की ढलान","ચૂનાના પથ્થરની બાજુઓ","limestone|face|slope|angle"),
 P("base",[.5,.18],"Square aligned foundation","चौकोर आधार","ચોરસ પાયો","base|chamber|apex")]},
ship:{file:"ship",cam:[.76,.40,.82],title:{en:"Ocean Vessel / Ship",hi:"समुद्री जहाज़",gu:"દરિયાઈ જહાજ (શિપ)"},parts:[
 P("hull",[.5,.28],"Hydrodynamic hull & bow","जहाज़ का पतवार (हल)","જહાજનું હલ અને મોખરો","hull|bow|buoyancy|float|waterline"),
 P("bridge",[.45,.66],"Superstructure & bridge","ब्रिज व रडार मस्तूल","કમાન્ડ બ્રિજ અને રડાર","bridge|radar|deck|mast")]}
};
export const TOPIC_RX=[
 ["body",/human body|our body|(your|the|whole) body (work|function)|how (does|do) (the |our |your )?body|body (organs?|systems?)|organ systems?|internal organs|organs of (the )?(human )?body|major organs|(all|main|major|important|various|different|vital|internal|human|body|our)( the)? organs|organs (of|in) (the |our |a |your )?(human )?body|body parts|parts of (the |our |a )?(human )?body|organs?\b(?=[^.?!]*\b(3d|three.?d|layout|model|position|location|placed|where)\b)|^\s*(all |the )?organs\b|(સૌથી|બધા|બધાં|તમામ|મુખ્ય|મહત્વના|મહત્ત્વના|આંતરિક|શરીરના|શરીરનાં|માનવ|આપણા|આપણાં)\s*(અંગો|આંગો|અંગ|અવયવો)|(અંગો|આંગો|અવયવો)\s*(વિશે|વિષે|ની|નું|ના|નાં|કયા|ક્યાં|3D|3ડી|ત્રણ ડી)|^\s*(અંગો|આંગો|અવયવો)|શરીર\S*\s*(રચના|ના ભાગ|નાં ભાગ|ના અંગ|નાં અંગ)|બોડી|ઓર્ગન|(सभी|सारे|मुख्य|प्रमुख|महत्वपूर्ण|आंतरिक|मानव|हमारे|शरीर के)\s*(अंगों|अंग)|(अंगों|अंग)\s*(के बारे|की जानकारी|का स्थान|कहाँ|3D|3डी|थ्री डी)|शरीर\S*\s*(की रचना|के भाग|के अंग|के तंत्र|कैसे)|बॉडी|ऑर्गन|માનવ શરીર|આપણું શરીર|શરીર કેવી|શરીરના અંગ|શરીરનાં અંગ|અંગતંત્ર|मानव शरीर|हमारा शरीर|शरीर कैसे|शरीर के अंग|अंग तंत्र/i],
 ["fan",/\bfans?\b|ceiling fan|table fan|પંખ|पंख|पंखा/i],["heart",/heart|cardi|blood circulation|હૃદય|હ્રદય|दिल|हृदय/i],["brain",/brain|cerebr|મગજ|मस्तिष्क|दिमाग/i],
 ["eye",/\beyes?\b|retina|આંખ|નેત્ર|आँख|आंख|नेत्र/i],["ear",/\bears?\b|hearing|cochlea|કાન|कान/i],["lungs",/lung|respirat|breath|ફેફસ|શ્વસન|फेफड|श्वसन/i],
 ["kidney",/kidney|excret|nephron|મૂત્રપિંડ|ઉત્સર્જન|वृक्क|गुर्द|उत्सर्जन/i],["digestive",/digest|intestin|પાચન|आंत|पाचन/i],["stomach",/stomach|gastric|જઠર|आमाशय/i],
 ["skeleton",/skeleton|skeletal|bones?\b|કંકાલ|હાડક|कंकाल|हड्डी/i],["neuron",/neuron|nerve cell|nervous|ચેતાકોષ|ચેતાતંત્ર|तंत्रिका/i],["blood",/blood cell|\brbc|\bwbc|platelet|રક્તકણ|रक्त कोशिका/i],
 ["virus",/\bvirus\w*|corona|વાઇરસ|विषाणु|वायरस/i],["plantcell",/plant cell|વનસ્પતિ કોષ|पादप कोशिका/i],["dna",/\bdna\b|double helix|\bgenes?\b|\bgenetics?\b|ડીએનએ|डीएनए|જનીન|जीन/i],
 ["cell",/\bcells?\b|કોષ|कोशिका/i],["generator",/generator|dynamo|electromagnetic induction|જનરેટર|जनित्र|जनरेटर/i],["motor",/\bmotor\b(?! (neuron|nerve|skill|vehicle|car|cycle|bike))|electric motor|dc motor|વિદ્યુત મોટર|મોટર(?!\s*કાર)|विद्युत मोटर|मोटर(?!\s*कार)/i],
 ["magnet",/magnet|ચુંબક|चुंबक/i],["battery",/battery|electric cell|\bcells? and|બેટરી|बैटरी|विद्युत सेल/i],["pulley",/pulley|ગરગડી|घिरनी|घिरनी/i],["lever",/lever|fulcrum|see-?saw|ઉચ્ચાલન|उत्तोलक/i],
 ["solar",/solar system|planets?\b|સૂર્યમંડળ|ગ્રહો|सौर मंडल|सौरमंडल|ग्रह/i],["earth",/earth|globe|rotation|revolution|day and night|seasons|પૃથ્વી|ઋતુ|पृथ्वी|ऋतु/i],
 ["atom",/\batoms?\b|electron|proton|પરમાણુ|परमाणु/i],["plant",/photosynth|\bplants?\b|\bflower|\bleaf|leaves|પ્રકાશસંશ્લેષણ|છોડ|પાંદડ|ફૂલ|प्रकाश संश्लेषण|पौध|पत्ती|फूल/i],
 ["microscope",/microscope|સૂક્ષ્મદર્શક|माइक्रोस्कोप|सूक्ष्मदर्शी/i],["telescope",/telescope|દૂરબીન|दूरबीन/i],["volcano",/volcan|જ્વાળામુખી|ज्वालामुखी/i],
 ["windturbine",/wind (turbine|mill|energy)|windmill|પવનચક્કી|पवन चक्की/i],["solarpanel",/solar (panel|cell|energy)|સૌર|सौर (ऊर्जा|पैनल)/i],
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
