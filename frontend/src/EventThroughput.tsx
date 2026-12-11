import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'

type Point = { day: string; events: number; failures: number }

export default function EventThroughput({ data }: { data: Point[] }) {
  return <>
    <div className="panel-heading">
      <div>
        <h3>Event throughput</h3>
        <p>Actual events recorded over the last 7 days</p>
      </div>
      <span className="period-select">Last 7 days</span>
    </div>
    <div className="chart-legend">
      <span><i className="legend-blue"/>Events</span>
      <span><i className="legend-red"/>Failures</span>
    </div>
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{top:8,right:6,left:-20,bottom:0}}>
          <defs>
            <linearGradient id="eventsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5b8def" stopOpacity={0.22}/>
              <stop offset="100%" stopColor="#5b8def" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#edf0f5" vertical={false}/>
          <XAxis dataKey="day" tick={{fontSize:11,fill:'#8b93a4'}} axisLine={false} tickLine={false}/>
          <YAxis tick={{fontSize:11,fill:'#8b93a4'}} axisLine={false} tickLine={false}/>
          <Tooltip contentStyle={{border:'1px solid #e8ebf1',borderRadius:10,fontSize:12}}/>
          <Area type="monotone" dataKey="events" stroke="#5789e8" strokeWidth={2.5} isAnimationActive={false} fill="url(#eventsFill)"/>
          <Area type="monotone" dataKey="failures" stroke="#e28b82" strokeWidth={2} isAnimationActive={false} fill="transparent"/>
        </AreaChart>
      </ResponsiveContainer>
    </div>
  </>
}
