import { beforeEach, describe, expect, it } from 'vitest'
import { demo, resetDemo } from '../services/demoEngine'
import { isValidUrl, toCsv } from '../utils'

beforeEach(()=>{ localStorage.clear(); resetDemo() })

describe('demo engine mirrors API contract',()=>{
  it('health + metrics shapes',()=>{
    const h=demo.health(); expect(h.mode).toBe('demo'); expect(h.ollama_available).toBe(false)
    const m=demo.metrics(); expect(m.demo).toBe(true); expect(m.health_score).toBeGreaterThanOrEqual(0); expect(m.health_score).toBeLessThanOrEqual(100)
    expect(m.services_total).toBe(demo.services().total)
  })
  it('history ranges',()=>{ for(const r of ['5m','15m','1h','24h']){ const h=demo.history(r); expect(h.range).toBe(r); expect(h.points.length).toBeGreaterThan(10); expect(h.points[0]).toHaveProperty('cpu') } })
  it('incident lifecycle persists',()=>{
    const inc=demo.createIncident({title:'Test',description:'d',severity:'high',service:'svc'})
    const upd=demo.updateIncident(inc.id,'resolved','fixed it')
    expect(upd.status).toBe('resolved'); expect(upd.resolved_at).toBeTruthy()
    expect(upd.timeline[upd.timeline.length-1]?.note).toBe('fixed it')
    expect(demo.incidents({status:'resolved'}).items.some(i=>i.id===inc.id)).toBe(true)
  })
  it('alert ack/resolve + trigger scenario',()=>{
    const before=demo.incidents().total
    demo.trigger('cpu_spike')
    expect(demo.incidents().total).toBe(before+1)
    const firing=demo.alerts().items.find(a=>a.status==='firing')!
    expect(demo.ackAlert(firing.id).status).toBe('acknowledged')
    expect(demo.resolveAlert(firing.id).status).toBe('resolved')
  })
  it('log upload parsing + classification',()=>{
    const r=demo.parseUploadedLog('INFO [api] ok\nERROR [api] boom failed\nWARN slow timeout','x.log')
    expect(r.parsed).toBe(3); expect(r.analysis.categories.ERROR).toBe(1); expect(r.items[1].service).toBe('api')
  })
  it('rule-based AI analysis labels mode',()=>{
    const r=demo.analyze({logs:'ERROR OOMKilled memory limit exceeded'})
    expect(r.mode).toMatch(/rule-based/i); expect(r.probable_root_cause).toMatch(/memory/i); expect(r.recommended_actions.length).toBeGreaterThan(0)
  })
  it('kubernetes sample is labelled demo with unhealthy pods',()=>{
    expect(demo.kubernetes().demo).toBe(true)
    expect(demo.pods().items.some(p=>p.status==='CrashLoopBackOff')).toBe(true)
  })
  it('analytics aggregates',()=>{ const a=demo.analytics(); expect(a.total_incidents).toBe(demo.incidents().total); expect(a.incidents_by_severity).toBeTruthy() })
})
describe('utils',()=>{
  it('url validation',()=>{ expect(isValidUrl('https://example.com/health')).toBe(true); expect(isValidUrl('not a url')).toBe(false); expect(isValidUrl('ftp://x.com')).toBe(false) })
  it('csv escaping',()=>{ expect(toCsv([{a:'x,"y"',b:1}])).toContain('"x,""y"""') })
})
