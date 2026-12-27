import { demo, SETTINGS_KEY } from './demoEngine'
import type { Scenario } from '../types'

export interface Settings { apiUrl: string }
export function getSettings(): Settings {
  try { const raw=localStorage.getItem(SETTINGS_KEY); if(raw) return JSON.parse(raw) } catch {}
  return { apiUrl: '' }
}
export function saveSettings(s:Settings){ try{ localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)) }catch{} }
export function apiBase(): string {
  const fromSettings=getSettings().apiUrl?.trim()
  const fromEnv=(import.meta.env.VITE_API_URL as string|undefined)?.trim()
  return (fromSettings||fromEnv||'').replace(/\/+$/,'')
}
export const isDemoMode = () => !apiBase()

async function req<T>(path:string, init?:RequestInit):Promise<T>{
  const base=apiBase(); if(!base) throw new Error('No API URL configured')
  const res=await fetch(`${base}${path}`, { headers:{'Content-Type':'application/json',...(init?.headers||{})}, ...init })
  if(!res.ok){ let msg=`HTTP ${res.status}`; try{ const j=await res.json(); msg=j.detail||j.message||msg }catch{}; throw new Error(msg) }
  return res.json() as Promise<T>
}
const qs=(o:Record<string,string|undefined>)=>{ const p=new URLSearchParams(); Object.entries(o).forEach(([k,v])=>{ if(v) p.set(k,v) }); const s=p.toString(); return s?`?${s}`:'' }

export const api = {
  async health(){ return isDemoMode()? demo.health() : req<ReturnType<typeof demo.health>>('/api/health') },
  async testConnection(url:string){
    const base=url.trim().replace(/\/+$/,''); if(!base) throw new Error('Enter an API URL first')
    const ctrl=new AbortController(); const t=setTimeout(()=>ctrl.abort(),8000)
    try{ const res=await fetch(`${base}/api/health`,{signal:ctrl.signal}); if(!res.ok) throw new Error(`HTTP ${res.status}`); return await res.json() }
    finally{ clearTimeout(t) }
  },
  async metrics(){ return isDemoMode()? demo.metrics() : req<ReturnType<typeof demo.metrics>>('/api/metrics') },
  async history(range:string){ return isDemoMode()? demo.history(range) : req<ReturnType<typeof demo.history>>(`/api/metrics/history${qs({range})}`) },
  async anomalies(){ return isDemoMode()? demo.anomalies() : req<ReturnType<typeof demo.anomalies>>('/api/anomalies') },
  async logs(q:{severity?:string;service?:string;search?:string}={}){ return isDemoMode()? demo.logs(q) : req<ReturnType<typeof demo.logs>>(`/api/logs${qs(q)}`) },
  async uploadLog(file:File){
    if(isDemoMode()){ const text=await file.text(); return demo.parseUploadedLog(text,file.name) }
    const fd=new FormData(); fd.append('file',file)
    const res=await fetch(`${apiBase()}/api/logs/upload`,{method:'POST',body:fd})
    if(!res.ok) throw new Error(`Upload failed: HTTP ${res.status}`); return res.json()
  },
  async incidents(q:{status?:string;severity?:string}={}){ return isDemoMode()? demo.incidents(q) : req<ReturnType<typeof demo.incidents>>(`/api/incidents${qs(q)}`) },
  async createIncident(b:{title:string;description:string;severity:string;service:string}){ return isDemoMode()? demo.createIncident(b) : req<ReturnType<typeof demo.createIncident>>('/api/incidents',{method:'POST',body:JSON.stringify(b)}) },
  async updateIncident(id:string,status:string,note?:string){ return isDemoMode()? demo.updateIncident(id,status,note) : req<ReturnType<typeof demo.updateIncident>>(`/api/incidents/${encodeURIComponent(id)}/status`,{method:'PATCH',body:JSON.stringify({status,note})}) },
  async alerts(){ return isDemoMode()? demo.alerts() : req<ReturnType<typeof demo.alerts>>('/api/alerts') },
  async ackAlert(id:string){ return isDemoMode()? demo.ackAlert(id) : req<ReturnType<typeof demo.ackAlert>>(`/api/alerts/${encodeURIComponent(id)}/acknowledge`,{method:'POST'}) },
  async resolveAlert(id:string){ return isDemoMode()? demo.resolveAlert(id) : req<ReturnType<typeof demo.resolveAlert>>(`/api/alerts/${encodeURIComponent(id)}/resolve`,{method:'POST'}) },
  async services(){ return isDemoMode()? demo.services() : req<ReturnType<typeof demo.services>>('/api/services') },
  async addService(name:string,url:string){ return isDemoMode()? demo.addService(name,url) : req<ReturnType<typeof demo.addService>>('/api/services',{method:'POST',body:JSON.stringify({name,url})}) },
  async checkService(id:string){ return isDemoMode()? demo.checkService(id) : req<ReturnType<typeof demo.checkService>>(`/api/services/${encodeURIComponent(id)}/health`) },
  async analyze(b:{incident_id?:string;logs?:string;context?:string}){
    if(isDemoMode()) return demo.analyze(b)
    const payload={incident_id:b.incident_id?Number(b.incident_id):undefined,logs:b.logs?b.logs.split(/\r?\n/).filter(l=>l.trim()):undefined,context:b.context}
    return req<ReturnType<typeof demo.analyze>>('/api/ai/analyze',{method:'POST',body:JSON.stringify(payload)})
  },
  async kubernetes(){ return isDemoMode()? demo.kubernetes() : req<ReturnType<typeof demo.kubernetes>>('/api/kubernetes/cluster') },
  async pods(){ return isDemoMode()? demo.pods() : req<ReturnType<typeof demo.pods>>('/api/kubernetes/pods') },
  async analytics(){ return isDemoMode()? demo.analytics() : req<ReturnType<typeof demo.analytics>>('/api/analytics/summary') },
  async trigger(scenario:Scenario){ return isDemoMode()? demo.trigger(scenario) : req('/api/demo/trigger',{method:'POST',body:JSON.stringify({scenario})}) },
  async resetDemo(){ return isDemoMode()? demo.reset() : req('/api/demo/reset',{method:'POST'}) },
  exportCsvUrl(){ return isDemoMode()? null : `${apiBase()}/api/reports/export?format=csv` },
}
