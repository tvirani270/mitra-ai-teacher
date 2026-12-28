import type { NextConfig } from "next";
const cors=[{key:"Access-Control-Allow-Origin",value:"*"},{key:"Cache-Control",value:"no-cache, must-revalidate"}];
/* Build id shared by the page and /api/version so a tab left open on an older build reloads itself. */
const BUILD=process.env.VERCEL_DEPLOYMENT_ID||process.env.VERCEL_GIT_COMMIT_SHA||String(Date.now());
const nextConfig:NextConfig={poweredByHeader:false,env:{NEXT_PUBLIC_BUILD:BUILD},async headers(){return [
  {source:"/",headers:[{key:"Cache-Control",value:"no-cache, no-store, must-revalidate"}]},
  {source:"/scene.html",headers:[{key:"Cache-Control",value:"no-cache, no-store, must-revalidate"}]},
  {source:"/library.js",headers:cors},
  {source:"/tpl.js",headers:cors},
  {source:"/draw.js",headers:cors},
  {source:"/kit3d.js",headers:cors},
  {source:"/m/:path*",headers:[{key:"Access-Control-Allow-Origin",value:"*"},{key:"Cache-Control",value:"public, max-age=604800"}]},
  {source:"/tex/:path*",headers:[{key:"Access-Control-Allow-Origin",value:"*"},{key:"Cache-Control",value:"public, max-age=604800"}]},
  /* v18 D: three.js + KaTeX are self-hosted (offline lessons); the scene iframe is sandboxed (null origin), so modules need CORS */
  {source:"/vendor/:path*",headers:[{key:"Access-Control-Allow-Origin",value:"*"},{key:"Cache-Control",value:"public, max-age=31536000, immutable"}]},
  {source:"/sw.js",headers:[{key:"Cache-Control",value:"no-cache"},{key:"Service-Worker-Allowed",value:"/"}]}
]}};
export default nextConfig;
