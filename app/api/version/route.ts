export const dynamic="force-dynamic";
/** The build this server runs. Open tabs compare it with the build they were loaded from and reload when it changed. */
export function GET(){return Response.json({v:process.env.NEXT_PUBLIC_BUILD||""},{headers:{"cache-control":"no-store, max-age=0"}})}
