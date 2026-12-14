import {sessionUser} from '@/lib/firebase/admin';
export const errorJson=(message:string,status=400)=>Response.json({error:message},{status});
export async function requireUser(){const user=await sessionUser();return user?.uid??null}
