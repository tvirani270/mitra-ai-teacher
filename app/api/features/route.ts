import {flags} from "@/lib/features";
export const dynamic="force-dynamic";
/** Which v18 features are switched on (env kill switches). The app hides anything that is off. */
export function GET(){return Response.json(flags(),{headers:{"cache-control":"no-store, max-age=0"}})}
