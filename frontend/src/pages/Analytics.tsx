import { Download, Printer } from 'lucide-react'
import { api, isDemoMode } from '../services/api'
import { usePolling } from '../hooks/usePolling'
import { Card, ErrorBox, Kpi, Loading, PageHead } from '../components/ui'
import { CountBars, Donut } from '../charts/Charts'
import { downloadText, toCsv } from '../utils'

export default function Analytics({notify}:{notify:(m:string)=>void}){
  const a=usePolling(()=>api.analytics(),0); const inc=usePolling(()=>api.incidents(),0)
  async function exportCsv(){
    const url=api.exportCsvUrl()
    if(url){ window.open(url,'_blank'); notify('CSV export requested from backend'); return }
    // Demo: generate client-side from simulated incidents + summary.
    const rows=(inc.data?.items||[]).map(i=>({id:i.id,title:i.title,severity:i.severity,service:i.service,status:i.status,detected_at:i.detected_at,resolved_at:i.resolved_at||'',note:'SIMULATED demo data'}))
    if(!rows.length){ notify('No incidents to export yet'); return }
    downloadText('cloudops-ai-incidents-demo.csv', toCsv(rows)); notify('CSV downloaded (generated client-side from simulated data)')
  }
  function exportPdf(){ notify('Opening print view — choose “Save as PDF” in the print dialog'); setTimeout(()=>window.print(),350) }
  if(a.loading&&!a.data) return <Loading/>; if(a.error&&!a.data) return <ErrorBox msg={a.error} onRetry={a.refresh}/>
  const d=a.data!
  return <div>
    <PageHead title="Analytics" sub={isDemoMode()?'Computed from simulated demo data.':'Aggregates from your backend.'}
      action={<div className="no-print flex gap-2">
        <button className="btn-primary" onClick={exportCsv}><Download className="h-4 w-4"/> Export CSV</button>
        <button className="btn-ghost" onClick={exportPdf}><Printer className="h-4 w-4"/> Export PDF (print)</button></div>}/>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <Kpi label="Total incidents" value={d.total_incidents} sub={`${d.open_incidents} open · ${d.resolved_incidents} resolved`}/>
      <Kpi label="Critical incidents" value={d.critical_incidents} accent="text-rose-300"/>
      <Kpi label="Avg response time" value={`${d.avg_response_time_ms} ms`} accent="text-amber-300" sub={`Avg resolution ${d.avg_resolution_time_minutes} min`}/>
      <Kpi label="Service availability" value={`${d.service_availability}%`} accent="text-emerald-300" sub={`${d.anomaly_count} anomalies detected`}/>
    </div>
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <Card title="Incidents by severity"><Donut data={d.incidents_by_severity}/></Card>
      <Card title="Incidents by status"><CountBars data={d.incidents_by_status}/></Card>
    </div>
    <Card title="Report contents" sub="What the exports include" className="mt-4">
      <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-300">
        <li>CSV: one row per incident (id, title, severity, service, status, detected/resolved times){isDemoMode()?' — generated in your browser and labelled SIMULATED.':' — served by GET /api/reports/export?format=csv.'}</li>
        <li>PDF: print-friendly rendering of this page via your browser’s “Save as PDF”{isDemoMode()?' (demo mode; no server PDF is generated).':'.'}</li>
        <li>Summary above: totals, critical count, average response/resolution, availability, anomaly count.</li>
      </ul>
      <div className="no-print mt-4 flex gap-2">
        <button className="btn-ghost text-xs" onClick={()=>{a.refresh();inc.refresh()}}>Refresh data</button>
      </div>
    </Card>
  </div>
}
