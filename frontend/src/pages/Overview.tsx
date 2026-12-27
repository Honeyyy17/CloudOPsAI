import { useState } from 'react'
import { Activity, AlertTriangle, Cpu, Flame, Gauge, HeartPulse, MemoryStick, Timer, Zap } from 'lucide-react'
import { api, isDemoMode } from '../services/api'
import { usePolling } from '../hooks/usePolling'
import { Badge, Card, Empty, ErrorBox, Gauge as GaugeRing, Kpi, Loading, PageHead } from '../components/ui'
import { LatencyErrorChart, ResourceChart } from '../charts/Charts'
import { fmtUptime, timeAgo } from '../utils'
import type { PageId, Scenario } from '../types'

const SCENARIOS:{id:Scenario;label:string}[]=[
  {id:'cpu_spike',label:'CPU Spike'},{id:'memory_pressure',label:'Memory Pressure'},
  {id:'error_storm',label:'Error Storm'},{id:'latency_spike',label:'Latency Spike'}]

export default function Overview({go,notify}:{go:(p:PageId)=>void;notify:(m:string)=>void}){
  const m=usePolling(()=>api.metrics(),4000)
  const h=usePolling(()=>api.history('15m'),8000)
  const inc=usePolling(()=>api.incidents(),15000)
  const al=usePolling(()=>api.alerts(),15000)
  const an=usePolling(()=>api.anomalies(),15000)
  const [busy,setBusy]=useState<string|null>(null)
  async function trigger(s:Scenario){ setBusy(s); try{ await api.trigger(s); notify(`Demo scenario triggered: ${s.replace(/_/g,' ')} (simulated incident + alert created)`); m.refresh(); h.refresh(); inc.refresh(); al.refresh(); an.refresh() }catch(e){ notify(e instanceof Error?e.message:'Trigger failed') } finally{ setBusy(null) } }
  if(m.loading&&!m.data) return <Loading/>
  if(m.error&&!m.data) return <ErrorBox msg={m.error} onRetry={m.refresh}/>
  const d=m.data!
  const activity=[...(inc.data?.items||[]).map(i=>({t:i.detected_at,text:`Incident: ${i.title}`,sev:i.severity})),
    ...(al.data?.items||[]).map(a=>({t:a.created_at,text:`Alert: ${a.title}`,sev:a.severity})),
    ...(an.data?.items||[]).map(a=>({t:a.detected_at,text:`Anomaly: ${a.description}`,sev:a.severity}))]
    .sort((a,b)=>+new Date(b.t)-+new Date(a.t)).slice(0,8)
  return <div>
    <PageHead title="Overview" sub={isDemoMode()?'Simulated live telemetry — refreshes every few seconds in demo mode.':'Live telemetry from your backend.'}
      action={<span className="inline-flex items-center gap-2 text-xs text-slate-400"><span className="live-dot h-2 w-2 rounded-full bg-emerald-400"/> Updated {timeAgo(d.timestamp)} · Uptime {fmtUptime(d.uptime_seconds)}</span>}/>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <Card className="flex items-center gap-4"><GaugeRing label="Health" value={d.health_score}/>
        <div><p className="text-sm font-semibold">System health score</p><p className="mt-1 text-xs text-slate-400">{d.services_healthy}/{d.services_total} services healthy{isDemoMode()?' (simulated)':''}</p>
        <button className="btn-ghost mt-3 !py-1.5 text-xs" onClick={()=>go('services')}>View services</button></div></Card>
      <Kpi label="CPU" value={`${d.cpu}%`} sub="Host utilisation" icon={<Cpu className="h-5 w-5"/>}/>
      <Kpi label="Memory" value={`${d.memory}%`} sub={`Disk ${d.disk}%`} icon={<MemoryStick className="h-5 w-5"/>} accent="text-violet-300"/>
      <Kpi label="Latency / Errors" value={`${d.response_time_ms}ms`} sub={`Error rate ${d.error_rate}% · ${d.request_count.toLocaleString()} req/min`} icon={<Timer className="h-5 w-5"/>} accent="text-amber-300"/>
    </div>
    <div className="mt-4 grid gap-4 xl:grid-cols-3">
      <Card title="CPU & Memory" sub="Last 15 minutes" className="xl:col-span-2" action={<button className="btn-ghost !py-1.5 text-xs" onClick={()=>go('metrics')}>All metrics</button>}>
        {h.data?<ResourceChart points={h.data.points}/>:<Loading/>}</Card>
      <Card title="Trigger demo incident" sub={isDemoMode()?'Inject a simulated fault — creates an incident, alert, anomaly & log.':'Calls POST /api/demo/trigger on your backend.'}>
        <div className="grid grid-cols-2 gap-2">
          {SCENARIOS.map(s=><button key={s.id} disabled={busy!==null} onClick={()=>trigger(s.id)} className="btn-ghost flex-col !py-3 text-xs"><Flame className="h-4 w-4 text-amber-300"/>{busy===s.id?'Triggering…':s.label}</button>)}
        </div>
        <div className="mt-4 space-y-2 text-sm">
          <p className="flex justify-between"><span className="text-slate-400">Network in</span><b>{d.network_in} Mb/s</b></p>
          <p className="flex justify-between"><span className="text-slate-400">Network out</span><b>{d.network_out} Mb/s</b></p>
          <p className="flex justify-between"><span className="text-slate-400">Open incidents</span><b>{inc.data?.items.filter(i=>i.status!=='resolved').length??'—'}</b></p>
          <p className="flex justify-between"><span className="text-slate-400">Firing alerts</span><b>{al.data?.items.filter(a=>a.status==='firing').length??'—'}</b></p>
        </div>
      </Card>
    </div>
    <div className="mt-4 grid gap-4 xl:grid-cols-3">
      <Card title="Latency & error rate" sub="Last 15 minutes" className="xl:col-span-2">{h.data?<LatencyErrorChart points={h.data.points}/>:<Loading/>}</Card>
      <Card title="Activity timeline" sub="Incidents, alerts & anomalies">
        {activity.length? <ol className="space-y-3">{activity.map((a,i)=><li key={i} className="flex gap-3 text-sm"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-cyan-300"/><div className="min-w-0"><p className="truncate">{a.text}</p><p className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">{timeAgo(a.t)} <Badge value={String(a.sev)}/></p></div></li>)}</ol> : <Empty msg="No recent activity"/>}
      </Card>
    </div>
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <Card title="Recent incidents" action={<button className="btn-ghost !py-1.5 text-xs" onClick={()=>go('incidents')}>View all</button>}>
        {(inc.data?.items||[]).slice(0,4).map(i=><button key={i.id} onClick={()=>go('incidents')} className="flex w-full items-center justify-between gap-3 border-b border-line py-3 text-left last:border-0 hover:bg-white/[.02]">
          <span className="min-w-0"><span className="block truncate text-sm font-medium">{i.title}</span><span className="text-xs text-slate-500">{i.service} · {timeAgo(i.detected_at)}</span></span>
          <span className="flex shrink-0 gap-2"><Badge value={String(i.severity)}/><Badge value={String(i.status)}/></span></button>)}
        {!inc.data?.items.length&&<Empty msg="No incidents"/>}
      </Card>
      <Card title="Recent alerts" action={<button className="btn-ghost !py-1.5 text-xs" onClick={()=>go('alerts')}>View all</button>}>
        {(al.data?.items||[]).slice(0,4).map(a=><button key={a.id} onClick={()=>go('alerts')} className="flex w-full items-center justify-between gap-3 border-b border-line py-3 text-left last:border-0 hover:bg-white/[.02]">
          <span className="min-w-0"><span className="block truncate text-sm font-medium">{a.title}</span><span className="text-xs text-slate-500">{a.service} · {timeAgo(a.created_at)}</span></span>
          <span className="flex shrink-0 gap-2"><Badge value={String(a.severity)}/><Badge value={String(a.status)}/></span></button>)}
        {!al.data?.items.length&&<Empty msg="No alerts"/>}
      </Card>
    </div>
    <p className="mt-4 flex items-center gap-2 text-xs text-slate-500"><AlertTriangle className="h-3.5 w-3.5"/> {isDemoMode()?'Demo mode: every value above is simulated in-browser, not measured from real infrastructure.':'Values come from your configured backend API.'} <HeartPulse className="hidden"/><Activity className="hidden"/><Gauge className="hidden"/><Zap className="hidden"/></p>
  </div>
}
