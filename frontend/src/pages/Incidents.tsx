import { useState } from 'react'
import { Plus } from 'lucide-react'
import { api, isDemoMode } from '../services/api'
import { usePolling } from '../hooks/usePolling'
import { Badge, Card, Empty, ErrorBox, Loading, Modal, PageHead } from '../components/ui'
import { fmtTime, timeAgo } from '../utils'
import type { Incident } from '../types'

const STATUSES=['open','investigating','mitigated','resolved']
export default function Incidents({notify}:{notify:(m:string)=>void}){
  const [status,setStatus]=useState(''); const [severity,setSeverity]=useState('')
  const [selected,setSelected]=useState<Incident|null>(null); const [note,setNote]=useState(''); const [newStatus,setNewStatus]=useState('investigating')
  const [showCreate,setShowCreate]=useState(false); const [form,setForm]=useState({title:'',description:'',severity:'medium',service:''}); const [err,setErr]=useState<string|null>(null)
  const inc=usePolling(()=>api.incidents({status:status||undefined,severity:severity||undefined}),0,[status,severity])
  async function update(){ if(!selected) return
    try{ const r=await api.updateIncident(selected.id,newStatus,note||undefined); setSelected(r); setNote(''); notify(`Incident marked ${newStatus}`); inc.refresh() }
    catch(e){ notify(e instanceof Error?e.message:'Update failed') } }
  async function create(e:React.FormEvent){ e.preventDefault()
    if(!form.title.trim()||!form.service.trim()){ setErr('Title and service are required.'); return }
    try{ await api.createIncident(form); setShowCreate(false); setForm({title:'',description:'',severity:'medium',service:''}); setErr(null); notify('Incident created'); inc.refresh() }
    catch(ex){ setErr(ex instanceof Error?ex.message:'Create failed') } }
  return <div>
    <PageHead title="Incidents" sub={isDemoMode()?'Simulated incidents — changes persist in your browser (localStorage).':'Incidents from your backend.'}
      action={<button className="btn-primary" onClick={()=>setShowCreate(true)}><Plus className="h-4 w-4"/> Create incident</button>}/>
    <Card className="mb-4"><div className="grid gap-3 md:grid-cols-2">
      <div><label className="label" htmlFor="inc-status">Status</label>
        <select id="inc-status" className="input" value={status} onChange={e=>setStatus(e.target.value)}>
          <option value="">All statuses</option>{STATUSES.map(s=><option key={s} value={s}>{s}</option>)}</select></div>
      <div><label className="label" htmlFor="inc-sev">Severity</label>
        <select id="inc-sev" className="input" value={severity} onChange={e=>setSeverity(e.target.value)}>
          <option value="">All severities</option>{['critical','high','medium','low'].map(s=><option key={s} value={s}>{s}</option>)}</select></div>
    </div>{(status||severity)&&<button className="btn-ghost mt-3 text-xs" onClick={()=>{setStatus('');setSeverity('')}}>Clear filters</button>}</Card>
    {inc.loading&&!inc.data?<Loading/>:inc.error&&!inc.data?<ErrorBox msg={inc.error} onRetry={inc.refresh}/>:
    <div className="grid gap-4 lg:grid-cols-2">
      {(inc.data?.items||[]).map(i=><button key={i.id} onClick={()=>{setSelected(i);setNewStatus(String(i.status))}} className="card p-5 text-left transition hover:border-cyan-400/40">
        <div className="flex flex-wrap gap-2"><Badge value={String(i.severity)}/><Badge value={String(i.status)}/><span className="ml-auto text-xs text-slate-500">{timeAgo(i.detected_at)}</span></div>
        <h3 className="mt-3 font-semibold">{i.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-slate-400">{i.description}</p>
        <p className="mt-3 text-xs text-slate-500">{i.service} · detected {fmtTime(i.detected_at)}{i.resolved_at?` · resolved ${fmtTime(i.resolved_at)}`:''}</p>
      </button>)}
      {!inc.data?.items.length&&<Card><Empty msg="No incidents match these filters."/></Card>}
    </div>}
    {selected&&<Modal title={selected.title} onClose={()=>setSelected(null)}>
      <div className="flex flex-wrap gap-2"><Badge value={String(selected.severity)}/><Badge value={String(selected.status)}/><span className="text-xs text-slate-400">{selected.service} · {fmtTime(selected.detected_at)}</span></div>
      <p className="mt-4 text-sm text-slate-300">{selected.description}</p>
      {selected.root_cause&&<div className="mt-4 rounded-xl bg-white/[.03] p-4 text-sm"><p className="label">Probable root cause</p>{selected.root_cause}</div>}
      {selected.recommended_solution&&<div className="mt-3 rounded-xl bg-white/[.03] p-4 text-sm"><p className="label">Recommended solution</p>{selected.recommended_solution}</div>}
      <h4 className="mb-3 mt-6 text-sm font-semibold">Timeline</h4>
      <ol className="space-y-3 border-l border-line pl-5">
        {(selected.timeline||[]).map((t,i)=><li key={i} className="relative text-sm"><span className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full bg-cyan-300"/>
          <b>{t.event}</b> <span className="text-xs text-slate-500">{fmtTime(t.timestamp)}</span>{t.note&&<p className="text-slate-400">{t.note}</p>}</li>)}
      </ol>
      <div className="mt-6 grid gap-3 border-t border-line pt-5 md:grid-cols-[1fr_2fr_auto] md:items-end">
        <div><label className="label" htmlFor="inc-new-status">New status</label>
          <select id="inc-new-status" className="input" value={newStatus} onChange={e=>setNewStatus(e.target.value)}>{STATUSES.map(s=><option key={s} value={s}>{s}</option>)}</select></div>
        <div><label className="label" htmlFor="inc-note">Resolution / update note</label>
          <input id="inc-note" className="input" value={note} onChange={e=>setNote(e.target.value)} placeholder="What changed?"/></div>
        <button className="btn-primary" onClick={update}>Update status</button>
      </div>
    </Modal>}
    {showCreate&&<Modal title="Create incident" onClose={()=>setShowCreate(false)}>
      <form onSubmit={create} className="space-y-4">
        <div><label className="label" htmlFor="new-title">Title *</label><input id="new-title" className="input" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. Elevated errors on billing-api"/></div>
        <div><label className="label" htmlFor="new-service">Service *</label><input id="new-service" className="input" value={form.service} onChange={e=>setForm({...form,service:e.target.value})} placeholder="e.g. billing-api"/></div>
        <div><label className="label" htmlFor="new-sev">Severity</label>
          <select id="new-sev" className="input" value={form.severity} onChange={e=>setForm({...form,severity:e.target.value})}>{['critical','high','medium','low'].map(s=><option key={s} value={s}>{s}</option>)}</select></div>
        <div><label className="label" htmlFor="new-desc">Description</label><textarea id="new-desc" className="input" rows={4} value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Impact, symptoms, when it started…"/></div>
        {err&&<p className="text-sm text-rose-300" role="alert">{err}</p>}
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={()=>setShowCreate(false)}>Cancel</button><button className="btn-primary">Create incident</button></div>
      </form></Modal>}
  </div>
}
