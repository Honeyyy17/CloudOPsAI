import { useState } from 'react'
import { Boxes, RefreshCw } from 'lucide-react'
import { api } from '../services/api'
import { usePolling } from '../hooks/usePolling'
import { Badge, Bar, Card, Empty, ErrorBox, Kpi, Loading, PageHead } from '../components/ui'

export default function Kubernetes(){
  const [ns,setNs]=useState('all'); const [onlyBad,setOnlyBad]=useState(false)
  const k=usePolling(()=>api.kubernetes(),0); const p=usePolling(()=>api.pods(),0)
  const namespaces=['all',...Array.from(new Set((p.data?.items||[]).map(x=>x.namespace)))]
  const pods=(p.data?.items||[]).filter(x=>(ns==='all'||x.namespace===ns)&&(!onlyBad||x.status!=='Running'||x.restarts>=3))
  return <div>
    <PageHead title="Kubernetes" sub="Cluster, nodes and pods."
      action={<button className="btn-ghost" onClick={()=>{k.refresh();p.refresh()}}><RefreshCw className="h-4 w-4"/> Refresh</button>}/>
    {(k.data?.demo||p.data?.demo)&&<div className="mb-4 flex items-center gap-3 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 text-sm text-amber-200">
      <Boxes className="h-5 w-5 shrink-0"/><span><b>Sample cluster (simulated).</b> This is demo data — no real Kubernetes cluster is connected. Connect a backend with cluster access in Settings for real data.</span></div>}
    {k.loading&&!k.data?<Loading/>:k.error&&!k.data?<ErrorBox msg={k.error} onRetry={k.refresh}/>:k.data&&<>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <Kpi label="Cluster" value={k.data.cluster.status} sub={`${k.data.cluster.name} · ${k.data.cluster.version}`}/>
      <Kpi label="Nodes" value={k.data.summary.nodes} accent="text-violet-300"/>
      <Kpi label="Pods / Deployments" value={`${k.data.summary.pods} / ${k.data.summary.deployments}`} accent="text-emerald-300"/>
      <Kpi label="Unhealthy pods" value={k.data.summary.unhealthy_pods} accent="text-rose-300" sub="CrashLoop / ImagePull / Pending"/>
    </div>
    <div className="mt-4 grid gap-4 md:grid-cols-3">
      {k.data.nodes.map(n=><Card key={n.name}>
        <div className="mb-4 flex items-center justify-between"><b>{n.name}</b><Badge value={n.status}/></div>
        <div className="space-y-3 text-sm">
          <div><p className="mb-1 flex justify-between"><span className="text-slate-400">CPU</span><b>{n.cpu}%</b></p><Bar value={n.cpu}/></div>
          <div><p className="mb-1 flex justify-between"><span className="text-slate-400">Memory</span><b>{n.memory}%</b></p><Bar value={n.memory}/></div>
          <p className="flex justify-between"><span className="text-slate-400">Pods scheduled</span><b>{n.pods}</b></p>
        </div></Card>)}
    </div></>}
    <Card title={`Pods (${pods.length})`} sub="Unhealthy states and high restarts are highlighted" className="mt-4 !p-0 overflow-hidden"
      action={<div className="flex flex-wrap items-center gap-3 p-1">
        <label className="sr-only" htmlFor="k8s-ns">Namespace</label>
        <select id="k8s-ns" className="input !w-auto !py-1.5 text-xs" value={ns} onChange={e=>setNs(e.target.value)}>
          {namespaces.map(n=><option key={n} value={n}>{n==='all'?'All namespaces':n}</option>)}</select>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
          <input type="checkbox" checked={onlyBad} onChange={e=>setOnlyBad(e.target.checked)} className="accent-cyan-400"/> Unhealthy only</label>
      </div>}>
      {p.loading&&!p.data?<Loading/>:p.error&&!p.data?<div className="p-5"><ErrorBox msg={p.error} onRetry={p.refresh}/></div>:
      <div className="overflow-x-auto"><table className="w-full min-w-[880px]">
        <thead className="border-b border-line bg-white/[.02]"><tr><th>Pod</th><th>Namespace</th><th>Node</th><th>Status</th><th>Restarts</th><th>CPU</th><th>Memory</th><th>Deployment</th></tr></thead>
        <tbody>{pods.map(pod=>{ const bad=pod.status!=='Running'; return <tr key={pod.name} className={`border-b border-line/60 last:border-0 ${bad?'bg-rose-400/[.06]':'hover:bg-white/[.02]'}`}>
          <td className="max-w-[280px] truncate font-mono text-xs">{pod.name}</td><td>{pod.namespace}</td><td>{pod.node}</td>
          <td><Badge value={pod.status}/></td>
          <td className={pod.restarts>=3?'font-bold text-rose-300':''}>{pod.restarts}</td>
          <td>{pod.cpu}%</td><td>{pod.memory}%</td><td>{pod.deployment}</td></tr>})}</tbody></table>
      {!pods.length&&<Empty msg="No pods match this filter."/>}</div>}
    </Card>
  </div>
}
