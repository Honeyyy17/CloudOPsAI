import { useState } from 'react'
import { CheckCheck, RefreshCw } from 'lucide-react'
import { api, isDemoMode } from '../services/api'
import { usePolling } from '../hooks/usePolling'
import { Badge, Card, Empty, ErrorBox, Kpi, Loading, PageHead } from '../components/ui'
import { fmtTime, timeAgo } from '../utils'

export default function Alerts({notify}:{notify:(m:string)=>void}){
  const [filter,setFilter]=useState('all'); const [busy,setBusy]=useState<string|null>(null)
  const al=usePolling(()=>api.alerts(),0)
  const items=(al.data?.items||[]).filter(a=>filter==='all'||a.status===filter)
  async function act(id:string,kind:'ack'|'resolve'){ setBusy(id+kind)
    try{ if(kind==='ack') await api.ackAlert(id); else await api.resolveAlert(id); notify(kind==='ack'?'Alert acknowledged':'Alert resolved'); al.refresh() }
    catch(e){ notify(e instanceof Error?e.message:'Action failed') } finally{ setBusy(null) } }
  return <div>
    <PageHead title="Alerts" sub={isDemoMode()?'Simulated alerts — acknowledge/resolve persist in your browser.':'Alerts from your backend.'}
      action={<button className="btn-ghost" onClick={al.refresh}><RefreshCw className="h-4 w-4"/> Refresh</button>}/>
    <div className="mb-4 grid gap-4 md:grid-cols-3">
      <Kpi label="Firing" value={(al.data?.items||[]).filter(a=>a.status==='firing').length} accent="text-rose-300"/>
      <Kpi label="Acknowledged" value={(al.data?.items||[]).filter(a=>a.status==='acknowledged').length} accent="text-amber-300"/>
      <Kpi label="Resolved" value={(al.data?.items||[]).filter(a=>a.status==='resolved').length} accent="text-emerald-300"/>
    </div>
    <div className="mb-4 flex gap-2" role="tablist" aria-label="Alert filter">
      {['all','firing','acknowledged','resolved'].map(f=><button key={f} role="tab" aria-selected={filter===f} onClick={()=>setFilter(f)}
        className={`rounded-xl px-3.5 py-2 text-sm font-medium capitalize ${filter===f?'bg-cyan-400 text-slate-950':'border border-line text-slate-300 hover:bg-white/[.05]'}`}>{f}</button>)}
    </div>
    {al.loading&&!al.data?<Loading/>:al.error&&!al.data?<ErrorBox msg={al.error} onRetry={al.refresh}/>:
    <div className="space-y-3">
      {items.map(a=><Card key={a.id} className="!p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1"><p className="font-medium">{a.title}</p>
            <p className="mt-0.5 text-xs text-slate-500">{a.service} · {a.metric}: <b className="text-slate-300">{a.value}</b> (threshold {a.threshold}) · {timeAgo(a.created_at)}
            {a.acknowledged_at?` · ack ${fmtTime(a.acknowledged_at)}`:''}{a.resolved_at?` · resolved ${fmtTime(a.resolved_at)}`:''}</p></div>
          <Badge value={String(a.severity)}/><Badge value={String(a.status)}/>
          {a.status==='firing'&&<button className="btn-ghost !py-1.5 text-xs" disabled={busy!==null} onClick={()=>act(a.id,'ack')}>Acknowledge</button>}
          {a.status!=='resolved'&&<button className="btn-primary !py-1.5 text-xs" disabled={busy!==null} onClick={()=>act(a.id,'resolve')}><CheckCheck className="h-3.5 w-3.5"/> Resolve</button>}
        </div></Card>)}
      {!items.length&&<Card><Empty msg={`No ${filter==='all'?'':filter+' '}alerts.`}/></Card>}
    </div>}
  </div>
}
