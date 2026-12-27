import { useRef, useState } from 'react'
import { ChevronDown, ChevronRight, Search, Upload } from 'lucide-react'
import { api, isDemoMode } from '../services/api'
import { usePolling } from '../hooks/usePolling'
import { Badge, Card, Empty, ErrorBox, Loading, PageHead } from '../components/ui'
import { fmtTime } from '../utils'

export default function Logs({notify}:{notify:(m:string)=>void}){
  const [severity,setSeverity]=useState(''); const [service,setService]=useState(''); const [search,setSearch]=useState('')
  const [open,setOpen]=useState<string|null>(null); const [upload,setUpload]=useState<{summary:string;categories:Record<string,number>}|null>(null)
  const fileRef=useRef<HTMLInputElement>(null)
  const logs=usePolling(()=>api.logs({severity:severity||undefined,service:service||undefined,search:search||undefined}),0,[severity,service,search])
  const svc=usePolling(()=>api.services(),0)
  async function onFile(f:File){
    if(!/\.(log|txt)$/i.test(f.name)){ notify('Please choose a .log or .txt file'); return }
    try{ const r=await api.uploadLog(f); setUpload({summary:r.analysis.summary,categories:r.analysis.categories}); notify(`Parsed ${r.parsed} log lines${isDemoMode()?' (client-side)':''}`); logs.refresh() }
    catch(e){ notify(e instanceof Error?e.message:'Upload failed') }
  }
  return <div>
    <PageHead title="Logs" sub={isDemoMode()?'Simulated log stream. Uploads are parsed in your browser — nothing leaves this device in demo mode.':'Logs from your backend.'}
      action={<><input ref={fileRef} type="file" accept=".log,.txt" className="hidden" aria-label="Upload log file"
        onChange={e=>{ const f=e.target.files?.[0]; if(f) onFile(f); e.target.value='' }}/>
        <button className="btn-primary" onClick={()=>fileRef.current?.click()}><Upload className="h-4 w-4"/> Upload .log / .txt</button></>}/>
    {upload&&<Card title="Upload analysis" sub="Classification summary" className="mb-4 border-cyan-400/30">
      <p className="text-sm">{upload.summary}</p>
      <div className="mt-3 flex flex-wrap gap-2">{Object.entries(upload.categories).map(([k,v])=><span key={k} className="inline-flex items-center gap-2"><Badge value={k}/><b className="text-sm">{v}</b></span>)}</div>
      <button className="btn-ghost mt-4 text-xs" onClick={()=>setUpload(null)}>Dismiss</button></Card>}
    <Card className="mb-4"><div className="grid gap-3 md:grid-cols-3">
      <div><label className="label" htmlFor="log-sev">Severity</label>
        <select id="log-sev" className="input" value={severity} onChange={e=>setSeverity(e.target.value)}>
          <option value="">All levels</option>{['DEBUG','INFO','WARN','ERROR','CRITICAL'].map(l=><option key={l} value={l}>{l}</option>)}</select></div>
      <div><label className="label" htmlFor="log-svc">Service</label>
        <select id="log-svc" className="input" value={service} onChange={e=>setService(e.target.value)}>
          <option value="">All services</option>{(svc.data?.items||[]).map(s=><option key={s.id} value={s.name}>{s.name}</option>)}<option value="uploaded">uploaded</option></select></div>
      <div><label className="label" htmlFor="log-search">Search</label>
        <div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500"/>
        <input id="log-search" className="input pl-9" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search messages…"/></div></div>
    </div>
    {(severity||service||search)&&<button className="btn-ghost mt-3 text-xs" onClick={()=>{setSeverity('');setService('');setSearch('')}}>Clear filters</button>}
    </Card>
    {logs.loading&&!logs.data?<Loading/>:logs.error&&!logs.data?<ErrorBox msg={logs.error} onRetry={logs.refresh}/>:
    <Card title={`Log entries (${logs.data?.total??0})`} className="!p-0 overflow-hidden">
      <div className="divide-y divide-line/60">
      {(logs.data?.items||[]).map(l=><div key={l.id} className="px-5 py-3 hover:bg-white/[.02]">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Badge value={l.level}/><span className="font-mono text-xs text-slate-500">{fmtTime(l.timestamp)}</span>
          <span className="text-xs font-semibold text-cyan-200">{l.service}</span>
          <span className="min-w-0 flex-1 truncate">{l.message}</span>
          {l.stack_trace&&<button className="btn-ghost !px-2 !py-1 text-xs" onClick={()=>setOpen(open===l.id?null:l.id)} aria-expanded={open===l.id}>
            {open===l.id?<ChevronDown className="h-3.5 w-3.5"/>:<ChevronRight className="h-3.5 w-3.5"/>} Stack trace</button>}
        </div>
        {open===l.id&&l.stack_trace&&<pre className="mt-3 overflow-x-auto rounded-xl bg-slate-950/80 p-4 font-mono text-xs leading-relaxed text-rose-200/90">{l.stack_trace}</pre>}
      </div>)}
      </div>
      {!logs.data?.items.length&&<Empty msg="No logs match these filters."/>}
    </Card>}
  </div>
}
