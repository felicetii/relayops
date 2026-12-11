import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity, ArrowUpRight, Bot, Check, CheckCircle2,
  ChevronDown, CircleAlert, Clock3, Code2, Database, Copy, ExternalLink,
  FileCheck2, GitBranch, Globe2, Layers3, LifeBuoy, Link2, Loader2,
  Menu, MoreHorizontal, Plus, RefreshCw, Search,
  ShieldCheck, Sparkles, Terminal, Workflow, X, Zap
} from 'lucide-react'

type EventItem = {
  id: string; event_type: string; source: string; destination: string; status: string;
  severity: string; summary: string; payload: Record<string, unknown>; scenario: string;
  attempts: number; idempotency_key?: string; resolution?: string; ai_analysis?: Analysis; created_at: string
}
type Analysis = { mode: string; headline: string; explanation: string; recommended_actions: string[]; risk_note: string; confidence?: string }
type Overview = { total_events: number; processed: number; attention: number; processing: number; success_rate: number; trend: {day:string;events:number;failures:number}[]; events: EventItem[]; activity: {id:string;action:string;detail:string;actor:string;created_at:string}[] }
type Integration = { id:string; name:string; kind:string; status:string; description:string }

const API = '/api'
const EventThroughput = lazy(() => import('./EventThroughput'))
const scenarios = [
  { id:'normal', label:'Successful delivery', detail:'A valid event is delivered to the destination.', icon:CheckCircle2 },
  { id:'destination_unavailable', label:'Destination unavailable', detail:'Three attempts fail and human approval is requested.', icon:Globe2 },
  { id:'invalid_payload', label:'Invalid payload', detail:'A contract validation error is detected.', icon:FileCheck2 },
  { id:'duplicate_event', label:'Duplicate event', detail:'An idempotency check catches a repeated event.', icon:Layers3 },
  { id:'delayed_response', label:'Delayed response', detail:'The destination acknowledges after a delay.', icon:Clock3 },
]

