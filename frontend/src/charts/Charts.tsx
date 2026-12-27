import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { fmtClock } from '../utils'
import type { MetricPoint } from '../types'

const tip={contentStyle:{background:'#0d1424',border:'1px solid rgba(148,163,184,.25)',borderRadius:12,fontSize:12},labelStyle:{color:'#e2e8f0'}}
const axis={tick:{fill:'#94a3b8',fontSize:11},tickLine:false,axisLine:{stroke:'rgba(148,163,184,.2)'}}
const withTime=(p:MetricPoint[])=>p.map(x=>({...x,time:fmtClock(x.timestamp)}))

export function ResourceChart({points}:{points:MetricPoint[]}){
  return <ResponsiveContainer width="100%" height={260}><AreaChart data={withTime(points)}>
    <defs><linearGradient id="gCpu" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#22d3ee" stopOpacity={.45}/><stop offset="100%" stopColor="#22d3ee" stopOpacity={0}/></linearGradient>
    <linearGradient id="gMem" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a78bfa" stopOpacity={.45}/><stop offset="100%" stopColor="#a78bfa" stopOpacity={0}/></linearGradient></defs>
    <CartesianGrid stroke="rgba(148,163,184,.1)"/><XAxis dataKey="time" {...axis} minTickGap={40}/><YAxis domain={[0,100]} unit="%" {...axis}/>
    <Tooltip {...tip}/><Legend wrapperStyle={{fontSize:12}}/>
    <Area type="monotone" dataKey="cpu" name="CPU %" stroke="#22d3ee" fill="url(#gCpu)" strokeWidth={2}/>
    <Area type="monotone" dataKey="memory" name="Memory %" stroke="#a78bfa" fill="url(#gMem)" strokeWidth={2}/>
  </AreaChart></ResponsiveContainer>
}
export function NetworkChart({points}:{points:MetricPoint[]}){
  return <ResponsiveContainer width="100%" height={220}><AreaChart data={withTime(points)}>
    <CartesianGrid stroke="rgba(148,163,184,.1)"/><XAxis dataKey="time" {...axis} minTickGap={40}/><YAxis unit=" Mb/s" {...axis}/><Tooltip {...tip}/><Legend wrapperStyle={{fontSize:12}}/>
    <Area type="monotone" dataKey="network_in" name="In Mb/s" stroke="#34d399" fill="rgba(52,211,153,.18)" strokeWidth={2}/>
    <Area type="monotone" dataKey="network_out" name="Out Mb/s" stroke="#fbbf24" fill="rgba(251,191,36,.14)" strokeWidth={2}/>
  </AreaChart></ResponsiveContainer>
}
export function LatencyErrorChart({points}:{points:MetricPoint[]}){
  return <ResponsiveContainer width="100%" height={220}><LineChart data={withTime(points)}>
    <CartesianGrid stroke="rgba(148,163,184,.1)"/><XAxis dataKey="time" {...axis} minTickGap={40}/>
    <YAxis yAxisId="l" unit="ms" {...axis}/><YAxis yAxisId="r" orientation="right" unit="%" {...axis}/>
    <Tooltip {...tip}/><Legend wrapperStyle={{fontSize:12}}/>
    <Line yAxisId="l" type="monotone" dataKey="response_time_ms" name="Latency ms" stroke="#22d3ee" dot={false} strokeWidth={2}/>
    <Line yAxisId="r" type="monotone" dataKey="error_rate" name="Error %" stroke="#fb7185" dot={false} strokeWidth={2}/>
  </LineChart></ResponsiveContainer>
}
export function RequestsChart({points}:{points:MetricPoint[]}){
  return <ResponsiveContainer width="100%" height={200}><BarChart data={withTime(points)}>
    <CartesianGrid stroke="rgba(148,163,184,.1)"/><XAxis dataKey="time" {...axis} minTickGap={40}/><YAxis {...axis}/><Tooltip {...tip}/>
    <Bar dataKey="request_count" name="Requests" fill="#818cf8" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer>
}
const COLORS=['#fb7185','#fbbf24','#22d3ee','#34d399','#a78bfa','#94a3b8']
export function Donut({data}:{data:Record<string,number>}){
  const rows=Object.entries(data).map(([name,value])=>({name,value})).filter(r=>r.value>0)
  if(!rows.length) return <p className="p-6 text-center text-sm text-slate-400">No data yet</p>
  return <ResponsiveContainer width="100%" height={240}><PieChart>
    <Pie data={rows} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
      {rows.map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
    </Pie><Tooltip {...tip}/><Legend wrapperStyle={{fontSize:12}}/></PieChart></ResponsiveContainer>
}
export function CountBars({data}:{data:Record<string,number>}){
  const rows=Object.entries(data).map(([name,count])=>({name,count}))
  return <ResponsiveContainer width="100%" height={240}><BarChart data={rows}>
    <CartesianGrid stroke="rgba(148,163,184,.1)"/><XAxis dataKey="name" {...axis}/><YAxis allowDecimals={false} {...axis}/><Tooltip {...tip}/>
    <Bar dataKey="count" radius={[6,6,0,0]}>{rows.map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}</Bar></BarChart></ResponsiveContainer>
}
