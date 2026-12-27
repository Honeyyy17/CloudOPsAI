import { useCallback, useEffect, useRef, useState } from 'react'
export function usePolling<T>(fn:()=>Promise<T>, intervalMs=5000, deps:unknown[]=[]){
  const [data,setData]=useState<T|null>(null); const [error,setError]=useState<string|null>(null); const [loading,setLoading]=useState(true)
  const fnRef=useRef(fn); fnRef.current=fn
  const refresh=useCallback(async()=>{ try{ const d=await fnRef.current(); setData(d); setError(null) }catch(e){ setError(e instanceof Error?e.message:String(e)) } finally{ setLoading(false) } },[])
  useEffect(()=>{ setLoading(true); refresh(); if(intervalMs>0){ const id=setInterval(refresh,intervalMs); return ()=>clearInterval(id) } },[refresh,intervalMs,...deps]) // eslint-disable-line
  return { data, error, loading, refresh, setData }
}
export function useToast(){
  const [toast,setToast]=useState<string|null>(null)
  const show=useCallback((m:string)=>{ setToast(m); setTimeout(()=>setToast(null),3600) },[])
  return { toast, show }
}
