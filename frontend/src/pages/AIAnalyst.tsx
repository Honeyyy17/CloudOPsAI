import { useState } from 'react'
import { BrainCircuit, Copy, Sparkles } from 'lucide-react'
import { api, isDemoMode } from '../services/api'
import { usePolling } from '../hooks/usePolling'
import { Badge, Card, Loading, PageHead } from '../components/ui'
import type { AIReport } from '../types'

const SAMPLE='ERROR payments-worker OOMKilled: container exceeded memory limit 512Mi\nWARN checkout-api Connection pool wait queue depth=37 timeout approaching\nERROR auth-service Redis timeout after 2000ms on token lookup'
export default function AIAnalyst({notify}:{notify:(m:string)=>void}){
  const inc=usePolling(()=>api.incidents(),0)
  const health=usePolling(()=>api.health(),0)
  const [incidentId,setIncidentId]=useState(''); const [logs,setLogs]=useState(''); const [context,setContext]=useState('')
  const [report,setReport]=useState<AIReport|null>(null); const [busy,setBusy]=useState(false); const [err,setErr]=useState<string|null>(null)
  async function run(){ if(!incidentId&&!logs.trim()&&!context.trim()){ setErr('Pick an incident or paste logs/context first.'); return }
    setErr(null); setBusy(true)
    try{ setReport(await api.analyze({incident_id:incidentId||undefined,logs:logs||undefined,context:context||undefined})) }
    catch(e){ setErr(e instanceof Error?e.message:'Analysis failed') } finally{ setBusy(false) } }
  function copyReport(){ if(!report) return; navigator.clipboard?.writeText(JSON.stringify(report,null,2)).then(()=>notify('Report copied to clipboard')).catch(()=>notify('Clipboard unavailable in this browser')) }
  const ollama=health.data?.ollama_available
  return <div>
    <PageHead title="AI Analyst" sub="Structured root-cause analysis from an incident and/or log excerpt."/>
    <Card className="mb-4 border-violet-400/30">
      <p className="flex flex-wrap items-center gap-2 text-sm"><BrainCircuit className="h-5 w-5 text-violet-300"/>
        <b>Analysis mode:</b> {isDemoMode()
          ? <><Badge value="Rule-Based"/><span className="text-slate-400">Demo mode runs a deterministic rule-based engine in your browser (simulated). No LLM is called.</span></>
          : ollama
            ? <><Badge value="Ollama (backend)"/><span className="text-slate-400">Your backend reports a local Ollama model is available.</span></>
            : <><Badge value="Rule-Based"/><span className="text-slate-400">Backend has no Ollama available, so it falls back to rule-based analysis.</span></>}
      </p></Card>
    <div className="grid gap-4 xl:grid-cols-2">
      <Card title="Input" sub="Choose an incident, paste logs, or both">
        <label className="label" htmlFor="ai-incident">Incident (optional)</label>
        <select id="ai-incident" className="input" value={incidentId} onChange={e=>setIncidentId(e.target.value)}>
          <option value="">— None —</option>{(inc.data?.items||[]).map(i=><option key={i.id} value={i.id}>{i.title} ({i.severity})</option>)}</select>
        <label className="label mt-4" htmlFor="ai-logs">Log excerpt (optional)</label>
        <textarea id="ai-logs" className="input font-mono text-xs" rows={7} value={logs} onChange={e=>setLogs(e.target.value)} placeholder="Paste ERROR / WARN lines here…"/>
        <label className="label mt-4" htmlFor="ai-context">Extra context (optional)</label>
        <input id="ai-context" className="input" value={context} onChange={e=>setContext(e.target.value)} placeholder="e.g. Started after deploy v2.4.1, service=checkout-api"/>
        {err&&<p className="mt-3 text-sm text-rose-300" role="alert">{err}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-primary" onClick={run} disabled={busy}><Sparkles className="h-4 w-4"/>{busy?'Analyzing…':'Run analysis'}</button>
          <button className="btn-ghost" onClick={()=>setLogs(SAMPLE)}>Load sample logs</button>
          <button className="btn-ghost" onClick={()=>{setLogs('');setContext('');setIncidentId('');setReport(null);setErr(null)}}>Clear</button>
        </div>
      </Card>
      <Card title="Analysis report" sub={report?`Mode: ${report.mode}`:'Run an analysis to see the structured report'}
        action={report?<button className="btn-ghost !py-1.5 text-xs" onClick={copyReport}><Copy className="h-3.5 w-3.5"/> Copy JSON</button>:undefined}>
        {busy?<Loading/>:!report?<p className="p-6 text-sm text-slate-400">No report yet. The report includes what happened, evidence, probable root cause, impact, recommended actions and prevention — always labelled with the mode that produced it.</p>:
        <div className="space-y-4 text-sm">
          <div><p className="label">Summary</p><p className="text-base font-medium">{report.summary}</p></div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl bg-white/[.03] p-3"><p className="label">Affected service</p>{report.affected_service}</div>
            <div className="rounded-xl bg-white/[.03] p-3"><p className="label">Impact</p>{report.impact}</div>
          </div>
          <div><p className="label">What happened</p><p className="text-slate-300">{report.what_happened}</p></div>
          <div><p className="label">Evidence</p><ul className="list-disc space-y-1 pl-5 text-slate-300">{report.evidence.map((e,i)=><li key={i} className="break-words">{e}</li>)}</ul></div>
          <div><p className="label">Probable root cause</p><p className="text-slate-300">{report.probable_root_cause}</p></div>
          <div><p className="label">Recommended actions</p><ol className="list-decimal space-y-1 pl-5 text-slate-300">{report.recommended_actions.map((e,i)=><li key={i}>{e}</li>)}</ol></div>
          <div><p className="label">Prevention</p><ul className="list-disc space-y-1 pl-5 text-slate-300">{report.prevention.map((e,i)=><li key={i}>{e}</li>)}</ul></div>
        </div>}
      </Card>
    </div>
  </div>
}
