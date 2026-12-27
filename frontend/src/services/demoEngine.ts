import type { AlertItem, AnalyticsSummary, Anomaly, AIReport, Health, Incident, K8sCluster, LogEntry, MetricPoint, Metrics, Pod, Scenario, ServiceItem } from '../types'
import { clamp, uid } from '../utils'

const KEY = 'cloudops-ai-demo-v1'
export const SETTINGS_KEY = 'cloudops-ai-settings-v1'

interface DemoState {
  incidents: Incident[]; alerts: AlertItem[]; services: ServiceItem[]; logs: LogEntry[]; anomalies: Anomaly[]
  boost: { scenario: Scenario; until: number } | null; startedAt: number; requestBase: number
}
const now = () => new Date().toISOString()
const minsAgo = (m:number) => new Date(Date.now()-m*60000).toISOString()

function seed(): DemoState {
  const incidents: Incident[] = [
    { id:'inc-1042', title:'Elevated p95 latency on checkout-api', description:'Simulated: p95 latency rose above 900ms after a deploy. Connection pool saturation suspected.', severity:'high', service:'checkout-api', status:'investigating', detected_at:minsAgo(38), resolved_at:null, root_cause:'Simulated: database connection pool exhaustion under burst traffic.', recommended_solution:'Raise pool size, add query timeout, scale checkout-api to 4 replicas.', timeline:[{timestamp:minsAgo(38),event:'Detected',note:'Anomaly detector flagged latency z-score 4.1'},{timestamp:minsAgo(31),event:'Acknowledged',note:'On-call paged (simulated)'},{timestamp:minsAgo(18),event:'Investigating',note:'Pool metrics correlate with latency'}] },
    { id:'inc-1041', title:'CrashLoopBackOff: payments-worker', description:'Simulated: pods restarting due to OOMKilled (memory limit 512Mi).', severity:'critical', service:'payments-worker', status:'open', detected_at:minsAgo(72), resolved_at:null, root_cause:'Simulated: memory leak in batch settlement job.', recommended_solution:'Increase memory limit to 1Gi and profile heap.', timeline:[{timestamp:minsAgo(72),event:'Detected',note:'5 restarts in 10 minutes'}] },
    { id:'inc-1039', title:'Error rate spike on auth-service', description:'Simulated: 5xx rate reached 6.2% following token cache eviction.', severity:'medium', service:'auth-service', status:'mitigated', detected_at:minsAgo(190), resolved_at:null, root_cause:'Simulated: Redis cache eviction storm.', recommended_solution:'Warm cache gradually; raise maxmemory policy to allkeys-lru.', timeline:[{timestamp:minsAgo(190),event:'Detected'},{timestamp:minsAgo(150),event:'Mitigated',note:'Cache warmed, error rate <0.5%'}] },
    { id:'inc-1036', title:'Disk pressure on node-02', description:'Simulated: disk usage crossed 85% due to log rotation failure.', severity:'medium', service:'node-02', status:'resolved', detected_at:minsAgo(1440), resolved_at:minsAgo(1290), root_cause:'Simulated: logrotate cron disabled.', recommended_solution:'Re-enable logrotate and add disk alert at 75%.', timeline:[{timestamp:minsAgo(1440),event:'Detected'},{timestamp:minsAgo(1290),event:'Resolved',note:'Rotated logs, freed 38GB'}] },
    { id:'inc-1033', title:'TLS certificate expiring in 6 days', description:'Simulated: api.example.com certificate expires soon.', severity:'low', service:'api-gateway', status:'resolved', detected_at:minsAgo(2880), resolved_at:minsAgo(2700), root_cause:'Simulated: auto-renewal webhook failed.', recommended_solution:'Fix renewal webhook; alert at 14 days.', timeline:[{timestamp:minsAgo(2880),event:'Detected'},{timestamp:minsAgo(2700),event:'Resolved',note:'Certificate renewed'}] },
  ]
  const alerts: AlertItem[] = [
    { id:'al-501', title:'CPU > 85% for 5m (simulated)', severity:'high', service:'checkout-api', metric:'cpu', value:88.4, threshold:85, status:'firing', created_at:minsAgo(12) },
    { id:'al-500', title:'Error rate > 5% (simulated)', severity:'critical', service:'payments-worker', metric:'error_rate', value:7.1, threshold:5, status:'firing', created_at:minsAgo(26) },
    { id:'al-499', title:'Memory > 80% (simulated)', severity:'medium', service:'search-indexer', metric:'memory', value:82.3, threshold:80, status:'acknowledged', created_at:minsAgo(64), acknowledged_at:minsAgo(58) },
    { id:'al-498', title:'Latency p95 > 800ms (simulated)', severity:'medium', service:'api-gateway', metric:'response_time_ms', value:842, threshold:800, status:'resolved', created_at:minsAgo(320), acknowledged_at:minsAgo(310), resolved_at:minsAgo(260) },
  ]
  const services: ServiceItem[] = [
    { id:'svc-1', name:'api-gateway', url:'https://api.example.com/health', status:'healthy', response_time_ms:84, availability:99.95, last_checked:now(), failure_history:[] },
    { id:'svc-2', name:'checkout-api', url:'https://checkout.example.com/health', status:'degraded', response_time_ms:612, availability:99.21, last_checked:now(), failure_history:[{at:minsAgo(40),error:'timeout'}] },
    { id:'svc-3', name:'auth-service', url:'https://auth.example.com/health', status:'healthy', response_time_ms:112, availability:99.88, last_checked:now(), failure_history:[] },
    { id:'svc-4', name:'payments-worker', url:'https://payments.example.com/health', status:'down', response_time_ms:0, availability:97.64, last_checked:now(), failure_history:[{at:minsAgo(70),error:'connection refused'}] },
    { id:'svc-5', name:'search-indexer', url:'https://search.example.com/health', status:'healthy', response_time_ms:203, availability:99.72, last_checked:now(), failure_history:[] },
    { id:'svc-6', name:'notification-service', url:'https://notify.example.com/health', status:'healthy', response_time_ms:96, availability:99.91, last_checked:now(), failure_history:[] },
  ]
  const logs: LogEntry[] = [
    { id:'log-1', timestamp:minsAgo(2), level:'ERROR', service:'payments-worker', message:'OOMKilled: container exceeded memory limit 512Mi (simulated)', stack_trace:'java.lang.OutOfMemoryError: Java heap space\n  at com.example.SettlementJob.process(SettlementJob.java:142)\n  at com.example.Worker.run(Worker.java:58)' },
    { id:'log-2', timestamp:minsAgo(4), level:'WARN', service:'checkout-api', message:'Connection pool wait queue depth=37, acquire timeout approaching (simulated)', stack_trace:null },
    { id:'log-3', timestamp:minsAgo(6), level:'INFO', service:'api-gateway', message:'GET /v1/orders 200 in 84ms (simulated)', stack_trace:null },
    { id:'log-4', timestamp:minsAgo(9), level:'ERROR', service:'auth-service', message:'Redis timeout after 2000ms on token lookup (simulated)', stack_trace:'redis.clients.jedis.exceptions.JedisConnectionException: Read timed out\n  at com.example.TokenCache.get(TokenCache.java:77)' },
    { id:'log-5', timestamp:minsAgo(14), level:'INFO', service:'search-indexer', message:'Indexed 12,480 documents in 3.2s (simulated)', stack_trace:null },
    { id:'log-6', timestamp:minsAgo(19), level:'WARN', service:'api-gateway', message:'Rate limit bucket at 82% for client tier=gold (simulated)', stack_trace:null },
    { id:'log-7', timestamp:minsAgo(24), level:'DEBUG', service:'checkout-api', message:'Cache hit ratio 0.91 over last 60s (simulated)', stack_trace:null },
    { id:'log-8', timestamp:minsAgo(31), level:'ERROR', service:'checkout-api', message:'Upstream inventory-service returned 503 (simulated)', stack_trace:'UpstreamError: 503 Service Unavailable\n  at fetchInventory (inventory.js:91)' },
    { id:'log-9', timestamp:minsAgo(45), level:'INFO', service:'notification-service', message:'Delivered 1,204 push notifications, 3 retries (simulated)', stack_trace:null },
    { id:'log-10', timestamp:minsAgo(58), level:'CRITICAL', service:'payments-worker', message:'CrashLoopBackOff: back-off restarting failed container (simulated)', stack_trace:null },
  ]
  const anomalies: Anomaly[] = [
    { id:'an-1', metric:'response_time_ms', service:'checkout-api', value:912, expected:240, z_score:4.1, severity:'high', detected_at:minsAgo(38), description:'Simulated latency 3.8× above baseline.' },
    { id:'an-2', metric:'error_rate', service:'payments-worker', value:7.1, expected:0.4, z_score:5.6, severity:'critical', detected_at:minsAgo(26), description:'Simulated error rate far above baseline.' },
    { id:'an-3', metric:'cpu', service:'search-indexer', value:81, expected:52, z_score:2.8, severity:'medium', detected_at:minsAgo(95), description:'Simulated CPU above seasonal baseline.' },
  ]
  return { incidents, alerts, services, logs, anomalies, boost:null, startedAt:Date.now()-86400_000*3, requestBase: 482_310 }
}

