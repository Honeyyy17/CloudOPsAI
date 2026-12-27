import { Activity, BarChart3, Bell, Boxes, BrainCircuit, FileText, Gauge, LayoutDashboard, Menu, Server, Settings, Siren, X, Zap } from 'lucide-react'
import type { PageId } from '../types'

export const NAV:{id:PageId;label:string;icon:React.ReactNode}[]=[
  {id:'overview',label:'Overview',icon:<LayoutDashboard className="h-5 w-5"/>},
  {id:'infrastructure',label:'Infrastructure',icon:<Server className="h-5 w-5"/>},
  {id:'services',label:'Services',icon:<Activity className="h-5 w-5"/>},
  {id:'metrics',label:'Metrics',icon:<Gauge className="h-5 w-5"/>},
  {id:'logs',label:'Logs',icon:<FileText className="h-5 w-5"/>},
  {id:'incidents',label:'Incidents',icon:<Siren className="h-5 w-5"/>},
  {id:'ai',label:'AI Analyst',icon:<BrainCircuit className="h-5 w-5"/>},
  {id:'alerts',label:'Alerts',icon:<Bell className="h-5 w-5"/>},
  {id:'kubernetes',label:'Kubernetes',icon:<Boxes className="h-5 w-5"/>},
  {id:'analytics',label:'Analytics',icon:<BarChart3 className="h-5 w-5"/>},
  {id:'settings',label:'Settings',icon:<Settings className="h-5 w-5"/>},
]

export function Sidebar({page,go,demo,open,setOpen}:{page:PageId;go:(p:PageId)=>void;demo:boolean;open:boolean;setOpen:(b:boolean)=>void}){
  return <>
    <button className="btn-ghost fixed left-4 top-4 z-50 lg:hidden" onClick={()=>setOpen(!open)} aria-label="Toggle navigation">{open?<X className="h-5 w-5"/>:<Menu className="h-5 w-5"/>}</button>
    {open&&<div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={()=>setOpen(false)}/>}
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-[#0a101f]/95 backdrop-blur transition-transform lg:translate-x-0 ${open?'translate-x-0':'-translate-x-full'}`}>
      <div className="flex items-center gap-3 px-5 pb-4 pt-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-violet-500 shadow-glow"><Zap className="h-5 w-5 text-white"/></div>
        <div><p className="font-bold leading-tight">CloudOps <span className="text-cyan-300">AI</span></p><p className="text-[11px] text-slate-400">Operations Console</p></div>
      </div>
      <div className="px-5 pb-3">
        {demo
          ? <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-[11px] font-bold tracking-wide text-amber-300"><span className="live-dot h-2 w-2 rounded-full bg-amber-300"/> DEMO MODE · SIMULATED DATA</span>
          : <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3 py-1 text-[11px] font-bold tracking-wide text-emerald-300"><span className="live-dot h-2 w-2 rounded-full bg-emerald-300"/> LIVE API CONNECTED</span>}
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label="Primary">
        {NAV.map(n=>(
          <button key={n.id} onClick={()=>{go(n.id);setOpen(false)}}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${page===n.id?'bg-cyan-400/15 text-cyan-200 shadow-[inset_0_0_0_1px_rgba(34,211,238,.25)]':'text-slate-300 hover:bg-white/[.05] hover:text-white'}`}
            aria-current={page===n.id?'page':undefined}>
            {n.icon}{n.label}
            {page===n.id&&<span className="ml-auto h-1.5 w-1.5 rounded-full bg-cyan-300"/>}
          </button>))}
      </nav>
      <div className="border-t border-line p-5 text-[11px] leading-relaxed text-slate-500">
        {demo?'All data on screen is simulated in your browser. Connect a backend in Settings for real data.':'Connected to your configured backend API.'}
        <p className="mt-2">CloudOps AI v1.0.0</p>
      </div>
    </aside>
  </>
}
