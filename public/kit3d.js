/* Mitra Live-3D kit (v16). Builds realistic, animated scenes from a small JSON spec written by Gemini:
   {preset, params, labels, focus_order}. Gemini only chooses and parameterises these hand-made, physically
   sensible assets; it never writes geometry or code. Unknown presets throw, and the page falls back to 2D. */
import * as THREE from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
const PI=Math.PI,TAU=PI*2,D2R=PI/180,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,Number.isFinite(+x)?+x:a));
/* ---------- textures ---------- */
const TL=new THREE.TextureLoader(),TC={};
function tex(n,srgb=true){if(TC[n])return TC[n];const t=TL.load("/tex/"+n+".webp");if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return TC[n]=t}
function canvasTex(w,h,draw,srgb=true){const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
const GLOW={};function glowTex(hex="#ffffff"){return GLOW[hex]||(GLOW[hex]=canvasTex(128,128,(x)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,hex);g.addColorStop(.22,hex+"aa");g.addColorStop(.5,hex+"33");g.addColorStop(1,hex+"00");x.fillStyle=g;x.fillRect(0,0,128,128)}))}
function glow(hex,size,op=1){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(hex),transparent:true,opacity:op,depthWrite:false,blending:THREE.AdditiveBlending}));s.scale.setScalar(size);return s}
function letterTex(t,bg,fg="#fff"){return canvasTex(256,256,(x)=>{x.fillStyle=bg;x.fillRect(0,0,256,256);x.fillStyle=fg;x.font="bold 190px Manrope,Arial,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText(t,128,140)})}
/* ---------- noise ---------- */
function hash(x,y,z){const h=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return h-Math.floor(h)}
function vnoise(x,y,z){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z);let fx=x-xi,fy=y-yi,fz=z-zi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);fz=fz*fz*(3-2*fz);
 const L=(a,b,t)=>a+(b-a)*t;const c=(i,j,k)=>hash(xi+i,yi+j,zi+k);
 return L(L(L(c(0,0,0),c(1,0,0),fx),L(c(0,1,0),c(1,1,0),fx),fy),L(L(c(0,0,1),c(1,0,1),fx),L(c(0,1,1),c(1,1,1),fx),fy),fz)}
function fbm(x,y,z,o=4){let a=.5,s=0,f=1;for(let i=0;i<o;i++){s+=a*vnoise(x*f,y*f,z*f);f*=2.03;a*=.5}return s}
/* ---------- materials ---------- */
const PM=(o)=>new THREE.MeshPhysicalMaterial(o);
const MAT={
 steel:()=>PM({color:0xc3c8d0,metalness:1,roughness:.26}),
 darksteel:()=>PM({color:0x6d737d,metalness:.9,roughness:.42}),
 copper:()=>PM({color:0xd27a46,metalness:1,roughness:.3,clearcoat:.6,clearcoatRoughness:.25}),
 brass:()=>PM({color:0xd4a64a,metalness:1,roughness:.3}),
 painted:(c)=>PM({color:c,metalness:.15,roughness:.36,clearcoat:1,clearcoatRoughness:.12}),
 plastic:(c)=>PM({color:c,metalness:0,roughness:.42,clearcoat:.5,clearcoatRoughness:.3}),
 graphite:()=>PM({color:0x2c2d31,metalness:.25,roughness:.75}),
 glossy:(c)=>PM({color:c,metalness:0,roughness:.22,clearcoat:1,clearcoatRoughness:.08,sheen:.3,sheenColor:new THREE.Color(0xffffff)}),
 acrylic:(c)=>PM({color:c,metalness:0,roughness:.08,transparent:true,opacity:.42,clearcoat:1,clearcoatRoughness:.05,side:THREE.DoubleSide,depthWrite:false,envMapIntensity:1.6}),
 emissive:(c,i=2)=>new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:i,roughness:.4}),
};
/* fresnel rim glow (atmospheres, electron clouds) */
function rimGlow(color,r,power=3.2,strength=1.1){const m=new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(color)},p:{value:power},s:{value:strength}},
 vertexShader:"varying vec3 n;varying vec3 vv;void main(){n=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vv=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}",
 fragmentShader:"uniform vec3 c;uniform float p;uniform float s;varying vec3 n;varying vec3 vv;void main(){float f=pow(1.-abs(dot(n,vv)),p)*s;gl_FragColor=vec4(c*f,f);}",
 transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.FrontSide});return new THREE.Mesh(new THREE.SphereGeometry(r,48,32),m)}
/* tube helper */
const tube=(pts,r,mat,closed=false,seg)=>new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,closed,"catmullrom",.1),seg||Math.max(16,pts.length*6),r,8,closed),mat);
/* particles flowing along curves (current, field, lava). Returns {obj, update(dt)} */
function flow(curves,{color="#ffd166",size=.09,per=6,speed=.25,dir=1}={}){const n=curves.length*per;const g=new THREE.BufferGeometry();const pos=new Float32Array(n*3);g.setAttribute("position",new THREE.BufferAttribute(pos,3));
 const m=new THREE.PointsMaterial({map:glowTex(color),size,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true});const pts=new THREE.Points(g,m);pts.frustumCulled=false;
 const ph=[];for(let i=0;i<n;i++)ph.push((i%per)/per+hash(i,1,2)*.08);const lens=curves.map(c=>c.getLength());
 return {obj:pts,update(dt){for(let i=0;i<n;i++){const c=Math.floor(i/per);ph[i]=(ph[i]+dir*dt*speed/Math.max(.3,lens[c]))%1;if(ph[i]<0)ph[i]+=1;const p=curves[c].getPointAt(ph[i]);pos[i*3]=p.x;pos[i*3+1]=p.y;pos[i*3+2]=p.z}g.attributes.position.needsUpdate=true}}}
function arrowMesh(from,to,color=0xffd166,r=.035){const g=new THREE.Group();const d=to.clone().sub(from),L=d.length();const m=MAT.emissive(color,1.3);
 const sh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,L*.78,12),m);sh.position.y=L*.39;const hd=new THREE.Mesh(new THREE.ConeGeometry(r*2.6,L*.22,16),m);hd.position.y=L*.89;g.add(sh,hd);g.position.copy(from);g.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return g}
/* ---------- registry of labelled parts ---------- */
function Ctx(spec){const L=spec.labels||{};const parts=[],ups=[];return {parts,ups,
 lbl:(k,en)=>String(L[k]||en||k).slice(0,40),
 part(k,en,holder,r=.2,local=V(),extraKw=[],opt={}){const label=String(pickLabel(L[k],en,k,spec&&spec.lang)).slice(0,40);parts.push({k,label,holder,r,local,minor:!!opt.minor,ldir:opt.dir,llen:opt.len,kw:[label,en,k.replace(/_/g," "),...extraKw].filter(Boolean).map(s=>String(s).toLowerCase())})},
 tick(f){ups.push(f)}}}
/* ================= PRESETS ================= */
const PLANETS={mercury:{r:.13,T:.24,tilt:.03,day:58.6,en:"Mercury"},venus:{r:.21,T:.62,tilt:177,day:-243,en:"Venus",atm:"#ffd9a0"},earth:{r:.22,T:1,tilt:23.4,day:1,en:"Earth",atm:"#6fb6ff"},mars:{r:.16,T:1.88,tilt:25.2,day:1.03,en:"Mars",atm:"#ff9a6b"},
 jupiter:{r:.56,T:11.86,tilt:3.1,day:.41,en:"Jupiter"},saturn:{r:.48,T:29.4,tilt:26.7,day:.45,en:"Saturn",ring:true},uranus:{r:.33,T:84,tilt:97.8,day:-.72,en:"Uranus",atm:"#9fe8ff"},neptune:{r:.32,T:165,tilt:28.3,day:.67,en:"Neptune",atm:"#6f8dff"}};
function planetBody(name,r,c){const g=new THREE.Group(),P=PLANETS[name]||{};const tilt=new THREE.Group();tilt.rotation.z=(P.tilt||0)*D2R;g.add(tilt);const spin=new THREE.Group();tilt.add(spin);
 const mat=name==="sun"?new THREE.MeshBasicMaterial({map:tex("sun")}):new THREE.MeshStandardMaterial({map:tex(name),roughness:name==="earth"?.75:.92,metalness:0,envMapIntensity:.15});
 const body=new THREE.Mesh(new THREE.SphereGeometry(r,64,48),mat);body.castShadow=name!=="sun";body.receiveShadow=true;spin.add(body);
 if(name==="earth"){const cl=new THREE.Mesh(new THREE.SphereGeometry(r*1.012,64,48),new THREE.MeshStandardMaterial({color:0xffffff,alphaMap:tex("earth_clouds",false),transparent:true,depthWrite:false,opacity:.95,envMapIntensity:.1}));spin.add(cl);c.tick((dt)=>cl.rotation.y+=dt*.02)}
 if(P.atm)tilt.add(rimGlow(P.atm,r*1.07,3,name==="earth"?1.3:.9));
 if(P.ring){const geo=new THREE.RingGeometry(r*1.22,r*2.25,128,1);const p=geo.attributes.position,uv=geo.attributes.uv;for(let i=0;i<p.count;i++){const d=Math.hypot(p.getX(i),p.getY(i));uv.setXY(i,(d-r*1.22)/(r*1.03),.5)}
  const rm=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:tex("saturn_ring"),transparent:true,side:THREE.DoubleSide,depthWrite:false,roughness:.9,envMapIntensity:.1}));rm.rotation.x=-PI/2;rm.receiveShadow=true;tilt.add(rm)}
 if(name==="sun"){g.add(glow("#ffcf6b",r*4.2,.9),glow("#ff8a2b",r*9,.35));c.tick((dt)=>spin.rotation.y+=dt*.05)}
 else{const w=TAU/(2.2*Math.pow(Math.abs(P.day||1),.35))*Math.sign(P.day||1);c.tick((dt)=>spin.rotation.y+=dt*w)}
 return {g,tilt,spin,body}}
function stars(n=2200){const g=new THREE.BufferGeometry(),p=new Float32Array(n*3),col=new Float32Array(n*3);for(let i=0;i<n;i++){const u=hash(i,2,3)*2-1,t=hash(i,5,7)*TAU,R=70+hash(i,9,1)*30,s=Math.sqrt(1-u*u);p.set([R*s*Math.cos(t),R*u,R*s*Math.sin(t)],i*3);const w=.6+hash(i,4,4)*.4,b=hash(i,8,8);col.set([w,w*(.9+b*.1),w*(.85+b*.15)],i*3)}
 g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("color",new THREE.BufferAttribute(col,3));return new THREE.Points(g,new THREE.PointsMaterial({size:1.6,sizeAttenuation:false,vertexColors:true,transparent:true,opacity:.9,depthWrite:false}))}
function addSunLight(root,at=V()){const l=new THREE.PointLight(0xfff4e0,3.2,0,0);l.position.copy(at);root.add(l,new THREE.AmbientLight(0x404a66,.25))}
const P_SOLAR=(s,c)=>{const root=new THREE.Group();const list=(Array.isArray(s.params?.planets)&&s.params.planets.length?s.params.planets:Object.keys(PLANETS)).filter(k=>PLANETS[k]);
 /* textbook scale: sizes exaggerated (sqrt-compressed so Jupiter is big but Mercury is still visible), distances compressed to an even ladder */
 const SZ=k=>.34+Math.sqrt(PLANETS[k].r)*.62;const SUN=1.45;
 /* phones (narrow scene): planet bodies drawn larger on the same orbit ladder so they stay readable at 360 px */
 const PHONE=(typeof innerWidth==='number'&&innerWidth<440)?1.45:1;
 const sun=planetBody("sun",SUN,c);root.add(sun.g);c.part("sun","Sun",sun.g,SUN,V(0,SUN*.75,SUN*.4));addSunLight(root);
 const MINOR={mercury:1,venus:1,mars:1,uranus:1,neptune:1};
 let R=SUN+.55;const speed=clamp(s.params?.speed??1,.2,4);list.forEach((k,i)=>{const P=PLANETS[k],sz=SZ(k);R+=(i?SZ(list[i-1]):0)+sz+.22;const radius=R;
  const orbit=new THREE.Mesh(new THREE.RingGeometry(radius-.012,radius+.012,256),new THREE.MeshBasicMaterial({color:0x9fb4ff,transparent:true,opacity:.3,side:2,depthWrite:false}));orbit.rotation.x=-PI/2;root.add(orbit);
  const holder=new THREE.Group();holder.userData.track=true;root.add(holder);const bs=sz*PHONE;const b=planetBody(k,bs,c);holder.add(b.g);
  /* start spread around the front half of the orbit so every planet is visible and none hide behind the Sun */
  let a=-PI/2+[-.8,.9,-1.9,2.1,-1.2,1.15,-1.62,1.55][i%8];const w=TAU/(14*Math.pow(P.T,.42))*speed;
  const place=()=>holder.position.set(Math.cos(a)*radius,0,-Math.sin(a)*radius);place();c.tick((dt)=>{a+=dt*w;place()});
  c.part(k,P.en,holder,bs,V(0,bs*.95,0),[],{minor:!!MINOR[k]})});
 return {root,space:true,view:{elev:36,fit:(typeof innerWidth==='number'&&innerHeight>0&&innerWidth/innerHeight>1.25)?.6:.72,zoom:.9,chase:false}}};
const P_PLANET=(s,c)=>{const root=new THREE.Group();let name=String(s.params?.body||"earth").toLowerCase();if(!PLANETS[name]&&name!=="sun"&&name!=="moon")name="earth";
 const r=name==="sun"?1.4:1.25;let b;if(name==="moon"){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.SphereGeometry(r,64,48),new THREE.MeshStandardMaterial({map:tex("moon"),roughness:.95,envMapIntensity:.1}));g.add(body);b={g,tilt:g,spin:g,body};c.tick(dt=>body.rotation.y+=dt*.12)}else b=planetBody(name,r,c);
 root.add(b.g);c.part(name,(PLANETS[name]||{en:name==="sun"?"Sun":"Moon"}).en,b.g,r,V(0,r*.75,r*.5));
 if(name!=="sun"){const sunDir=V(-6,2.5,5);addSunLight(root,sunDir);}
 if(name!=="sun"&&name!=="moon"&&s.params?.axis!==false){const ax=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,r*3,8),new THREE.MeshBasicMaterial({color:0xffe08a,transparent:true,opacity:.8}));b.tilt.add(ax);c.part("axis","Axis",b.tilt,.05,V(0,r*1.45,0))}
 if(name==="earth"&&s.params?.moon!==false){const mh=new THREE.Group();mh.userData.track=true;root.add(mh);const m=new THREE.Mesh(new THREE.SphereGeometry(.3,48,32),new THREE.MeshStandardMaterial({map:tex("moon"),roughness:.95,envMapIntensity:.1}));m.castShadow=true;mh.add(m);let a=.6;const place=()=>mh.position.set(Math.cos(a)*3.1,.25,-Math.sin(a)*3.1);place();c.tick(dt=>{a+=dt*.25;place();m.rotation.y=a});c.part("moon","Moon",mh,.3,V(0,.25,0))}
 if(name==="earth")c.part("atmosphere","Atmosphere",b.g,r,V(-r*.75,r*.68,r*.2));
 if(PLANETS[name]?.ring)c.part("rings","Rings",b.tilt,r,V(r*2.1,0,0));
 return {root,space:true,view:{elev:12,fit:1.2}}};
/* ---- Bohr atom ---- */
const EL=["","H","He","Li","Be","B","C","N","O","F","Ne","Na","Mg","Al","Si","P","S","Cl","Ar","K","Ca"],NEU=[0,0,2,4,5,6,6,7,8,10,10,12,12,14,14,16,16,18,22,20,20];
const P_ATOM=(s,c)=>{const root=new THREE.Group(),p=s.params||{};let Z=EL.indexOf(String(p.element||"").replace(/[^A-Za-z]/g,""));if(Z<1)Z=clamp(Math.round(p.protons||6),1,20);
 const N=clamp(Math.round(p.neutrons??NEU[Z]),0,30);let shells=Array.isArray(p.shells)&&p.shells.length?p.shells.map(x=>clamp(Math.round(x),0,18)):[];if(shells.reduce((a,b)=>a+b,0)!==Z){shells=[];let left=Z;for(const cap of [2,8,8,2]){if(left<=0)break;shells.push(Math.min(cap,left));left-=cap}}
 const nuc=new THREE.Group();root.add(nuc);const tot=Z+N,br=.13;const pts=[];const st=.2;for(let x=-4;x<=4;x++)for(let y=-4;y<=4;y++)for(let z=-4;z<=4;z++){const q=V(x+(y%2)*.5,y*.87,z+(x%2)*.5).multiplyScalar(st);q.add(V(hash(x,y,z)-.5,hash(y,z,x)-.5,hash(z,x,y)-.5).multiplyScalar(.03));pts.push(q)}
 pts.sort((a,b)=>a.length()-b.length());const order=[...Array(tot).keys()].sort((a,b)=>hash(a,7,1)-hash(b,7,1));const gs=new THREE.SphereGeometry(br,28,20),mp=MAT.glossy(0xe0473d),mn=MAT.glossy(0x8e9bb3);let firstP=null,firstN=null;
 order.forEach((id,i)=>{const isP=id<Z;const m=new THREE.Mesh(gs,isP?mp:mn);m.position.copy(pts[i]);m.castShadow=true;nuc.add(m);if(isP&&!firstP)firstP=m;if(!isP&&!firstN)firstN=m});
 const nR=pts[Math.max(0,tot-1)].length()+br;nuc.add(glow("#ff9a7a",nR*4,.35));c.part("nucleus","Nucleus",nuc,nR,V(0,nR,0));if(firstP)c.part("proton","Proton",firstP,br,V());if(firstN)c.part("neutron","Neutron",firstN,br,V());
 c.tick(dt=>nuc.rotation.y+=dt*.25);
 const plane=new THREE.Group();root.add(plane);const eGeo=new THREE.SphereGeometry(.06,20,14),eMat=MAT.emissive(0x58d0ff,2.4);const shellR=i=>nR+.55+i*.62;let lastE=null;
 shells.forEach((n,i)=>{const R=shellR(i);const ring=new THREE.Mesh(new THREE.TorusGeometry(R,.007,8,200),new THREE.MeshBasicMaterial({color:0x7fd8ff,transparent:true,opacity:.38,depthWrite:false,blending:THREE.AdditiveBlending}));ring.rotation.x=PI/2;plane.add(ring);
  const names=["K","L","M","N"];c.part("shell_"+(i+1),names[i]+" shell",plane,.05,V(Math.cos(-.6)*R,0,Math.sin(-.6)*R));
  const w=1.5/Math.pow(i+1,1.4);for(let j=0;j<n;j++){const h=new THREE.Group();h.userData.track=true;plane.add(h);const e=new THREE.Mesh(eGeo,eMat);e.add(glow("#58d0ff",.42,.9));h.add(e);
   const trailN=24,tg=new THREE.BufferGeometry(),tp=new Float32Array(trailN*3),tc=new Float32Array(trailN*3);tg.setAttribute("position",new THREE.BufferAttribute(tp,3));tg.setAttribute("color",new THREE.BufferAttribute(tc,3));for(let k=0;k<trailN;k++){const f=1-k/trailN;tc.set([.35*f,.82*f,f],k*3)}
   const trail=new THREE.Line(tg,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));plane.add(trail);
   let a=j/n*TAU+i*.7;const job={R,base:R,jump:0};const upd=dt=>{a+=dt*w;h.position.set(Math.cos(a)*job.R,0,Math.sin(a)*job.R);for(let k=0;k<trailN;k++){const b=a-k*.035;tp.set([Math.cos(b)*job.R,0,Math.sin(b)*job.R],k*3)}tg.attributes.position.needsUpdate=true};upd(0);c.tick(upd);
   if(i===shells.length-1&&j===0){lastE=h;c.part("electron","Electron",h,.06,V());if(p.jump){const flash=glow("#fff3a0",.1,1);plane.add(flash);let t=0;c.tick(dt=>{t+=dt;const T=t%7;const up=T>3&&T<4.6;job.R+=((up?job.base+.62:job.base)-job.R)*Math.min(1,dt*5);const f=T>4.6&&T<5.2?1-(T-4.6)/.6:0;flash.position.copy(h.position);flash.scale.setScalar(.1+f*1.6);flash.material.opacity=f})}}}
 });
 plane.rotation.x=.12;
 return {root,space:false,dark:true,view:{elev:34,fit:.82}}};
/* ---- molecules ---- */
const CPK={H:[0xf2f2f2,.27],C:[0x3a3f46,.4],N:[0x3a5bff,.38],O:[0xd4211a,.4],Cl:[0x3fcf55,.46],Na:[0xa463f2,.5],S:[0xffd23f,.45],F:[0x8fe060,.33],Br:[0xa62929,.48]};
const ENAME={H:"Hydrogen",C:"Carbon",N:"Nitrogen",O:"Oxygen",Cl:"Chlorine",Na:"Sodium",S:"Sulphur",F:"Fluorine",Br:"Bromine"};
function mol(formula){const f=String(formula||"").replace(/\s|[₀-₉]/g,m=>"₀₁₂₃₄₅₆₇₈₉".indexOf(m)>=0?String("₀₁₂₃₄₅₆₇₈₉".indexOf(m)):"").toUpperCase();const a=(e,x,y,z)=>({e,p:V(x,y,z)});const k=1.25;
 const tet=[V(1,1,1),V(-1,-1,1),V(-1,1,-1),V(1,-1,-1)].map(v=>v.normalize());
 const M={
 H2O:()=>{const t=52.25*D2R,d=.96*k;return {atoms:[a("O",0,.25,0),a("H",Math.sin(t)*d,.25-Math.cos(t)*d,0),a("H",-Math.sin(t)*d,.25-Math.cos(t)*d,0)],bonds:[[0,1,1],[0,2,1]],angle:[1,0,2,"104.5°"]}},
 CO2:()=>{const d=1.16*k;return {atoms:[a("C",0,0,0),a("O",d,0,0),a("O",-d,0,0)],bonds:[[0,1,2],[0,2,2]],angle:null}},
 CH4:()=>{const d=1.09*k;return {atoms:[a("C",0,0,0),...tet.map(v=>a("H",v.x*d,v.y*d,v.z*d))],bonds:[[0,1,1],[0,2,1],[0,3,1],[0,4,1]],angle:[1,0,2,"109.5°"]}},
 NH3:()=>{const d=1.01*k,t=22*D2R;const r=Math.cos(t)*d,y=-Math.sin(t)*d;return {atoms:[a("N",0,.2,0),...[0,1,2].map(i=>a("H",Math.cos(i*TAU/3)*r,.2+y,Math.sin(i*TAU/3)*r))],bonds:[[0,1,1],[0,2,1],[0,3,1]],angle:[1,0,2,"107°"]}},
 O2:()=>({atoms:[a("O",.6*k*1.01,0,0),a("O",-.6*k*1.01,0,0)],bonds:[[0,1,2]]}),N2:()=>({atoms:[a("N",.55*k,0,0),a("N",-.55*k,0,0)],bonds:[[0,1,3]]}),
 H2:()=>({atoms:[a("H",.37*k,0,0),a("H",-.37*k,0,0)],bonds:[[0,1,1]]}),HCL:()=>({atoms:[a("Cl",-.4*k,0,0),a("H",.87*k,0,0)],bonds:[[0,1,1]]}),
 CO:()=>({atoms:[a("C",-.56*k,0,0),a("O",.57*k,0,0)],bonds:[[0,1,3]]}),
 NH4:null};return M[f]?M[f]():null}
