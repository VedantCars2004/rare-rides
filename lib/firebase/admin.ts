import 'server-only';
import {applicationDefault,cert,getApps,initializeApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {cookies} from 'next/headers';
const cookieName='__session';
function app(){let instance=getApps()[0];if(instance)return instance;const raw=process.env.FIREBASE_SERVICE_ACCOUNT_JSON;let cred;if(raw){const json=raw.trim().startsWith('{')?raw:Buffer.from(raw,'base64').toString('utf8');cred=cert(JSON.parse(json))}else cred=applicationDefault();return initializeApp({credential:cred,projectId:process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID})}
export const adminAuth=()=>getAuth(app());
export const firestore=()=>getFirestore(app());
export async function sessionUser(){const value=(await cookies()).get(cookieName)?.value;if(!value)return null;try{return await adminAuth().verifySessionCookie(value,true)}catch{return null}}
export {cookieName};