let cache: DemoState | null = null
export function loadState(): DemoState {
  if (cache) return cache
  try { const raw = localStorage.getItem(KEY); if (raw) { cache = JSON.parse(raw) as DemoState; return cache } } catch { /* ignore */ }
  cache = seed(); save(); return cache
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(cache)) }catch{/* ignore */} }
export function resetDemo(){ cache = seed(); save() }

// deterministic-ish wave + noise so charts look alive but plausible
function wave(t:number, period:number, phase=0){ return Math.sin((t/period)*Math.PI*2+phase) }
function metricAt(t:number, boost: DemoState['boost']): MetricPoint & {disk:number} {
  const active = boost && Date.now() < boost.until
  const cpu = clamp(46 + wave(t, 900_000)*16 + wave(t, 137_000, 1.3)*7 + (active&&boost!.scenario==='cpu_spike'?38:0) + Math.random()*4-2, 3, 99)
  const memory = clamp(61 + wave(t, 1_800_000, 2)*10 + (active&&boost!.scenario==='memory_pressure'?28:0) + Math.random()*2-1, 5, 99)
  const error = clamp(0.6 + Math.max(0,wave(t,600_000,4))*1.4 + (active&&boost!.scenario==='error_storm'?9:0) + Math.random()*0.4, 0, 40)
  const latency = Math.max(40, 210 + wave(t,900_000,0.7)*90 + (active&&boost!.scenario==='latency_spike'?750:0) + error*18 + Math.random()*30)
  return {
    timestamp:new Date(t).toISOString(), cpu:+cpu.toFixed(1), memory:+memory.toFixed(1),
    disk:+clamp(58+wave(t,86_400_000)*3,0,100).toFixed(1),
    network_in:+(420+wave(t,700_000)*180+Math.random()*40).toFixed(0),
    network_out:+(310+wave(t,700_000,1)*130+Math.random()*30).toFixed(0),
    response_time_ms:Math.round(latency), error_rate:+error.toFixed(2),
    request_count:Math.round(1200+wave(t,900_000)*500+Math.random()*120),
  }
}

