import { useState } from 'react'
import { PlugZap, RotateCcw, Save, Trash2 } from 'lucide-react'
import { api, apiBase, getSettings, isDemoMode, saveSettings } from '../services/api'
import { usePolling } from '../hooks/usePolling'
import { Badge, Card, PageHead } from '../components/ui'
import { isValidUrl } from '../utils'

export default function Settings({notify,onModeChange}:{notify:(m:string)=>void;onModeChange:()=>void}){
  const [url,setUrl]=useState(getSettings().apiUrl||'')
  const [test,setTest]=useState<string|null>(null); const [busy,setBusy]=useState<string|null>(null)
  const health=usePolling(()=>api.health(),0)
  async function doTest(){ if(url.trim()&&!isValidUrl(url.trim())){ setTest('✗ Enter a valid http(s) URL, e.g. http://localhost:8000'); return }
    setBusy('test'); setTest(null)
    try{ const r=await api.testConnection(url); setTest(`✓ Connected — status=${r.status}, mode=${r.mode}, version=${r.version}, ollama_available=${String(r.ollama_available)}`) }
    catch(e){ setTest(`✗ Connection failed: ${e instanceof Error?e.message:String(e)}. Check the backend is running and CORS allows this origin.`) }
    finally{ setBusy(null) } }
  function save(){ if(url.trim()&&!isValidUrl(url.trim())){ setTest('✗ Enter a valid http(s) URL, or leave blank for demo mode.'); return }
    saveSettings({apiUrl:url.trim()}); onModeChange(); health.refresh()
    notify(url.trim()?`API URL saved — now using live backend at ${url.trim()}`:'API URL cleared — back to DEMO MODE (simulated data)') }
  async function reset(){ setBusy('reset'); try{ await api.resetDemo(); notify('Demo data reset to the original simulated seed'); health.refresh() }catch(e){ notify(e instanceof Error?e.message:'Reset failed') } finally{ setBusy(null) } }
  return <div>
    <PageHead title="Settings" sub="Backend connection, demo data and about this console."/>
    <div className="grid gap-4 xl:grid-cols-2">
      <Card title="Backend API connection" sub="Leave blank for standalone demo mode (GitHub Pages friendly)">
        <p className="mb-4 flex flex-wrap items-center gap-2 text-sm">Current mode:
          {isDemoMode()?<Badge value="DEMO MODE — simulated data"/>:<Badge value="LIVE API"/>}
          <span className="text-xs text-slate-400">{apiBase()?apiBase():'no API URL configured'}{(import.meta.env.VITE_API_URL&&!getSettings().apiUrl)?' (from VITE_API_URL)':''}</span></p>
        <label className="label" htmlFor="api-url">API URL</label>
        <input id="api-url" className="input" value={url} onChange={e=>setUrl(e.target.value)} placeholder="http://localhost:8000  (blank = demo mode)"/>
        <p className="mt-2 text-xs text-slate-500">Stored only in this browser’s localStorage. No API keys are used or stored. The backend must allow CORS from this origin.</p>
        {test&&<p className="mt-3 rounded-xl bg-white/[.03] p-3 text-sm" role="status">{test}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={doTest} disabled={busy!==null}><PlugZap className="h-4 w-4"/>{busy==='test'?'Testing…':'Test connection'}</button>
          <button className="btn-primary" onClick={save}><Save className="h-4 w-4"/> Save & apply</button>
          <button className="btn-danger" onClick={()=>{setUrl('');saveSettings({apiUrl:''});onModeChange();notify('API URL cleared — DEMO MODE')}}><Trash2 className="h-4 w-4"/> Clear (demo mode)</button>
        </div>
        {health.data&&<p className="mt-4 text-xs text-slate-500">Health: status={health.data.status} · mode={health.data.mode} · version={health.data.version} · ollama_available={String(health.data.ollama_available)}</p>}
      </Card>
      <Card title="Demo data" sub="Simulated state lives in localStorage">
        <p className="text-sm leading-relaxed text-slate-300">In demo mode, incidents, alerts, services, logs and settings persist in your browser so your actions survive reloads. Nothing is sent anywhere. Resetting restores the original simulated seed and clears triggered scenarios.</p>
        <button className="btn-danger mt-4" onClick={reset} disabled={busy!==null}><RotateCcw className="h-4 w-4"/>{busy==='reset'?'Resetting…':'Reset demo data'}</button>
        <p className="mt-3 text-xs text-slate-500">Tip: trigger faults from Overview, then watch Incidents, Alerts, Logs and Metrics react.</p>
      </Card>
      <Card title="AI: Ollama & rule-based fallback" sub="How analysis modes work">
        <div className="space-y-3 text-sm leading-relaxed text-slate-300">
          <p><b className="text-slate-100">Ollama (backend-side, optional).</b> If you run the CloudOps AI backend with a local <span className="font-mono text-cyan-200">ollama</span> instance, <span className="font-mono text-cyan-200">GET /api/health</span> reports <span className="font-mono text-cyan-200">ollama_available: true</span> and AI Analyst reports are labelled “Ollama”. The model runs on your machine — no paid API, no keys, data stays local.</p>
          <p><b className="text-slate-100">Rule-based fallback.</b> Without Ollama (and always in demo mode), a deterministic rules engine matches error patterns (OOM, pool saturation, upstream 5xx, cache, disk, CPU, latency) and produces the same structured report, clearly labelled “Rule-Based”. It is explainable but shallower than an LLM.</p>
          <p>Every report shows its mode. Simulated/demo analysis is never presented as a real LLM result.</p>
        </div>
      </Card>
      <Card title="About & limitations" sub="CloudOps AI v1.0.0">
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-300">
          <li>Static frontend: deploys to GitHub Pages (relative base <span className="font-mono text-cyan-200">./</span>, hash routing — no server rewrites needed).</li>
          <li>Demo mode is fully simulated in-browser and labelled everywhere; it does not monitor real infrastructure.</li>
          <li>Kubernetes view is a sample cluster unless a backend with real cluster access is connected.</li>
          <li>Service health checks in demo mode are simulated — no real requests are sent from your browser.</li>
          <li>PDF export uses the browser print dialog (“Save as PDF”); CSV is generated client-side in demo mode.</li>
          <li>No accounts, no tracking, no API keys, zero cost. Connect your own backend for real data.</li>
        </ul>
      </Card>
    </div>
  </div>
}
