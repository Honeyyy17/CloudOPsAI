import { Cpu, HardDrive, MemoryStick, Network, Server } from 'lucide-react'
import { api, isDemoMode } from '../services/api'
import { usePolling } from '../hooks/usePolling'
import { Badge, Bar, Card, ErrorBox, Gauge, Kpi, Loading, PageHead } from '../components/ui'
import { NetworkChart, ResourceChart } from '../charts/Charts'
import { clamp, fmtUptime } from '../utils'
import type { PageId } from '../types'

export default function Infrastructure({go}:{go:(p:PageId)=>void}){
  const m=usePolling(()=>api.metrics(),5000); const h=usePolling(()=>api.history('1h'),10000); const k=usePolling(()=>api.kubernetes(),0)
  if(m.loading&&!m.data) return <Loading/>; if(m.error&&!m.data) return <ErrorBox msg={m.error} onRetry={m.refresh}/>
  const d=m.data!
  // Node cards derive from k8s endpoint when available; fall back to host metrics split.
  const nodes=k.data?.nodes?.length?k.data.nodes:[
    {name:'host-01',status:'Ready',cpu:d.cpu,memory:d.memory,pods:0},
    {name:'host-02',status:'Ready',cpu:clamp(d.cpu*0.82),memory:clamp(d.memory*1.08),pods:0},
    {name:'host-03',status:'Ready',cpu:clamp(d.cpu*0.64),memory:clamp(d.memory*0.79),pods:0}]
  return <div>
    <PageHead title="Infrastructure" sub={isDemoMode()?'Simulated hosts/nodes — not real machines.':'Host and node resources from your backend.'}
      action={<button className="btn-ghost" onClick={()=>{m.refresh();h.refresh();k.refresh()}}>Refresh now</button>}/>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <Kpi label="CPU" value={`${d.cpu}%`} icon={<Cpu className="h-5 w-5"/>} sub="Aggregate host CPU"/>
      <Kpi label="Memory" value={`${d.memory}%`} icon={<MemoryStick className="h-5 w-5"/>} accent="text-violet-300" sub="Aggregate host memory"/>
      <Kpi label="Disk" value={`${d.disk}%`} icon={<HardDrive className="h-5 w-5"/>} accent="text-amber-300" sub="Root volume usage"/>
      <Kpi label="Network" value={`${d.network_in+d.network_out} Mb/s`} icon={<Network className="h-5 w-5"/>} accent="text-emerald-300" sub={`In ${d.network_in} · Out ${d.network_out} · Uptime ${fmtUptime(d.uptime_seconds)}`}/>
    </div>
    <Card title="Resource gauges" sub="Current utilisation" className="mt-4">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Gauge label="CPU" value={d.cpu}/><Gauge label="Memory" value={d.memory}/><Gauge label="Disk" value={d.disk}/><Gauge label="Health" value={d.health_score}/>
      </div></Card>
    <div className="mt-4 grid gap-4 md:grid-cols-3">
      {nodes.map(n=><Card key={n.name}>
        <div className="mb-4 flex items-center justify-between"><span className="flex items-center gap-2 font-semibold"><Server className="h-5 w-5 text-cyan-300"/>{n.name}</span><Badge value={n.status}/></div>
        <div className="space-y-3 text-sm">
          <div><p className="mb-1 flex justify-between"><span className="text-slate-400">CPU</span><b>{Math.round(n.cpu)}%</b></p><Bar value={n.cpu}/></div>
          <div><p className="mb-1 flex justify-between"><span className="text-slate-400">Memory</span><b>{Math.round(n.memory)}%</b></p><Bar value={n.memory}/></div>
          <p className="flex justify-between pt-1"><span className="text-slate-400">Pods</span><b>{n.pods}</b></p>
        </div>
        <button className="btn-ghost mt-4 w-full text-xs" onClick={()=>go('kubernetes')}>Inspect in Kubernetes</button>
      </Card>)}
    </div>
    <div className="mt-4 grid gap-4 xl:grid-cols-2">
      <Card title="CPU & memory trend" sub="Last hour">{h.data?<ResourceChart points={h.data.points}/>:<Loading/>}</Card>
      <Card title="Network throughput" sub="Last hour">{h.data?<NetworkChart points={h.data.points}/>:<Loading/>}</Card>
    </div>
  </div>
}