export const demo = {
  health(): Health { return { status:'ok', mode:'demo', version:'1.0.0-demo', timestamp:now(), ollama_available:false } },
  metrics(): Metrics {
    const s=loadState(); const m=metricAt(Date.now(), s.boost)
    const healthy=s.services.filter(x=>x.status==='healthy').length
    const openCrit=s.incidents.filter(i=>i.status!=='resolved'&&i.severity==='critical').length
    const score=clamp(Math.round(100 - Math.max(0,m.cpu-70)*0.5 - Math.max(0,m.memory-75)*0.4 - m.error_rate*2.2 - openCrit*9 - (s.services.length-healthy)*4), 5, 100)
    return { ...m, uptime_seconds:Math.floor((Date.now()-s.startedAt)/1000), services_total:s.services.length, services_healthy:healthy, health_score:score, demo:true }
  },
  history(range:string): {range:string; points:MetricPoint[]} {
    const s=loadState(); const conf:Record<string,[number,number]>={'5m':[5*60_000,30],'15m':[15*60_000,45],'1h':[3600_000,60],'24h':[86400_000,72]}
    const [span,n]=conf[range]||conf['1h']; const end=Date.now()
    const points=Array.from({length:n},(_,i)=>metricAt(end-span+(span/(n-1))*i, s.boost))
    return { range, points }
  },
  anomalies(){ const s=loadState(); return { items:[...s.anomalies], total:s.anomalies.length } },
  logs(q:{severity?:string;service?:string;search?:string}={}){
    let items=[...loadState().logs]
    if(q.severity) items=items.filter(l=>l.level.toLowerCase()===q.severity!.toLowerCase())
    if(q.service) items=items.filter(l=>l.service===q.service)
    if(q.search) items=items.filter(l=>(l.message+l.service).toLowerCase().includes(q.search!.toLowerCase()))
    return { items, total:items.length }
  },
  incidents(q:{status?:string;severity?:string}={}){
    let items=[...loadState().incidents]
    if(q.status) items=items.filter(i=>i.status===q.status)
    if(q.severity) items=items.filter(i=>i.severity===q.severity)
    return { items, total:items.length }
  },
  createIncident(body:{title:string;description:string;severity:string;service:string}): Incident {
    const s=loadState(); const inc:Incident={ id:uid('inc'), ...body, status:'open', detected_at:now(), resolved_at:null, root_cause:null, recommended_solution:null, timeline:[{timestamp:now(),event:'Created',note:'Created manually (simulated)'}] }
    s.incidents.unshift(inc); save(); return inc
  },
  updateIncident(id:string, status:string, note?:string): Incident {
    const s=loadState(); const inc=s.incidents.find(i=>i.id===id); if(!inc) throw new Error('Incident not found')
    inc.status=status; inc.resolved_at=status==='resolved'?now():null
    inc.timeline.push({timestamp:now(),event:status[0].toUpperCase()+status.slice(1),note:note||undefined}); save(); return {...inc}
  },
  alerts(){ const s=loadState(); return { items:[...s.alerts], total:s.alerts.length } },
  ackAlert(id:string){ const s=loadState(); const a=s.alerts.find(x=>x.id===id); if(!a) throw new Error('Alert not found'); a.status='acknowledged'; a.acknowledged_at=now(); save(); return {...a} },
  resolveAlert(id:string){ const s=loadState(); const a=s.alerts.find(x=>x.id===id); if(!a) throw new Error('Alert not found'); a.status='resolved'; a.resolved_at=now(); save(); return {...a} },
  services(){ const s=loadState(); return { items:s.services.map(x=>({...x})), total:s.services.length } },
  addService(name:string,url:string): ServiceItem {
    const s=loadState(); const svc:ServiceItem={ id:uid('svc'), name, url, status:'healthy', response_time_ms:Math.round(60+Math.random()*180), availability:100, last_checked:now(), failure_history:[] }
    s.services.push(svc); save(); return svc
  },
  checkService(id:string): ServiceItem {
    const s=loadState(); const svc=s.services.find(x=>x.id===id); if(!svc) throw new Error('Service not found')
    // Simulated probe only — no real request is made in demo mode.
    const roll=Math.random(); svc.last_checked=now()
    if(svc.status==='down' && roll<0.5){ svc.status='degraded'; svc.response_time_ms=Math.round(400+Math.random()*400) }
    else if(roll<0.12){ svc.status='degraded'; svc.response_time_ms=Math.round(500+Math.random()*500) }
    else { svc.status='healthy'; svc.response_time_ms=Math.round(50+Math.random()*220) }
    svc.availability=+clamp(svc.availability+(svc.status==='healthy'?0.01:-0.05),90,100).toFixed(2); save(); return {...svc}
  },
  analyze(body:{incident_id?:string;logs?:string;context?:string}): AIReport {
    const s=loadState(); const inc=body.incident_id?s.incidents.find(i=>i.id===body.incident_id):undefined
    const text=(body.logs||'')+' '+(body.context||'')+' '+(inc?inc.title+' '+inc.description:'')
    const lower=text.toLowerCase()
    const rules:[RegExp,string,string,string[]][]=[
      [/oom|outofmemory|memory|heap|crashloop/, 'Memory exhaustion / OOMKill', 'Process exceeded its memory limit, likely a leak or undersized limit under load.', ['Raise memory limit and set requests=limits for predictability','Capture heap dump / profile allocations','Add memory alert at 80% of limit']],
      [/timeout|connection pool|pool wait/, 'Connection pool saturation', 'Pool exhausted by slow downstream calls; requests queue until timeout.', ['Increase pool size cautiously and add acquire timeout','Add downstream latency dashboards','Apply circuit breaker with bulkhead isolation']],
      [/503|502|upstream|connection refused/, 'Upstream dependency failure', 'A downstream service is unavailable or rejecting connections.', ['Check upstream health and recent deploys','Enable retries with backoff + jitter for idempotent calls','Fail over / shed non-critical traffic']],
      [/redis|cache/, 'Cache layer instability', 'Cache timeouts/evictions force expensive origin lookups.', ['Check cache memory/eviction policy','Warm cache gradually after flush','Add cache timeout fallback to origin with rate limit']],
      [/disk|no space/, 'Disk pressure', 'Disk filling from logs or data growth.', ['Rotate/compress logs','Expand volume or prune old data','Alert at 75% disk usage']],
      [/cpu|throttl/, 'CPU saturation', 'CPU throttling/saturation increases latency and errors.', ['Profile hot paths','Scale replicas / raise CPU limits','Add HPA on CPU + latency']],
      [/latency|slow|p95/, 'Latency degradation', 'Tail latency elevated, likely downstream or resource contention.', ['Trace slowest spans','Check DB query plans / indexes','Scale bottleneck service']],
    ]
    const hit=rules.find(([re])=>re.test(lower))
    const service=inc?.service || (text.match(/service[:= ]+([\w-]+)/i)?.[1]) || 'unknown-service'
    const evidence:string[]=[]
    if(inc) evidence.push(`Incident "${inc.title}" (${inc.severity}, ${inc.status}) on ${inc.service}`)
    if(body.logs) evidence.push(...body.logs.split('\n').filter(l=>/error|warn|critical|fail|timeout|oom/i.test(l)).slice(0,4))
    if(!evidence.length) evidence.push('No explicit error lines supplied; analysis based on context keywords.')
    return {
      mode:'rule-based (demo, simulated)',
      summary: hit?`Likely ${hit[1].toLowerCase()} affecting ${service}.`:`Insufficient signal to pinpoint a cause for ${service}; gather metrics, logs and recent deploys.`,
      what_happened: inc?inc.description:(body.context||'Analyzed supplied log excerpt (simulated rule-based analysis).'),
      affected_service: service, evidence,
      probable_root_cause: hit?hit[2]:(inc?.root_cause||'Unknown — correlate deploys, saturation metrics and downstream health.'),
      impact: inc&&inc.severity==='critical'?'High: user-facing failures likely until mitigated.':'Moderate: degraded performance / partial errors possible.',
      recommended_actions: hit?hit[3]:['Check golden signals (latency, traffic, errors, saturation)','Review recent deploys/config changes','Escalate to service owner with evidence attached'],
      prevention:['Add SLO-based alerting on error budget burn','Game-day / chaos test this failure mode','Document runbook and link it from the alert'],
    }
  },
  kubernetes(): K8sCluster {
    return { demo:true, cluster:{name:'cloudops-demo-cluster (simulated)',status:'Ready',version:'v1.30.4 (simulated)'},
      nodes:[{name:'node-01',status:'Ready',cpu:54,memory:63,pods:18},{name:'node-02',status:'Ready',cpu:71,memory:78,pods:22},{name:'node-03',status:'Ready',cpu:38,memory:47,pods:14}],
      summary:{nodes:3,pods:54,deployments:12,unhealthy_pods:4} }
  },
  pods(): {items:Pod[];total:number;demo:boolean} {
    const items:Pod[]=[
      {name:'api-gateway-7d9f8c6b5-x2k4p',namespace:'production',node:'node-01',status:'Running',restarts:0,cpu:32,memory:44,deployment:'api-gateway'},
      {name:'checkout-api-5c7b9d4f8-m8q2z',namespace:'production',node:'node-02',status:'Running',restarts:2,cpu:78,memory:69,deployment:'checkout-api'},
      {name:'payments-worker-6f8d7c5b4-p9w3n',namespace:'production',node:'node-02',status:'CrashLoopBackOff',restarts:14,cpu:12,memory:96,deployment:'payments-worker'},
      {name:'auth-service-4b6c8d7e9-t5r7y',namespace:'production',node:'node-01',status:'Running',restarts:1,cpu:28,memory:51,deployment:'auth-service'},
      {name:'search-indexer-8e7d6c5b4-h3j6k',namespace:'data',node:'node-03',status:'Running',restarts:0,cpu:64,memory:82,deployment:'search-indexer'},
      {name:'notification-9f8e7d6c5-b2n4m',namespace:'production',node:'node-03',status:'Running',restarts:0,cpu:18,memory:36,deployment:'notification-service'},
      {name:'report-generator-3c4d5e6f7-v8x1z',namespace:'batch',node:'node-02',status:'ImagePullBackOff',restarts:0,cpu:0,memory:0,deployment:'report-generator'},
      {name:'ml-inference-2a3b4c5d6-q7w9e',namespace:'ml',node:'node-03',status:'Pending',restarts:0,cpu:0,memory:0,deployment:'ml-inference'},
      {name:'redis-cache-0',namespace:'data',node:'node-01',status:'Running',restarts:0,cpu:22,memory:58,deployment:'redis-cache'},
      {name:'postgres-primary-0',namespace:'data',node:'node-02',status:'Running',restarts:0,cpu:47,memory:74,deployment:'postgres'},
    ]
    return { items, total:items.length, demo:true }
  },
  analytics(): AnalyticsSummary {
    const s=loadState(); const bySev:Record<string,number>={}, byStatus:Record<string,number>={}
    s.incidents.forEach(i=>{ bySev[i.severity]=(bySev[i.severity]||0)+1; byStatus[i.status]=(byStatus[i.status]||0)+1 })
    const resolved=s.incidents.filter(i=>i.resolved_at)
    const avgRes=resolved.length?resolved.reduce((a,i)=>a+(new Date(i.resolved_at!).getTime()-new Date(i.detected_at).getTime())/60000,0)/resolved.length:0
    return { total_incidents:s.incidents.length, open_incidents:s.incidents.filter(i=>i.status!=='resolved').length,
      resolved_incidents:resolved.length, critical_incidents:s.incidents.filter(i=>i.severity==='critical').length,
      avg_response_time_ms:this.metrics().response_time_ms, avg_resolution_time_minutes:Math.round(avgRes),
      service_availability:+(s.services.reduce((a,x)=>a+x.availability,0)/Math.max(1,s.services.length)).toFixed(2),
      anomaly_count:s.anomalies.length, incidents_by_severity:bySev, incidents_by_status:byStatus }
  },
  trigger(scenario:Scenario){
    const s=loadState(); s.boost={scenario,until:Date.now()+90_000}
    const map:Record<Scenario,[string,string,string,string]> = {
      cpu_spike:['CPU saturation spike (simulated)','Simulated CPU spike triggered from Overview.','high','checkout-api'],
      memory_pressure:['Memory pressure rising (simulated)','Simulated memory pressure triggered from Overview.','high','search-indexer'],
      error_storm:['Error storm detected (simulated)','Simulated 5xx error storm triggered from Overview.','critical','api-gateway'],
      latency_spike:['Latency spike p95 (simulated)','Simulated latency spike triggered from Overview.','medium','checkout-api'],
    }
    const [title,description,severity,service]=map[scenario]
    const inc=this.createIncident({title,description,severity,service})
    s.alerts.unshift({id:uid('al'),title,severity,service,metric:scenario,value:scenario==='error_storm'?11.4:scenario==='latency_spike'?1240:93,threshold:scenario==='error_storm'?5:scenario==='latency_spike'?800:85,status:'firing',created_at:now()})
    s.anomalies.unshift({id:uid('an'),metric:scenario,service,value:93,expected:50,z_score:4.8,severity,detected_at:now(),description:'Simulated anomaly from demo trigger.'})
    s.logs.unshift({id:uid('log'),timestamp:now(),level:severity==='critical'?'CRITICAL':'ERROR',service,message:`${title} — demo scenario injected`,stack_trace:null})
    save(); return { ok:true, scenario, incident:inc, demo:true }
  },
  reset(){ resetDemo(); return { ok:true, demo:true } },
  parseUploadedLog(text:string, filename='upload.log'){
    const lines=text.split(/\r?\n/).filter(l=>l.trim()).slice(0,500)
    const items:LogEntry[]=lines.map((line,i)=>{
      const level=/critical|fatal/i.test(line)?'CRITICAL':/error|exception|fail/i.test(line)?'ERROR':/warn/i.test(line)?'WARN':/debug/i.test(line)?'DEBUG':'INFO'
      const svc=line.match(/\[([\w-]+)\]/)?.[1]||line.match(/service[:=]([\w-]+)/i)?.[1]||'uploaded'
      return { id:uid('upl'), timestamp:now(), level, service:svc, message:line.slice(0,500), stack_trace:null }
    })
    const categories:Record<string,number>={}
    items.forEach(l=>{ categories[l.level]=(categories[l.level]||0)+1 })
    const errors=items.filter(l=>l.level==='ERROR'||l.level==='CRITICAL').length
    const s=loadState(); s.logs=[...items.slice(0,50),...s.logs].slice(0,200); save()
    return { parsed:items.length, analysis:{ summary:`Parsed ${items.length} lines from ${filename} (client-side, simulated classification): ${errors} error/critical lines.`, categories }, items }
  },
}
