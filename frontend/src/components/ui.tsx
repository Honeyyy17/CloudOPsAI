import React from 'react'
import { AlertTriangle, Loader2, X } from 'lucide-react'
import { clamp } from '../utils'

export function Badge({value}:{value:string}){
  const v=value.toLowerCase()
  const cls = v==='critical'||v==='down'||v==='crashloopbackoff'||v==='imagepullbackoff' ? 'bg-rose-400/15 text-rose-300 border-rose-400/30'
    : v==='high'||v==='degraded'||v==='pending'||v==='firing' ? 'bg-amber-400/15 text-amber-300 border-amber-400/30'
    : v==='medium'||v==='investigating'||v==='acknowledged'||v==='warn'||v==='warning' ? 'bg-yellow-400/10 text-yellow-200 border-yellow-400/25'
    : v==='resolved'||v==='healthy'||v==='running'||v==='ready'||v==='ok' ? 'bg-emerald-400/15 text-emerald-300 border-emerald-400/30'
    : v==='error' ? 'bg-rose-400/15 text-rose-300 border-rose-400/30'
    : 'bg-cyan-400/10 text-cyan-200 border-cyan-400/25'
  return <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize ${cls}`}>{value}</span>
}
export function Card({title,sub,action,children,className=''}:{title?:string;sub?:string;action?:React.ReactNode;children:React.ReactNode;className?:string}){
  return <section className={`card p-5 ${className}`}>
    {(title||action)&&<div className="mb-4 flex items-start justify-between gap-3"><div>{title&&<h3 className="text-sm font-semibold text-slate-100">{title}</h3>}{sub&&<p className="mt-0.5 text-xs text-slate-400">{sub}</p>}</div>{action}</div>}
    {children}</section>
}
export function Kpi({label,value,sub,icon,accent='text-cyan-300'}:{label:string;value:React.ReactNode;sub?:string;icon?:React.ReactNode;accent?:string}){
  return <div className="card p-5"><div className="flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p><span className={accent}>{icon}</span></div>
    <p className="mt-2 text-3xl font-bold tracking-tight">{value}</p>{sub&&<p className="mt-1 text-xs text-slate-400">{sub}</p>}</div>
}
export function Gauge({label,value,unit='%'}:{label:string;value:number;unit?:string}){
  const v=clamp(value); const color=v>=85?'#fb7185':v>=70?'#fbbf24':'#22d3ee'
  const r=52, c=2*Math.PI*r
  return <div className="flex flex-col items-center">
    <div className="relative h-32 w-32">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90"><circle cx="60" cy="60" r={r} fill="none" stroke="rgba(148,163,184,.15)" strokeWidth="10"/>
      <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c*(1-v/100)} style={{transition:'stroke-dashoffset .6s'}}/></svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-2xl font-bold">{Math.round(value)}{unit}</span><span className="text-[11px] uppercase tracking-wider text-slate-400">{label}</span></div>
    </div></div>
}
export function Bar({value}:{value:number}){
  const v=clamp(value); const cls=v>=85?'bg-rose-400':v>=70?'bg-amber-400':'bg-cyan-400'
  return <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800"><div className={`h-full rounded-full ${cls} transition-all`} style={{width:`${v}%`}}/></div>
}
export function Loading(){ return <div className="flex items-center gap-2 p-8 text-slate-400"><Loader2 className="h-5 w-5 animate-spin"/> Loading…</div> }
export function ErrorBox({msg,onRetry}:{msg:string;onRetry?:()=>void}){
  return <div className="card flex items-start gap-3 border-rose-400/30 p-5 text-rose-200"><AlertTriangle className="mt-0.5 h-5 w-5 shrink-0"/><div><p className="font-semibold">Couldn’t load data</p><p className="text-sm text-rose-200/80">{msg}</p>{onRetry&&<button className="btn-ghost mt-3" onClick={onRetry}>Retry</button>}</div></div>
}
export function Empty({msg}:{msg:string}){ return <p className="p-6 text-center text-sm text-slate-400">{msg}</p> }
export function Modal({title,onClose,children}:{title:string;onClose:()=>void;children:React.ReactNode}){
  return <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
    <div className="card my-8 w-full max-w-2xl p-6" onClick={e=>e.stopPropagation()} role="dialog" aria-label={title}>
      <div className="mb-4 flex items-center justify-between"><h3 className="text-lg font-semibold">{title}</h3>
      <button className="btn-ghost !px-2" onClick={onClose} aria-label="Close"><X className="h-4 w-4"/></button></div>{children}</div></div>
}
export function Toast({msg}:{msg:string|null}){ if(!msg) return null; return <div className="fixed bottom-5 right-5 z-[60] rounded-xl border border-cyan-400/30 bg-slate-900 px-4 py-3 text-sm shadow-glow">{msg}</div> }
export function PageHead({title,sub,action}:{title:string;sub:string;action?:React.ReactNode}){
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-2xl font-bold tracking-tight">{title}</h2><p className="mt-1 text-sm text-slate-400">{sub}</p></div>{action}</div>
}