const ATOMMAT=(c)=>PM({color:c,metalness:0,roughness:.3,clearcoat:.7,clearcoatRoughness:.12,envMapIntensity:.9});
const PLANAR=/^(H2O|CO2|O2|N2|H2|HCL|CO)$/i;
const P_MOLECULE=(s,c)=>{const root=new THREE.Group(),p=s.params||{};const F=String(p.formula||"H2O").replace(/\s/g,"");let m=null;
 if(/^nacl$/i.test(F)||p.lattice){const g=new THREE.Group();root.add(g);const n=3,sp=.95;let fNa=null,fCl=null;const geoNa=new THREE.SphereGeometry(.26,28,20),geoCl=new THREE.SphereGeometry(.42,32,24),mNa=MAT.glossy(CPK.Na[0]),mCl=MAT.glossy(CPK.Cl[0]);
  for(let x=0;x<n;x++)for(let y=0;y<n;y++)for(let z=0;z<n;z++){const na=(x+y+z)%2===0;const s2=new THREE.Mesh(na?geoNa:geoCl,na?mNa:mCl);s2.position.set((x-1)*sp,(y-1)*sp,(z-1)*sp);s2.castShadow=true;g.add(s2);if(na&&!fNa)fNa=s2;if(!na&&!fCl)fCl=s2}
  const lm=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.25});const lp=[];for(let i=0;i<n;i++)for(let j=0;j<n;j++){const A=(i-1)*sp,B=(j-1)*sp,E=sp;lp.push(-E,A,B,E,A,B,A,-E,B,A,E,B,A,B,-E,A,B,E)}const lg=new THREE.BufferGeometry();lg.setAttribute("position",new THREE.Float32BufferAttribute(lp,3));g.add(new THREE.LineSegments(lg,lm));
  c.part("sodium","Sodium ion Na⁺",fNa,.26);c.part("chlorine","Chloride ion Cl⁻",fCl,.42);c.tick(dt=>g.rotation.y+=dt*.2);g.rotation.x=.35;return {root,view:{elev:22,fit:1.25}}}
 m=mol(F);if(!m&&Array.isArray(p.atoms)&&p.atoms.length>=2&&p.atoms.length<=30){m={atoms:p.atoms.map(x=>({e:CPK[x.el]?x.el:"C",p:V(...(x.pos||[0,0,0]).map(v=>clamp(v,-4,4)*1.6))})),bonds:(p.bonds||[]).filter(b=>Array.isArray(b)&&p.atoms[b[0]]&&p.atoms[b[1]]).map(b=>[b[0],b[1],clamp(b[2]||1,1,3)]),angle:null}}
 if(!m)throw new Error("unknown molecule");const planar=PLANAR.test(F)||m.atoms.length<=2;
 const g=new THREE.Group();root.add(g);const meshes=m.atoms.map((at,i)=>{const [col,r]=CPK[at.e]||CPK.C;const ms=new THREE.Mesh(new THREE.SphereGeometry(r,48,32),ATOMMAT(col));ms.position.copy(at.p);ms.castShadow=true;g.add(ms);at.base=at.p.clone();return ms});
 const seen={};m.atoms.forEach((at,i)=>{if(!seen[at.e]){seen[at.e]=1;const en=ENAME[at.e]||at.e;c.part(en.toLowerCase(),en+" ("+at.e+")",meshes[i],CPK[at.e][1],V(),[at.e.toLowerCase()])}});
 const bonds=[];m.bonds.forEach(([i,j,o],bi)=>{const A=m.atoms[i],B=m.atoms[j];const grp=new THREE.Group();g.add(grp);const perp=V(0,0,1);for(let q=0;q<o;q++){const off=(q-(o-1)/2)*.12;for(const half of [0,1]){const at=half?B:A;const cyl=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,1,20),ATOMMAT((CPK[at.e]||CPK.C)[0]));cyl.userData={half,off};grp.add(cyl)}}bonds.push({grp,A,B,perp});if(bi===0){const h=new THREE.Group();grp.add(h);bonds[0].lab=h;c.part("bond",o===2?"Double bond":o===3?"Triple bond":"Covalent bond",h,.06)}});
 const layout=()=>bonds.forEach(b=>{const d=b.B.p.clone().sub(b.A.p),L=d.length(),dir=d.clone().normalize();const side=V().crossVectors(dir,Math.abs(dir.z)>.9?V(1,0,0):V(0,0,1)).normalize();b.grp.children.forEach(cy=>{if(!cy.isMesh)return;const {half,off}=cy.userData;cy.scale.set(1,L/2,1);const mid=b.A.p.clone().addScaledVector(dir,L*(half?.75:.25)).addScaledVector(side,off);cy.position.copy(mid);cy.quaternion.setFromUnitVectors(V(0,1,0),dir)});if(b.lab)b.lab.position.copy(b.A.p.clone().lerp(b.B.p,.5))});
 layout();
 if(m.angle){const [i,j,k2,txt]=m.angle;const O=m.atoms[j].p,a1=m.atoms[i].p.clone().sub(O).normalize(),a2=m.atoms[k2].p.clone().sub(O).normalize();const pts=[];for(let t=0;t<=24;t++){const v=a1.clone().lerp(a2,t/24).normalize().multiplyScalar(.75);pts.push(O.clone().add(v))}
  const arc=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xffd166}));g.add(arc);const h=new THREE.Group();h.position.copy(pts[12]);g.add(h);c.part("angle",txt,h,.05,V(),["angle"]);}
 let t=0;c.tick(dt=>{t+=dt;m.atoms.forEach((at,i)=>{if(i===0)return;const o=at.base.clone().sub(m.atoms[0].base);at.p.copy(m.atoms[0].base).addScaledVector(o,1+Math.sin(t*5+i)*.025);meshes[i].position.copy(at.p)});layout();g.rotation.y=planar?Math.sin(t*.35)*.38:g.rotation.y+dt*.15});
 return {root,view:{elev:12,fit:planar?1.35:1.45}}};
/* ---- DC motor (textbook: coil between magnet poles, split ring, brushes, battery) ---- */
function roundedRectPath(w,l,y=0,n=10){const pts=[],r=.12;const cs=[[w/2-r,l/2-r,0],[-w/2+r,l/2-r,PI/2],[-w/2+r,-l/2+r,PI],[w/2-r,-l/2+r,1.5*PI]];for(const [cx,cz,a0] of cs)for(let i=0;i<=n;i++){const a=a0+i/n*PI/2;pts.push(V(cx+Math.cos(a)*r,y,cz+Math.sin(a)*r))}return pts}
const P_MOTOR=(s,c)=>{const root=new THREE.Group(),p=s.params||{};const speed=clamp(p.speed??1,.2,3);
 const base=new THREE.Mesh(new RoundedBoxGeometry(4.6,.16,3.4,3,.05),PM({color:0x6b4a32,roughness:.62,clearcoat:.3}));base.position.y=-1.25;base.receiveShadow=true;root.add(base);
 const mag=(x,col,txt)=>{const g=new THREE.Group();const b=new THREE.Mesh(new RoundedBoxGeometry(.85,1.7,2.3,4,.08),MAT.painted(col));b.castShadow=b.receiveShadow=true;g.add(b);
  const ft=new THREE.Mesh(new THREE.PlaneGeometry(.6,.6),new THREE.MeshStandardMaterial({map:letterTex(txt,"#00000000"),transparent:true,roughness:.4}));ft.position.set(0,.45,1.151);g.add(ft);
  const foot=new THREE.Mesh(new RoundedBoxGeometry(1.05,.3,2.5,2,.04),MAT.darksteel());foot.position.y=-.95;foot.castShadow=true;g.add(foot);g.position.x=x;root.add(g);return g};
 const N=mag(-1.55,0xc8322b,"N"),S=mag(1.55,0x2856c8,"S");c.part("magnet_n","North pole (N)",N,.4,V(0,.86,0),["north","n pole"]);c.part("magnet_s","South pole (S)",S,.4,V(0,.86,0),["south","s pole"]);
 const rotor=new THREE.Group();root.add(rotor);const cu=MAT.copper();
 const coilPts=roundedRectPath(1.5,2.0);const coil=new THREE.Group();rotor.add(coil);for(let t=0;t<6;t++){const pts=roundedRectPath(1.5-(t%3)*.06,2.0-(t%3)*.06,(Math.floor(t/3)-.5)*.06);const m=tube(pts,.03,cu,true,160);m.castShadow=true;coil.add(m)}
 const axle=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,3.4,20),MAT.steel());axle.rotation.x=PI/2;axle.position.z=.25;rotor.add(axle);
 const ringZ=1.5;const core=new THREE.Mesh(new THREE.CylinderGeometry(.15,.15,.26,32),MAT.graphite());core.rotation.x=PI/2;core.position.z=ringZ;rotor.add(core);
 const half=(a0)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.24,40,1,false,a0,PI-.32),cu);m.rotation.x=PI/2;m.position.z=ringZ;m.castShadow=true;return m};const h1=half(.16),h2=half(PI+.16);rotor.add(h1,h2);
 rotor.add(tube([V(.75,0,1),V(.5,0,1.25),V(.2,.05,ringZ)],.018,cu),tube([V(-.75,0,1),V(-.5,0,1.25),V(-.2,-.05,ringZ)],.018,cu));
 const sup=(z)=>{const st=new THREE.Mesh(new RoundedBoxGeometry(.22,1.1,.22,2,.04),MAT.darksteel());st.position.set(0,-.65,z);st.castShadow=true;root.add(st)};sup(-1.35);sup(2.05);
 c.part("coil","Coil (armature)",coil,.3,V(.75,0,-.4),["armature","coil","loop"]);c.part("split_ring","Split ring (commutator)",h1,.2,V(0,0,ringZ),["commutator","split ring"]);c.part("axle","Axle",axle,.05,V(0,0,-1.6),["axle","shaft"]);
 const brush=(x)=>{const g=new THREE.Group();const b=new THREE.Mesh(new RoundedBoxGeometry(.16,.16,.2,2,.03),MAT.graphite());b.position.set(x*.29,0,ringZ);g.add(b);const holder=new THREE.Mesh(new RoundedBoxGeometry(.2,.5,.24,2,.03),MAT.brass());holder.position.set(x*.29,-.38,ringZ);g.add(holder);root.add(g);return b};
 const bl=brush(-1),br=brush(1);c.part("brush","Carbon brush",bl,.08,V(),["brush","brushes"]);
 const bat=new THREE.Group();const bb=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.95,40),PM({color:0x1c1c1f,roughness:.35,clearcoat:.8}));const bt=new THREE.Mesh(new THREE.CylinderGeometry(.222,.222,.32,40),PM({color:0xd9a23a,metalness:.6,roughness:.3,clearcoat:1}));bt.position.y=.32;const cap=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.06,20),MAT.steel());cap.position.y=.5;bat.add(bb,bt,cap);bat.rotation.z=-PI/2;bat.position.set(0,-.95,2.55);bat.traverse(o=>o.castShadow=true);root.add(bat);c.part("battery","Battery",bat,.22,V(0,.25,0),["cell","battery"]);
 const wR=[V(.33,-.12,ringZ),V(.42,-.9,ringZ+.1),V(.75,-1.05,2.3),V(.58,-.95,2.55)],wL=[V(-.6,-.95,2.55),V(-.75,-1.05,2.3),V(-.42,-.9,ringZ+.1),V(-.33,-.12,ringZ)];
 root.add(tube(wR,.028,MAT.plastic(0xc02a2a)),tube(wL,.028,MAT.plastic(0x222222)));
 const fl=flow([new THREE.CatmullRomCurve3(wL.slice().reverse().reverse()),new THREE.CatmullRomCurve3(wR)].map(x=>x),{color:"#ffd166",size:.1,per:5,speed:.5});root.add(fl.obj);c.tick(fl.update);
 const cf=flow([new THREE.CatmullRomCurve3(coilPts,true)],{color:"#ffd166",size:.1,per:10,speed:.6});rotor.add(cf.obj);c.tick(cf.update);c.part("current","Current",wR[2]?bat:bat,.1,V(0,-.25,.4),["current","electric current"]);
 const fc=[];for(let y=-.5;y<=.51;y+=.5)for(let z=-.8;z<=.81;z+=.4)fc.push(new THREE.LineCurve3(V(-1.1,y,z),V(1.1,y,z)));const ff=flow(fc,{color:"#8fb8ff",size:.08,per:3,speed:.45});root.add(ff.obj);c.tick(ff.update);
 const fm=new THREE.LineBasicMaterial({color:0x8fb8ff,transparent:true,opacity:.28});fc.forEach(cv=>root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([cv.v1,cv.v2]),fm)));const fh=new THREE.Group();fh.position.set(0,.75,-.8);root.add(fh);c.part("field","Magnetic field (N → S)",fh,.05,V(),["magnetic field","field"]);
 c.tick(dt=>rotor.rotation.z-=dt*2.1*speed);
 return {root,view:{elev:24,azim:-28,fit:1.05}}};
/* ---- bar magnet with traced field lines, iron filings, compasses ---- */
const P_MAGNET=(s,c)=>{const root=new THREE.Group(),p=s.params||{};const arr=String(p.arrangement||"single");const mags=arr==="attract"?[{x:-1.45,f:1},{x:1.45,f:1}]:arr==="repel"?[{x:-1.45,f:1},{x:1.45,f:-1}]:[{x:0,f:1}];const Lm=arr==="single"?2.2:1.7;
 const charges=[];mags.forEach((m,mi)=>{const g=new THREE.Group();const a=new THREE.Mesh(new RoundedBoxGeometry(Lm/2,.46,.5,3,.05),MAT.painted(0xc8322b)),b=new THREE.Mesh(new RoundedBoxGeometry(Lm/2,.46,.5,3,.05),MAT.painted(0x9aa3ad));
  a.position.x=Lm/4*m.f;b.position.x=-Lm/4*m.f;a.castShadow=b.castShadow=true;g.add(a,b);for(const [mesh,t,bg] of [[a,"N","#00000000"],[b,"S","#00000000"]]){const pl=new THREE.Mesh(new THREE.PlaneGeometry(.34,.34),new THREE.MeshStandardMaterial({map:letterTex(t,bg,mesh===a?"#ffffff":"#1d2230"),transparent:true}));pl.rotation.x=-PI/2;pl.position.set(mesh.position.x,.232,0);g.add(pl)}
  g.position.set(m.x,.23,0);root.add(g);charges.push({p:V(m.x+Lm/2*.86*m.f,.23,0),q:1},{p:V(m.x-Lm/2*.86*m.f,.23,0),q:-1});if(mi===0){c.part("north_pole","North pole",a,.25,V(Lm/4*.7*m.f,.23,0),["north","n pole"]);c.part("south_pole","South pole",b,.25,V(-Lm/4*.7*m.f,.23,0),["south","s pole"]);c.part("magnet","Bar magnet",g,.3,V(0,.2,.26),["magnet"])}});
 const B=(q)=>{const f=V();for(const ch of charges){const d=q.clone().sub(ch.p);const r=Math.max(d.length(),.08);f.addScaledVector(d,ch.q/(r*r*r))}return f};
 const lines=[];const norths=charges.filter(x=>x.q>0);const planes=[0,PI/4,PI/2,3*PI/4];const angs=[-160,-140,-120,-100,-80,-60,-45,45,60,80,100,120,140,160];
 for(const np of norths)for(const ph of planes)for(const ad of angs){if(lines.length>70)break;const a=ad*D2R;const dir=V(Math.cos(a),Math.sin(a)*Math.cos(ph),Math.sin(a)*Math.sin(ph));const pts=[np.p.clone().addScaledVector(dir,.12)];let q=pts[0].clone();
  for(let i=0;i<700;i++){const f=B(q);if(f.lengthSq()<1e-9)break;q=q.clone().addScaledVector(f.normalize(),.035);if(i%2===0)pts.push(q.clone());if(q.length()>3.0||q.y<.005)break;if(charges.some(ch=>ch.q<0&&ch.p.distanceTo(q)<.12))break}
  if(pts.length>6&&charges.some(ch=>ch.q<0&&ch.p.distanceTo(pts[pts.length-1])<.2))lines.push(pts)}
 const lm=new THREE.MeshBasicMaterial({color:0x4d9bff,transparent:true,opacity:.9});const curves=[];lines.forEach(pts=>{const cv=new THREE.CatmullRomCurve3(pts);curves.push(cv);root.add(new THREE.Mesh(new THREE.TubeGeometry(cv,Math.min(140,pts.length),.011,5,false),lm))});
 const fl=flow(curves,{color:"#9cc8ff",size:.08,per:2,speed:.55});root.add(fl.obj);c.tick(fl.update);if(lines[3]){const h=new THREE.Group();h.position.copy(lines[3][Math.floor(lines[3].length/2)]);root.add(h);c.part("field_line","Magnetic field line",h,.05,V(),["field line","field lines","magnetic field"])}
 const paper=new THREE.Mesh(new THREE.PlaneGeometry(4.3,2.7),new THREE.MeshStandardMaterial({color:0x9d9485,roughness:.97,envMapIntensity:.25}));paper.rotation.x=-PI/2;paper.receiveShadow=true;root.add(paper);
 if(p.filings!==false){const n=1400,geo=new THREE.CylinderGeometry(.006,.006,.07,4);const im=new THREE.InstancedMesh(geo,PM({color:0x2a2b2e,metalness:.8,roughness:.45}),n);const m4=new THREE.Matrix4(),qq=new THREE.Quaternion();let k=0;
  for(let i=0;i<n*3&&k<n;i++){const x=(hash(i,1,1)-.5)*4.15,z=(hash(i,2,2)-.5)*2.55;const q=V(x,.23,z);if(mags.some(m=>Math.abs(x-m.x)<Lm/2+.05&&Math.abs(z)<.3))continue;const f=B(q);f.y=0;const mag=f.length();if(hash(i,3,3)>Math.min(1,mag*.55+.04))continue;f.normalize();qq.setFromUnitVectors(V(0,1,0),f);m4.compose(V(x,.008,z),qq,V(1,1,1));im.setMatrixAt(k++,m4)}im.count=k;root.add(im);const h=new THREE.Group();h.position.set(1.55,.01,1.0);root.add(h);c.part("iron_filings","Iron filings",h,.05,V(),["iron filings","filings"])}
 if(p.compass){const spots=[V(0,0,.95),V(1.6,0,.7),V(-1.6,0,.7),V(1.85,0,-.85),V(-1.85,0,-.85)];spots.forEach((sp,i)=>{const g=new THREE.Group();const cs=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.06,36),MAT.brass());const gl=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,.01,36),MAT.acrylic(0xffffff));gl.position.y=.04;
   const nd=new THREE.Group();const n1=new THREE.Mesh(new THREE.ConeGeometry(.035,.17,12),MAT.painted(0xd33));n1.rotation.z=-PI/2;n1.position.x=.085;const n2=n1.clone();n2.material=MAT.painted(0xeeeeee);n2.rotation.z=PI/2;n2.position.x=-.085;nd.add(n1,n2);nd.position.y=.045;g.add(cs,gl,nd);g.position.copy(sp);g.position.y=.03;root.add(g);
   const f=B(V(sp.x,.23,sp.z));nd.rotation.y=-Math.atan2(f.z,f.x);if(i===0)c.part("compass","Compass",g,.2,V(0,.06,0),["compass"])})}
 return {root,view:{elev:34,fit:.9,target:.15}}};
