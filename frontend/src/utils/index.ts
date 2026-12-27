export const uid = (p='id') => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`
export const clamp = (v:number,min=0,max=100)=>Math.min(max,Math.max(min,v))
export const fmtTime = (iso?:string|null) => iso ? new Date(iso).toLocaleString(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}) : '—'
export const fmtClock = (iso?:string|null) => iso ? new Date(iso).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit',second:'2-digit'}) : '—'
export const timeAgo = (iso:string) => { const s=Math.max(0,(Date.now()-new Date(iso).getTime())/1000); if(s<60) return `${Math.floor(s)}s ago`; if(s<3600) return `${Math.floor(s/60)}m ago`; if(s<86400) return `${Math.floor(s/3600)}h ago`; return `${Math.floor(s/86400)}d ago` }
export const fmtUptime = (sec:number) => { const d=Math.floor(sec/86400),h=Math.floor(sec%86400/3600),m=Math.floor(sec%3600/60); return d?`${d}d ${h}h`:h?`${h}h ${m}m`:`${m}m` }
export const isValidUrl = (s:string) => { try{ const u=new URL(s); return u.protocol==='http:'||u.protocol==='https:' }catch{ return false } }
export function toCsv(rows: Record<string,unknown>[]): string {
  if(!rows.length) return ''
  const headers=Object.keys(rows[0])
  const esc=(v:unknown)=>`"${String(v??'').replace(/"/g,'""')}"`
  return [headers.join(','),...rows.map(r=>headers.map(h=>esc(r[h])).join(','))].join('\n')
}
export function downloadText(filename:string, text:string, type='text/csv'){
  const url=URL.createObjectURL(new Blob([text],{type})); const a=document.createElement('a')
  a.href=url; a.download=filename; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000)
}
export const severityRank:Record<string,number>={critical:4,high:3,medium:2,low:1}
