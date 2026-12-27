export type Severity = 'critical' | 'high' | 'medium' | 'low'
export type IncidentStatus = 'open' | 'investigating' | 'mitigated' | 'resolved'
export type AlertStatus = 'firing' | 'acknowledged' | 'resolved'
export type PageId = 'overview'|'infrastructure'|'services'|'metrics'|'logs'|'incidents'|'ai'|'alerts'|'kubernetes'|'analytics'|'settings'
export interface Health { status:string; mode:string; version:string; timestamp:string; ollama_available:boolean }
export interface Metrics { timestamp:string; cpu:number; memory:number; disk:number; network_in:number; network_out:number; response_time_ms:number; request_count:number; error_rate:number; uptime_seconds:number; services_total:number; services_healthy:number; health_score:number; demo:boolean }
export interface MetricPoint { timestamp:string; cpu:number; memory:number; disk:number; network_in:number; network_out:number; response_time_ms:number; error_rate:number; request_count:number }
export interface Anomaly { id:string; metric:string; service:string; value:number; expected:number; z_score:number; severity:Severity|string; detected_at:string; description:string }
export interface LogEntry { id:string; timestamp:string; level:string; service:string; message:string; stack_trace?:string|null }
export interface TimelineEvent { timestamp:string; event:string; note?:string }
export interface Incident { id:string; title:string; description:string; severity:Severity|string; service:string; status:IncidentStatus|string; detected_at:string; resolved_at?:string|null; root_cause?:string|null; recommended_solution?:string|null; timeline:TimelineEvent[] }
export interface AlertItem { id:string; title:string; severity:Severity|string; service:string; metric:string; value:number; threshold:number; status:AlertStatus|string; created_at:string; acknowledged_at?:string|null; resolved_at?:string|null }
export interface ServiceItem { id:string; name:string; url:string; status:string; response_time_ms:number; availability:number; last_checked:string; failure_history?: unknown[] }
export interface AIReport { mode:string; summary:string; what_happened:string; affected_service:string; evidence:string[]; probable_root_cause:string; impact:string; recommended_actions:string[]; prevention:string[] }
export interface K8sNode { name:string; status:string; cpu:number; memory:number; pods:number }
export interface K8sCluster { demo:boolean; cluster:{name:string;status:string;version:string}; nodes:K8sNode[]; summary:{nodes:number;pods:number;deployments:number;unhealthy_pods:number} }
export interface Pod { name:string; namespace:string; node:string; status:string; restarts:number; cpu:number; memory:number; deployment:string }
export interface AnalyticsSummary { total_incidents:number; open_incidents:number; resolved_incidents:number; critical_incidents:number; avg_response_time_ms:number; avg_resolution_time_minutes:number; service_availability:number; anomaly_count:number; incidents_by_severity:Record<string,number>; incidents_by_status:Record<string,number> }
export type Scenario = 'cpu_spike'|'memory_pressure'|'error_storm'|'latency_spike'