/* ---- volcano cut-away ---- */
const P_VOLCANO=(s,c)=>{const root=new THREE.Group(),p=s.params||{};const Rb=3,H=1.8,rim=.42,vent=.13,deep=-1.45;
 const surf=r=>r<=rim?H-.32+(r-vent)/(rim-vent)*.32:H*Math.pow(1-(r-rim)/(Rb-rim),1.7);
 const prof=[V(.001,deep),V(Rb,deep),V(Rb,0)];for(let i=1;i<=60;i++){const r=Rb-(Rb-rim)*i/60;prof.push(V(r,surf(r)))}for(let i=1;i<=8;i++){const r=rim-(rim-vent)*i/8;prof.push(V(r,surf(r)))}prof.push(V(.001,surf(vent)-.05));
 const PHI=1.5*PI,geo=new THREE.LatheGeometry(prof,140,0,PHI);const pos=geo.attributes.position;const col=new Float32Array(pos.count*3);const cA=new THREE.Color(0x3f5a26),cB=new THREE.Color(0x5a4636),cC=new THREE.Color(0x2b2624),cD=new THREE.Color(0x3d332b),tmp=new THREE.Color();
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);const r=Math.hypot(x,z),phi=Math.atan2(x,z);const ph=(phi<0?phi+TAU:phi);const edge=Math.min(1,Math.min(ph,Math.abs(PHI-ph))*4);
  if(y>.02&&r>vent+.02&&r<Rb-.02){const gul=Math.pow(Math.abs(Math.sin(ph*9+fbm(x,y,z,2)*3)),6)*.07*Math.min(1,(r-rim)*2);const n=(fbm(x*1.6,y*1.6,z*1.6,5)-.5)*.32*edge+(fbm(x*6,y*6,z*6,3)-.5)*.07*edge-gul*edge;const nr=r+n*.6;pos.setX(i,x/r*nr);pos.setZ(i,z/r*nr);pos.setY(i,y+n*.35)}
  const h=y/H;const v=fbm(x*2.5,y*2.5,z*2.5,3);if(y<.01)tmp.copy(cD).lerp(cB,v*.5);else if(h<.25)tmp.copy(cA).lerp(cB,h*4*.7+v*.3);else tmp.copy(cB).lerp(cC,Math.min(1,(h-.25)*1.4)+(v-.5)*.3);col.set([tmp.r,tmp.g,tmp.b],i*3)}
 geo.setAttribute("color",new THREE.BufferAttribute(col,3));geo.computeVertexNormals();const cone=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:0,flatShading:false}));cone.castShadow=cone.receiveShadow=true;root.add(cone);
 /* cut faces: strata + magma chamber + conduit painted in a canvas (emissive where molten) */
 const W2=1024,H2=Math.round(1024*(H-deep)/Rb);const toPx=(r,y)=>[r/Rb*W2,(H-y)/(H-deep)*H2];
 const paint=(em)=>canvasTex(W2,H2,(x,w,h)=>{x.fillStyle=em?"#000":"#4b3d33";x.fillRect(0,0,w,h);if(!em){const cols=["#5a4a3d","#6d5945","#4a3c32","#7a6450","#584638","#3f342c"];for(let i=0;i<34;i++){x.fillStyle=cols[i%6];x.beginPath();const y0=h*.04+i*h/34;x.moveTo(0,y0);for(let k=0;k<=32;k++){const xx=k/32*w;x.lineTo(xx,y0+Math.sin(k*.7+i)*6+(fbm(k*.3,i,1)-.5)*16)}x.lineTo(w,h);x.lineTo(0,h);x.fill()}
   for(let i=0;i<1800;i++){x.fillStyle="rgba(0,0,0,"+(hash(i,1,5)*.22)+")";x.fillRect(hash(i,2,5)*w,hash(i,3,5)*h,2+hash(i,4,5)*4,2)}}
   const [cx,cy]=toPx(0,-.95);const g=x.createRadialGradient(cx,cy,10,cx,cy,w*.36);g.addColorStop(0,em?"#ffd27a":"#ffe08a");g.addColorStop(.45,em?"#ff6a1a":"#ff7a2a");g.addColorStop(1,em?"#5a0a00":"#7a1a08");x.fillStyle=g;x.beginPath();x.ellipse(cx,cy,w*.34,h*.11,0,0,TAU);x.fill();
   const [vx,vy]=toPx(0,surf(vent)-.04);const lg=x.createLinearGradient(0,vy,0,cy);lg.addColorStop(0,em?"#ff9a3a":"#ffb24a");lg.addColorStop(1,em?"#ff5a12":"#ff6a1a");x.fillStyle=lg;x.beginPath();x.moveTo(0,vy);for(let k=0;k<=20;k++){const yy=vy+(cy-vy)*k/20;x.lineTo(vent/Rb*w*(1.1+.5*Math.sin(k*.9))+6,yy)}x.lineTo(0,cy);x.fill();
   if(em){x.globalCompositeOperation="lighter";const g2=x.createRadialGradient(cx,cy,0,cx,cy,w*.42);g2.addColorStop(0,"#ff7a2a55");g2.addColorStop(1,"#00000000");x.fillStyle=g2;x.fillRect(0,0,w,h)}});
 const capMap=paint(false),capEm=paint(true);capEm.colorSpace=THREE.SRGBColorSpace;
 const shape=new THREE.Shape(prof.map(q=>new THREE.Vector2(q.x,q.y)));const sg=new THREE.ShapeGeometry(shape,60);const sp=sg.attributes.position,su=sg.attributes.uv;for(let i=0;i<sp.count;i++)su.setXY(i,sp.getX(i)/Rb,(sp.getY(i)-deep)/(H-deep));
 const cm=new THREE.MeshStandardMaterial({map:capMap,emissiveMap:capEm,emissive:0xffffff,emissiveIntensity:1.35,roughness:.9,side:THREE.DoubleSide});
 const capA=new THREE.Mesh(sg,cm);capA.rotation.y=-PI/2;root.add(capA);const capB=new THREE.Mesh(sg,cm);capB.rotation.y=PI;root.add(capB);capA.receiveShadow=capB.receiveShadow=true;
 /* lava streams with scrolling molten texture */
 const lavaTex=canvasTex(256,64,(x,w,h)=>{for(let i=0;i<w;i++)for(let j=0;j<h;j++){const n=fbm(i*.05,j*.12,0,4);const r=255,g=Math.floor(80+n*150),b=Math.floor(n*n*60);x.fillStyle=`rgb(${r},${g},${b})`;x.fillRect(i,j,1,1)}});lavaTex.wrapS=lavaTex.wrapT=THREE.RepeatWrapping;
 const lavaM=new THREE.MeshStandardMaterial({color:0x220800,emissive:0xff6a1a,emissiveMap:lavaTex,emissiveIntensity:1.15,roughness:.6});const streams=[];
 for(const [ph,len] of [[.35,.75],[1.25,.95],[2.4,.6],[3.6,.85]]){const pts=[];for(let i=0;i<=24;i++){const r=rim+(Rb*len-rim)*i/24;const a=ph+Math.sin(i*.5+ph)*.06;pts.push(V(Math.sin(a)*r,surf(r)+.04+(fbm(Math.sin(a)*r*1.6,surf(r)*1.6,Math.cos(a)*r*1.6,5)-.5)*.32*.35,Math.cos(a)*r))}
  const m=tube(pts,.034,lavaM,false,64);root.add(m);streams.push(pts)}
 c.tick(dt=>{lavaTex.offset.x-=dt*.25});
 const glowC=glow("#ff8a2b",1.4,.9);glowC.position.set(0,H,0);root.add(glowC);const pl=new THREE.PointLight(0xff7a2a,6,4,1.6);pl.position.set(0,H+.25,0);root.add(pl);
 /* lava fountain + smoke/ash plume */
 const nF=90,fg=new THREE.BufferGeometry(),fp=new Float32Array(nF*3);fg.setAttribute("position",new THREE.BufferAttribute(fp,3));const fpts=new THREE.Points(fg,new THREE.PointsMaterial({map:glowTex("#ffa040"),size:.12,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));fpts.frustumCulled=false;root.add(fpts);
 const fv=[];for(let i=0;i<nF;i++)fv.push({t:hash(i,1,9)*1.4,v:V((hash(i,2,9)-.5)*.7,1.2+hash(i,3,9)*1.1,(hash(i,4,9)-.5)*.7)});
 const smokeTex=canvasTex(128,128,(x)=>{const g=x.createRadialGradient(64,64,4,64,64,62);g.addColorStop(0,"rgba(90,86,84,.85)");g.addColorStop(.6,"rgba(70,66,64,.35)");g.addColorStop(1,"rgba(60,56,54,0)");x.fillStyle=g;x.fillRect(0,0,128,128)});
 const smoke=[];for(let i=0;i<26;i++){const sp2=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeTex,transparent:true,depthWrite:false,opacity:.0}));root.add(sp2);smoke.push({s:sp2,t:i/26*6})}
 const ash=new THREE.Group();ash.position.set(.4,H+1.5,0);root.add(ash);
 c.tick(dt=>{for(let i=0;i<nF;i++){const f=fv[i];f.t+=dt;if(f.t>1.4)f.t=0;const t=f.t;fp.set([f.v.x*t,H-.1+f.v.y*t-2.4*t*t,f.v.z*t],i*3)}fg.attributes.position.needsUpdate=true;
  for(const m of smoke){m.t+=dt;if(m.t>6)m.t=0;const k=m.t/6;m.s.position.set(Math.sin(m.t*.7+k*5)*.15+k*1.1,H+.2+k*2.4,Math.cos(m.t*.5)*.15);m.s.scale.setScalar(.4+k*2.2);m.s.material.opacity=Math.sin(k*PI)*.75;m.s.material.rotation=m.t*.2}});
 c.part("crater","Crater",glowC,.2,V(0,.05,0),["crater","mouth"]);c.part("magma_chamber","Magma chamber",capA,.2,V(-.001,-.95,.9),["magma chamber","magma"]);
 const vh=new THREE.Group();vh.position.set(0,.45,0);root.add(vh);c.part("vent","Main vent (conduit)",vh,.05,V(),["vent","conduit","pipe"]);
 const lh=new THREE.Group();lh.position.copy(streams[1][14]);root.add(lh);c.part("lava","Lava",lh,.05,V(),["lava"]);c.part("ash_cloud","Ash and gases",ash,.3,V(),["ash","smoke","gases","gas"]);
 const st=new THREE.Group();st.position.set(-2.2,-.6,.001);capB.add(st);const sth=new THREE.Group();sth.position.set(-2.3,-.5,0);root.add(sth);c.part("rock_layers","Layers of rock",sth,.05,V(),["layers","rock","crust"]);
 return {root,view:{elev:18,azim:-45,fit:.82,target:.45}}};
/* ---- Earth's layers (cut-away) ---- */
const P_LAYERS=(s,c)=>{const root=new THREE.Group();const R=1.6,PHI=1.5*PI;const g=new THREE.Group();root.add(g);
 const shell=new THREE.Mesh(new THREE.SphereGeometry(R,96,64,PI/2,PHI),new THREE.MeshStandardMaterial({map:tex("earth"),roughness:.8,side:THREE.DoubleSide}));shell.castShadow=true;g.add(shell);
 const bands=[[1,"#6b4f3a"],[.975,"#c2521c"],[.82,"#e2702a"],[.55,"#ffae3a"],[.33,"#ffe38a"]];
 const capT=(em)=>canvasTex(512,512,(x)=>{const cx=256;const rr=f=>f*256;const st=[[1,"#5a4232"],[.975,"#a83e14"],[.55,"#f08a2a"],[.19,"#fff1b0"]];
  let g1=x.createRadialGradient(cx,cx,rr(.55),cx,cx,rr(.975));g1.addColorStop(0,em?"#4a1500":"#e0632a");g1.addColorStop(1,em?"#1a0500":"#8f2f10");x.fillStyle=em?"#000":"#5a4232";x.beginPath();x.arc(cx,cx,rr(1),0,TAU);x.fill();x.fillStyle=g1;x.beginPath();x.arc(cx,cx,rr(.975),0,TAU);x.fill();
  let g2=x.createRadialGradient(cx,cx,rr(.2),cx,cx,rr(.55));g2.addColorStop(0,em?"#ff9a2a":"#ffc04a");g2.addColorStop(1,em?"#c04000":"#f07a22");x.fillStyle=g2;x.beginPath();x.arc(cx,cx,rr(.55),0,TAU);x.fill();
  let g3=x.createRadialGradient(cx,cx,0,cx,cx,rr(.2));g3.addColorStop(0,em?"#ffc94a":"#ffe7a0");g3.addColorStop(1,em?"#f6b23a":"#ffd77a");x.fillStyle=g3;x.beginPath();x.arc(cx,cx,rr(.2),0,TAU);x.fill();
  /* v16.3: thin dark boundary rings so every layer (incl. the small inner core) reads as its own band on phones */
  x.strokeStyle=em?"#000":"rgba(45,14,4,.7)";x.lineWidth=em?5:3.5;[.975,.55,.2].forEach(f=>{x.beginPath();x.arc(cx,cx,rr(f),0,TAU);x.stroke()})});
 const cmat=new THREE.MeshStandardMaterial({map:capT(false),emissiveMap:capT(true),emissive:0xffffff,emissiveIntensity:.85,roughness:.85,side:THREE.DoubleSide});
 const half=()=>{const m=new THREE.Mesh(new THREE.CircleGeometry(R,96,-PI/2,PI),cmat);return m};
 const cA=half();cA.rotation.y=PI;g.add(cA);const cB=half();cB.rotation.y=-PI/2;g.add(cB);
 const at=(f,y)=>V(R*f*.7,y,0.001);
 /* v16.3: anchors spread over the full height of the cut face (crust top, mantle upper, inner core centre, outer core lower) so labels never stack at the top on 360 px */
 const on=(r,y)=>V(R*Math.sqrt(Math.max(0,r*r-y*y)),R*y,.01);
 /* v17: each label has its own row and leans OUT across the cut face (dir in the face's own axes), so the inner-core label no longer hangs over the face's left edge on 360 px */
 c.part("crust","Crust",cB,.05,on(.988,.86),["crust"],{dir:[.55,1,.15],len:.42});c.part("mantle","Mantle",cB,.05,on(.8,.5),["mantle"],{dir:[1,.35,.15],len:.55});
 c.part("outer_core","Outer core",cB,.05,on(.5,-.42),["outer core"],{dir:[1,-.45,.15],len:.75});c.part("inner_core","Inner core",cB,.05,on(.15,-.03),["inner core"],{dir:[1,-.12,.15],len:1.05});
 /* v17: no centre glow sprite here: its camera-facing plane cut through the open corner and showed as a white wedge at the centre */let t=0;c.tick(dt=>{t+=dt;g.rotation.y=PI/4+.35+Math.sin(t*.3)*.2});
 return {root,space:true,view:{elev:18,fit:(typeof innerWidth==='number'&&innerHeight>0&&innerWidth/innerHeight>1.25)?.7:.8,target:0}}};
/* ---- maths solids ---- */
const P_SOLID=(s,c)=>{const root=new THREE.Group(),p=s.params||{};const sh=String(p.shape||"cube").toLowerCase();const d=p.dims||{};const n=(v,def)=>clamp(v??def,.1,100);
 let geo,dims=[];const S=2.2;const col=0x6fb8ff;
 if(sh==="cube"){const a=n(d.a,4);geo=new THREE.BoxGeometry(S,S,S);dims=[["edge",V(-S/2,-S/2,S/2),V(S/2,-S/2,S/2)]]}
 else if(sh==="cuboid"){const l=n(d.l,6),b=n(d.b,4),h=n(d.h,3),m=Math.max(l,b,h);const L=S*l/m,B=S*b/m,Hh=S*h/m;geo=new THREE.BoxGeometry(L,Hh,B);dims=[["length",V(-L/2,-Hh/2,B/2),V(L/2,-Hh/2,B/2)],["breadth",V(L/2,-Hh/2,B/2),V(L/2,-Hh/2,-B/2)],["height",V(L/2,-Hh/2,B/2),V(L/2,Hh/2,B/2)]]}
 else if(sh==="cylinder"||sh==="cone"||sh==="frustum"){const r=n(d.r,3),h=n(d.h,7),r2=n(d.r2,1.5),m=Math.max(2*r,h);const R=S*r/m,Hh=S*h/m,R2=sh==="frustum"?S*r2/m:0;geo=sh==="cylinder"?new THREE.CylinderGeometry(R,R,Hh,96,1):new THREE.CylinderGeometry(sh==="cone"?0:R2,R,Hh,96,1);
  dims=[["radius",V(0,-Hh/2,0),V(R,-Hh/2,0)],["height",V(0,-Hh/2,0),V(0,Hh/2,0)]];if(sh==="cone")dims.push(["slant_height",V(0,Hh/2,0),V(-R,-Hh/2,0)])}
 else if(sh==="sphere"||sh==="hemisphere"){const R=S/2;geo=sh==="sphere"?new THREE.SphereGeometry(R,96,64):new THREE.SphereGeometry(R,96,48,0,TAU,0,PI/2);dims=[["radius",V(0,sh==="sphere"?0:0,0),V(R,0,0)]]}
 else if(sh==="pyramid"){const R=S/Math.SQRT2;geo=new THREE.ConeGeometry(R,S,4,1);geo.rotateY(PI/4);dims=[["height",V(0,-S/2,0),V(0,S/2,0)],["base",V(-S/2,-S/2,S/2),V(S/2,-S/2,S/2)]]}
 else if(sh==="prism"){const R=S*.62;geo=new THREE.CylinderGeometry(R,R,S,3,1);dims=[["height",V(R,-S/2,0),V(R,S/2,0)]]}
 else throw new Error("unknown solid");
 geo.computeBoundingBox();const yoff=-geo.boundingBox.min.y;const g=new THREE.Group();g.position.y=yoff;root.add(g);
 const solid=new THREE.Mesh(geo,MAT.acrylic(col));solid.renderOrder=2;g.add(solid);const inner=new THREE.Mesh(geo,PM({color:col,roughness:.3,transparent:true,opacity:.18,side:THREE.BackSide,depthWrite:false}));g.add(inner);
 const sh2=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));sh2.castShadow=true;g.add(sh2);
 const edges=new THREE.LineSegments(new THREE.EdgesGeometry(geo,25),new THREE.LineBasicMaterial({color:0xe8f4ff}));g.add(edges);
 if(!/sphere/.test(sh)){const vs=new Set(),ep=edges.geometry.attributes.position;for(let i=0;i<ep.count;i++)vs.add([ep.getX(i),ep.getY(i),ep.getZ(i)].map(v=>v.toFixed(3)).join(","));if(vs.size<=12){let first=null;vs.forEach(k=>{const [x,y,z]=k.split(",").map(Number);const dot=new THREE.Mesh(new THREE.SphereGeometry(.045,16,12),MAT.emissive(0xffd166,1.2));dot.position.set(x,y,z);g.add(dot);if(!first){first=dot;c.part("vertex","Vertex",dot,.05,V(),["vertex","vertices","corner"])}})}
  const fh=new THREE.Group();fh.position.set(0,0,geo.boundingBox.max.z*.98);g.add(fh);c.part("face","Face",fh,.05,V(),["face","faces","surface"])}
 else{const eq=new THREE.Mesh(new THREE.TorusGeometry(S/2,.006,6,160),new THREE.MeshBasicMaterial({color:0xe8f4ff}));eq.rotation.x=PI/2;g.add(eq)}
 const EN={edge:"Edge",length:"Length",breadth:"Breadth",height:"Height",radius:"Radius",slant_height:"Slant height",base:"Base"};
 dims.forEach(([k,a,b])=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,a.distanceTo(b),8),MAT.emissive(0xffd166,1.3));m.position.copy(a.clone().lerp(b,.5));m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());g.add(m);
  for(const q of [a,b]){const t=new THREE.Mesh(new THREE.SphereGeometry(.04,12,8),MAT.emissive(0xffd166,1.3));t.position.copy(q);g.add(t)}const h=new THREE.Group();h.position.copy(a.clone().lerp(b,.5));g.add(h);c.part(k,EN[k],h,.05,V(),[k.replace("_"," ")])});
 c.tick(dt=>g.rotation.y+=dt*.3);
 return {root,view:{elev:24,fit:1.35}}};