function timeAgo(value?: string) {
  if (!value) return 'Just now'
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000))
  if (seconds < 60) return 'Just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return new Date(value).toLocaleDateString()
}
function Status({ value }: { value:string }) {
  const map:Record<string,string> = {
    completed:'success', needs_approval:'warning', rejected:'danger', duplicate_detected:'muted',
    retrying:'info', processing:'info', failed:'danger', connected:'success', degraded:'warning', standby:'muted'
  }
  const label:Record<string,string> = {
    completed:'Delivered', needs_approval:'Needs approval', rejected:'Rejected',
    duplicate_detected:'Duplicate', retrying:'Retrying', processing:'Processing', failed:'Failed',
    connected:'Connected', degraded:'Degraded', standby:'Standby'
  }
  return <span className={`status status-${map[value] || 'muted'}`}><i />{label[value] || value}</span>
}
function App() {
  const [active, setActive] = useState('Overview')
  const [overview, setOverview] = useState<Overview | null>(null)
  const [events, setEvents] = useState<EventItem[]>([])
  const [integrations, setIntegrations] = useState<Integration[]>([])
  const [selected, setSelected] = useState<EventItem | null>(null)
  const [analysis, setAnalysis] = useState<Analysis | null>(null)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')
  const [apiOnline, setApiOnline] = useState(false)
  const [query, setQuery] = useState('')
  const [eventFilter, setEventFilter] = useState('all')
  const [showScenarios, setShowScenarios] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const [o,e,i] = await Promise.all([
        fetch(`${API}/overview`).then(r=>{if(!r.ok)throw new Error();return r.json()}),
        fetch(`${API}/events`).then(r=>{if(!r.ok)throw new Error();return r.json()}),
        fetch(`${API}/integrations`).then(r=>{if(!r.ok)throw new Error();return r.json()}),
      ])
      setOverview(o); setEvents(e); setIntegrations(i); setApiOnline(true)
    } catch { setApiOnline(false) }
  }, [])
  useEffect(()=>{ const initial=window.setTimeout(refresh,0); const timer=window.setInterval(refresh,5000); return ()=>{window.clearTimeout(initial);window.clearInterval(timer)} },[refresh])

  const notify = (message:string) => { setToast(message); window.setTimeout(()=>setToast(''),3500) }
  const runScenario = async (scenario:string) => {
    setBusy(true)
    try {
      const response = await fetch(`${API}/events/simulate`, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({scenario})})
      if(!response.ok) throw new Error('The scenario could not be executed.')
      const event = await response.json()
      await refresh(); setSelected(event); setAnalysis(null); setShowScenarios(false)
      notify('Scenario executed successfully')
    } catch { notify('API unavailable. Start the backend to run live scenarios.') }
    finally { setBusy(false) }
  }
  const analyze = async (event:EventItem) => {
    setBusy(true); setSelected(event)
    try {
      const response = await fetch(`${API}/events/${event.id}/analyze`,{method:'POST'})
      if(!response.ok) throw new Error()
      const result = await response.json(); setAnalysis(result); await refresh()
    } catch { notify('Could not analyze this event. Check the API connection.') }
    finally { setBusy(false) }
  }
  const approveRetry = async (event:EventItem) => {
    setBusy(true)
    try {
      const response = await fetch(`${API}/events/${event.id}/retry`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({approved:true,actor:'Local operator'})})
      if(!response.ok) throw new Error()
      const updated=await response.json(); setSelected(updated); await refresh(); notify('Retry approved and event delivered')
    } catch { notify('Retry approval failed') }
    finally { setBusy(false) }
  }
  const filteredEvents = useMemo(()=>events.filter(e=>{const matchesQuery=[e.event_type,e.source,e.destination,e.status,e.summary].join(' ').toLowerCase().includes(query.toLowerCase());const matchesFilter=eventFilter==='all'||(eventFilter==='delivered'&&e.status==='completed')||(eventFilter==='attention'&&['needs_approval','rejected','failed','retrying'].includes(e.status))||(eventFilter==='duplicates'&&e.status==='duplicate_detected');return matchesQuery&&matchesFilter}),[events,query,eventFilter])
  const nav = [
    {section:'WORKSPACE', items:[['Overview',Activity],['Event monitor',Zap],['Integrations',Link2],['AI assistant',Bot]]},
    {section:'GOVERNANCE', items:[['Audit trail',ShieldCheck],['Documentation',Code2]]},
  ] as const

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav?'sidebar-open':''}`}>
      <div className="brand"><div className="brand-mark"><Workflow size={21}/></div><div><strong>relayops</strong><small>INTEGRATION INTELLIGENCE</small></div><button className="icon-btn mobile-close" onClick={()=>setMobileNav(false)}><X size={18}/></button></div>
      <div className="workspace-switch"><div className="workspace-avatar">D</div><div><strong>Demo workspace</strong><small>Local environment</small></div><ChevronDown size={15}/></div>
      {nav.map(group=><div className="nav-group" key={group.section}><div className="nav-label">{group.section}</div>{group.items.map(([label,Icon])=><button key={label} className={`nav-item ${active===label?'nav-active':''}`} onClick={()=>{setActive(label);setMobileNav(false)}}><Icon size={17}/><span>{label}</span>{label==='Event monitor'&&events.length>0&&<em>{events.length}</em>}</button>)}</div>)}
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><LifeBuoy size={17}/></div><strong>Building reliable systems?</strong><p>Explore the API docs and integration patterns.</p><button onClick={()=>setActive('Documentation')}>View documentation <ExternalLink size={13}/></button></div><div className="user-row"><div className="user-avatar">L</div><div><strong>Local operator</strong><small>Administrator</small></div><MoreHorizontal size={18}/></div></div>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="top-left"><button className="icon-btn mobile-menu" onClick={()=>setMobileNav(true)}><Menu size={19}/></button><span className="breadcrumb">Workspace</span><span className="crumb-slash">/</span><strong>{active}</strong></div><div className="top-actions"><div className={`connection-pill ${apiOnline?'online':'offline'}`}><span/>{apiOnline?'API connected':'API offline'}</div><button className="icon-btn" title="Refresh" onClick={refresh}><RefreshCw size={17}/></button><button className="avatar-small">L</button></div></header>

      <div className="page-content">
        {active==='Overview' && <OverviewPage overview={overview} events={events} integrations={integrations} onRun={()=>setShowScenarios(true)} onSelect={setSelected} onViewEvents={()=>setActive('Event monitor')}/>}
        {active==='Event monitor' && <section className="monitor-page">
          <PageHeading eyebrow="OBSERVABILITY / EVENT STREAM" title="Event monitor" subtitle="Follow every event across your integrations, from first receipt to final delivery." action={<button className="btn btn-primary" onClick={()=>setShowScenarios(true)}><Plus size={16}/> Create test event</button>}/>
          <div className="monitor-pulse"><div className="pulse-copy"><span className="pulse-indicator"/><div><strong>Pipeline activity</strong><small>Live event processing · refreshed every 5 seconds</small></div></div><div className="pulse-meta"><span><b>{events.length}</b> events loaded</span><span className="pulse-divider"/><span>Last 24 hours</span></div></div>
          <div className="monitor-stats">
            <div className="monitor-stat"><span className="monitor-stat-icon blue"><Activity size={17}/></span><div><small>Total events</small><strong>{events.length}</strong><em>All recorded activity</em></div></div>
            <div className="monitor-stat"><span className="monitor-stat-icon green"><CheckCircle2 size={17}/></span><div><small>Delivered</small><strong>{events.filter(e=>e.status==='completed').length}</strong><em>Successfully acknowledged</em></div></div>
            <div className="monitor-stat"><span className="monitor-stat-icon amber"><CircleAlert size={17}/></span><div><small>Needs attention</small><strong>{events.filter(e=>['needs_approval','rejected','failed','retrying'].includes(e.status)).length}</strong><em>Review or action required</em></div></div>
            <div className="monitor-stat"><span className="monitor-stat-icon violet"><Layers3 size={17}/></span><div><small>Duplicates blocked</small><strong>{events.filter(e=>e.status==='duplicate_detected').length}</strong><em>Idempotency protection</em></div></div>
          </div>
          <div className="event-stream-card">
            <div className="stream-heading"><div><span className="overline">ACTIVITY LOG</span><h2>Event stream</h2><p>Inspect individual events and trace their delivery path.</p></div><span className="stream-count">{filteredEvents.length} <small>of {events.length}</small></span></div>
            <div className="stream-controls"><div className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search by event, system or status..."/></div><div className="filter-tabs">{[{id:'all',label:'All events'},{id:'delivered',label:'Delivered'},{id:'attention',label:'Needs attention'},{id:'duplicates',label:'Duplicates'}].map(f=><button key={f.id} className={eventFilter===f.id?'filter-active':''} onClick={()=>setEventFilter(f.id)}>{f.label}{f.id==='all'&&<span>{events.length}</span>}</button>)}</div></div>
            <EventTable events={filteredEvents} onSelect={setSelected}/>
            <div className="stream-footer"><span>Showing {filteredEvents.length} matching events</span><span><i/> Data updates automatically</span></div>
          </div>
        </section>}
        {active==='Integrations' && <section><PageHeading eyebrow="CONNECTIONS" title="Integrations" subtitle="Systems and services participating in your event workflows."/><div className="integration-grid">{integrations.map((item,i)=><div className="integration-card" key={item.id}><div className="integration-icon">{i===0?<Database/>:i===1?<Globe2/>:<Sparkles/>}</div><div className="integration-top"><span className="overline">{item.kind}</span><Status value={item.status}/></div><h3>{item.name}</h3><p>{item.description}</p><div className="integration-footer"><span>Local demo connector</span><button className="text-btn" onClick={()=>notify('Connector settings are part of the next iteration')}>Configure <ArrowUpRight size={14}/></button></div></div>)}</div><div className="callout"><ShieldCheck size={20}/><div><strong>Safe by design</strong><p>Demo connectors do not access corporate systems. External actions require an explicit operator approval.</p></div></div></section>}
        {active==='AI assistant' && <section><PageHeading eyebrow="ASSISTED OPERATIONS" title="AI assistant" subtitle="Turn technical signals into clear explanations and next steps."/><div className="assistant-layout"><div className="assistant-intro"><div className="ai-orb"><Sparkles size={25}/></div><h2>Understand the issue.<br/><span>Decide what happens next.</span></h2><p>Select an event to generate an operational explanation. The assistant can use a configured LLM provider or deterministic local rules.</p><div className="ai-capabilities"><span><Check size={14}/> Context-aware explanations</span><span><Check size={14}/> Suggested remediation</span><span><Check size={14}/> Human approval stays in control</span></div></div><div className="assistant-events"><div className="panel-heading"><div><h3>Recent events</h3><p>Choose an event to analyze</p></div><Bot size={19}/></div>{events.slice(0,6).map(e=><button className="assistant-event" key={e.id} onClick={()=>analyze(e)}><div className="event-dot"><CircleAlert size={16}/></div><div><strong>{e.summary}</strong><small>{e.source} to {e.destination}</small></div><ArrowUpRight size={15}/></button>)}</div></div>{analysis&&<AnalysisPanel analysis={analysis}/>}</section>}
        {active==='Audit trail' && <section><PageHeading eyebrow="GOVERNANCE" title="Audit trail" subtitle="A chronological record of simulations, analysis and operator decisions."/><div className="audit-list">{(overview?.activity||[]).map(a=><div className="audit-row" key={a.id}><div className="audit-icon"><ShieldCheck size={16}/></div><div className="audit-copy"><strong>{a.action.replaceAll('.',' ')}</strong><p>{a.detail}</p><small>{a.actor} · {timeAgo(a.created_at)}</small></div></div>)}</div></section>}
        {active==='Documentation' && <section><PageHeading eyebrow="DEVELOPER RESOURCES" title="Developer documentation" subtitle="A small, inspectable example of resilient event-driven integration."/><div className="docs-grid"><div className="doc-card"><Terminal/><h3>REST API</h3><p>FastAPI endpoints for event simulation, analysis, retry approval and audit history.</p><code>GET /health</code></div><div className="doc-card"><GitBranch/><h3>Event lifecycle</h3><p>Validate, dispatch, retry, quarantine and record operator decisions.</p><code>queued to completed / needs_approval</code></div><div className="doc-card"><Bot/><h3>AI provider</h3><p>Optional OpenAI-compatible endpoint. Local rule-based analysis works without an API key.</p><code>AI_BASE_URL · AI_MODEL</code></div></div><div className="callout"><Code2 size={20}/><div><strong>Open source project</strong><p>Source code, setup instructions, architecture decisions and tests are included in the repository.</p></div></div></section>}
      </div>
    </main>

    {showScenarios&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowScenarios(false)}}><div className="scenario-modal"><div className="modal-head"><div><span className="overline">DEMO ENVIRONMENT</span><h2>Run a scenario</h2><p>Trigger a controlled event to see how RelayOps responds.</p></div><button className="icon-btn" onClick={()=>setShowScenarios(false)}><X size={18}/></button></div><div className="scenario-list">{scenarios.map(s=><button className="scenario-option" key={s.id} disabled={busy||!apiOnline} onClick={()=>runScenario(s.id)}><div className="scenario-symbol"><s.icon size={19}/></div><div><strong>{s.label}</strong><small>{s.detail}</small></div><ArrowUpRight size={16}/></button>)}</div><div className="modal-foot"><span>{apiOnline?'Connected to local API':'Start the backend to enable scenarios'}</span>{busy&&<Loader2 className="spin" size={16}/>}</div></div></div>}
    {selected&&<div className="drawer-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget){setSelected(null);setAnalysis(null)}}}><aside className="detail-drawer"><div className="drawer-head"><div><span className="overline">EVENT DETAILS</span><h2>Event record</h2></div><button className="icon-btn" onClick={()=>{setSelected(null);setAnalysis(null)}}><X size={18}/></button></div><div className="drawer-body"><div className="detail-status"><Status value={selected.status}/><span>{timeAgo(selected.created_at)}</span></div><h3>{selected.summary}</h3><p className="detail-id">{selected.id}</p><p className="detail-id">Idempotency key: {selected.idempotency_key || "Not assigned"}</p><div className="detail-route"><div><Database size={17}/><span>{selected.source}</span></div><div className="route-line"/><div><Globe2 size={17}/><span>{selected.destination}</span></div></div><div className="detail-metrics"><div><small>Attempts</small><strong>{selected.attempts}</strong></div><div><small>Severity</small><strong className="capitalize">{selected.severity}</strong></div><div><small>Scenario</small><strong>{selected.scenario.replaceAll('_',' ')}</strong></div></div><div className="detail-section"><div className="section-title">Payload <button className="text-btn" onClick={()=>navigator.clipboard?.writeText(JSON.stringify(selected.payload,null,2))}><Copy size={13}/> Copy JSON</button></div><pre>{JSON.stringify(selected.payload,null,2)}</pre></div><div className="detail-section"><div className="section-title">Resolution</div><p>{selected.resolution||'No resolution recorded yet.'}</p></div>{analysis&&<AnalysisPanel analysis={analysis}/>}<div className="drawer-actions"><button className="btn btn-secondary" disabled={busy} onClick={()=>analyze(selected)}><Sparkles size={15}/> {busy?'Analyzing...':'Analyze event'}</button>{selected.status==='needs_approval'&&<button className="btn btn-primary" disabled={busy} onClick={()=>approveRetry(selected)}><CheckCircle2 size={15}/> Approve retry</button>}</div></div></aside></div>}
    {toast&&<div className="toast"><CheckCircle2 size={16}/>{toast}<button onClick={()=>setToast('')}><X size={14}/></button></div>}
  </div>
}

function PageHeading({eyebrow,title,subtitle,action}:{eyebrow:string;title:string;subtitle:string;action?:React.ReactNode}) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>
}
function OverviewPage({overview,events,integrations,onRun,onSelect,onViewEvents}:{overview:Overview|null;events:EventItem[];integrations:Integration[];onRun:()=>void;onSelect:(e:EventItem)=>void;onViewEvents:()=>void}) {
  const stats=[{label:'Events received',value:overview?.total_events??0,sub:'Across all connectors',icon:Activity,trend:'Live',tone:'blue'},{label:'Successfully delivered',value:overview?.processed??0,sub:'Acknowledged by destination',icon:CheckCircle2,trend:`${overview?.success_rate??100}%`,tone:'green'},{label:'Needs attention',value:overview?.attention??0,sub:'Require operator review',icon:CircleAlert,trend:'Action needed',tone:'amber'},{label:'In progress',value:overview?.processing??0,sub:'Currently being handled',icon:RefreshCw,trend:'Live',tone:'violet'}]
  return <section><PageHeading eyebrow="OPERATIONAL OVERVIEW" title="Operational overview" subtitle="A live view of your integration activity." action={<button className="btn btn-primary" onClick={onRun}><Plus size={16}/> Run scenario</button>}/><div className="stats-grid">{stats.map(s=><div className="stat-card" key={s.label}><div className="stat-top"><span>{s.label}</span><div className={`stat-icon ${s.tone}`}><s.icon size={17}/></div></div><div className="stat-value">{s.value.toLocaleString()}</div><div className="stat-bottom"><span>{s.sub}</span><em className={s.tone}>{s.trend}</em></div></div>)}</div><div className="overview-grid"><div className="panel chart-panel"><Suspense fallback={<div className="chart-loading">Loading chart...</div>}><EventThroughput data={overview?.trend || []}/></Suspense></div><div className="panel integration-panel"><div className="panel-heading"><div><h3>Integration health</h3><p>Connected services</p></div><span className="icon-btn"><MoreHorizontal size={18}/></span></div><div className="health-score"><div className="health-ring"><strong>{integrations.filter(i=>i.kind!=='Assistant'&&i.status==='connected').length}/{integrations.filter(i=>i.kind!=='Assistant').length||2}</strong><small>online</small></div><div><strong>Connector status</strong><p>Health reflects the latest simulated delivery outcomes.</p></div></div><div className="health-list">{integrations.map(i=><div className="health-item" key={i.id}><span className={`health-dot ${i.status}`}/><span>{i.name}</span><small>{i.status}</small></div>)}</div></div></div><div className="panel events-panel"><div className="panel-heading"><div><h3>Recent events</h3><p>Latest activity across your event pipeline</p></div><button className="text-btn" onClick={onViewEvents}>View all events <ArrowUpRight size={14}/></button></div><EventTable events={events.slice(0,5)} onSelect={onSelect}/></div><div className="bottom-grid"><div className="panel quick-panel"><div className="panel-heading"><div><h3>Explore scenarios</h3><p>See how RelayOps handles common integration issues.</p></div><Zap size={18}/></div><div className="quick-scenarios"><span>Destination outage</span><span>Invalid payload</span><span>Duplicate event</span><span>Delayed response</span></div></div><div className="panel tip-panel"><div className="tip-icon"><Sparkles size={18}/></div><div><strong>AI-assisted operations</strong><p>Generate a clear explanation and recommended next steps for any event.</p></div></div></div></section>
}
function EventTable({events,onSelect}:{events:EventItem[];onSelect:(e:EventItem)=>void}) {
  return <div className="table-wrap"><table><thead><tr><th>EVENT</th><th>SOURCE to DESTINATION</th><th>STATUS</th><th>ATTEMPTS</th><th>TIME</th><th/></tr></thead><tbody>{events.length===0?<tr><td colSpan={6} className="empty-state">No events yet. Run a scenario to populate the event monitor.</td></tr>:events.map(e=><tr key={e.id} onClick={()=>onSelect(e)}><td><div className="event-name"><span className={`severity-mark ${e.severity}`}/><div><strong>{e.event_type}</strong><small>{e.summary}</small></div></div></td><td><span className="route-text">{e.source} <ArrowUpRight size={12}/> {e.destination}</span></td><td><Status value={e.status}/></td><td className="attempt-count">{e.attempts}</td><td className="time-cell">{timeAgo(e.created_at)}</td><td><span className="icon-btn"><MoreHorizontal size={17}/></span></td></tr>)}</tbody></table></div>
}
function AnalysisPanel({analysis}:{analysis:Analysis}) {
  return <div className="analysis-panel"><div className="analysis-heading"><div className="ai-mini"><Sparkles size={15}/></div><div><strong>{analysis.headline}</strong><small>Generated with {analysis.mode}</small></div><span className="analysis-tag">{analysis.mode === "llm" ? "AI INSIGHT" : "RULE-BASED INSIGHT"}</span></div><p>{analysis.explanation}</p><strong className="recommend-label">Recommended next steps</strong><ul>{analysis.recommended_actions.map((a,i)=><li key={i}>{a}</li>)}</ul><div className="risk-note"><ShieldCheck size={15}/>{analysis.risk_note}</div></div>
}
export default App
