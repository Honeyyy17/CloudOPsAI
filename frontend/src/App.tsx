import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { Sidebar, NAV } from './layouts/Sidebar'
import { Loading, Toast } from './components/ui'
import { useToast } from './hooks/usePolling'
import { isDemoMode } from './services/api'
import type { PageId } from './types'
import Overview from './pages/Overview'
const Infrastructure=lazy(()=>import('./pages/Infrastructure'))
const Services=lazy(()=>import('./pages/Services'))
const Metrics=lazy(()=>import('./pages/Metrics'))
const Logs=lazy(()=>import('./pages/Logs'))
const Incidents=lazy(()=>import('./pages/Incidents'))
const AIAnalyst=lazy(()=>import('./pages/AIAnalyst'))
const Alerts=lazy(()=>import('./pages/Alerts'))
const Kubernetes=lazy(()=>import('./pages/Kubernetes'))
const Analytics=lazy(()=>import('./pages/Analytics'))
const Settings=lazy(()=>import('./pages/Settings'))

const IDS=NAV.map(n=>n.id)
function fromHash():PageId{ const h=window.location.hash.replace(/^#\/?/,'') as PageId; return IDS.includes(h)?h:'overview' }

export default function App(){
  const [page,setPage]=useState<PageId>(()=>fromHash())
  const [open,setOpen]=useState(false)
  const [,setModeTick]=useState(0)
  const {toast,show}=useToast()
  const go=useCallback((p:PageId)=>{ setPage(p); if(window.location.hash!==`#/${p}`) window.location.hash=`/${p}`; window.scrollTo({top:0}) },[])
  useEffect(()=>{ const on=()=>setPage(fromHash()); window.addEventListener('hashchange',on); return ()=>window.removeEventListener('hashchange',on) },[])
  const demo=isDemoMode()
  return <div className="min-h-screen bg-[radial-gradient(1100px_500px_at_80%_-10%,rgba(34,211,238,.14),transparent),radial-gradient(900px_500px_at_0%_110%,rgba(167,139,250,.12),transparent)]">
    <Sidebar page={page} go={go} demo={demo} open={open} setOpen={setOpen}/>
    <main className="mx-auto max-w-[1500px] px-4 pb-16 pt-20 sm:px-6 lg:ml-64 lg:px-8 lg:pt-8">
      {demo&&<div className="no-print mb-5 rounded-xl border border-amber-400/30 bg-amber-400/[.07] px-4 py-2.5 text-xs text-amber-200">
        <b>DEMO MODE</b> — all data is simulated in your browser (persisted in localStorage). Connect a real backend in <button className="font-semibold underline" onClick={()=>go('settings')}>Settings</button> for live data.
      </div>}
      <Suspense fallback={<Loading/>}><div key={page}>
        {page==='overview'&&<Overview go={go} notify={show}/>}
        {page==='infrastructure'&&<Infrastructure go={go}/>}
        {page==='services'&&<Services notify={show}/>}
        {page==='metrics'&&<Metrics/>}
        {page==='logs'&&<Logs notify={show}/>}
        {page==='incidents'&&<Incidents notify={show}/>}
        {page==='ai'&&<AIAnalyst notify={show}/>}
        {page==='alerts'&&<Alerts notify={show}/>}
        {page==='kubernetes'&&<Kubernetes/>}
        {page==='analytics'&&<Analytics notify={show}/>}
        {page==='settings'&&<Settings notify={show} onModeChange={()=>setModeTick(t=>t+1)}/>}
      </div></Suspense>
      <footer className="mt-10 border-t border-line pt-4 text-xs text-slate-600">CloudOps AI — original open-source operations console. {demo?'Demo data is simulated.':'Connected to your backend.'}</footer>
    </main>
    <Toast msg={toast}/>
  </div>
}
