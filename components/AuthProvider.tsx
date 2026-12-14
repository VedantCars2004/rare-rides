'use client';
import {createContext,useContext,useEffect,useState} from 'react';
import {onAuthStateChanged,signOut,User} from 'firebase/auth';
import {clientAuth} from '@/lib/firebase/client';
const C=createContext<{user:User|null;loading:boolean;logout:()=>Promise<void>}>({user:null,loading:true,logout:async()=>{}});
export function AuthProvider({children}:{children:React.ReactNode}){const [user,setUser]=useState<User|null>(null);const [loading,setLoading]=useState(true);useEffect(()=>{let alive=true;let lastToken='';let unsub=()=>{};try{unsub=onAuthStateChanged(clientAuth(),async u=>{if(!alive)return;setUser(u);if(u){try{const token=await u.getIdToken();if(lastToken!==token){const res=await fetch('/api/auth/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token})});if(!res.ok)throw Error('Session failed');lastToken=token}}catch{setUser(null)}}else{lastToken='';await fetch('/api/auth/signout',{method:'POST'}).catch(()=>{})}if(alive)setLoading(false)});}catch{setLoading(false)}return()=>{alive=false;unsub()}},[]);return <C.Provider value={{user,loading,logout:async()=>{await signOut(clientAuth());await fetch('/api/auth/signout',{method:'POST'});location.href='/'}}}>{children}</C.Provider>}
export const useUser=()=>useContext(C);
