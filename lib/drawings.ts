/** Hand-made whiteboard templates for common textbook topics (instant, no AI call, always correct). */
type Lang="gu"|"hi"|"en";
const T=(l:Lang,gu:string,hi:string,en:string)=>l==="gu"?gu:l==="hi"?hi:en;
type P=Record<string,any>;

/** Onion peel / plant cells: brick-like grid, then wall, membrane, cytoplasm, nucleus, vacuole. */
export function onionCellDrawing(l:Lang){
 const W="#86efac",M="#fbbf24",N="#c084fc",V="#93c5fd";
 const rows=[{y:70,xs:[[40,200],[200,360],[360,520]]},{y:195,xs:[[40,120],[120,280],[280,440],[440,520]]},{y:320,xs:[[40,200],[200,360],[360,520]]}];
 const prims:P[]=[];let i=0;
 const focus={x1:280,y1:195,x2:440,y2:320};
 for(const r of rows)for(const [a,b] of r.xs){const f=a===focus.x1&&r.y===focus.y1;const y1=r.y,y2=r.y+125;
  prims.push({id:"w"+i,kind:"rect",x:a,y:y1,x2:b,y2,stroke:W,strokeWidth:f?5:3.5,fill:f?"#86efac1f":"#86efac10",step:"s1"});
  prims.push({id:"m"+i,kind:"rect",x:a+8,y:y1+8,x2:b-8,y2:y2-8,stroke:M,strokeWidth:1.6,fill:"none",dash:"6 4",step:"s2"});
  prims.push({id:"c"+i,kind:"rect",x:a+10,y:y1+10,x2:b-10,y2:y2-10,stroke:"none",fill:"#fde68a14",step:"s3"});
  const w=b-a;if(w>100)prims.push({id:"v"+i,kind:"ellipse",x:(a+b)/2+8,y:y1+68,rx:w*0.28,ry:32,stroke:V,strokeWidth:1.5,fill:"#93c5fd2e",step:"s5"});
  prims.push({id:"n"+i,kind:"circle",x:a+(w>100?30:w/2),y:y1+(w>100?40:62),r:w>100?15:11,stroke:N,strokeWidth:2,fill:"#c084fc66",step:"s4"});
  i++}
 const lx=655,lab=(id:string,y:number,text:string,to:[number,number],c:string,step:string)=>{prims.push({id:id+"L",kind:"line",x1:lx-78,y1:y,x2:to[0],y2:to[1],stroke:c,strokeWidth:2,step});prims.push({id:id+"T",kind:"label",x:lx,y,text,fill:c,fontSize:26,step})};
 lab("wall",95,T(l,"કોષદીવાલ","कोशिका भित्ति","Cell wall"),[436,200],W,"s1");
 lab("mem",175,T(l,"કોષપટલ","कोशिका झिल्ली","Cell membrane"),[430,226],M,"s2");
 lab("cyt",255,T(l,"કોષરસ","कोशिकाद्रव्य","Cytoplasm"),[420,300],"#fde68a","s3");
 lab("nuc",335,T(l,"કોષકેન્દ્ર","केंद्रक","Nucleus"),[321,236],N,"s4");
 lab("vac",415,T(l,"રસધાની","रिक्तिका","Vacuole"),[378,262],V,"s5");
 prims.push({id:"sum",kind:"label",x:280,y:478,text:T(l,"ઈંટોની દીવાલ જેવા કોષો","ईंटों की दीवार जैसी कोशिकाएँ","Cells packed like bricks"),fill:"#e5e7eb",fontSize:24,step:"s6"});
 const steps=[
  {id:"s1",label:T(l,"કોષદીવાલ","कोशिका भित्ति","Cell wall"),caption:T(l,"ડુંગળીના પડમાં કોષો ઈંટોની જેમ ગોઠવાયેલા છે; દરેકની ફરતે મજબૂત કોષદીવાલ છે.","प्याज की झिल्ली में कोशिकाएँ ईंटों की तरह जमी हैं; हर एक के चारों ओर मज़बूत कोशिका भित्ति है।","Onion peel cells sit side by side like bricks, each inside a firm cell wall."),keywords:["wall","દીવાલ","भित्ति","ईंट","ઈંટ","brick"]},
  {id:"s2",label:T(l,"કોષપટલ","कोशिका झिल्ली","Cell membrane"),caption:T(l,"દીવાલની અંદર પાતળું કોષપટલ છે.","भित्ति के अंदर पतली कोशिका झिल्ली होती है।","Just inside the wall is the thin cell membrane."),keywords:["membrane","પટલ","झिल्ली"]},
  {id:"s3",label:T(l,"કોષરસ","कोशिकाद्रव्य","Cytoplasm"),caption:T(l,"કોષની અંદર જેલી જેવો કોષરસ ભરેલો છે.","कोशिका के अंदर जेली जैसा कोशिकाद्रव्य भरा है।","The cell is filled with jelly-like cytoplasm."),keywords:["cytoplasm","કોષરસ","कोशिकाद्रव्य"]},
  {id:"s4",label:T(l,"કોષકેન્દ્ર","केंद्रक","Nucleus"),caption:T(l,"દરેક કોષમાં ઘાટું ગોળ કોષકેન્દ્ર દેખાય છે.","हर कोशिका में गहरा गोल केंद्रक दिखता है।","Each cell has a dark round nucleus."),keywords:["nucleus","કેન્દ્ર","केंद्रक"]},
  {id:"s5",label:T(l,"રસધાની","रिक्तिका","Vacuole"),caption:T(l,"વચ્ચે મોટી રસધાની હોય છે.","बीच में बड़ी रिक्तिका होती है।","In the middle is a large vacuole."),keywords:["vacuole","રસધાની","रिक्तिका"]},
  {id:"s6",label:T(l,"સારાંશ","सारांश","Summary"),caption:T(l,"આમ ડુંગળીનું પડ ઘણા કોષોનું બનેલું છે.","इस तरह प्याज की झिल्ली कई कोशिकाओं से बनी है।","So the onion peel is made of many cells."),keywords:["summary","સારાંશ","सारांश","બનેલ","बनी"]}];
 return{template:"drawing",title:T(l,"ડુંગળીના પડના કોષો","प्याज की झिल्ली की कोशिकाएँ","Onion peel cells"),topic:"onion-cell",viewBox:"0 0 800 520",steps,primitives:prims};
}

