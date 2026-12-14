'use client';
import {useUser} from '@/components/AuthProvider';
import {useCallback,useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import Profile from '@/components/Profile';
import Link from 'next/link';

type Spot={id:string;make:string;model:string;generation_or_years:string;points:number;rarity:number;why:string};
type GarageData={displayName:string;spots:Spot[]};

export default function Garage(){
  const {user,loading}=useUser();
  const router=useRouter();
  const [data,setData]=useState<GarageData|null>(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);

  const refresh=useCallback(async()=>{
    setBusy(true);
    setError('');
    try{
      const response=await fetch('/api/garage',{cache:'no-store'});
      const body=await response.json();
      if(!response.ok)throw new Error(body?.error||'Unable to load garage');
      if(!body||typeof body.displayName!=='string'||!Array.isArray(body.spots)){
        throw new Error('Garage returned an unexpected response');
      }
      setData(body as GarageData);
    }catch(e){
      setError(e instanceof Error?e.message:'Unable to load garage');
    }finally{
      setBusy(false);
    }
  },[]);

  useEffect(()=>{
    if(loading)return;
    if(!user){router.replace('/login');return}
    void refresh();
  },[user,loading,router,refresh]);

  return <><h1 className="text-5xl font-black mb-6">Your garage</h1>
    {user&&<Profile name={data?.displayName||''} onSaved={()=>{void refresh()}}/>}
    {data?.displayName&&<Link className="btn my-6" href="/">Log a new spot</Link>}
    <h2 className="text-2xl font-bold my-4">Recent sightings</h2>
    {busy&&<p className="muted">Loading garage…</p>}
    {error&&<p role="alert" className="text-red-300 mb-4">{error} <button type="button" onClick={()=>void refresh()}>Retry</button></p>}
    <div className="grid sm:grid-cols-2 gap-4">{(data?.spots??[]).map(r=><article className="panel" key={r.id}><p className="text-lime-300 font-black">+{r.points} XP · {r.rarity}/10</p><h3 className="text-xl font-bold">{r.make} {r.model}</h3><p>{r.generation_or_years}</p><p className="muted">{r.why}</p></article>)}</div>
    {data&&data.spots.length===0&&!error&&!busy&&<p className="muted">Your garage is empty.</p>}
  </>;
}