/* ---- Rich Hero 3D Models: Car, Vidhansabha, Rocket, Airplane, Taj Mahal ---- */
const M_STONE=(c=0xd9c29c)=>PM({color:c,roughness:.82,metalness:.04});
const M_MARBLE=(c=0xf5f1e8)=>PM({color:c,roughness:.38,metalness:.05,clearcoat:.35,clearcoatRoughness:.25});
const M_WOOD=(c=0x7c4f2b)=>PM({color:c,roughness:.72,metalness:.02});
const M_RUBBER=()=>PM({color:0x1b1d22,roughness:.88,metalness:.06});
const M_FOLIAGE=(c=0x2d6a3e)=>PM({color:c,roughness:.85,metalness:0});
function customMat(spec,colOverride){
 const col=colOverride||spec?.color||0x6fb8ff;
 const m=String(spec?.mat||"painted").toLowerCase();
 if(m==="steel"||m==="silver")return MAT.steel();if(m==="darksteel")return MAT.darksteel();
 if(m==="copper")return MAT.copper();if(m==="brass"||m==="gold")return MAT.brass();
 if(m==="sandstone")return M_STONE(colOverride||0xd8b98b);if(m==="marble")return M_MARBLE(colOverride||0xf4efe6);
 if(m==="wood")return M_WOOD(colOverride||0x7c4f2b);if(m==="glass"||m==="acrylic")return MAT.acrylic(colOverride||0x8cd0ff);
 if(m==="rubber"||m==="graphite")return M_RUBBER();if(m==="foliage")return M_FOLIAGE(colOverride||0x2e6f40);
 if(m==="plastic")return MAT.plastic(col);if(m==="emissive")return MAT.emissive(colOverride||0xffcf6b,1.6);
 return MAT.painted(col);
}
function archMesh(w,h,depth,thick,mat){
 const outer=new THREE.Shape();const hw=w/2,ir=Math.max(.05,hw-thick),sh=Math.max(.05,h-hw);
 outer.moveTo(-hw,0);outer.lineTo(-hw,sh);outer.absarc(0,sh,hw,PI,0,true);outer.lineTo(hw,0);
 outer.lineTo(ir,0);outer.lineTo(ir,sh);outer.absarc(0,sh,ir,0,PI,false);outer.lineTo(-ir,0);outer.closePath();
 const g=new THREE.ExtrudeGeometry(outer,{depth,bevelEnabled:true,bevelThickness:.015,bevelSize:.015,bevelSegments:2});
 g.translate(0,0,-depth/2);return new THREE.Mesh(g,mat);
}
const P_CAR=(s,c)=>{
 const root=new THREE.Group();
 const paintC=MAT.painted(0x1f66be),darkM=MAT.darksteel(),steelM=MAT.steel(),brassM=MAT.brass(),copM=MAT.copper(),rubM=M_RUBBER();
 const glassM=new THREE.MeshPhysicalMaterial({color:0x78b9ff,roughness:.08,metalness:.1,transmission:.68,transparent:true,opacity:.48,ior:1.45});
 const sleeveM=new THREE.MeshPhysicalMaterial({color:0xdceeff,roughness:.12,transmission:.75,transparent:true,opacity:.4});
 // Lower car beltline body with wheel-arch cutouts (never covers glass windows or front cutaway engine bay)
 const lowerSh=new THREE.Shape();
 lowerSh.moveTo(-2.16,.30);lowerSh.lineTo(-2.22,.56);lowerSh.lineTo(-2.06,.82);
 lowerSh.lineTo(-1.05,.86);lowerSh.lineTo(1.08,.85);lowerSh.lineTo(1.98,.74);lowerSh.lineTo(2.18,.44);lowerSh.lineTo(2.04,.30);
 lowerSh.lineTo(1.62,.30);lowerSh.absarc(1.26,.30,.36,0,PI,false);lowerSh.lineTo(-.90,.30);
 lowerSh.absarc(-1.26,.30,.36,0,PI,false);lowerSh.lineTo(-2.16,.30);
 // Far side & rear coachwork (Z: -0.70 .. +0.16) + near door & rear quarter so front-right engine bay (+Z, +X) stays visible!
 const farBodyG=new THREE.ExtrudeGeometry(lowerSh,{depth:.88,bevelEnabled:true,bevelThickness:.05,bevelSize:.04,bevelSegments:4,curveSegments:20});
 farBodyG.translate(0,0,-.72);const bodyM=new THREE.Mesh(farBodyG,paintC);bodyM.castShadow=bodyM.receiveShadow=true;root.add(bodyM);
 // Near-side door + rear fender profile (X: -2.18 .. +0.98 on Z > 0.16), leaving front right hood open as a sleek cutaway showcase
 const nearSh=new THREE.Shape();
 nearSh.moveTo(-2.16,.30);nearSh.lineTo(-2.22,.56);nearSh.lineTo(-2.06,.82);
 nearSh.lineTo(.98,.84);nearSh.lineTo(.98,.30);nearSh.lineTo(-.90,.30);
 nearSh.absarc(-1.26,.30,.36,0,PI,false);nearSh.lineTo(-2.16,.30);
 const nearG=new THREE.ExtrudeGeometry(nearSh,{depth:.56,bevelEnabled:true,bevelThickness:.05,bevelSize:.04,bevelSegments:4,curveSegments:20});
 nearG.translate(0,0,.16);const nearM=new THREE.Mesh(nearG,paintC);nearM.castShadow=nearM.receiveShadow=true;root.add(nearM);
 // Sleek metallic roof panel & A/B/C pillars forming an open glass greenhouse (no solid blue block hiding seats/steering)
 const roof=new THREE.Mesh(new RoundedBoxGeometry(1.42,.08,1.26,3,.03),paintC);roof.position.set(-.18,1.28,0);roof.castShadow=true;root.add(roof);
 for(const sd of [-1,1]){
  const ap=new THREE.Mesh(new THREE.BoxGeometry(.64,.055,.06),darkM);ap.position.set(.74,1.07,sd*.6);ap.rotation.z=-.62;root.add(ap);
  const bp=new THREE.Mesh(new THREE.BoxGeometry(.07,.44,.055),darkM);bp.position.set(-.12,1.06,sd*.62);root.add(bp);
  const cp=new THREE.Mesh(new THREE.BoxGeometry(.72,.06,.06),darkM);cp.position.set(-.98,1.08,sd*.6);cp.rotation.z=.52;root.add(cp);
  const handle=new THREE.Mesh(new RoundedBoxGeometry(.16,.035,.04,2,.01),steelM);handle.position.set(-.02,.76,sd*.76);root.add(handle);
  const mir=new THREE.Mesh(new RoundedBoxGeometry(.16,.09,.22,2,.03),paintC);mir.position.set(.56,.90,sd*.82);root.add(mir);
 }
 // Tinted sloped front windshield, rear window & far side glass + acrylic front hood hinged upward slightly
 const fWind=new THREE.Mesh(new RoundedBoxGeometry(.74,.03,1.22,2,.01),glassM);fWind.position.set(.74,1.07,0);fWind.rotation.z=-.62;root.add(fWind);
 const rWind=new THREE.Mesh(new RoundedBoxGeometry(.80,.03,1.22,2,.01),glassM);rWind.position.set(-.98,1.08,0);rWind.rotation.z=.52;root.add(rWind);
 const sGlass=new THREE.Mesh(new RoundedBoxGeometry(1.75,.40,.02,2,.01),glassM);sGlass.position.set(-.16,1.06,-.61);root.add(sGlass);
 const hoodGlass=new THREE.Mesh(new RoundedBoxGeometry(1.06,.035,1.26,2,.01),glassM);hoodGlass.position.set(1.52,.98,0);hoodGlass.rotation.z=.22;root.add(hoodGlass);
 // Underbody chassis frame, front bumper & wide air-intake grille + LED lights
 const chassis=new THREE.Mesh(new RoundedBoxGeometry(4.24,.12,1.38,3,.03),darkM);chassis.position.set(0,.28,0);chassis.castShadow=true;root.add(chassis);
 const bumper=new THREE.Mesh(new RoundedBoxGeometry(.22,.26,1.44,3,.04),darkM);bumper.position.set(2.14,.42,0);root.add(bumper);
 const grille=new THREE.Mesh(new RoundedBoxGeometry(.1,.22,.82,2,.02),MAT.graphite());grille.position.set(2.22,.54,0);root.add(grille);
 for(let i=-3;i<=3;i++){const sl=new THREE.Mesh(new THREE.BoxGeometry(.11,.016,.78),steelM);sl.position.set(2.23,.48+i*.028,0);root.add(sl)}
 for(const sd of [-1,1]){
  const hl=new THREE.Mesh(new RoundedBoxGeometry(.14,.11,.30,3,.03),MAT.emissive(0xfff4c2,2.4));hl.position.set(2.15,.64,sd*.54);root.add(hl);
  const tl=new THREE.Mesh(new RoundedBoxGeometry(.1,.10,.34,2,.02),MAT.emissive(0xff2b2b,2.0));tl.position.set(-2.20,.68,sd*.55);root.add(tl);
 }
 // Interior dashboard, bucket seats & tilted steering wheel inside cabin
 const dash=new THREE.Mesh(new RoundedBoxGeometry(.36,.24,1.22,2,.03),darkM);dash.position.set(.68,.76,0);root.add(dash);
 for(const sd of [-1,1]){
  const seat=new THREE.Mesh(new RoundedBoxGeometry(.42,.48,.34,3,.05),MAT.plastic(0x3a4659));seat.position.set(-.08,.76,sd*.32);root.add(seat);
 }
 const swRim=new THREE.Mesh(new THREE.TorusGeometry(.16,.024,12,28),darkM);swRim.position.set(.46,.92,.32);swRim.rotation.y=PI/2;swRim.rotation.x=.38;root.add(swRim);
 // Cutaway Inline-4 Engine Bay (X: 1.05..2.05) — clearly visible crank block, 4 glass cylinders & pumping brass pistons, copper radiator, fan & battery!
 const engBlock=new THREE.Mesh(new RoundedBoxGeometry(.64,.26,.44,3,.04),steelM);engBlock.position.set(1.36,.48,0);root.add(engBlock);
 const pistons=[];
 for(let i=0;i<4;i++){
  const slv=new THREE.Mesh(new THREE.CylinderGeometry(.065,.065,.22,18),sleeveM);slv.position.set(1.16+i*.135,.69,0);root.add(slv);
  const pst=new THREE.Mesh(new THREE.CylinderGeometry(.050,.050,.11,16),brassM);pst.position.set(1.16+i*.135,.69,0);root.add(pst);pistons.push(pst);
 }
 const rad=new THREE.Mesh(new RoundedBoxGeometry(.09,.36,.72,2,.02),copM);rad.position.set(1.94,.52,0);root.add(rad);
 const rfan=new THREE.Group();rfan.position.set(1.85,.52,0);
 for(let i=0;i<5;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(.02,.15,.05),brassM);b.rotation.x=i*TAU/5;b.position.set(0,Math.cos(i*TAU/5)*.08,Math.sin(i*TAU/5)*.08);rfan.add(b)}
 root.add(rfan);
 const bat=new THREE.Mesh(new RoundedBoxGeometry(.22,.22,.22,2,.02),MAT.plastic(0x1f2430));bat.position.set(1.52,.48,.42);root.add(bat);
 const bp=new THREE.Mesh(new THREE.CylinderGeometry(.024,.024,.05,12),MAT.painted(0xe83b3b));bp.position.set(1.56,.61,.44);root.add(bp);
 // Chrome exhaust system + rear sport spoiler
 const exPts=[V(1.1,.38,-.16),V(.2,.22,-.18),V(-1.5,.22,-.20),V(-2.24,.30,-.30)];
 const exMesh=tube(exPts,.036,steelM,false,28);root.add(exMesh);
 const spoiler=new THREE.Mesh(new RoundedBoxGeometry(.18,.04,1.34,2,.015),darkM);spoiler.position.set(-2.06,.88,0);root.add(spoiler);
 // 4 Detailed Wheels (sculpted tire + recessed alloy rim + spokes + disc brake + red caliper)
 const wheelSpin=[];let wheelRef=null,brakeRef=null;
 const wheelPos=[[1.26,.34,.75],[1.26,.34,-.75],[-1.26,.34,.75],[-1.26,.34,-.75]];
 wheelPos.forEach(([wx,wy,wz],wi)=>{
  const wg=new THREE.Group();wg.position.set(wx,.36,wz);root.add(wg);
  const rot=new THREE.Group();wg.add(rot);wheelSpin.push(rot);
  const tire=new THREE.Mesh(new THREE.TorusGeometry(.28,.085,18,36),rubM);tire.castShadow=true;rot.add(tire);
  const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.16,28),darkM);barrel.rotation.x=PI/2;rot.add(barrel);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(.21,.21,.05,28),steelM);rim.rotation.x=PI/2;rim.position.z=wz>0?.06:-.06;rot.add(rim);
  for(let i=0;i<5;i++){const sp=new THREE.Mesh(new THREE.BoxGeometry(.038,.20,.06),steelM);sp.rotation.z=i*TAU/5;sp.position.z=wz>0?.07:-.07;rot.add(sp)}
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.08,16),brassM);cap.rotation.x=PI/2;cap.position.z=wz>0?.075:-.075;rot.add(cap);
  const disc=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.04,24),brassM);disc.rotation.x=PI/2;wg.add(disc);
  const cal=new THREE.Mesh(new RoundedBoxGeometry(.09,.12,.08,2,.02),MAT.painted(0xe83b2b));cal.position.set(.12,.10,wz>0?.05:-.05);wg.add(cal);
  if(wi===0){wheelRef=wg;brakeRef=cal}
 });
 c.tick((dt,t)=>{wheelSpin.forEach(w=>w.rotation.z-=dt*3.2);rfan.rotation.x+=dt*9;pistons.forEach((p,i)=>p.position.y=.69+Math.sin(t*10+i*1.6)*.05)});
 c.part("engine","Engine & pistons",engBlock,.28,V(0,.18,0),["engine","piston","cylinders"]);
 c.part("radiator","Radiator & cooling",rad,.18,V(0,.14,0),["radiator","cooling","fan"]);
 c.part("battery","12V Battery",bat,.16,V(0,.12,0),["battery","power"]);
 c.part("wheels","Wheels & rims",wheelRef,.34,V(0,.2,0),["wheel","wheels","tire","tyre","rim"]);
 c.part("brakes","Disc brakes",brakeRef,.16,V(0,.05,0),["brake","brakes","caliper"]);
 c.part("cabin","Cabin & steering",swRim,.3,V(-.1,.12,0),["cabin","interior","steering","seats"]);
 c.part("chassis","Chassis body",bodyM,.5,V(-.6,.4,0),["chassis","body","frame"]);
 c.part("lights","LED headlights",root,.2,V(2.15,.64,.54),["light","lights","headlight"]);
 c.part("exhaust","Exhaust pipe",exMesh,.2,V(-2.1,.30,-.30),["exhaust","silencer","pipe"]);
 return {root,view:{elev:22,azim:38,fit:.95,target:.35}};
};
const P_VIDHANSABHA=(s,c)=>{
 const root=new THREE.Group();
 const sandM=M_STONE(0xd8b48a),creamM=M_MARBLE(0xf3ece0),darkS=M_STONE(0x8e6b48),brassM=MAT.brass(),winM=MAT.emissive(0xffd78c,1.15),lawnM=M_FOLIAGE(0x2b6e3f);
 // Landscaped green podium lawn + Sandstone plinth
 const lawn=new THREE.Mesh(new RoundedBoxGeometry(5.6,.12,3.6,2,.04),lawnM);lawn.position.y=.06;lawn.receiveShadow=true;root.add(lawn);
 const plinth=new THREE.Mesh(new RoundedBoxGeometry(4.9,.26,2.8,2,.04),sandM);plinth.position.y=.25;plinth.castShadow=plinth.receiveShadow=true;root.add(plinth);
 // Grand front Ceremonial Staircase (10 broad steps leading up to main facade)
 const stepsG=new THREE.Group();root.add(stepsG);
 for(let i=0;i<8;i++){const st=new THREE.Mesh(new THREE.BoxGeometry(1.5-i*.03,.04,.75-i*.07),creamM);st.position.set(0,.14+i*.035,1.45-i*.04);st.receiveShadow=true;stepsG.add(st)}
 for(const sd of [-1,1]){const bal=new THREE.Mesh(new RoundedBoxGeometry(.1,.22,.72,2,.02),sandM);bal.position.set(sd*.78,.28,1.38);stepsG.add(bal)}
 // Main Legislative Building Wing Block & Central Assembly Chamber Block
 const mainBldg=new THREE.Mesh(new RoundedBoxGeometry(4.4,.96,1.6,2,.03),sandM);mainBldg.position.set(0,.86,-.08);mainBldg.castShadow=mainBldg.receiveShadow=true;root.add(mainBldg);
 const centerBlock=new THREE.Mesh(new RoundedBoxGeometry(1.7,1.22,1.95,2,.04),creamM);centerBlock.position.set(0,.98,0);centerBlock.castShadow=centerBlock.receiveShadow=true;root.add(centerBlock);
 // Cornice band across roofline
 const cornice=new THREE.Mesh(new THREE.BoxGeometry(4.52,.08,1.72),creamM);cornice.position.set(0,1.36,-.08);root.add(cornice);
 // Recessed arched colonnade along Left & Right Wings
 const wingsG=new THREE.Group();root.add(wingsG);
 for(const side of [-1,1])for(let k=0;k<3;k++){
  const x=side*(1.12+k*.42);
  const arch=archMesh(.34,.66,.12,.06,creamM);arch.position.set(x,.42,.73);wingsG.add(arch);
  const win=new THREE.Mesh(new THREE.BoxGeometry(.2,.42,.04),winM);win.position.set(x,.66,.68);wingsG.add(win);
 }
 // Grand Classical Pillared Portico + Triangular Pediment
 const porticoG=new THREE.Group();root.add(porticoG);
 for(let i=0;i<6;i++){const px=-.62+i*.248;
  const col=new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,.88,16),creamM);col.position.set(px,.86,1.08);col.castShadow=true;porticoG.add(col);
  const cap=new THREE.Mesh(new THREE.BoxGeometry(.14,.06,.14),brassM);cap.position.set(px,1.32,1.08);porticoG.add(cap);
  const bs=new THREE.Mesh(new THREE.BoxGeometry(.14,.06,.14),darkS);bs.position.set(px,.41,1.08);porticoG.add(bs);
 }
 const pedSh=new THREE.Shape();pedSh.moveTo(-.78,0);pedSh.lineTo(0,.34);pedSh.lineTo(.78,0);pedSh.closePath();
 const pedG=new THREE.ExtrudeGeometry(pedSh,{depth:.26,bevelEnabled:true,bevelThickness:.02,bevelSize:.02});
 const ped=new THREE.Mesh(pedG,creamM);ped.position.set(0,1.38,.92);ped.castShadow=true;porticoG.add(ped);
 const seal=new THREE.Mesh(new THREE.CylinderGeometry(.1,.1,.04,24),brassM);seal.rotation.x=PI/2;seal.position.set(0,1.52,1.19);porticoG.add(seal);
 // Colonnaded Drum & Iconic Ribbed Central Dome (LatheGeometry) + Lotus Finial + Animated Indian Flag
 const drum=new THREE.Mesh(new THREE.CylinderGeometry(.72,.76,.36,32),creamM);drum.position.set(0,1.76,0);drum.castShadow=true;root.add(drum);
 for(let i=0;i<14;i++){const a=i*TAU/14;const cw=new THREE.Mesh(new THREE.BoxGeometry(.09,.18,.04),winM);cw.position.set(Math.sin(a)*.72,1.76,Math.cos(a)*.72);cw.rotation.y=a;root.add(cw)}
 const domePts=[];for(let i=0;i<=20;i++){const th=i/20*PI/2;domePts.push(V(Math.cos(th)*.72,Math.sin(th)*.62))}
 const dome=new THREE.Mesh(new THREE.LatheGeometry(domePts,36),creamM);dome.position.set(0,1.94,0);dome.castShadow=true;root.add(dome);
 // Finial spire & waving National Flag
 const finial=new THREE.Mesh(new THREE.ConeGeometry(.07,.24,16),brassM);finial.position.set(0,2.66,0);root.add(finial);
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.012,.015,.42,8),MAT.steel());pole.position.set(0,2.92,0);root.add(pole);
 const flagTex=canvasTex(192,128,(x,w,h)=>{
  x.fillStyle="#ff9933";x.fillRect(0,0,w,h/3);
  x.fillStyle="#ffffff";x.fillRect(0,h/3,w,h/3);
  x.fillStyle="#138808";x.fillRect(0,2*h/3,w,h/3);
  x.strokeStyle="#000080";x.lineWidth=3;x.beginPath();x.arc(w/2,h/2,h/7,0,TAU);x.stroke();
 });
 const flagGeo=new THREE.PlaneGeometry(.34,.22,14,4);
 const flag=new THREE.Mesh(flagGeo,new THREE.MeshStandardMaterial({map:flagTex,side:2,roughness:.5}));
 flag.position.set(.18,3.0,0);root.add(flag);
 const fPos=flagGeo.attributes.position;const fOrig=Array.from(fPos.array);
 c.tick((dt,t)=>{for(let i=0;i<fPos.count;i++){const x=fOrig[i*3];const env=Math.max(0,(x+.17)/.34);fPos.setZ(i,Math.sin(x*16-t*6)*.032*env)}fPos.needsUpdate=true});
 c.part("dome","Central dome",dome,.4,V(0,.35,0),["dome","roof"]);
 c.part("flag","National flag & finial",flag,.18,V(0,.08,0),["flag","emblem","finial","spire"]);
 c.part("portico","Pillared portico",porticoG,.4,V(0,1.15,1.15),["portico","columns","pillars","entrance"]);
 c.part("chamber","Assembly chamber",centerBlock,.5,V(0,.9,.85),["chamber","hall","assembly","house"]);
 c.part("wings","Wing colonnades",wingsG,.4,V(-1.7,.75,.75),["wing","wings","office","offices","arcade"]);
 c.part("steps","Grand staircase",stepsG,.3,V(0,.28,1.35),["steps","stairs","staircase"]);
 c.part("plinth","Courtyard plinth",plinth,.5,V(2.1,.26,1.1),["plinth","courtyard","base"]);
 return {root,view:{elev:20,azim:24,fit:1.05,target:.44}};
};
const P_ROCKET=(s,c)=>{
 const root=new THREE.Group();const whiteM=M_MARBLE(0xf3f5f8),orgM=MAT.painted(0xe8622a),darkM=MAT.darksteel(),steelM=MAT.steel();
 const nosePts=[];for(let i=0;i<=16;i++){const k=i/16;nosePts.push(V(Math.sin(k*PI/2)*.36,1.0-(1-k)*.0))}
 const corePts=[V(0,0),V(.36,0),V(.36,2.1),V(.28,2.55),V(0,3.15)];
 const body=new THREE.Mesh(new THREE.LatheGeometry(corePts,36),whiteM);body.position.y=.4;body.castShadow=true;root.add(body);
 const nose=new THREE.Group();nose.position.y=3.15;root.add(nose);
 const stage2=new THREE.Mesh(new THREE.CylinderGeometry(.365,.365,.55,32),darkM);stage2.position.y=2.2;root.add(stage2);
 const nozzle=new THREE.Mesh(new THREE.CylinderGeometry(.14,.28,.35,28,1,true),steelM);nozzle.position.y=.24;root.add(nozzle);
 const boostG=new THREE.Group();root.add(boostG);
 for(const sd of [-1,1]){
  const b=new THREE.Mesh(new THREE.CylinderGeometry(.15,.15,1.4,24),orgM);b.position.set(sd*.52,1.1,0);b.castShadow=true;boostG.add(b);
  const bc=new THREE.Mesh(new THREE.ConeGeometry(.15,.36,24),whiteM);bc.position.set(sd*.52,1.98,0);boostG.add(bc);
  const bn=new THREE.Mesh(new THREE.CylinderGeometry(.07,.13,.2,16),darkM);bn.position.set(sd*.52,.32,0);boostG.add(bn);
 }
 const finSh=new THREE.Shape();finSh.moveTo(0,0);finSh.lineTo(.42,-.18);finSh.lineTo(.42,-.58);finSh.lineTo(0,-.48);finSh.closePath();
 const finG=new THREE.ExtrudeGeometry(finSh,{depth:.04,bevelEnabled:true,bevelThickness:.01,bevelSize:.01});finG.translate(0,0,-.02);
 const finsG=new THREE.Group();root.add(finsG);
 for(let i=0;i<4;i++){const fn=new THREE.Mesh(finG,darkM);fn.position.set(0,.9,0);fn.rotation.y=i*PI/2;fn.translateOnAxis(V(1,0,0),.34);finsG.add(fn)}
 const flame=new THREE.Mesh(new THREE.ConeGeometry(.24,.9,24),MAT.emissive(0xff8e2b,2.4));flame.rotation.x=PI;flame.position.y=-.15;root.add(flame);
 c.tick((dt,t)=>{flame.scale.set(1+Math.sin(t*24)*.08,1+Math.cos(t*19)*.15,1+Math.sin(t*24)*.08)});
 c.part("nose","Payload fairing",nose,.2,V(0,0,0),["nose","fairing","payload"]);
 c.part("stage2","Upper stage",stage2,.25,V(0,0,.35),["stage","second stage"]);
 c.part("stage1","Core booster",body,.35,V(0,1.4,.35),["core","booster","fuel"]);
 c.part("boosters","Strap-on boosters",boostG,.2,V(.52,1.2,0),["boosters","solid"]);
 c.part("fins","Stabiliser fins",finsG,.2,V(.55,.65,0),["fins","fin","wings"]);
 c.part("nozzle","Engine nozzle",nozzle,.2,V(0,-.15,0),["nozzle","exhaust","thrust"]);
 return {root,view:{elev:16,azim:28,fit:1.18,target:.50}};
};
const P_AIRPLANE=(s,c)=>{
 const root=new THREE.Group();const whiteM=M_MARBLE(0xf4f6fa),blueM=MAT.painted(0x0b4c99),steelM=MAT.steel(),glassM=MAT.acrylic(0x6fb8ff);
 const fusePts=[V(0,-1.8),V(.06,-1.65),V(.24,-.9),V(.28,0),V(.28,.95),V(.22,1.48),V(.1,1.76),V(0,1.86)];
 const fuse=new THREE.Mesh(new THREE.LatheGeometry(fusePts,32),whiteM);fuse.rotation.z=-PI/2;fuse.position.y=.65;fuse.castShadow=true;root.add(fuse);
 const cock=new THREE.Mesh(new THREE.SphereGeometry(.2,20,16,0,TAU,0,PI/2),glassM);cock.scale.set(1.5,.6,.9);cock.position.set(1.42,.74,0);root.add(cock);
 const wSh=new THREE.Shape();wSh.moveTo(.35,0);wSh.lineTo(-.45,1.85);wSh.lineTo(-.82,1.85);wSh.lineTo(-.35,0);wSh.lineTo(-.82,-1.85);wSh.lineTo(-.45,-1.85);wSh.closePath();
 const wings=new THREE.Mesh(new THREE.ExtrudeGeometry(wSh,{depth:.06,bevelEnabled:true,bevelThickness:.02,bevelSize:.02}),whiteM);
 wings.rotation.x=PI/2;wings.position.set(.15,.55,0);wings.castShadow=true;root.add(wings);
 const tailSh=new THREE.Shape();tailSh.moveTo(0,0);tailSh.lineTo(-.48,.78);tailSh.lineTo(-.78,.78);tailSh.lineTo(-.52,0);tailSh.closePath();
 const tail=new THREE.Mesh(new THREE.ExtrudeGeometry(tailSh,{depth:.05,bevelEnabled:true,bevelThickness:.015,bevelSize:.015}),blueM);tail.position.set(-1.18,.82,-.025);root.add(tail);
 const engG=new THREE.Group();root.add(engG);const rotors=[];
 for(const sd of [-1,1]){
  const pod=new THREE.Mesh(new THREE.CylinderGeometry(.16,.14,.48,24),steelM);pod.rotation.z=PI/2;pod.position.set(-.05,.38,sd*.78);pod.castShadow=true;engG.add(pod);
  const fan=new THREE.Group();fan.position.set(.19,.38,sd*.78);engG.add(fan);rotors.push(fan);
  for(let i=0;i<6;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(.015,.13,.04),MAT.darksteel());b.rotation.x=i*TAU/6;fan.add(b)}
 }
 const gearG=new THREE.Group();root.add(gearG);
 [[.9,.22,0],[-.3,.22,.42],[-.3,.22,-.42]].forEach(([gx,gy,gz])=>{
  const st=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.35,10),steelM);st.position.set(gx,.36,gz);gearG.add(st);
  const wh=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,.07,20),M_RUBBER());wh.rotation.x=PI/2;wh.position.set(gx,.18,gz);gearG.add(wh);
 });
 c.tick(dt=>rotors.forEach(r=>r.rotation.x+=dt*14));
 c.part("cockpit","Cockpit",cock,.18,V(0,.05,0),["cockpit","pilot"]);
 c.part("fuselage","Fuselage",fuse,.3,V(0,.2,0),["fuselage","body"]);
 c.part("wings","Swept wings",wings,.4,V(-.4,0,1.2),["wing","wings","lift"]);
 c.part("engines","Turbofan engines",engG,.2,V(.1,.38,.78),["engine","jet","turbine"]);
 c.part("tail","Vertical stabiliser",tail,.3,V(-.4,.5,0),["tail","stabiliser","rudder"]);
 c.part("gear","Landing gear",gearG,.2,V(.9,.2,0),["gear","wheels"]);
 return {root,view:{elev:22,azim:38,fit:.95,target:.35}};
};
const P_TAJ=(s,c)=>{
 const root=new THREE.Group();const marM=M_MARBLE(0xfaf7f0),poolM=MAT.acrylic(0x2898d8),lawnM=M_FOLIAGE(0x2f7545),goldM=MAT.brass();
 const lawn=new THREE.Mesh(new RoundedBoxGeometry(4.6,.08,5.2,2,.03),lawnM);lawn.position.y=.04;root.add(lawn);
 const pool=new THREE.Mesh(new THREE.BoxGeometry(.65,.02,2.1),poolM);pool.position.set(0,.09,1.55);root.add(pool);
 const plinth=new THREE.Mesh(new RoundedBoxGeometry(3.2,.32,3.2,2,.03),marM);plinth.position.set(0,.22,-.4);plinth.castShadow=plinth.receiveShadow=true;root.add(plinth);
 const tomb=new THREE.Mesh(new RoundedBoxGeometry(1.75,.95,1.75,2,.05),marM);tomb.position.set(0,.84,-.4);tomb.castShadow=true;root.add(tomb);
 const arch=archMesh(.72,.78,.16,.12,M_MARBLE(0xe4dfd4));arch.position.set(0,.38,.48);root.add(arch);
 const domePts=[];for(let i=0;i<=24;i++){const k=i/24;const r=k<.2?.36+k*.6:Math.sin((1-(k-.2)/.8)*PI/2)*.48;domePts.push(V(Math.max(.001,r),k*.9))}
 const dome=new THREE.Mesh(new THREE.LatheGeometry(domePts,36),marM);dome.position.set(0,1.42,-.4);dome.castShadow=true;root.add(dome);
 const fin=new THREE.Mesh(new THREE.ConeGeometry(.04,.24,14),goldM);fin.position.set(0,2.42,-.4);root.add(fin);
 const chG=new THREE.Group();root.add(chG);
 for(const [dx,dz] of [[.5,.5],[-.5,.5],[.5,-.5],[-.5,-.5]]){
  const ch=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,.18,16),marM);ch.position.set(dx,1.42,-.4+dz);chG.add(ch);
  const cp=new THREE.Mesh(new THREE.SphereGeometry(.16,18,12,0,TAU,0,PI/2),marM);cp.position.set(dx,1.52,-.4+dz);chG.add(cp);
 }
 const minG=new THREE.Group();root.add(minG);
 for(const [mx,mz] of [[1.35,1.35],[-1.35,1.35],[1.35,-1.35],[-1.35,-1.35]]){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(.07,.11,1.38,20),marM);m.position.set(mx,1.06,-.4+mz);m.castShadow=true;minG.add(m);
  const cp=new THREE.Mesh(new THREE.SphereGeometry(.09,14,10),marM);cp.position.set(mx,1.8,-.4+mz);minG.add(cp);
 }
 c.part("dome","Central onion dome",dome,.4,V(0,.55,0),["dome","onion dome"]);
 c.part("arch","Central Iwan arch",arch,.3,V(0,.5,.1),["arch","iwan","entrance"]);
 c.part("minaret","Four minarets",minG,.2,V(1.35,1.4,.95),["minaret","minarets","tower"]);
 c.part("chhatri","Chhatri pavilions",chG,.2,V(.5,1.55,.1),["chhatri","pavilions"]);
 c.part("plinth","Marble plinth",plinth,.4,V(-1.3,.32,1.1),["plinth","platform"]);
 c.part("pool","Reflecting pool",pool,.3,V(0,.1,.4),["pool","garden","charbagh"]);
 return {root,view:{elev:20,azim:30,fit:.9,target:.38}};
};
const PTEX={};
function procTex(kind){
 const k=String(kind||"").toLowerCase();if(!k||k==="none")return null;if(PTEX[k])return PTEX[k];
 return PTEX[k]=canvasTex(256,256,(x,w,h)=>{
  if(k==="wood"||k==="bark"){x.fillStyle=k==="bark"?"#4f3422":"#8a5832";x.fillRect(0,0,w,h);for(let i=0;i<70;i++){x.strokeStyle=i%2?"rgba(38,18,6,.25)":"rgba(180,120,70,.16)";x.lineWidth=1+hash(i,1,2)*3;x.beginPath();const y0=i*h/70;x.moveTo(0,y0);for(let p=0;p<=16;p++)x.lineTo(p*w/16,y0+Math.sin(p*.6+i)*4);x.stroke()}}
  else if(k==="brick"||k==="stone"){x.fillStyle=k==="brick"?"#9c4330":"#a8a194";x.fillRect(0,0,w,h);const rw=32;for(let r=0;r<h/rw;r++){x.strokeStyle="rgba(35,30,25,.28)";x.lineWidth=2;x.beginPath();x.moveTo(0,r*rw);x.lineTo(w,r*rw);x.stroke();const off=(r%2)*28;for(let c2=0;c2<6;c2++){const px=(c2*56+off)%w;x.fillStyle=hash(r,c2,3)>.5?"rgba(255,255,255,.06)":"rgba(0,0,0,.08)";x.fillRect(px+2,r*rw+2,52,rw-4);x.beginPath();x.moveTo(px,r*rw);x.lineTo(px,(r+1)*rw);x.stroke()}}}
  else if(k==="brushed"){x.fillStyle="#b8c2ce";x.fillRect(0,0,w,h);for(let i=0;i<220;i++){x.strokeStyle=hash(i,2,1)>.5?"rgba(255,255,255,.12)":"rgba(20,30,45,.08)";x.beginPath();const y=hash(i,4,5)*h;x.moveTo(0,y);x.lineTo(w,y);x.stroke()}}
  else if(k==="carbon"){x.fillStyle="#1a1d24";x.fillRect(0,0,w,h);for(let y=0;y<h;y+=8)for(let z=0;z<w;z+=8){x.fillStyle=((y+z)/8)%2?"#242934":"#14171d";x.fillRect(z,y,7,7)}}
  else if(k==="grass"){x.fillStyle="#2e6f3e";x.fillRect(0,0,w,h);for(let i=0;i<900;i++){x.fillStyle=hash(i,1,3)>.5?"rgba(120,210,95,.25)":"rgba(18,52,25,.28)";x.fillRect(hash(i,2,3)*w,hash(i,3,3)*h,3,hash(i,4,3)*7+2)}}
  else if(k==="water"){const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,"#1565a8");g.addColorStop(.5,"#2188d8");g.addColorStop(1,"#135a96");x.fillStyle=g;x.fillRect(0,0,w,h);for(let i=0;i<40;i++){x.strokeStyle="rgba(220,245,255,.22)";x.lineWidth=1.5;x.beginPath();const y=i*h/40;x.moveTo(0,y);for(let p=0;p<=16;p++)x.lineTo(p*w/16,y+Math.sin(p*.9+i)*3);x.stroke()}}
  else if(k==="circuit"){x.fillStyle="#0d4f3a";x.fillRect(0,0,w,h);x.strokeStyle="#d6b45a";x.lineWidth=2;for(let i=0;i<18;i++){const x0=hash(i,1,4)*w,y0=hash(i,2,4)*h;x.beginPath();x.moveTo(x0,y0);x.lineTo(x0+(hash(i,3,4)-.5)*90,y0);x.lineTo(x0+(hash(i,3,4)-.5)*90,y0+(hash(i,4,4)-.5)*90);x.stroke();x.fillStyle="#f0cf72";x.beginPath();x.arc(x0,y0,3.5,0,TAU);x.fill()}}
  else if(k==="screen"){const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,"#0d254d");g.addColorStop(.6,"#1b4988");g.addColorStop(1,"#2f78c4");x.fillStyle=g;x.fillRect(0,0,w,h);x.fillStyle="rgba(255,255,255,.1)";x.fillRect(20,24,w-40,34);x.fillStyle="rgba(255,190,80,.28)";x.fillRect(20,76,100,130);x.fillStyle="rgba(255,255,255,.08)";x.fillRect(136,76,w-156,130)}
  else{x.fillStyle="#455166";x.fillRect(0,0,w,h);for(let i=0;i<128;i+=4){x.fillStyle=i%8?"rgba(255,255,255,.04)":"rgba(0,0,0,.04)";x.fillRect(0,i*2,w,2)}}
 });
}
const P_CIRCUIT=(s,c)=>{
 const root=new THREE.Group();
 const woodM=PM({map:procTex("wood"),roughness:.68,metalness:.04}),darkM=MAT.darksteel(),steelM=MAT.steel(),brassM=MAT.brass(),cuM=MAT.copper();
 const glassM=new THREE.MeshPhysicalMaterial({color:0xdff2ff,roughness:.06,transmission:.82,transparent:true,opacity:.45,ior:1.45});
 const board=new THREE.Mesh(new RoundedBoxGeometry(4.4,.22,2.9,3,.05),woodM);board.position.y=.11;board.receiveShadow=true;root.add(board);
 // 1.5V Dry Cell Battery holder on Left-Back
 const batG=new THREE.Group();batG.position.set(-1.35,.48,-.65);root.add(batG);
 const cell=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,1.05,36),PM({color:0x1a1e28,roughness:.35,clearcoat:.7}));cell.rotation.z=-PI/2;cell.castShadow=true;batG.add(cell);
 const cap=new THREE.Mesh(new THREE.CylinderGeometry(.244,.244,.34,36),MAT.brass());cap.rotation.z=-PI/2;cap.position.x=.36;batG.add(cap);
 const posP=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,.09,20),MAT.painted(0xe53935));posP.rotation.z=-PI/2;posP.position.x=.55;batG.add(posP);
 const negP=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.07,20),steelM);negP.rotation.z=-PI/2;negP.position.x=-.54;batG.add(negP);
 // Knife Switch on Front-Left
 const swG=new THREE.Group();swG.position.set(-.85,.24,.68);root.add(swG);
 const swBase=new THREE.Mesh(new RoundedBoxGeometry(.95,.08,.42,2,.02),darkM);swG.add(swBase);
 const pA=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.16,14),brassM);pA.position.set(-.34,.10,0);swG.add(pA);
 const pB=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.16,14),brassM);pB.position.set(.34,.10,0);swG.add(pB);
 const blade=new THREE.Mesh(new THREE.BoxGeometry(.72,.05,.04),cuM);blade.position.set(0,.16,0);blade.rotation.z=-.04;swG.add(blade);
 const knob=new THREE.Mesh(new RoundedBoxGeometry(.16,.07,.09,2,.02),MAT.painted(0xd93838));knob.position.set(.26,.20,0);swG.add(knob);
 // Glass Incandescent Bulb in Porcelain Socket on Right
 const bulbG=new THREE.Group();bulbG.position.set(1.2,.24,.12);root.add(bulbG);
 const sock=new THREE.Mesh(new THREE.CylinderGeometry(.24,.28,.22,28),M_MARBLE(0xf4f2eb));sock.position.y=.11;bulbG.add(sock);
 const collar=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.16,24),brassM);collar.position.y=.26;bulbG.add(collar);
 const globe=new THREE.Mesh(new THREE.SphereGeometry(.34,32,24),glassM);globe.position.y=.62;bulbG.add(globe);
 const fil=new THREE.Mesh(new THREE.TorusGeometry(.09,.015,10,24,PI*1.3),MAT.emissive(0xffd25a,3.2));fil.position.y=.62;bulbG.add(fil);
 const bGlow=glow("#ffcf6b",1.45,.85);bGlow.position.y=.62;bulbG.add(bGlow);
 const pl=new THREE.PointLight(0xffcb66,4.5,5,1.6);pl.position.set(1.2,.9,.12);root.add(pl);
 // Connecting Copper Wires (red + & black -) & Animated Flowing Electron Sparks
 const wPosPts=[V(-.80,.48,-.65),V(-.2,.48,-.82),V(.8,.34,-.75),V(1.02,.32,-.06)];
 const wSw1=[V(1.02,.32,.30),V(.75,.34,.72),V(-.49,.32,.68)];
 const wNegPts=[V(-1.19,.32,.68),V(-1.82,.32,.52),V(-1.90,.48,-.65)];
 const mWPos=tube(wPosPts,.026,MAT.painted(0xc8322b),false,24);
 const mWSw=tube(wSw1,.026,MAT.painted(0xd97d28),false,24);
 const mWNeg=tube(wNegPts,.026,MAT.plastic(0x1f2430),false,24);
 root.add(mWPos,mWSw,mWNeg);
 const curves=[wPosPts,wSw1,wNegPts].map(pts=>new THREE.CatmullRomCurve3(pts));
 const fl=flow(curves,{color:"#ffdf78",size:.11,per:6,speed:.65});root.add(fl.obj);
 const curH=new THREE.Group();curH.position.set(.15,.36,.72);root.add(curH);
 c.tick((dt,t)=>{fl.update(dt);bGlow.scale.setScalar(1.38+Math.sin(t*7)*.08)});
 c.part("battery","Battery cell (+ / -)",batG,.3,V(0,.2,0),["battery","cell","voltage","potential"]);
 c.part("switch","Knife switch",swG,.25,V(0,.18,0),["switch","key","open","closed"]);
 c.part("bulb","Glowing bulb & filament",bulbG,.34,V(0,.62,0),["bulb","lamp","filament","glow"]);
 c.part("wire","Copper wires",mWPos,.2,V(-.2,.48,-.82),["wire","conductor","copper"]);
 c.part("current","Current flow",curH,.15,V(0,0,0),["current","electron","flow"]);
 return {root,view:{elev:28,azim:24,fit:.95,target:.3}};
};
const P_WATER_CYCLE=(s,c)=>{
 const root=new THREE.Group();
 // Sculpted 3D Relief Terrain (Snowy mountain range on Left -> green valley -> Deep Blue Ocean on Right)
 const seg=64,W2=5.4,D2=3.6;
 const gT=new THREE.PlaneGeometry(W2,D2,seg,seg);gT.rotateX(-PI/2);
 const p=gT.attributes.position,col=new Float32Array(p.count*3),tmp=new THREE.Color();
 const heightAt=(x,z)=>{const nx=(x+W2/2)/W2;if(nx<.52){const pk=Math.exp(-Math.pow((x+1.55)/1.05,2))*(1.45+.35*Math.cos(z*1.7))+Math.exp(-Math.pow((x+.45)/.75,2))*.55;return Math.max(.06,pk+(fbm(x*1.5,0,z*1.5,4)-.5)*.28)}return Math.max(.02,.12*(.7-nx))};
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=heightAt(x,z);p.setY(i,y);
  if(y>1.25)tmp.setHex(0xeaf2f8);else if(y>.7)tmp.setHex(0x6c655e);else if((x+W2/2)/W2<.54)tmp.setHex(0x3a7d44);else tmp.setHex(0xc9b382);
  col.set([tmp.r,tmp.g,tmp.b],i*3)}
 gT.setAttribute("color",new THREE.BufferAttribute(col,3));gT.computeVertexNormals();
 const terrain=new THREE.Mesh(gT,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0}));terrain.castShadow=terrain.receiveShadow=true;root.add(terrain);
 // Ocean water slab + winding mountain River
 const sea=new THREE.Mesh(new RoundedBoxGeometry(2.55,.26,3.56,2,.02),PM({map:procTex("water"),color:0x1a82d4,roughness:.18,transmission:.35,transparent:true,opacity:.88}));sea.position.set(1.40,.13,0);root.add(sea);
 const rPts=[V(-1.35,heightAt(-1.35,.1)+.03,.1),V(-.75,heightAt(-.75,-.2)+.03,-.2),V(-.1,heightAt(-.1,.15)+.04,.15),V(.35,.26,0)];
 const river=tube(rPts,.065,MAT.emissive(0x3aa8ff,.45),false,28);root.add(river);
 // Glowing Sun at Right-Top + Volumetric Puff Clouds on Top-Left
 const sun=new THREE.Mesh(new THREE.SphereGeometry(.38,32,24),MAT.emissive(0xffd24c,2.2));sun.position.set(1.9,2.55,-.9);sun.add(glow("#ffcf6b",2.2,.85));root.add(sun);
 const cloudG=new THREE.Group();cloudG.position.set(-.65,2.25,0);root.add(cloudG);
 const cMat=PM({color:0xdce6f2,roughness:.9,metalness:0});
 [[-.55,0,0,.42],[0,.15,0,.55],[.55,-.02,.12,.42],[-.2,-.08,.28,.36],[.32,.06,-.24,.38]].forEach(([cx,cy,cz,cr])=>{const pf=new THREE.Mesh(new THREE.SphereGeometry(cr,24,18),cMat);pf.position.set(cx,cy,cz);cloudG.add(pf)});
 // Rising Evaporation particles (Sea -> Cloud) & Falling Raindrops (Cloud -> Peak)
 const evapCurves=[[-.2,1.2,.2],[1.45,1.4,.4],[1.85,1.3,-.3],[1.05,1.5,-.5]].map(([sx,,sz])=>new THREE.CatmullRomCurve3([V(sx,.32,sz),V(sx-.35,1.25,sz*.7),V(sx-1.15,2.15,sz*.3)]));
 const rainCurves=[[-1.25,-.2],[ -.85,.18],[-.45,-.12],[-1.05,.32]].map(([rx,rz])=>new THREE.CatmullRomCurve3([V(rx,2.05,rz),V(rx,heightAt(rx,rz)+.05,rz)]));
 const evapF=flow(evapCurves,{color:"#a8ecff",size:.11,per:6,speed:.42});root.add(evapF.obj);
 const rainF=flow(rainCurves,{color:"#5bb8ff",size:.09,per:7,speed:1.15});root.add(rainF.obj);
 const evH=new THREE.Group();evH.position.set(1.25,1.15,.1);root.add(evH);
 c.tick((dt,t)=>{evapF.update(dt);rainF.update(dt);cloudG.position.x=-.65+Math.sin(t*.4)*.15});
 c.part("sun","Solar heat",sun,.38,V(),["sun","heat","solar"]);
 c.part("ocean","Ocean water",sea,.4,V(0,.15,0),["ocean","sea","water"]);
 c.part("evaporation","Evaporation (vapour)",evH,.2,V(),["evaporation","vapour","steam"]);
 c.part("cloud","Condensation & clouds",cloudG,.4,V(),["cloud","condensation"]);
 c.part("rain","Precipitation (rain)",cloudG,.3,V(-.4,-1.0,0),["rain","precipitation","rainfall"]);
 c.part("river","Mountain river",river,.2,V(-.45,.32,0),["river","runoff","collection"]);
 return {root,view:{elev:22,azim:22,fit:.95,target:.38}};
};
const P_PHOTOSYNTHESIS=(s,c)=>{
 const root=new THREE.Group();
 // Soil bed + branched white roots + upward green plant stem + layered arched Green Leaf
 const soil=new THREE.Mesh(new RoundedBoxGeometry(3.8,.32,2.4,3,.06),M_STONE(0x4a3322));soil.position.set(0,.16,0);soil.receiveShadow=true;root.add(soil);
 const roots=tube([V(-.6,.06,.3),V(-.15,.22,0),V(.5,.1,-.25)],.045,M_MARBLE(0xd8ceb8),false,20);
 const roots2=tube([V(-.4,.12,-.3),V(-.1,.24,0),V(.35,.1,.4)],.04,M_MARBLE(0xd8ceb8),false,16);root.add(roots,roots2);
 const stemCurve=new THREE.CatmullRomCurve3([V(-.2,.25,0),V(-.15,.95,0),V(.1,1.35,0)]);
 const stem=new THREE.Mesh(new THREE.TubeGeometry(stemCurve,24,.09,16,false),M_FOLIAGE(0x2d7a40));root.add(stem);
 // Leaf Blade (extruded organic tear-drop)
 const lSh=new THREE.Shape();lSh.moveTo(0,0);lSh.bezierCurveTo(.8,.55,1.8,.45,2.45,0);lSh.bezierCurveTo(1.8,-.45,.8,-.55,0,0);
 const leafG=new THREE.ExtrudeGeometry(lSh,{depth:.12,bevelEnabled:true,bevelThickness:.04,bevelSize:.03,curveSegments:28});
 leafG.rotateX(-PI/2);const leaf=new THREE.Mesh(leafG,PM({color:0x32984b,roughness:.45,clearcoat:.4}));leaf.position.set(-.05,1.38,0);leaf.rotation.z=-.12;leaf.castShadow=true;root.add(leaf);
 // Visible Green Chloroplast Stack (granum inside cutaway mesophyll lens)
 const chlo=new THREE.Group();chlo.position.set(1.05,1.52,0);root.add(chlo);
 const chShell=new THREE.Mesh(new THREE.SphereGeometry(.42,24,18),MAT.acrylic(0x66ff99));chShell.scale.set(1.35,.65,.9);chlo.add(chShell);
 for(let g=0;g<3;g++)for(let k=0;k<4;k++){const d=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.035,16),M_FOLIAGE(0x145e27));d.position.set((g-1)*.22,-.07+k*.048,0);chlo.add(d)}
 // Radiant Sun + golden Light Rays + Water Flow up Stem + CO2 / O2 Animated Spheres
 const sun=new THREE.Mesh(new THREE.SphereGeometry(.34,24,18),MAT.emissive(0xffd24c,2.2));sun.position.set(-1.3,2.55,-.4);sun.add(glow("#ffcf6b",1.9,.85));root.add(sun);
 const wFlow=flow([stemCurve],{color:"#52c4ff",size:.11,per:5,speed:.5});root.add(wFlow.obj);
 const sunRay=flow([new THREE.CatmullRomCurve3([V(-1.1,2.35,-.3),V(.75,1.58,0)])],{color:"#ffe57f",size:.12,per:4,speed:.6});root.add(sunRay.obj);
 const co2H=new THREE.Mesh(new THREE.SphereGeometry(.10,16,12),MAT.glossy(0x90a4ae));co2H.position.set(1.6,.82,.45);root.add(co2H);
 const o2H=new THREE.Mesh(new THREE.SphereGeometry(.11,16,12),MAT.glossy(0xff5252));o2H.position.set(1.5,2.05,.25);root.add(o2H);
 c.tick((dt,t)=>{wFlow.update(dt);sunRay.update(dt);co2H.position.y=.82+Math.sin(t*3)*.08;o2H.position.y=1.95+((t*.35)%1)*.45});
 c.part("sun","Sunlight",sun,.34,V(),["sun","sunlight","light","energy"]);
 c.part("leaf","Leaf & stomata",leaf,.35,V(1.2,.05,0),["leaf","stomata","blade"]);
 c.part("chloroplast","Chloroplast (chlorophyll)",chlo,.35,V(),["chloroplast","chlorophyll","grana"]);
 c.part("water","Water via roots (H₂O)",stem,.2,V(-.15,.6,0),["water","h2o","root","xylem"]);
 c.part("co2","Carbon dioxide (CO₂)",co2H,.12,V(),["co2","carbon dioxide"]);
 c.part("oxygen","Oxygen released (O₂)",o2H,.12,V(),["o2","oxygen","glucose"]);
 return {root,view:{elev:22,azim:24,fit:.95,target:.45}};
};
const P_OPTICS=(s,c)=>{
 const root=new THREE.Group(),isPrism=s.params?.mode==="prism";
 const bench=new THREE.Mesh(new RoundedBoxGeometry(4.8,.16,2.0,3,.03),MAT.darksteel());bench.position.y=.08;root.add(bench);
 const lamp=new THREE.Mesh(new RoundedBoxGeometry(.5,.55,.5,2,.04),MAT.graphite());lamp.position.set(-1.95,.82,0);root.add(lamp);
 const glassM=new THREE.MeshPhysicalMaterial({color:0xd8f3ff,roughness:.04,metalness:0,transmission:.88,transparent:true,opacity:.55,ior:1.52,clearcoat:1});
 let optMesh;
 if(isPrism){
  const tri=new THREE.Shape();tri.moveTo(-.55,-.45);tri.lineTo(.55,-.45);tri.lineTo(0,.58);tri.closePath();
  const pg=new THREE.ExtrudeGeometry(tri,{depth:.65,bevelEnabled:true,bevelThickness:.02,bevelSize:.02});pg.translate(0,0,-.325);
  optMesh=new THREE.Mesh(pg,glassM);optMesh.position.set(-.1,.88,0);root.add(optMesh);
  const inRay=tube([V(-1.7,.92,0),V(-.42,.92,0)],.032,MAT.emissive(0xffffff,2));root.add(inRay);
  const specs=[0xff2e2e,0xff8e2b,0xffe033,0x35d455,0x2994ff,0x7f4dff];
  specs.forEach((col,i)=>{const dy=(i-2.5)*.14;const r=tube([V(-.15,.85,0),V(2.1,.78+dy*1.3,0)],.02,MAT.emissive(col,1.8));root.add(r)});
  c.part("source","White light source",lamp,.3,V(),["source","white light"]);
  c.part("lens","Glass triangular prism",optMesh,.4,V(),["prism","glass"]);
  c.part("incident","Incident light ray",inRay,.15,V(),["incident","ray"]);
  c.part("refracted","Dispersed spectrum (VIBGYOR)",root,.25,V(1.5,.78,0),["spectrum","rainbow","dispersion","refracted"]);
 }else{
  optMesh=new THREE.Mesh(new THREE.SphereGeometry(.62,36,24),glassM);optMesh.scale.set(.32,1.15,1.15);optMesh.position.set(0,.9,0);root.add(optMesh);
  const st=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.75,16),MAT.brass());st.position.set(0,.35,0);root.add(st);
  [-.42,-.18,0,.18,.42].forEach(ry=>{
   root.add(tube([V(-1.7,.9+ry,0),V(-.05,.9+ry,0)],.018,MAT.emissive(0xffe08a,1.8)));
   root.add(tube([V(.05,.9+ry,0),V(1.65,.9,0),V(2.1,.9-ry*.35,0)],.018,MAT.emissive(0xffb74d,1.8)));
  });
  const foc=new THREE.Mesh(new THREE.SphereGeometry(.09,18,14),MAT.emissive(0xffef9f,2.6));foc.position.set(1.65,.9,0);foc.add(glow("#ffef9f",.6,.9));root.add(foc);
  c.part("source","Light ray emitter",lamp,.3,V(),["source","light","rays"]);
  c.part("lens","Convex glass lens",optMesh,.35,V(),["lens","convex","glass"]);
  c.part("incident","Parallel incident rays",lamp,.2,V(.8,.3,0),["incident","parallel"]);
  c.part("focus","Focal point (Focus)",foc,.15,V(),["focus","focal","converge"]);
 }
 return {root,view:{elev:18,azim:20,fit:.95,target:.38}};
};
const P_HELICOPTER=(s,c)=>{
 const root=new THREE.Group();const paint=MAT.painted(0x1f5ca8),yellow=MAT.painted(0xffb733),steelM=MAT.steel(),darkM=MAT.darksteel(),glassM=MAT.acrylic(0x88ccff);
 // Streamlined teardrop fuselage cabin + curved glass cockpit canopy
 const bodyPts=[V(0,-1.05),V(.28,-.92),V(.48,-.35),V(.52,.35),V(.44,.82),V(.20,1.08),V(0,1.15)];
 const hull=new THREE.Mesh(new THREE.LatheGeometry(bodyPts,32),paint);hull.rotation.z=-PI/2;hull.scale.set(1,.88,1.18);hull.position.set(.35,.78,0);hull.castShadow=true;root.add(hull);
 const canopy=new THREE.Mesh(new THREE.SphereGeometry(.46,28,18,0,TAU,0,PI/2),glassM);canopy.scale.set(1.4,.95,.95);canopy.position.set(.68,.84,0);root.add(canopy);
 // Tapered tailboom + vertical fin + spinning tail rotor
 const boom=new THREE.Mesh(new THREE.CylinderGeometry(.065,.14,1.95,20),paint);boom.rotation.z=PI/2;boom.position.set(-1.35,.84,0);boom.castShadow=true;root.add(boom);
 const vfin=new THREE.Mesh(new RoundedBoxGeometry(.38,.52,.05,2,.015),yellow);vfin.position.set(-2.22,1.02,0);vfin.rotation.z=.28;root.add(vfin);
 const tRotor=new THREE.Group();tRotor.position.set(-2.26,1.06,.09);root.add(tRotor);
 for(let i=0;i<2;i++){const tb=new THREE.Mesh(new THREE.BoxGeometry(.05,.46,.015),darkM);tb.rotation.z=i*PI/2;tRotor.add(tb)}
 // Turbine cowling + Main Rotor Mast + Swashplate + 4 spinning Airfoil Blades
 const cowl=new THREE.Mesh(new RoundedBoxGeometry(.95,.32,.46,3,.06),yellow);cowl.position.set(.15,1.25,0);cowl.castShadow=true;root.add(cowl);
 const mast=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,.35,20),steelM);mast.position.set(.28,1.48,0);root.add(mast);
 const mRotor=new THREE.Group();mRotor.position.set(.28,1.62,0);root.add(mRotor);
 const hub=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.08,20),darkM);mRotor.add(hub);
 for(let i=0;i<4;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(1.95,.022,.13),darkM);b.rotation.y=i*PI/2;b.position.set(Math.cos(i*PI/2)*.98,0,-Math.sin(i*PI/2)*.98);b.castShadow=true;mRotor.add(b)}
 // Tubular Landing Skids
 const skids=new THREE.Group();root.add(skids);
 for(const sd of [-1,1]){
  skids.add(tube([V(-.65,.12,sd*.55),V(1.05,.12,sd*.55),V(1.22,.24,sd*.55)],.035,steelM,false,18));
  [-.25,.65].forEach(sx=>{const st=new THREE.Mesh(new THREE.CylinderGeometry(.026,.026,.48,12),steelM);st.position.set(sx,.34,sd*.44);st.rotation.x=-sd*.35;skids.add(st)});
 }
 c.tick(dt=>{mRotor.rotation.y+=dt*8.5;tRotor.rotation.z+=dt*14});
 c.part("rotor","Main rotor blades",mRotor,.4,V(.6,0,0),["rotor","blades","lift"]);
 c.part("cabin","Cockpit & fuselage",canopy,.35,V(0,.05,0),["cockpit","cabin","fuselage"]);
 c.part("engine","Turbine cowling",cowl,.25,V(),["engine","turbine","mast"]);
 c.part("tail_boom","Tail boom & anti-torque rotor",tRotor,.25,V(),["tail","tail rotor","torque","fin"]);
 c.part("skids","Landing skids",skids,.25,V(.3,.14,.55),["skid","skids","landing"]);
 return {root,view:{elev:22,azim:34,fit:.95,target:.4}};
};
const P_CAMERA=(s,c)=>{
 const root=new THREE.Group();
 const rubberM=M_RUBBER(),metalM=PM({map:procTex("brushed"),metalness:.85,roughness:.28}),darkM=MAT.darksteel(),glassM=new THREE.MeshPhysicalMaterial({color:0x9bdcff,roughness:.04,metalness:.05,transmission:.84,transparent:true,opacity:.55,ior:1.54,clearcoat:1});
 // Sculpted ergonomic DSLR chassis + textured rubber grip
 const body=new THREE.Mesh(new RoundedBoxGeometry(2.15,1.25,.78,4,.10),rubberM);body.position.set(0,.78,-.15);body.castShadow=body.receiveShadow=true;root.add(body);
 const grip=new THREE.Mesh(new RoundedBoxGeometry(.52,1.22,.96,4,.14),rubberM);grip.position.set(-.86,.76,.02);grip.castShadow=true;root.add(grip);
 const topDeck=new THREE.Mesh(new RoundedBoxGeometry(2.12,.14,.74,2,.03),metalM);topDeck.position.set(0,1.42,-.15);root.add(topDeck);
 // Pentaprism viewfinder hump + hot-shoe + mode dial + red shutter button
 const prismPts=[[-.46,0],[-.32,.44],[.32,.44],[.46,0]];
 const pSh=new THREE.Shape();pSh.moveTo(prismPts[0][0],prismPts[0][1]);prismPts.slice(1).forEach(q=>pSh.lineTo(q[0],q[1]));pSh.closePath();
 const prism=new THREE.Mesh(new THREE.ExtrudeGeometry(pSh,{depth:.62,bevelEnabled:true,bevelThickness:.04,bevelSize:.03}),darkM);prism.position.set(0,1.46,-.44);prism.castShadow=true;root.add(prism);
 const shutter=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.09,24),MAT.painted(0xd93838));shutter.position.set(-.84,1.44,.22);root.add(shutter);
 const dial=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.10,24),metalM);dial.position.set(.68,1.52,-.15);root.add(dial);
 const lcd=new THREE.Mesh(new RoundedBoxGeometry(1.18,.78,.04,2,.02),PM({map:procTex("screen"),roughness:.2}));lcd.position.set(.15,.72,-.55);root.add(lcd);
 // Telescoping Multi-Stage Telephoto Lens Barrel along +Z (facing front cleanly!)
 const barrelG=new THREE.Group();barrelG.position.set(.05,.78,.24);root.add(barrelG);
 const lensPts=[V(.56,0),V(.58,.24),V(.52,.28),V(.52,.64),V(.56,.68),V(.56,.96),V(.49,1.02),V(.44,1.02),V(.42,.92)];
 const barrel=new THREE.Mesh(new THREE.LatheGeometry(lensPts,40),darkM);barrel.rotation.x=PI/2;barrel.castShadow=true;barrelG.add(barrel);
 const fRing=new THREE.Mesh(new THREE.TorusGeometry(.54,.025,14,48),MAT.brass());fRing.position.z=.52;barrelG.add(fRing);
 const lensGlass=new THREE.Mesh(new THREE.SphereGeometry(.46,32,20,0,TAU,0,PI*.32),glassM);lensGlass.rotation.x=PI/2;lensGlass.position.z=.72;barrelG.add(lensGlass);
 const sensor=new THREE.Mesh(new RoundedBoxGeometry(.64,.44,.04,2,.01),PM({map:procTex("circuit"),emissive:0x1b4d3e,emissiveIntensity:.5}));sensor.position.set(.05,.78,-.04);root.add(sensor);
 c.part("body","Camera body & grip",grip,.3,V(0,.1,0),["body","grip","chassis","lcd"]);
 c.part("lens","Optical lens barrel",barrel,.38,V(0,.5,.2),["lens","aperture","focus","glass","zoom"]);
 c.part("shutter","Shutter & image sensor",shutter,.18,V(0,.05,0),["shutter","sensor","cmos","exposure"]);
 c.part("viewfinder","Pentaprism & viewfinder",prism,.25,V(.1,.22,.3),["viewfinder","prism","pentaprism"]);
 return {root,view:{elev:18,azim:34,fit:.95,target:.42}};
};
const P_SUBMARINE=(s,c)=>{
 const root=new THREE.Group();
 const steelM=PM({color:0x364152,metalness:.72,roughness:.36,side:2}),yellowM=MAT.painted(0xe39b28),brassM=MAT.brass(),waterM=new THREE.MeshPhysicalMaterial({color:0x22b5ff,roughness:.12,transmission:.35,transparent:true,opacity:.88,emissive:0x0b5ea8,emissiveIntensity:.65});
 // Streamlined submarine hull with genuine front-side cutaway opening revealing bright blue ballast tanks inside!
 const hullPts=[];for(let i=0;i<=28;i++){const k=i/28*2-1;const r=Math.max(.001,.58*Math.sqrt(Math.max(0,1-k*k*.94))*(k<-.5?.78+.22*(k+1)/.5:1));hullPts.push(V(r,k*2.15))}
 const hull=new THREE.Mesh(new THREE.LatheGeometry(hullPts,36,PI*.55,PI*1.35),steelM);hull.rotation.z=-PI/2;hull.position.set(0,.78,0);hull.castShadow=true;root.add(hull);
 // Visible glowing Twin Ballast Tanks inside cutaway bay (front & aft chambers)
 const ballast=new THREE.Group();ballast.position.set(0,.78,0);root.add(ballast);
 const bt1=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.75,24),waterM);bt1.rotation.z=PI/2;bt1.position.x=.46;ballast.add(bt1);
 const bt2=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.75,24),waterM);bt2.rotation.z=PI/2;bt2.position.x=-.46;ballast.add(bt2);
 // Conning Tower (Sail) + Periscope Mast + Bow Dive Planes
 const sail=new THREE.Mesh(new RoundedBoxGeometry(.85,.62,.32,3,.08),MAT.darksteel());sail.position.set(.25,1.48,0);sail.castShadow=true;root.add(sail);
 const peri=tube([V(.35,1.72,0),V(.35,2.28,0),V(.54,2.28,0)],.035,brassM,false,16);root.add(peri);
 const plane=new THREE.Mesh(new RoundedBoxGeometry(.34,.04,1.25,2,.015),yellowM);plane.position.set(.25,1.52,0);root.add(plane);
 // 5-Blade Brass Propeller + Vertical Stern Rudder
 const stern=new THREE.Mesh(new RoundedBoxGeometry(.36,.68,.06,2,.02),yellowM);stern.position.set(-2.05,.78,0);root.add(stern);
 const prop=new THREE.Group();prop.position.set(-2.22,.78,0);root.add(prop);
 for(let i=0;i<5;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(.03,.24,.09),brassM);b.rotation.x=i*TAU/5;b.position.set(0,Math.cos(i*TAU/5)*.14,Math.sin(i*TAU/5)*.14);prop.add(b)}
 c.tick((dt,t)=>{prop.rotation.x+=dt*9;hull.position.y=sail.position.y-.7+Math.sin(t*1.5)*.02});
 c.part("hull","Pressure hull",hull,.4,V(.8,.2,0),["hull","pressure","streamline"]);
 c.part("ballast","Ballast tanks (buoyancy)",ballast,.35,V(0,.2,0),["ballast","tank","buoyancy","dive","float"]);
 c.part("tower","Conning tower & periscope",sail,.35,V(.1,.5,0),["tower","sail","periscope"]);
 c.part("propeller","Propeller & rudder",prop,.24,V(),["propeller","rudder","thrust"]);
 return {root,view:{elev:20,azim:35,fit:.95,target:.4}};
};
const P_SPEAKER=(s,c)=>{
 const root=new THREE.Group();
 const steelM=MAT.darksteel(),metalM=PM({map:procTex("brushed"),metalness:.85,roughness:.3}),magM=PM({color:0x232934,metalness:.35,roughness:.6}),copperM=PM({color:0xd97330,metalness:.88,roughness:.25}),coneM=PM({color:0x2c3442,metalness:.1,roughness:.75,side:2}),surrM=PM({color:0x191d24,metalness:.05,roughness:.85}),spiderM=MAT.painted(0xd98a2b);
 const base=new THREE.Mesh(new RoundedBoxGeometry(2.2,.16,1.9,3,.04),metalM);base.position.set(0,.08,0);base.castShadow=base.receiveShadow=true;root.add(base);
 const stand=new THREE.Mesh(new RoundedBoxGeometry(.42,.72,.26,3,.04),steelM);stand.position.set(0,.50,-.56);stand.castShadow=true;root.add(stand);
 const rearPlate=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.10,36),metalM);rearPlate.rotation.x=PI/2;rearPlate.position.set(0,1.28,-.78);root.add(rearPlate);
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.62,28),metalM);pole.rotation.x=PI/2;pole.position.set(0,1.28,-.50);root.add(pole);
 const mag=new THREE.Mesh(new THREE.CylinderGeometry(.58,.58,.34,36,1,false,PI*1.12,PI*1.38),magM);mag.rotation.x=PI/2;mag.position.set(0,1.28,-.56);mag.castShadow=true;root.add(mag);
 const frontPlate=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.09,36,1,true,PI*1.12,PI*1.38),metalM);frontPlate.rotation.x=PI/2;frontPlate.position.set(0,1.28,-.35);root.add(frontPlate);
 const moving=new THREE.Group();moving.position.set(0,1.28,0);root.add(moving);
 const former=new THREE.Mesh(new THREE.CylinderGeometry(.255,.255,.46,32,1,true),MAT.painted(0xc8cbd0));former.rotation.x=PI/2;former.position.z=-.28;moving.add(former);
 const coil=new THREE.Mesh(new THREE.CylinderGeometry(.275,.275,.24,32,1,true),copperM);coil.rotation.x=PI/2;coil.position.z=-.38;moving.add(coil);
 const spider=new THREE.Mesh(new THREE.CylinderGeometry(.56,.26,.06,32,1,true,PI*1.12,PI*1.38),spiderM);spider.rotation.x=PI/2;spider.position.z=-.14;moving.add(spider);
 const basket=new THREE.Group();basket.position.set(0,1.28,0);root.add(basket);
 for(let i=0;i<4;i++){const a=i*PI/2+PI/4;const strut=tube([V(Math.cos(a)*.52,Math.sin(a)*.52,-.30),V(Math.cos(a)*.86,Math.sin(a)*.86,.26),V(Math.cos(a)*1.02,Math.sin(a)*1.02,.56)],.045,steelM,false,12);basket.add(strut)}
 const rim=new THREE.Mesh(new THREE.TorusGeometry(1.02,.06,16,48),steelM);rim.position.z=.56;basket.add(rim);
 const conePts=[V(.25,-.14),V(.52,.12),V(.92,.54)];
 const cone=new THREE.Mesh(new THREE.LatheGeometry(conePts,40,PI*1.05,PI*1.40),coneM);cone.rotation.x=PI/2;cone.castShadow=true;moving.add(cone);
 const dustCap=new THREE.Mesh(new THREE.SphereGeometry(.27,28,16,0,TAU,0,PI*.42),PM({color:0x1b2029,metalness:.2,roughness:.5}));dustCap.rotation.x=PI/2;dustCap.position.z=-.12;moving.add(dustCap);
 const surround=new THREE.Mesh(new THREE.TorusGeometry(.96,.07,16,48,PI*1.40),surrM);surround.rotation.z=PI*.56;surround.position.z=.54;moving.add(surround);
 c.tick((dt,t)=>{moving.position.z=Math.sin(t*13)*.045});
 c.part("magnet","Permanent magnet & pole piece",mag,.45,V(0,.25,-.1),["magnet","ferrite","pole","magnetic"]);
 c.part("coil","Copper voice coil",coil,.32,V(.2,.2,0),["coil","voice coil","copper","electromagnet"]);
 c.part("cone","Diaphragm cone & surround",surround,.52,V(0,.45,.15),["cone","diaphragm","surround","sound"]);
 c.part("basket","Open speaker basket",basket,.42,V(.3,.1,0),["basket","frame","chassis"]);
 c.part("spider","Spider suspension",spider,.3,V(-.2,-.15,0),["spider","suspension","damper"]);
 return {root,view:{elev:18,azim:42,fit:.95,target:.45}};
};
const P_TURBINE=(s,c)=>{
 const root=new THREE.Group();
 const bladeM=PM({color:0xf3f5f8,metalness:.08,roughness:.35}),steelM=PM({map:procTex("brushed"),metalness:.8,roughness:.3}),darkM=MAT.darksteel(),copperM=PM({color:0xd97330,metalness:.88,roughness:.25}),brassM=MAT.brass(),greenM=PM({map:procTex("grass"),roughness:.85});
 const ground=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.5,.14,32),greenM);ground.position.y=.07;ground.receiveShadow=true;root.add(ground);
 const plinth=new THREE.Mesh(new THREE.CylinderGeometry(.55,.68,.16,24),PM({map:procTex("stone"),roughness:.8}));plinth.position.y=.22;root.add(plinth);
 const tower=new THREE.Mesh(new THREE.CylinderGeometry(.14,.26,2.85,28),bladeM);tower.position.y=1.72;tower.castShadow=tower.receiveShadow=true;root.add(tower);
 const nacBase=new THREE.Mesh(new RoundedBoxGeometry(.54,.14,1.28,3,.03),steelM);nacBase.position.set(0,3.16,-.18);nacBase.castShadow=true;root.add(nacBase);
 const nacShell=new THREE.Mesh(new THREE.CylinderGeometry(.32,.32,1.22,28,1,true,PI*.3,PI*1.15),PM({color:0xe2e7ee,metalness:.3,roughness:.4,side:2}));nacShell.rotation.x=PI/2;nacShell.rotation.z=PI*.15;nacShell.position.set(0,3.34,-.20);root.add(nacShell);
 const nacRear=new THREE.Mesh(new THREE.SphereGeometry(.31,20,14,0,TAU,0,PI*.5),steelM);nacRear.rotation.x=-PI/2;nacRear.position.set(0,3.34,-.80);root.add(nacRear);
 const gearbox=new THREE.Group();gearbox.position.set(0,3.34,.02);root.add(gearbox);
 const lShaft=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,.46,18),darkM);lShaft.rotation.x=PI/2;lShaft.position.z=.22;gearbox.add(lShaft);
 const bigGear=new THREE.Mesh(new THREE.CylinderGeometry(.20,.20,.09,24),brassM);bigGear.rotation.x=PI/2;gearbox.add(bigGear);
 const smallGear=new THREE.Mesh(new THREE.CylinderGeometry(.10,.10,.09,18),steelM);smallGear.rotation.x=PI/2;smallGear.position.set(0,.14,-.06);gearbox.add(smallGear);
 const gen=new THREE.Group();gen.position.set(0,3.44,-.46);root.add(gen);
 const stator=new THREE.Mesh(new THREE.CylinderGeometry(.20,.20,.42,24,1,true,0,PI*1.3),steelM);stator.rotation.x=PI/2;stator.rotation.z=PI*.3;gen.add(stator);
 const coils=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.36,24),copperM);coils.rotation.x=PI/2;gen.add(coils);
 const rotor=new THREE.Group();rotor.position.set(0,3.34,.52);root.add(rotor);
 const hub=new THREE.Mesh(new THREE.SphereGeometry(.22,24,16,0,TAU,0,PI*.6),bladeM);hub.rotation.x=PI/2;hub.scale.set(1,1.35,1);hub.castShadow=true;rotor.add(hub);
 for(let i=0;i<3;i++){
  const arm=new THREE.Group();arm.rotation.z=i*TAU/3;rotor.add(arm);
  const bPts=[V(0,0),V(.11,.14),V(.12,.48),V(.07,1.25),V(.025,1.72),V(.006,1.76)];
  const bl=new THREE.Mesh(new THREE.LatheGeometry(bPts,16),bladeM);bl.scale.set(1,1,.32);bl.rotation.y=.22;bl.position.y=.12;bl.castShadow=true;arm.add(bl);
 }
 c.tick(dt=>{rotor.rotation.z-=dt*1.9;bigGear.rotation.z-=dt*1.9;smallGear.rotation.z+=dt*5.5;coils.rotation.z+=dt*5.5});
 c.part("blades","Aerodynamic rotor blades",rotor,.8,V(.5,.3,.1),["blade","blades","rotor","wind","lift"]);
 c.part("hub","Rotor hub & spinner",hub,.24,V(0,.2,.2),["hub","spinner","nose"]);
 c.part("gearbox","Main shaft & gearbox",gearbox,.32,V(0,.35,0),["gearbox","shaft","gear","torque"]);
 c.part("generator","Electric generator & coils",gen,.3,V(-.1,.35,-.1),["generator","stator","coil","electricity"]);
 c.part("tower","Support tower & base",tower,.55,V(.3,0,0),["tower","nacelle","base"]);
 return {root,view:{elev:14,azim:34,fit:.95,target:.52}};
};
const P_BATTERY=(s,c)=>{
 const root=new THREE.Group();
 const steelM=MAT.steel(),darkM=MAT.darksteel(),brassM=MAT.brass(),copM=MAT.copper(),graphM=MAT.graphite();
 const sepM=MAT.acrylic(0x4be0ff);
 const plinth=new THREE.Mesh(new RoundedBoxGeometry(2.2,.16,1.8,3,.04),PM({map:procTex("brushed"),metalness:.75,roughness:.32}));plinth.position.y=.08;plinth.receiveShadow=true;root.add(plinth);
 const negBase=new THREE.Mesh(new THREE.CylinderGeometry(.74,.74,.08,36),steelM);negBase.position.y=.22;root.add(negBase);
 const casing=new THREE.Mesh(new THREE.CylinderGeometry(.74,.74,1.95,36,1,true,PI*.72,PI*1.35),PM({color:0x23334d,metalness:.35,roughness:.45,side:2}));casing.position.y=1.22;casing.castShadow=true;root.add(casing);
 const zincCup=new THREE.Mesh(new THREE.CylinderGeometry(.68,.68,1.88,36,1,true,PI*.74,PI*1.30),PM({color:0x8a97a8,metalness:.8,roughness:.35,side:2}));zincCup.position.y=1.20;root.add(zincCup);
 const paste=new THREE.Mesh(new THREE.CylinderGeometry(.56,.56,1.76,32,1,false,PI*.78,PI*1.22),PM({color:0x262930,roughness:.9,side:2}));paste.position.y=1.18;root.add(paste);
 const sep=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,1.80,32,1,true,PI*.75,PI*1.26),sepM);sep.position.y=1.19;root.add(sep);
 const rod=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,2.05,24),graphM);rod.position.y=1.28;rod.castShadow=true;root.add(rod);
 const sealTop=new THREE.Mesh(new THREE.CylinderGeometry(.70,.70,.10,36,1,false,PI*.72,PI*1.35),MAT.painted(0xd93838));sealTop.position.y=2.20;root.add(sealTop);
 const cap=new THREE.Mesh(new THREE.CylinderGeometry(.22,.24,.18,24),brassM);cap.position.y=2.36;cap.castShadow=true;root.add(cap);
 const eCurve=new THREE.CatmullRomCurve3([V(.32,2.38,0),V(1.05,2.38,0),V(1.05,1.25,0),V(1.05,.24,0),V(.74,.24,0)]);
 const wire=tube([V(.24,2.38,0),V(1.05,2.38,0),V(1.05,.24,0),V(.74,.24,0)],.028,copM,false,24);root.add(wire);
 const ef=flow([eCurve],{color:"#ffdf78",size:.11,per:6,speed:.55});root.add(ef.obj);
 c.tick(dt=>ef.update(dt));
 c.part("cap","Positive cap (+)",cap,.2,V(0,.12,0),["positive","cap","anode","cathode","plus"]);
 c.part("rod","Carbon graphite rod",rod,.2,V(0,-.1,0),["carbon","rod","graphite","electrode"]);
 c.part("paste","Electrolyte paste",paste,.35,V(.2,-.35,0),["electrolyte","paste","chemical","manganese"]);
 c.part("casing","Zinc outer casing (−)",zincCup,.4,V(-.55,0,0),["zinc","casing","negative","minus"]);
 c.part("current","Electron flow",wire,.2,V(.4,.2,0),["current","electron","flow"]);
 return {root,view:{elev:18,azim:32,fit:.95,target:.45}};
};
const P_PULLEY=(s,c)=>{
 const root=new THREE.Group();
 const woodM=PM({map:procTex("wood"),roughness:.68}),steelM=MAT.steel(),brassM=MAT.brass(),ropeM=M_MARBLE(0xe4d4a8);
 const base=new THREE.Mesh(new RoundedBoxGeometry(2.6,.18,1.6,3,.04),woodM);base.position.y=.09;base.receiveShadow=true;root.add(base);
 const postL=new THREE.Mesh(new RoundedBoxGeometry(.16,2.5,.18,2,.02),MAT.darksteel());postL.position.set(-.95,1.42,0);postL.castShadow=true;root.add(postL);
 const postR=new THREE.Mesh(new RoundedBoxGeometry(.16,2.5,.18,2,.02),MAT.darksteel());postR.position.set(.95,1.42,0);postR.castShadow=true;root.add(postR);
 const beam=new THREE.Mesh(new RoundedBoxGeometry(2.2,.18,.22,2,.02),MAT.darksteel());beam.position.set(0,2.68,0);beam.castShadow=true;root.add(beam);
 const bracket=new THREE.Mesh(new RoundedBoxGeometry(.14,.38,.28,2,.02),steelM);bracket.position.set(0,2.42,0);root.add(bracket);
 const wheelG=new THREE.Group();wheelG.position.set(0,2.18,0);root.add(wheelG);
 const rim=new THREE.Mesh(new THREE.TorusGeometry(.42,.06,16,40),brassM);rim.castShadow=true;wheelG.add(rim);
 const disc=new THREE.Mesh(new THREE.CylinderGeometry(.37,.37,.08,28),steelM);disc.rotation.x=PI/2;wheelG.add(disc);
 for(let i=0;i<6;i++){const sp=new THREE.Mesh(new THREE.BoxGeometry(.035,.72,.10),MAT.darksteel());sp.rotation.z=i*PI/3;wheelG.add(sp)}
 const axle=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,.32,16),steelM);axle.rotation.x=PI/2;wheelG.add(axle);
 const loadG=new THREE.Group();root.add(loadG);
 const ropeL=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,1.25,12),ropeM);ropeL.position.set(-.42,1.55,0);loadG.add(ropeL);
 const weight=new THREE.Mesh(new THREE.CylinderGeometry(.26,.30,.46,24),brassM);weight.position.set(-.42,.80,0);weight.castShadow=true;loadG.add(weight);
 const ropeR=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,1.35,12),ropeM);ropeR.position.set(.42,1.50,0);root.add(ropeR);
 const eff=arrowMesh(V(.42,.92,0),V(.42,.38,0),0x4ee696,.042);root.add(eff);
 c.tick((dt,t)=>{const k=Math.sin(t*1.8);wheelG.rotation.z=k*.8;loadG.position.y=k*.18;eff.position.y=-k*.18});
 c.part("wheel","Grooved pulley wheel",wheelG,.42,V(0,.25,0),["wheel","pulley","groove","rim"]);
 c.part("axle","Axle & support frame",bracket,.24,V(0,.2,0),["axle","frame","pivot"]);
 c.part("rope","Rope (tension)",ropeR,.2,V(0,0,0),["rope","string","cable","tension"]);
 c.part("load","Load (weight)",weight,.28,V(),["load","weight","mass"]);
 c.part("effort","Effort force",eff,.22,V(0,-.25,0),["effort","force","pull"]);
 return {root,view:{elev:16,azim:28,fit:.95,target:.48}};
};
const P_LEVER=(s,c)=>{
 const root=new THREE.Group();
 const woodM=PM({map:procTex("wood"),roughness:.68}),brassM=MAT.brass(),darkM=MAT.darksteel();
 const base=new THREE.Mesh(new RoundedBoxGeometry(4.2,.18,1.5,3,.04),woodM);base.position.y=.09;base.receiveShadow=true;root.add(base);
 const tri=new THREE.Shape();tri.moveTo(-.36,0);tri.lineTo(.36,0);tri.lineTo(0,.68);tri.closePath();
 const fulc=new THREE.Mesh(new THREE.ExtrudeGeometry(tri,{depth:.62,bevelEnabled:true,bevelThickness:.02,bevelSize:.02}),brassM);
 fulc.geometry.translate(0,0,-.31);fulc.position.set(-.45,.18,0);fulc.castShadow=true;root.add(fulc);
 const beamG=new THREE.Group();beamG.position.set(-.45,.88,0);root.add(beamG);
 const beam=new THREE.Mesh(new RoundedBoxGeometry(3.6,.11,.36,2,.02),PM({color:0xb8763e,roughness:.5}));beam.position.set(.45,.05,0);beam.castShadow=true;beamG.add(beam);
 const loadBox=new THREE.Mesh(new RoundedBoxGeometry(.48,.48,.48,3,.04),darkM);loadBox.position.set(-.95,.34,0);loadBox.castShadow=true;beamG.add(loadBox);
 const eff=arrowMesh(V(1.95,.72,0),V(1.95,.12,0),0x4ee696,.048);beamG.add(eff);
 c.tick((dt,t)=>{beamG.rotation.z=Math.sin(t*1.6)*.12});
 c.part("fulcrum","Fulcrum (pivot)",fulc,.32,V(0,.35,0),["fulcrum","pivot","wedge"]);
 c.part("beam","Lever arm (beam)",beam,.4,V(.3,.1,0),["beam","arm","bar"]);
 c.part("load","Load weight",loadBox,.28,V(),["load","weight","resistance"]);
 c.part("effort","Effort force",eff,.25,V(0,-.25,0),["effort","force","push"]);
 return {root,view:{elev:18,azim:24,fit:.95,target:.32}};
};
const P_PLANT=(s,c)=>{
 const root=new THREE.Group();
 const potM=MAT.painted(0xb85a32).clone();potM.side=2;
 const pot=new THREE.Mesh(new THREE.CylinderGeometry(.72,.52,.72,28,1,false,PI*.65,PI*1.28),potM);pot.position.y=.36;pot.castShadow=true;root.add(pot);
 const rim=new THREE.Mesh(new THREE.CylinderGeometry(.76,.74,.10,28,1,true,PI*.65,PI*1.28),potM);rim.position.y=.69;root.add(rim);
 const soilM=M_STONE(0x4a3322).clone();soilM.side=2;
 const soil=new THREE.Mesh(new THREE.CylinderGeometry(.67,.47,.58,28,1,false,PI*.70,PI*1.18),soilM);soil.position.y=.39;root.add(soil);
 const rootsG=new THREE.Group();root.add(rootsG);
 rootsG.add(tube([V(0,.68,0),V(.02,.42,.04),V(0,.16,.06)],.046,M_MARBLE(0xe4dac4),false,16));
 rootsG.add(tube([V(0,.56,0),V(.20,.38,.22),V(.36,.20,.32)],.034,M_MARBLE(0xd8ceb8),false,16));
 rootsG.add(tube([V(.14,.42,.15),V(.28,.34,.08),V(.40,.25,.14)],.022,M_MARBLE(0xd8ceb8),false,12));
 rootsG.add(tube([V(0,.60,0),V(.08,.36,.28),V(.14,.18,.38)],.030,M_MARBLE(0xd8ceb8),false,14));
 rootsG.add(tube([V(0,.68,0),V(-.25,.42,.22),V(-.42,.22,.32)],.032,M_MARBLE(0xd8ceb8),false,16));
 rootsG.add(tube([V(0,.68,0),V(.28,.40,-.18),V(.45,.20,-.28)],.030,M_MARBLE(0xd8ceb8),false,16));
 const stemC=new THREE.CatmullRomCurve3([V(0,.68,0),V(.04,1.35,.02),V(0,2.15,0)]);
 const stem=new THREE.Mesh(new THREE.TubeGeometry(stemC,24,.075,16,false),M_FOLIAGE(0x2d8a42));stem.castShadow=true;root.add(stem);
 const wFlow=flow([stemC],{color:"#52c4ff",size:.09,per:5,speed:.45});root.add(wFlow.obj);
 const lSh=new THREE.Shape();lSh.moveTo(0,0);lSh.bezierCurveTo(.35,.28,.85,.22,1.15,0);lSh.bezierCurveTo(.85,-.22,.35,-.28,0,0);
 const lGeo=new THREE.ExtrudeGeometry(lSh,{depth:.04,bevelEnabled:true,bevelThickness:.015,bevelSize:.015});
 const leavesG=new THREE.Group();root.add(leavesG);
 for(const [y,ry,rz] of [[1.25,.2,.22],[1.58,PI-.3,-.25],[1.82,.9,.18]]){
  const lf=new THREE.Mesh(lGeo,PM({color:0x38a352,roughness:.45,clearcoat:.35}));lf.rotation.set(-PI/2,ry,rz);lf.position.set(0,y,0);lf.castShadow=true;leavesG.add(lf);
 }
 const flwG=new THREE.Group();flwG.position.set(0,2.22,0);root.add(flwG);
 const pistil=new THREE.Mesh(new THREE.SphereGeometry(.18,20,16),MAT.emissive(0xf6c93b,1.1));flwG.add(pistil);
 for(let i=0;i<6;i++){
  const a=i*TAU/6;const pg=new THREE.SphereGeometry(.22,18,12);pg.scale(1.35,.32,.75);
  const pt=new THREE.Mesh(pg,MAT.painted(0xf25268));pt.position.set(Math.cos(a)*.32,.04,Math.sin(a)*.32);pt.rotation.y=-a;pt.rotation.z=.22;flwG.add(pt);
 }
 c.tick((dt,t)=>{wFlow.update(dt);flwG.rotation.y=Math.sin(t*.5)*.12});
 c.part("roots","Roots (water absorption)",rootsG,.35,V(-.2,.4,.2),["root","roots","water","soil"]);
 c.part("stem","Stem (xylem transport)",stem,.2,V(0,1.4,0),["stem","xylem","support"]);
 c.part("leaves","Leaves (photosynthesis)",leavesG,.35,V(.6,1.4,0),["leaf","leaves","chlorophyll"]);
 c.part("flower","Flower (petals & stamen)",flwG,.32,V(0,.2,0),["flower","petal","stamen","pistil"]);
 return {root,view:{elev:22,azim:28,fit:.95,target:.45}};
};
const P_CUSTOM=(s,c)=>{
 const root=new THREE.Group();const p=s.params||{};const shapes=Array.isArray(p.shapes)?p.shapes:[];
 const spinners=[],bobs=[],pulses=[],anchors=new Map(),seenLbl=new Set();
 const makeMat=(sh)=>{const mat=customMat(sh,sh?.color);const tx=procTex(sh?.tex);if(tx){mat.map=tx;mat.needsUpdate=true}return mat};
 const makeOpenBox=(w,h,d,t,mat,sh)=>{
  const g=new THREE.Group();const th=clamp(t??Math.min(w,h,d)*.08,.02,.25);
  const add=(bw,bh,bd,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m)};
  add(w,th,d,0,-h/2+th/2,0);
  if(sh?.open!=="top")add(w,th,d,0,h/2-th/2,0);
  add(w,h,th,0,0,-d/2+th/2);
  add(th,h,d,-w/2+th/2,0,0);
  if(sh?.open==="front")add(th,h,d,w/2-th/2,0,0);
  return g;
 };
 const buildOne=(sh)=>{
  const t=String(sh?.type||"box").toLowerCase();const mat=makeMat(sh);
  let geo=null;
  if(t==="openbox"||((t==="box"||t==="rbox")&&sh.arc!=null&&sh.arc<6.0)){return makeOpenBox(clamp(sh.w??1.6,.08,10),clamp(sh.h??1.2,.08,10),clamp(sh.d??1.4,.08,10),sh.t,mat,sh)}
  if(t==="wheel"){
   const R=clamp(sh.r??sh.R??.45,.08,4),W2=clamp(sh.w??sh.h??R*.48,.05,2),spN=clamp(Math.round(sh.spokes??5),3,10);
   const wg=new THREE.Group();const tr=R*.24,rm=R-tr;
   const tire=new THREE.Mesh(new THREE.TorusGeometry(rm,tr,16,36),M_RUBBER());tire.castShadow=true;wg.add(tire);
   const bar=new THREE.Mesh(new THREE.CylinderGeometry(rm*.84,rm*.84,W2*.78,28),MAT.darksteel());bar.rotation.x=PI/2;wg.add(bar);
   const hub=new THREE.Mesh(new THREE.CylinderGeometry(rm*.30,rm*.30,W2*.95,20),MAT.steel());hub.rotation.x=PI/2;wg.add(hub);
   for(let i=0;i<spN;i++){const sp=new THREE.Mesh(new THREE.BoxGeometry(rm*.11,rm*1.58,W2*.42),MAT.steel());sp.rotation.z=i*TAU/spN;wg.add(sp)}
   if(String(sh.axis||"z").toLowerCase()==="x")wg.rotation.y=PI/2;
   return wg;
  }
  if(t==="gear"){
   const R=clamp(sh.r??sh.R??.45,.08,4),H2=clamp(sh.h??.12,.03,2),tn=clamp(Math.round(sh.teeth??12),6,28);
   const gs=new THREE.Shape();const ir=R*.82;
   for(let i=0;i<tn;i++){const a0=i*TAU/tn,step=TAU/tn;const p=[a0,a0+step*.22,a0+step*.34,a0+step*.62,a0+step*.74];const r=[ir,ir,R,R,ir];p.forEach((ang,idx)=>{const px=Math.cos(ang)*r[idx],py=Math.sin(ang)*r[idx];if(i===0&&idx===0)gs.moveTo(px,py);else gs.lineTo(px,py)})}
   gs.closePath();const hole=new THREE.Path();hole.absarc(0,0,R*.24,0,TAU,true);gs.holes.push(hole);
   geo=new THREE.ExtrudeGeometry(gs,{depth:H2,bevelEnabled:true,bevelThickness:.01,bevelSize:.01});geo.translate(0,0,-H2/2);
   const m=new THREE.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;
   const ax=String(sh.axis||"z").toLowerCase();if(ax==="x")m.rotation.y=PI/2;else if(ax==="y")m.rotation.x=PI/2;return m;
  }
  if(t==="spring"){
   const R=clamp(sh.r??.25,.04,3),H2=clamp(sh.h??1.1,.1,6),turns=clamp(sh.turns??5,2,14),wr=clamp(sh.t??.035,.008,.25);
   const pts=[];for(let i=0;i<=turns*14;i++){const k=i/(turns*14),a=k*turns*TAU;pts.push(V(Math.cos(a)*R,(k-.5)*H2,Math.sin(a)*R))}
   const m=tube(pts,wr,mat,false,turns*14);m.castShadow=true;
   const ax=String(sh.axis||"y").toLowerCase();if(ax==="x")m.rotation.z=-PI/2;else if(ax==="z")m.rotation.x=PI/2;return m;
  }
  if(t==="propeller"){
   const R=clamp(sh.r??.75,.12,4),bn=clamp(Math.round(sh.blades??3),2,6),pg=new THREE.Group();
   const hub=new THREE.Mesh(new THREE.SphereGeometry(R*.18,18,14),MAT.darksteel());hub.scale.set(1,1.3,1);pg.add(hub);
   for(let i=0;i<bn;i++){const arm=new THREE.Group();arm.rotation.y=i*TAU/bn;const b=new THREE.Mesh(new RoundedBoxGeometry(R*.92,.025,R*.18,2,.01),mat);b.position.x=R*.5;b.rotation.x=.26;b.castShadow=true;arm.add(b);pg.add(arm)}
   const ax=String(sh.axis||"y").toLowerCase();if(ax==="z")pg.rotation.x=PI/2;else if(ax==="x")pg.rotation.z=-PI/2;return pg;
  }
  if(t==="box"||t==="rbox"){const [w,h,d]=[clamp(sh.w??1,.03,10),clamp(sh.h??1,.03,10),clamp(sh.d??1,.02,10)];geo=t==="rbox"?new RoundedBoxGeometry(w,h,d,3,clamp(sh.r??.06,.005,Math.min(w,h,d)*.3)):new THREE.BoxGeometry(w,h,d)}
  else if(t==="cylinder"){const arc=clamp(sh.arc??TAU,.4,TAU),as=sh.arcStart!=null?+sh.arcStart:(arc<TAU-.05?(Math.abs(+sh.rx||0)>=45&&!sh.rz?PI*1.15:PI*.72):0);geo=new THREE.CylinderGeometry(clamp(sh.rt??sh.r??.3,.008,8),clamp(sh.rb??sh.r??.3,.008,8),clamp(sh.h??1,.02,10),32,1,!!sh.openEnded,as,arc);if(sh.openEnded||arc<TAU)mat.side=THREE.DoubleSide}
  else if(t==="sphere"||t==="dome"){geo=t==="dome"?new THREE.SphereGeometry(clamp(sh.r??.6,.02,8),32,20,0,TAU,0,PI/2):new THREE.SphereGeometry(clamp(sh.r??.5,.02,8),32,24)}
  else if(t==="cone"){geo=new THREE.ConeGeometry(clamp(sh.r??.4,.015,8),clamp(sh.h??.9,.02,10),28,1,!!sh.openEnded);if(sh.openEnded)mat.side=THREE.DoubleSide}
  else if(t==="torus"){geo=new THREE.TorusGeometry(clamp(sh.R??.16,.03,8),clamp(sh.r??.035,.006,3),18,44,clamp(sh.arc??TAU,.1,TAU))}
  else if(t==="arch"){return archMesh(clamp(sh.w??.8,.1,8),clamp(sh.h??1,.1,8),clamp(sh.d??.2,.04,6),clamp(sh.t??.12,.02,2),mat)}
  else if(t==="terrain"){const [w,h,d]=[clamp(sh.w??4,.5,10),clamp(sh.h??1.2,.1,5),clamp(sh.d??3,.5,10)];geo=new THREE.PlaneGeometry(w,d,36,36);geo.rotateX(-PI/2);const pos=geo.attributes.position;for(let i=0;i<pos.count;i++){const px=pos.getX(i),pz=pos.getZ(i);const n=fbm(px*1.3,0,pz*1.3,4);pos.setY(i,Math.max(0,(n-.25)*h))}geo.computeVertexNormals()}
  else if(t==="lathe"&&Array.isArray(sh.pts)&&sh.pts.length>=2){const pts=sh.pts.map(q=>V(clamp(q[0],0,6),clamp(q[1],-6,6)));const arc=clamp(sh.arc??TAU,.4,TAU),as=sh.arcStart!=null?+sh.arcStart:(arc<TAU-.05?(Math.abs(+sh.rx||0)>=45&&!sh.rz?PI*1.15:PI*.72):0);geo=new THREE.LatheGeometry(pts,36,as,arc);mat.side=THREE.DoubleSide}
  else if(t==="extrude"&&Array.isArray(sh.pts)&&sh.pts.length>=3){const sp=new THREE.Shape();sp.moveTo(clamp(sh.pts[0][0],-6,6),clamp(sh.pts[0][1],-6,6));sh.pts.slice(1).forEach(q=>sp.lineTo(clamp(q[0],-6,6),clamp(q[1],-6,6)));sp.closePath();
   if(Array.isArray(sh.holes))sh.holes.slice(0,6).forEach(hl=>{if(Array.isArray(hl)&&hl.length>=3){const hp=new THREE.Path();hp.moveTo(clamp(hl[0][0],-6,6),clamp(hl[0][1],-6,6));hl.slice(1).forEach(q=>hp.lineTo(clamp(q[0],-6,6),clamp(q[1],-6,6)));hp.closePath();sp.holes.push(hp)}});
   geo=new THREE.ExtrudeGeometry(sp,{depth:clamp(sh.d??.3,.02,6),bevelEnabled:sh.bevel!==false,bevelThickness:.02,bevelSize:.02,curveSegments:24});geo.translate(0,0,-clamp(sh.d??.3,.02,6)/2)}
  else if(t==="tube"&&Array.isArray(sh.pts)&&sh.pts.length>=2){const pts=sh.pts.map(q=>V(clamp(q[0],-6,6),clamp(q[1],-6,6),clamp(q[2],-6,6)));return tube(pts,clamp(sh.r??.04,.005,1),mat,!!sh.closed)}
  if(!geo)geo=new THREE.BoxGeometry(.4,.4,.4);
  const m=new THREE.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;return m;
 };
 shapes.slice(0,72).forEach(sh=>{
  const radN=sh?.radialN?clamp(Math.round(sh.radialN),2,24):0;
  const repN=sh?.repeatN?clamp(Math.round(sh.repeatN),2,24):1;
  const sxList=sh?.mirrorX?[1,-1]:[1],szList=sh?.mirrorZ?[1,-1]:[1];
  let recorded=false;
  const placeCopy=(ox,oy,oz,rxExtra,ryExtra,rzExtra,sx,sz)=>{
   const m=buildOne(sh);m.position.set(ox,oy,oz);
   const skipTilt=String(sh?.type||"").toLowerCase()==="wheel";
   const rx=skipTilt?0:((+sh?.rx||0)*D2R)+rxExtra,ry=((+sh?.ry||0)*D2R*(sx<0?-1:1)*(sz<0?-1:1))+ryExtra,rz=skipTilt?0:((+sh?.rz||0)*D2R*(sx<0?-1:1))+rzExtra;
   if(rx||ry||rz)m.rotation.set(rx,ry,rz);
   if(sh?.sx||sh?.sy||sh?.sz)m.scale.set(clamp(sh.sx??1,.05,8),clamp(sh.sy??1,.05,8),clamp(sh.sz??1,.05,8));
   root.add(m);
   if(sh?.spin&&Array.isArray(sh.spin))spinners.push({m,sp:sh.spin});
   if(sh?.bob)bobs.push({m,y0:oy,amp:+sh.bob||.08});
   if(sh?.pulse)pulses.push({m,base:m.scale.clone()});
   const lblTxt=String(sh?.partLabel||sh?.partKey||"").trim();const lblNorm=lblTxt.toLowerCase();
   if(!recorded&&sh?.partKey&&!anchors.has(sh.partKey)&&(!lblNorm||!seenLbl.has(lblNorm))){recorded=true;if(lblNorm)seenLbl.add(lblNorm);anchors.set(sh.partKey,{m,label:lblTxt||sh.partKey})}
  };
  for(const sx of sxList)for(const sz of szList){
   if(radN){const rr=clamp(sh.radialR??.5,0,5);for(let k=0;k<radN;k++){const a=k*TAU/radN;placeCopy((+sh?.x||0)*sx+Math.cos(a)*rr,+sh?.y||0,(+sh?.z||0)*sz+Math.sin(a)*rr,0,-a,0,sx,sz)}}
   else{const st=Array.isArray(sh.repeatStep)?sh.repeatStep:[0,0,0];for(let k=0;k<repN;k++){placeCopy(((+sh?.x||0)+(st[0]||0)*k)*sx,(+sh?.y||0)+(st[1]||0)*k,((+sh?.z||0)+(st[2]||0)*k)*sz,0,0,0,sx,sz)}}
  }
 });
 if(!root.children.length)throw new Error("empty custom_3d");
 const bb=new THREE.Box3().setFromObject(root);const minY=bb.min.y;if(Number.isFinite(minY))root.children.forEach(ch=>ch.position.y-=minY);
 anchors.forEach(({m,label},k)=>c.part(k,label,m,.25,V(0,.1,0),[k,label]));
 if(spinners.length||bobs.length||pulses.length)c.tick((dt,t)=>{
  spinners.forEach(({m,sp})=>{m.rotation.x+=dt*(+sp[0]||0);m.rotation.y+=dt*(+sp[1]||0);m.rotation.z+=dt*(+sp[2]||0)});
  bobs.forEach(b=>b.m.position.y=b.y0-(Number.isFinite(minY)?minY:0)+Math.sin(t*3)*b.amp);
  pulses.forEach(u=>{const f=1+Math.sin(t*4)*.07;u.m.scale.set(u.base.x*f,u.base.y*f,u.base.z*f)});
 });
 return {root,view:{elev:22,azim:30,fit:.95,target:.42}};
};
export const PRESETS={solar_system:P_SOLAR,planet:P_PLANET,bohr_atom:P_ATOM,molecule:P_MOLECULE,dc_motor:P_MOTOR,bar_magnet:P_MAGNET,volcano:P_VOLCANO,earth_layers:P_LAYERS,solid:P_SOLID,car:P_CAR,vidhansabha:P_VIDHANSABHA,rocket:P_ROCKET,airplane:P_AIRPLANE,taj_mahal:P_TAJ,electric_circuit:P_CIRCUIT,water_cycle:P_WATER_CYCLE,photosynthesis:P_PHOTOSYNTHESIS,optics:P_OPTICS,helicopter:P_HELICOPTER,camera:P_CAMERA,submarine:P_SUBMARINE,speaker:P_SPEAKER,wind_turbine:P_TURBINE,battery:P_BATTERY,pulley:P_PULLEY,lever:P_LEVER,plant:P_PLANT,custom_3d:P_CUSTOM};
/** Build a scene. Throws on an unknown preset so the caller can fall back to 2D. */
/* v22: kit labels in the lesson language. The AI's label wins when it is in the right script; otherwise these translations are used, never a stray English label in a Gujarati/Hindi scene. */
const TRL={gu:{"Ash and gases": "રાખ અને વાયુઓ", "Atmosphere": "વાતાવરણ", "Axis": "ધરી", "Axle": "ધરી (શાફ્ટ)", "Bar magnet": "ગજિયો ચુંબક", "Battery": "બેટરી", "Carbon brush": "કાર્બન બ્રશ", "Chloride ion Cl⁻": "ક્લોરાઇડ આયન Cl⁻", "Coil (armature)": "ગૂંચળું (આર્મેચર)", "Compass": "હોકાયંત્ર", "Crater": "જ્વાળામુખ", "Crust": "પોપડો", "Current": "વિદ્યુતપ્રવાહ", "Electron": "ઇલેક્ટ્રોન", "Face": "સપાટી", "Inner core": "આંતરિક કેન્દ્ર", "Iron filings": "લોખંડનો ભૂકો", "Lava": "લાવા", "Layers of rock": "ખડકનાં સ્તરો", "Magma chamber": "મેગ્મા કોઠી", "Magnetic field (N → S)": "ચુંબકીય ક્ષેત્ર (N → S)", "Magnetic field line": "ચુંબકીય ક્ષેત્રરેખા", "Main vent (conduit)": "મુખ્ય નળી", "Mantle": "પ્રાવરણ", "Moon": "ચંદ્ર", "Neutron": "ન્યુટ્રોન", "North pole (N)": "ઉત્તર ધ્રુવ (N)", "North pole": "ઉત્તર ધ્રુવ", "Nucleus": "ન્યુક્લિયસ", "Outer core": "બાહ્ય કેન્દ્ર", "Proton": "પ્રોટોન", "Rings": "વલયો", "Sodium ion Na⁺": "સોડિયમ આયન Na⁺", "South pole (S)": "દક્ષિણ ધ્રુવ (S)", "South pole": "દક્ષિણ ધ્રુવ", "Split ring (commutator)": "વિભાજિત વલય (કૉમ્યુટેટર)", "Sun": "સૂર્ય", "Vertex": "શિરોબિંદુ", "Edge": "ધાર", "Length": "લંબાઈ", "Breadth": "પહોળાઈ", "Height": "ઊંચાઈ", "Radius": "ત્રિજ્યા", "Slant height": "ત્રાંસી ઊંચાઈ", "Base": "પાયો", "Mercury": "બુધ", "Venus": "શુક્ર", "Earth": "પૃથ્વી", "Mars": "મંગળ", "Jupiter": "ગુરુ", "Saturn": "શનિ", "Uranus": "યુરેનસ", "Neptune": "નેપ્ચ્યુન", "Hydrogen": "હાઇડ્રોજન", "Carbon": "કાર્બન", "Nitrogen": "નાઇટ્રોજન", "Oxygen": "ઓક્સિજન", "Chlorine": "ક્લોરિન", "Sodium": "સોડિયમ", "Sulphur": "સલ્ફર", "Fluorine": "ફ્લોરિન", "Bromine": "બ્રોમિન", "Double bond": "દ્વિબંધ", "Triple bond": "ત્રિબંધ", "Covalent bond": "સહસંયોજક બંધ", "Bond angle": "બંધ ખૂણો", "Day side": "દિવસ બાજુ", "Night side": "રાત બાજુ", "Engine & pistons": "એન્જિન અને પિસ્ટન", "Radiator & cooling": "રેડિયેટર", "12V Battery": "બેટરી", "Wheels & rims": "પૈડાં અને રિમ", "Disc brakes": "ડિસ્ક બ્રેક", "Cabin & steering": "કેબિન અને સ્ટીયરિંગ", "Chassis body": "ચેસિસ બોડી", "LED headlights": "હેડલાઇટ્સ", "Exhaust pipe": "એક્ઝોસ્ટ", "Central dome": "મધ્ય ગુંબજ", "National flag & finial": "રાષ્ટ્રધ્વજ અને કળશ", "Pillared portico": "સ્તંભોવાળો પ્રવેશદ્વાર", "Assembly chamber": "વિધાનસભા ગૃહ", "Wing colonnades": "વિભાગીય કચેરીઓ", "Grand staircase": "ભવ્ય પગથિયાં", "Courtyard plinth": "ચોગાન", "Battery cell (+ / -)": "બેટરી સેલ (+ / -)", "Knife switch": "સ્વીચ (કળ)", "Glowing bulb & filament": "ગ્લોઇંગ બલ્બ અને ફિલામેન્ટ", "Copper wires": "તાંબાનો વાયર", "Current flow": "વિદ્યુત પ્રવાહ", "Solar heat": "સૂર્યની ગરમી", "Ocean water": "મહાસાગર", "Evaporation (vapour)": "બાષ્પીભવન", "Condensation & clouds": "વાદળ અને ઘનીભવન", "Precipitation (rain)": "વરસાદ", "Mountain river": "નદી અને પ્રવાહ", "Sunlight": "સૂર્યપ્રકાશ", "Leaf & stomata": "પર્ણ અને રંધ્રો", "Chloroplast (chlorophyll)": "હરિતકણ", "Water via roots (H₂O)": "મૂળ દ્વારા પાણી (H₂O)", "Carbon dioxide (CO₂)": "કાર્બન ડાયોક્સાઇડ", "Oxygen released (O₂)": "ઓક્સિજન (O₂)", "Main rotor blades": "મુખ્ય રોટર બ્લેડ", "Cockpit & fuselage": "કોકપિટ અને કેબિન", "Turbine cowling": "ટર્બાઇન એન્જિન", "Tail boom & anti-torque rotor": "ટેલ રોટર", "Landing skids": "લેન્ડિંગ સ્કિડ્સ", "Permanent magnet & pole piece": "કાયમી ચુંબક", "Copper voice coil": "તાંબાનું વૉઇસ કોઇલ", "Diaphragm cone & surround": "ડાયાફ્રામ શંકુ", "Open speaker basket": "સ્પીકર ફ્રેમ", "Spider suspension": "સ્પાઇડર સસ્પેન્શન", "Aerodynamic rotor blades": "રોટર બ્લેડ્સ (પાંખિયા)", "Rotor hub & spinner": "રોટર હબ", "Main shaft & gearbox": "મુખ્ય શાફ્ટ અને ગિયરબોક્સ", "Electric generator & coils": "વિદ્યુત જનરેટર", "Support tower & base": "ટાવર અને આધાર", "Positive cap (+)": "ધન કેપ (+)", "Carbon graphite rod": "કાર્બન સળિયો", "Electrolyte paste": "ઇલેક્ટ્રોલાઇટ પેસ્ટ", "Zinc outer casing (−)": "ઝીંક પાત્ર (−)", "Electron flow": "ઇલેક્ટ્રોન પ્રવાહ", "Grooved pulley wheel": "ખાંચવાળી ગરગડી", "Axle & support frame": "ધરી અને ફ્રેમ", "Rope (tension)": "દોરડું", "Load (weight)": "ભાર", "Effort force": "પ્રયત્ન બળ", "Fulcrum (pivot)": "આધારબિંદુ", "Lever arm (beam)": "ઉચ્ચાલન દંડ", "Load weight": "ભાર", "Roots (water absorption)": "મૂળ (પાણી)", "Stem (xylem transport)": "પ્રકાંડ (થડ)", "Leaves (photosynthesis)": "પાંદડાં", "Flower (petals & stamen)": "ફૂલ અને પુંકેસર"},hi:{"Ash and gases": "राख और गैसें", "Atmosphere": "वायुमंडल", "Axis": "अक्ष", "Axle": "धुरी", "Bar magnet": "छड़ चुंबक", "Battery": "बैटरी", "Carbon brush": "कार्बन ब्रश", "Chloride ion Cl⁻": "क्लोराइड आयन Cl⁻", "Coil (armature)": "कुंडली (आर्मेचर)", "Compass": "दिक्सूचक", "Crater": "क्रेटर", "Crust": "भूपर्पटी", "Current": "विद्युत धारा", "Electron": "इलेक्ट्रॉन", "Face": "फलक", "Inner core": "आंतरिक क्रोड", "Iron filings": "लोहे का बुरादा", "Lava": "लावा", "Layers of rock": "चट्टानों की परतें", "Magma chamber": "मैग्मा कक्ष", "Magnetic field (N → S)": "चुंबकीय क्षेत्र (N → S)", "Magnetic field line": "चुंबकीय क्षेत्र रेखा", "Main vent (conduit)": "मुख्य नली", "Mantle": "मेंटल", "Moon": "चंद्रमा", "Neutron": "न्यूट्रॉन", "North pole (N)": "उत्तरी ध्रुव (N)", "North pole": "उत्तरी ध्रुव", "Nucleus": "नाभिक", "Outer core": "बाह्य क्रोड", "Proton": "प्रोटॉन", "Rings": "वलय", "Sodium ion Na⁺": "सोडियम आयन Na⁺", "South pole (S)": "दक्षिणी ध्रुव (S)", "South pole": "दक्षिणी ध्रुव", "Split ring (commutator)": "विभक्त वलय (दिक्परिवर्तक)", "Sun": "सूर्य", "Vertex": "शीर्ष", "Edge": "किनारा", "Length": "लंबाई", "Breadth": "चौड़ाई", "Height": "ऊँचाई", "Radius": "त्रिज्या", "Slant height": "तिर्यक ऊँचाई", "Base": "आधार", "Mercury": "बुध", "Venus": "शुक्र", "Earth": "पृथ्वी", "Mars": "मंगल", "Jupiter": "बृहस्पति", "Saturn": "शनि", "Uranus": "अरुण", "Neptune": "वरुण", "Hydrogen": "हाइड्रोजन", "Carbon": "कार्बन", "Nitrogen": "नाइट्रोजन", "Oxygen": "ऑक्सीजन", "Chlorine": "क्लोरीन", "Sodium": "सोडियम", "Sulphur": "सल्फर", "Fluorine": "फ्लोरीन", "Bromine": "ब्रोमीन", "Double bond": "द्विबंध", "Triple bond": "त्रिबंध", "Covalent bond": "सहसंयोजी बंध", "Bond angle": "बंध कोण", "Day side": "दिन वाला भाग", "Night side": "रात वाला भाग", "Engine & pistons": "इंजन और पिस्टन", "Radiator & cooling": "रेडिएटर", "12V Battery": "बैटरी", "Wheels & rims": "पहिये और रिम", "Disc brakes": "डिस्क ब्रेक", "Cabin & steering": "केबिन और स्टीयरिंग", "Chassis body": "चेसिस बॉडी", "LED headlights": "हेडलाइट्स", "Exhaust pipe": "एग्ज़ॉस्ट", "Central dome": "मुख्य गुंबद", "National flag & finial": "राष्ट्रीय ध्वज और कलश", "Pillared portico": "स्तंभ प्रवेश द्वार", "Assembly chamber": "विधानसभा कक्ष", "Wing colonnades": "प्रशासनिक विंग", "Grand staircase": "भव्य सीढ़ियाँ", "Courtyard plinth": "चबूतरा", "Battery cell (+ / -)": "बैटरी सेल (+ / -)", "Knife switch": "स्विच (कुंजी)", "Glowing bulb & filament": "बल्ब और फिलामेंट", "Copper wires": "ताँबे का तार", "Current flow": "विद्युत धारा", "Solar heat": "सूर्य की ऊष्मा", "Ocean water": "महासागर", "Evaporation (vapour)": "वाष्पीकरण", "Condensation & clouds": "बादल और संघनन", "Precipitation (rain)": "वर्षा (बारिश)", "Mountain river": "नदी और प्रवाह", "Sunlight": "सूर्य का प्रकाश", "Leaf & stomata": "पत्ती और रंध्र", "Chloroplast (chlorophyll)": "हरितलवक", "Water via roots (H₂O)": "जड़ों द्वारा जल (H₂O)", "Carbon dioxide (CO₂)": "कार्बन डाइऑक्साइड", "Oxygen released (O₂)": "ऑक्सीजन (O₂)", "Main rotor blades": "मुख्य रोटर ब्लेड", "Cockpit & fuselage": "कॉकपिट और केबिन", "Turbine cowling": "टर्बाइन इंजन", "Tail boom & anti-torque rotor": "टेल रोटर", "Landing skids": "लैंडिंग स्किड्स", "Permanent magnet & pole piece": "स्थायी चुंबक", "Copper voice coil": "ताँबे की वॉयस कॉइल", "Diaphragm cone & surround": "डायाफ्राम शंकु", "Open speaker basket": "स्पीकर फ्रेम", "Spider suspension": "स्पाइडर सस्पेंशन", "Aerodynamic rotor blades": "रोटर ब्लेड", "Rotor hub & spinner": "रोटर हब", "Main shaft & gearbox": "गियरबॉक्स और शाफ़्ट", "Electric generator & coils": "विद्युत जनरेटर", "Support tower & base": "टावर और आधार", "Positive cap (+)": "धन कैप (+)", "Carbon graphite rod": "कार्बन छड़", "Electrolyte paste": "इलेक्ट्रोलाइट पेस्ट", "Zinc outer casing (−)": "ज़िंक पात्र (−)", "Electron flow": "विद्युत प्रवाह", "Grooved pulley wheel": "खाँचेदार पहिया", "Axle & support frame": "धुरी और फ़्रेम", "Rope (tension)": "रस्सी", "Load (weight)": "भार", "Effort force": "प्रयास बल", "Fulcrum (pivot)": "आलंब", "Lever arm (beam)": "उत्तोलक दंड", "Load weight": "भार", "Roots (water absorption)": "जड़ें (जल)", "Stem (xylem transport)": "तना", "Leaves (photosynthesis)": "पत्तियाँ", "Flower (petals & stamen)": "फूल और पुंकेसर"}};
const SCRIPT={gu:/[\u0A80-\u0AFF]/,hi:/[\u0900-\u097F]/};
function pickLabel(ai,en,k,lang){const tr=lang&&TRL[lang]?TRL[lang][en]:null;const ok=s=>s&&(!SCRIPT[lang]||SCRIPT[lang].test(s)||!/[A-Za-z]{3,}/.test(s));if(ok(ai))return ai;if(tr)return tr;return ai||en||k}
export function buildLive3D(spec){const f=PRESETS[spec?.preset];if(!f)throw new Error("unknown preset "+spec?.preset);const c=Ctx(spec);const out=f(spec,c);
 out.root.traverse(o=>{if(o.isMesh&&o.geometry?.attributes?.position?.count>60000)o.visible=false});
 return {...out,parts:c.parts,update:(dt,t)=>{for(const u of c.ups)u(dt,t)},title:String(spec.title||"").slice(0,60),stars}}