/** Photosynthesis: a real leaf with sunlight, water, CO2 in, O2 out and glucose. */
export function leafDrawing(l:Lang){
 const G="#86efac",Y="#fbbf24",B="#93c5fd",Wt="#e5e7eb",P="#f9a8d4";
 const prims:P[]=[
  {id:"leaf",kind:"path",d:"M170,330 C200,180 380,110 560,150 C540,300 360,390 170,330 Z",stroke:G,strokeWidth:4,fill:"#22c55e40",step:"s1"},
  {id:"mid",kind:"path",d:"M170,330 C300,280 430,210 556,152",stroke:G,strokeWidth:2.5,fill:"none",step:"s1"},
  {id:"v1",kind:"line",x1:280,y1:286,x2:300,y2:200,stroke:G,strokeWidth:1.6,step:"s1"},
  {id:"v2",kind:"line",x1:380,y1:236,x2:410,y2:160,stroke:G,strokeWidth:1.6,step:"s1"},
  {id:"v3",kind:"line",x1:300,y1:276,x2:330,y2:340,stroke:G,strokeWidth:1.6,step:"s1"},
  {id:"v4",kind:"line",x1:410,y1:220,x2:450,y2:290,stroke:G,strokeWidth:1.6,step:"s1"},
  {id:"stem",kind:"path",d:"M170,330 C150,380 130,430 120,490",stroke:"#a3e635",strokeWidth:5,fill:"none",step:"s1"},
  {id:"leafT",kind:"label",x:420,y:385,text:T(l,"પર્ણ","पत्ती","Leaf"),fill:G,fontSize:26,step:"s1"},
  {id:"sun",kind:"circle",x:95,y:90,r:38,stroke:Y,strokeWidth:3,fill:"#fbbf2466",step:"s2"},
  {id:"r1",kind:"arrow",x1:140,y1:115,x2:255,y2:200,stroke:Y,strokeWidth:3,step:"s2"},
  {id:"r2",kind:"arrow",x1:130,y1:140,x2:220,y2:255,stroke:Y,strokeWidth:3,step:"s2"},
  {id:"sunT",kind:"label",x:110,y:175,text:T(l,"સૂર્યપ્રકાશ","सूर्य का प्रकाश","Sunlight"),fill:Y,fontSize:24,step:"s2"},
  {id:"w1",kind:"arrow",x1:120,y1:500,x2:162,y2:345,stroke:B,strokeWidth:3,step:"s3"},
  {id:"wT",kind:"label",x:255,y:420,text:T(l,"પાણી (H₂O)","पानी (H₂O)","Water (H₂O)"),fill:B,fontSize:24,step:"s3"},
  {id:"c1",kind:"arrow",x1:760,y1:110,x2:565,y2:170,stroke:Wt,strokeWidth:3,step:"s4"},
  {id:"cT",kind:"label",x:690,y:80,text:"CO₂",fill:Wt,fontSize:28,step:"s4"},
  {id:"chl",kind:"dot",x:340,y:250,r:7,stroke:"#4ade80",step:"s5"},{id:"chl2",kind:"dot",x:500,y:180,r:7,stroke:"#4ade80",step:"s5"},{id:"chl3",kind:"dot",x:260,y:300,r:7,stroke:"#4ade80",step:"s5"},
  {id:"chlT",kind:"label",x:360,y:300,text:T(l,"હરિતદ્રવ્ય","क्लोरोफिल","Chlorophyll"),fill:"#bbf7d0",fontSize:22,step:"s5"},
  {id:"gl",kind:"label",x:420,y:210,text:T(l,"ગ્લુકોઝ","ग्लूकोज़","Glucose"),fill:P,fontSize:24,step:"s5"},
  {id:"o1",kind:"arrow",x1:530,y1:250,x2:720,y2:300,stroke:"#67e8f9",strokeWidth:3,step:"s6"},
  {id:"oT",kind:"label",x:700,y:340,text:"O₂",fill:"#67e8f9",fontSize:28,step:"s6"},
  {id:"eq",kind:"label",x:480,y:492,text:"6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂",fill:Wt,fontSize:22,step:"s7"}];
 const steps=[
  {id:"s1",label:T(l,"પર્ણ","पत्ती","Leaf"),caption:T(l,"પર્ણ છોડનું રસોડું છે.","पत्ती पौधे की रसोई है।","The leaf is the plant's kitchen."),keywords:["leaf","પર્ણ","પાંદડ","पत्ती","पत्त"]},
  {id:"s2",label:T(l,"સૂર્યપ્રકાશ","प्रकाश","Sunlight"),caption:T(l,"સૂર્યપ્રકાશ ઊર્જા આપે છે.","सूर्य का प्रकाश ऊर्जा देता है।","Sunlight gives the energy."),keywords:["sun","light","સૂર્ય","પ્રકાશ","सूर्य","प्रकाश"]},
  {id:"s3",label:T(l,"પાણી","पानी","Water"),caption:T(l,"મૂળ પાણી લઈને પર્ણ સુધી મોકલે છે.","जड़ें पानी लेकर पत्ती तक भेजती हैं।","Roots send water up to the leaf."),keywords:["water","પાણી","पानी","जल","જળ"]},
  {id:"s4",label:"CO₂",caption:T(l,"હવામાંથી કાર્બન ડાયોક્સાઇડ પર્ણમાં જાય છે.","हवा से कार्बन डाइऑक्साइड पत्ती में जाती है।","Carbon dioxide enters from the air."),keywords:["carbon","co2","કાર્બન","कार्बन"]},
  {id:"s5",label:T(l,"હરિતદ્રવ્ય","क्लोरोफिल","Chlorophyll"),caption:T(l,"હરિતદ્રવ્ય પ્રકાશ પકડીને ગ્લુકોઝ બનાવે છે.","क्लोरोफिल प्रकाश पकड़कर ग्लूकोज़ बनाता है।","Chlorophyll traps light and makes glucose."),keywords:["chlorophyll","glucose","હરિત","ગ્લુકોઝ","क्लोरोफिल","ग्लूकोज"]},
  {id:"s6",label:"O₂",caption:T(l,"ઓક્સિજન બહાર હવામાં જાય છે.","ऑक्सीजन बाहर हवा में जाती है।","Oxygen goes out into the air."),keywords:["oxygen","ઓક્સિજન","ऑक्सीजन"]},
  {id:"s7",label:T(l,"સમીકરણ","समीकरण","Equation"),caption:T(l,"આખી ક્રિયાનું સમીકરણ.","पूरी क्रिया का समीकरण।","The whole process as an equation."),keywords:["equation","સમીકરણ","समीकरण"]}];
 return{template:"drawing",title:T(l,"પ્રકાશસંશ્લેષણ","प्रकाश संश्लेषण","Photosynthesis"),topic:"photosynthesis",viewBox:"0 0 800 520",steps,primitives:prims};
}

