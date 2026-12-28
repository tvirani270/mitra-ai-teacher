import { LIB_CREDITS } from "@/lib/credits";
export const metadata={title:"Credits · Mitra"};
export default function Credits(){return <main style={{maxWidth:760,margin:"0 auto",padding:"40px 20px",color:"#e5e7eb",fontFamily:"system-ui",lineHeight:1.6}}>
<h1>Credits & licenses</h1>
<p>3D models: <a style={{color:"#a78bfa"}} href="https://grab3d.com">Grab3D</a>, released under <a style={{color:"#a78bfa"}} href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0 (public domain)</a>. Attribution is not required, but we list them with thanks. Files were compressed with gltf-transform (meshopt + WebP). The fan's cut-away motor parts (stator, coil, rotor, capacitor) are drawn by Mitra.</p>
<ul>{LIB_CREDITS.map(([n,s])=><li key={s}>{n}: <a style={{color:"#a78bfa"}} href={`https://grab3d.com/m/${s}`}>grab3d.com/m/{s}</a> (CC0 1.0)</li>)}</ul><p>Live 3D planet textures (Sun, planets, Moon, Earth clouds, Saturn ring): <a style={{color:"#a78bfa"}} href="https://www.solarsystemscope.com/textures/">Solar System Scope</a>, licensed CC BY 4.0, based on NASA imagery; resized and converted to WebP. All other Live 3D materials and textures are generated procedurally in the browser.</p>
<p>Software: Three.js (MIT), meshoptimizer (MIT), glTF-Transform (MIT), KaTeX (MIT), Noto fonts (SIL OFL 1.1), lucide icons (ISC).</p>
<p><a style={{color:"#a78bfa"}} href="/">← Back to Mitra</a></p></main>}
