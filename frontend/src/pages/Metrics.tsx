import { useState } from 'react'
import { api, isDemoMode } from '../services/api'
import { usePolling } from '../hooks/usePolling'
import { Card, ErrorBox, Kpi, Loading, PageHead } from '../components/ui'
import { LatencyErrorChart, NetworkChart, RequestsChart, ResourceChart } from '../charts/Charts'

const RANGES=['5m','15m','1h','24h']
export default function Metrics(){
  const [range,setRange]=useState('1h')
  const h=usePolling(()=>api.history(range), range==='5m'?5000:15000,[range])
  const an=usePolling(()=>api.anomalies(),0)
  const pts=h.data?.points||[]; const last=pts[pts.length-1]
  const avg=(k:'cpu'|'memory'|'response_time_ms'|'error_rate')=>pts.length?pts.reduce((a,p)=>a+p[k],0)/pts.length:0
  return <div>
    <PageHead title="Metrics" sub={isDemoMode()?'Simulated time-series data.':'Time-series from your backend.'}
      action={<div className="flex rounded-xl border border-line p-1" role="tablist" aria-label="Time range">
        {RANGES.map(r=><button key={r} role="tab" aria-selected={range===r} onClick={()=>setRange(r)}
          className={`rounded-lg px-3.5 py-1.5 text-sm font-medium ${range===r?'bg-cyan-400 text-slate-950':'text-slate-300 hover:bg-white/[.06]'}`}>{r}</button>)}
      </div>}/>
    {h.error&&!h.data?<ErrorBox msg={h.error} onRetry={h.refresh}/>:h.loading&&!h.data?<Loading/>:<>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <Kpi label="Avg CPU" value={`${avg('cpu').toFixed(1)}%`} sub={`Now ${last?.cpu??'—'}%`}/>
      <Kpi label="Avg memory" value={`${avg('memory').toFixed(1)}%`} sub={`Now ${last?.memory??'—'}%`} accent="text-violet-300"/>
      <Kpi label="Avg latency" value={`${Math.round(avg('response_time_ms'))} ms`} sub={`Now ${last?.response_time_ms??'—'} ms`} accent="text-amber-300"/>
      <Kpi label="Avg error rate" value={`${avg('error_rate').toFixed(2)}%`} sub={`Now ${last?.error_rate??'—'}%`} accent="text-rose-300"/>
    </div>
    <div className="mt-4 grid gap-4 xl:grid-cols-2">
      <Card title="CPU & memory" sub={`Range ${range}`}><ResourceChart points={pts}/></Card>
      <Card title="Network in / out" sub={`Range ${range}`}><NetworkChart points={pts}/></Card>
      <Card title="Latency & error rate" sub={`Range ${range}`}><LatencyErrorChart points={pts}/></Card>
      <Card title="Request volume" sub={`Range ${range}`}><RequestsChart points={pts}/></Card>
    </div>
    <Card title={`Anomalies (${an.data?.total??0})`} sub="Detected deviations from baseline" className="mt-4">
      {(an.data?.items||[]).map(a=><div key={a.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-3 text-sm last:border-0">
        <span><b>{a.service}</b> · {a.metric} — {a.description}</span>
        <span className="text-xs text-slate-400">value {a.value} vs expected {a.expected} · z={a.z_score}</span></div>)}
      {!an.data?.items.length&&<p className="p-4 text-sm text-slate-400">No anomalies detected.</p>}
    </Card></>}
  </div>
}