/** Water cycle: sea, sun, evaporation, cloud, rain, river back to the sea. */
export function waterCycleDrawing(l:Lang){
 const B="#93c5fd",Y="#fbbf24",Wt="#e5e7eb";
 const prims:P[]=[
  {id:"sea",kind:"path",d:"M20,430 C120,410 220,450 320,430 C420,410 520,450 620,430 L780,430 L780,505 L20,505 Z",stroke:B,strokeWidth:3,fill:"#3b82f640",step:"s1"},
  {id:"seaT",kind:"label",x:180,y:475,text:T(l,"સમુદ્ર","समुद्र","Sea"),fill:B,fontSize:26,step:"s1"},
  {id:"sun",kind:"circle",x:90,y:90,r:40,stroke:Y,strokeWidth:3,fill:"#fbbf2466",step:"s2"},
  {id:"e1",kind:"arrow",x1:200,y1:410,x2:250,y2:200,stroke:Y,strokeWidth:3,step:"s2"},{id:"e2",kind:"arrow",x1:280,y1:410,x2:320,y2:210,stroke:Y,strokeWidth:3,step:"s2"},
  {id:"eT",kind:"label",x:150,y:300,text:T(l,"બાષ્પીભવન","वाष्पीकरण","Evaporation"),fill:Y,fontSize:24,step:"s2"},
  {id:"cl",kind:"path",d:"M300,150 C290,110 350,90 370,115 C390,70 460,80 465,120 C510,110 530,160 490,175 L320,175 C290,175 285,155 300,150 Z",stroke:Wt,strokeWidth:3,fill:"#e5e7eb33",step:"s3"},
  {id:"clT",kind:"label",x:410,y:60,text:T(l,"વાદળ (ઠારણ)","बादल (संघनन)","Cloud (condensation)"),fill:Wt,fontSize:24,step:"s3"},
  {id:"mt",kind:"polygon",points:[[520,430],[640,250],[760,430]],stroke:"#a3a3a3",strokeWidth:3,fill:"#a3a3a322",step:"s4"},
  {id:"r1",kind:"line",x1:520,y1:190,x2:505,y2:240,stroke:B,strokeWidth:2.5,step:"s4"},{id:"r2",kind:"line",x1:560,y1:190,x2:545,y2:240,stroke:B,strokeWidth:2.5,step:"s4"},{id:"r3",kind:"line",x1:600,y1:190,x2:585,y2:240,stroke:B,strokeWidth:2.5,step:"s4"},
  {id:"cl2",kind:"path",d:"M500,185 C495,160 535,150 550,165 C565,140 615,145 615,170 C640,170 645,190 625,190 L505,190 Z",stroke:Wt,strokeWidth:2.5,fill:"#e5e7eb33",step:"s4"},
  {id:"rT",kind:"label",x:690,y:150,text:T(l,"વરસાદ","वर्षा","Rain"),fill:B,fontSize:26,step:"s4"},
  {id:"riv",kind:"path",d:"M640,300 C610,350 600,390 560,430",stroke:B,strokeWidth:4,fill:"none",step:"s5"},
  {id:"rvT",kind:"label",x:470,y:330,text:T(l,"નદી સમુદ્રમાં","नदी समुद्र में","River to sea"),fill:B,fontSize:22,step:"s5"}];
 const steps=[
  {id:"s1",label:T(l,"સમુદ્ર","समुद्र","Sea"),caption:T(l,"પૃથ્વી પરનું મોટા ભાગનું પાણી સમુદ્રમાં છે.","पृथ्वी का ज़्यादातर पानी समुद्र में है।","Most of Earth's water is in the sea."),keywords:["sea","ocean","સમુદ્ર","समुद्र"]},
  {id:"s2",label:T(l,"બાષ્પીભવન","वाष्पीकरण","Evaporation"),caption:T(l,"સૂર્યની ગરમીથી પાણી વરાળ બને છે.","सूर्य की गर्मी से पानी भाप बनता है।","The sun's heat turns water into vapour."),keywords:["evaporat","બાષ્પ","વરાળ","वाष्प","भाप"]},
  {id:"s3",label:T(l,"ઠારણ","संघनन","Condensation"),caption:T(l,"વરાળ ઠંડી થઈને વાદળ બને છે.","भाप ठंडी होकर बादल बनती है।","Vapour cools and forms clouds."),keywords:["condens","cloud","વાદળ","ઠાર","बादल","संघनन"]},
  {id:"s4",label:T(l,"વરસાદ","वर्षा","Rain"),caption:T(l,"વાદળમાંથી વરસાદ પડે છે.","बादलों से वर्षा होती है।","Rain falls from the clouds."),keywords:["rain","precip","વરસાદ","वर्षा","बारिश"]},
  {id:"s5",label:T(l,"નદી","नदी","River"),caption:T(l,"નદીઓ પાણી પાછું સમુદ્રમાં લઈ જાય છે.","नदियाँ पानी वापस समुद्र में ले जाती हैं।","Rivers carry the water back to the sea."),keywords:["river","નદી","नदी"]}];
 return{template:"drawing",title:T(l,"જળચક્ર","जल चक्र","Water cycle"),topic:"water-cycle",viewBox:"0 0 800 520",steps,primitives:prims};
}
