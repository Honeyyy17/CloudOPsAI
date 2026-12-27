import { useState } from 'react'
import { Plus, RefreshCw } from 'lucide-react'
import { api, isDemoMode } from '../services/api'
import { usePolling } from '../hooks/usePolling'
import { Badge, Bar, Card, Empty, ErrorBox, Loading, PageHead } from '../components/ui'
import { fmtTime, isValidUrl } from '../utils'

export default function Services({notify}:{notify:(m:string)=>void}){
  const s=usePolling(()=>api.services(),0)
  const [name,setName]=useState(''); const [url,setUrl]=useState(''); const [err,setErr]=useState<string|null>(null); const [busy,setBusy]=useState<string|null>(null)
  async function add(e:React.FormEvent){ e.preventDefault()
    if(!name.trim()){ setErr('Service name is required.'); return }
    if(!isValidUrl(url.trim())){ setErr('Enter a valid http(s) URL, e.g. https://example.com/health'); return }
    setErr(null); setBusy('add')
    try{ await api.addService(name.trim(),url.trim()); notify(`Service "${name.trim()}" added${isDemoMode()?' (simulated probe)':''}`); setName(''); setUrl(''); s.refresh() }
    catch(ex){ setErr(ex instanceof Error?ex.message:'Failed to add service') } finally{ setBusy(null) } }
  async function check(id:string,n:string){ setBusy(id); try{ const r=await api.checkService(id); notify(`${n}: ${r.status} · ${r.response_time_ms}ms${isDemoMode()?' (simulated check — no real request sent)':''}`); s.refresh() }catch(ex){ notify(ex instanceof Error?ex.message:'Health check failed') } finally{ setBusy(null) } }
  return <div>
    <PageHead title="Services" sub={isDemoMode()?'Simulated service registry. Health checks are simulated — no real requests are sent in demo mode.':'Monitored services from your backend.'}
      action={<button className="btn-ghost" onClick={s.refresh}><RefreshCw className="h-4 w-4"/> Refresh</button>}/>
    <Card title="Add service" sub="Register an endpoint to monitor" className="mb-4">
      <form onSubmit={add} className="grid gap-3 md:grid-cols-[1fr_2fr_auto] md:items-end">
        <div><label className="label" htmlFor="svc-name">Name</label><input id="svc-name" className="input" value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. billing-api"/></div>
        <div><label className="label" htmlFor="svc-url">Health URL</label><input id="svc-url" className="input" value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://example.com/health"/></div>
        <button className="btn-primary" disabled={busy==='add'}><Plus className="h-4 w-4"/>{busy==='add'?'Adding…':'Add service'}</button>
      </form>
      {err&&<p className="mt-3 text-sm text-rose-300" role="alert">{err}</p>}
    </Card>
    {s.loading&&!s.data?<Loading/>:s.error&&!s.data?<ErrorBox msg={s.error} onRetry={s.refresh}/>:
    <Card title={`Monitored services (${s.data?.total??0})`} className="!p-0 overflow-hidden">
      <div className="overflow-x-auto"><table className="w-full min-w-[760px]">
        <thead className="border-b border-line bg-white/[.02]"><tr><th>Service</th><th>Status</th><th>Response</th><th>Availability</th><th>Last checked</th><th className="text-right">Action</th></tr></thead>
        <tbody>{(s.data?.items||[]).map(svc=><tr key={svc.id} className="border-b border-line/60 last:border-0 hover:bg-white/[.02]">
          <td><p className="font-medium">{svc.name}</p><p className="max-w-[260px] truncate text-xs text-slate-500">{svc.url}</p></td>
          <td><Badge value={svc.status}/></td>
          <td>{svc.response_time_ms?`${svc.response_time_ms} ms`:'—'}</td>
          <td className="min-w-[140px]"><p className="mb-1 text-xs">{svc.availability}%</p><Bar value={svc.availability}/></td>
          <td className="text-xs text-slate-400">{fmtTime(svc.last_checked)}</td>
          <td className="text-right"><button className="btn-ghost !py-1.5 text-xs" disabled={busy===svc.id} onClick={()=>check(svc.id,svc.name)}>{busy===svc.id?'Checking…':'Health check'}</button></td>
        </tr>)}</tbody></table></div>
      {!s.data?.items.length&&<Empty msg="No services yet — add one above."/>}
    </Card>}
  </div>
}
