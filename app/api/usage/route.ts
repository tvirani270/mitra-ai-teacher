import {usageToday} from "@/lib/features";
export const dynamic="force-dynamic";
/** Today's AI calls and tokens per feature. Needs ?key=<ADMIN_KEY>; without ADMIN_KEY set in Vercel this endpoint stays closed. */
export async function GET(req:Request){const u=new URL(req.url);const k=process.env.ADMIN_KEY||"";if(!k||u.searchParams.get("key")!==k)return Response.json({error:"forbidden"},{status:403});
 const d=u.searchParams.get("date")||undefined;return Response.json(await usageToday(d&&/^\d{4}-\d{2}-\d{2}$/.test(d)?d:undefined),{headers:{"cache-control":"no-store"}})}
