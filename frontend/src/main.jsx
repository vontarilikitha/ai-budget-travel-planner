import React,{useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'

const defaults={destination:'chicago',start_date:'2027-04-15',days:3,travelers:2,budget:850,round_trip:0,lodging:'economy',pace:'balanced',interests:['culture','landmarks'],mode:'demo'}
const costNames={lodging:'Lodging',meals:'Meals',local_transport:'Local transport',round_trip:'Round-trip allowance',activities:'Activities',reserve:'Contingency (10%)'}
const colors={lodging:'#527e93',meals:'#e6a468',local_transport:'#8aa785',round_trip:'#ae9bc4',activities:'#d26955',reserve:'#92a8b6'}
const interests=['culture','outdoors','food','shopping','landmarks']
const ic={culture:'Culture',outdoors:'Outdoors',food:'Food',shopping:'Shopping',landmarks:'Landmarks'}
const dollars=c=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(c/100)
const dateLabel=s=>new Date(s+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})
async function api(path,options={}){let r=await fetch('/api'+path,options);let data=await r.json();if(!r.ok)throw Error(Array.isArray(data.detail)?data.detail.map(x=>x.msg).join('; '):data.detail||'Unable to generate itinerary.');return data}
function exportJson(plan){let url=URL.createObjectURL(new Blob([JSON.stringify(plan,null,2)],{type:'application/json'}));let a=document.createElement('a');a.href=url;a.download='travel-plan.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function App(){
 const [form,setForm]=useState(defaults),[destinations,setDestinations]=useState([]),[aiConfigured,setAI]=useState(false),[plan,setPlan]=useState(null),[busy,setBusy]=useState(false),[err,setErr]=useState(''),[tab,setTab]=useState('itinerary'),[dirty,setDirty]=useState(false)
 const started=useRef(false)
 async function generate(req=form){setBusy(true);setErr('');setTab('itinerary');setPlan(null)
  try{const output=await api('/plan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(req)});setPlan(output);setDirty(false)}
  catch(e){setErr(e.message)}finally{setBusy(false)}
 }
 useEffect(()=>{if(started.current)return;started.current=true;api('/destinations').then(r=>setDestinations(r.destinations)).catch(e=>setErr(e.message));api('/health').then(r=>setAI(r.ai_configured)).catch(()=>{});generate(defaults)},[])
 function edit(k,v){setForm(old=>({...old,[k]:v}));setDirty(true)}
 function demo(budget){const req={...defaults,budget};setForm(req);generate(req)}
 function toggle(i){edit('interests',form.interests.includes(i)?form.interests.filter(x=>x!==i):[...form.interests,i])}
 function numberInput(k,label,min,max){return <label className="field">{label}<input type="number" min={min} max={max} step="1" required value={form[k]} onChange={e=>edit(k,e.target.value===''?'':Number(e.target.value))}/></label>}
 const cat=destinations.find(d=>d.id===form.destination)
 return <><header className="nav"><div className="navinner"><div className="brand"><div className="brandIcon">↗</div><div>AI Budget Travel Planner<small>Budget itinerary planner</small></div></div><div className="navright"><span className="navmode"><i/> Local demo catalog</span><a href="/docs" target="_blank" rel="noreferrer">API reference ↗</a></div></div></header>
 <main>
 <section className="intro"><div><div className="kicker">PLAN WITH CONFIDENCE</div><h1>Make room for the journey.</h1><p>Build a day-by-day itinerary around a clear spending limit.</p></div><div className="notice"><strong>Illustrative estimates</strong><span>Fictional activity and cost allowances. No live prices or availability.</span></div></section>
 <div className="layout">
 <aside className="formcard">
 <div className="cardhead"><h2>Trip preferences</h2><p>Set the total budget for your traveling party.</p></div>
 <form onSubmit={e=>{e.preventDefault();generate()}}>
 <label className="field">Destination<select aria-label="Destination" value={form.destination} onChange={e=>edit('destination',e.target.value)}>{destinations.length?destinations.map(d=><option key={d.id} value={d.id}>{d.name}, {d.region}</option>):<option value="chicago">Chicago, Illinois</option>}</select></label>
 {cat&&<p className="destinationNote">{cat.description}</p>}
 <label className="field">Start date<input type="date" required min="2000-01-01" max="2090-12-31" value={form.start_date} onChange={e=>edit('start_date',e.target.value)}/></label>
 <div className="twocol">{numberInput('days','Days',1,7)}{numberInput('travelers','Travelers',1,6)}</div>
 <div className="formdivider"/>
 <label className="field">Total party budget <div className="moneyinput"><span>USD</span><input aria-label="Total party budget" type="number" min="1" max="100000" step="1" required value={form.budget} onChange={e=>edit('budget',e.target.value===''?'':Number(e.target.value))}/></div></label>
 {numberInput('round_trip','Round-trip travel allowance (USD, total)',0,100000)}
 <p className="hint">Enter your own travel estimate. Zero includes no airfare or intercity travel costs.</p>
 <div className="twocol"><label className="field">Lodging<select aria-label="Lodging" value={form.lodging} onChange={e=>edit('lodging',e.target.value)}><option value="economy">Economy</option><option value="standard">Standard</option></select></label><label className="field">Pace<select aria-label="Pace" value={form.pace} onChange={e=>edit('pace',e.target.value)}><option value="balanced">Balanced</option><option value="relaxed">Relaxed</option></select></label></div>
 <div className="formdivider"/>
 <label className="prefLabel">Interests</label><div className="chips">{interests.map(i=><button key={i} type="button" aria-pressed={form.interests.includes(i)} className={form.interests.includes(i)?'selected':''} onClick={()=>toggle(i)}>{ic[i]}</button>)}</div>
 <label className="field">Planning mode<select aria-label="Planning mode" value={form.mode} onChange={e=>edit('mode',e.target.value)}><option value="demo">Offline demo</option><option value="ai">Optional AI ranking {aiConfigured?'(configured)':'(not configured)'}</option></select></label>
 <p className="hint">{form.mode==='ai'?'Only catalog IDs and interests are sent to the optional model. If unavailable, the planner falls back to offline ranking.':'LangGraph runs locally. No API key required.'}</p>
 <button className="primary generate" type="submit" disabled={busy}>{busy?'Generating…':'Generate itinerary'}<span>→</span></button>
 </form><div className="samples"><strong>Try an example</strong><div><button disabled={busy} onClick={()=>demo(850)}>Balanced $850</button><button disabled={busy} onClick={()=>demo(620)}>Tight $620</button><button disabled={busy} onClick={()=>demo(250)}>Infeasible $250</button></div></div>
 </aside>
 <section className="output">
 {err&&<div className="error" role="alert">{err}</div>}
 {busy&&<div className="working">Building itinerary and checking the budget…</div>}
 {plan&&<>
 <div className="tripbanner"><div><span className="destinationLabel">YOUR ESTIMATED TRIP</span><h2>{plan.destination}</h2><p>{plan.request.days} days · {plan.request.travelers} traveler{plan.request.travelers===1?'':'s'} · {dateLabel(plan.request.start_date)}</p></div><button className="export" onClick={()=>exportJson(plan)}>↓ Export JSON</button></div>
 {dirty&&<div className="caution">Preferences changed. Generate a new itinerary to refresh these results.</div>}
 <div className="stats"><div><span>Party budget</span><strong>{dollars(plan.budget_cents)}</strong></div><div><span>Estimated total</span><strong>{dollars(plan.total_cents)}</strong></div><div className={plan.within_budget?'positive':'negative'}><span>{plan.within_budget?'Budget remaining':'Budget shortfall'}</span><strong>{dollars(Math.abs(plan.remaining_cents))}</strong></div></div>
 <div className={'budgetBox '+(plan.within_budget?'fit':'over')}><div className="budgetHeader"><span className="stateIcon">{plan.within_budget?'✓':'!'}</span><div><strong>{plan.within_budget?'Within estimated budget':'No feasible plan at this budget'}</strong><p>{plan.revised?(plan.within_budget?'Budget revision replaced paid activities while keeping fixed allowances.':'Even fixed allowances plus contingency exceed your budget.'):'Draft meets the budget, including a 10% contingency.'}</p></div></div><div className="track" role="progressbar" aria-label="Estimated budget used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100,Math.round(100*plan.total_cents/plan.budget_cents))}><div style={{width:Math.min(100,100*plan.total_cents/plan.budget_cents)+'%'}}/></div><div className="barlabels"><span>{Math.round(100*plan.total_cents/plan.budget_cents)}% of budget</span><span>{plan.revised?'Initial: '+dollars(plan.initial_total_cents):'Includes contingency'}</span></div></div>
 <div className="tabs" role="tablist" aria-label="Plan views">{[['itinerary','Day-by-day'],['budget','Cost breakdown'],['workflow','Workflow trace']].map(([id,label])=><button role="tab" aria-selected={tab===id} key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}>{label}</button>)}</div>
 {tab==='itinerary'&&<div className="view"><div className="sectiontitle"><h3>Itinerary</h3><span>{plan.nights} night{plan.nights===1?'':'s'} · {plan.rooms} room{plan.rooms===1?'':'s'}</span></div>
 {plan.within_budget?plan.days.map(d=><article className="daycard" key={d.day}><div className="dayhead"><div className="daynum">{d.day.toString().padStart(2,'0')}</div><div><h4>Day {d.day}</h4><p>{dateLabel(d.date)}</p></div><div className="daycost"><small>Activities · party</small><strong>{dollars(d.activities.reduce((s,x)=>s+x.party_cents,0))}</strong></div></div>{d.activities.length?d.activities.map(a=><div className="activity" key={a.id}><div className="activitydot" style={{background:colors.activities}}/><div><strong>{a.name}</strong><p>{ic[a.category]} · {a.description}</p></div><strong>{a.party_cents?dollars(a.party_cents):'Free allowance'}</strong></div>):<div className="freeTime">Flexible time — no additional activity allowance.</div>}</article>):<div className="noPlan"><strong>Adjust your trip inputs</strong><p>Increase the party budget or reduce the stay, travelers or lodging tier. No itinerary has been presented as feasible.</p><button onClick={()=>setTab('budget')}>See required allowances</button></div>}
 <p className="footnote">Meals, lodging, transport and contingency are shown separately in the cost breakdown. Activities are hypothetical, not verified venue recommendations.</p></div>}
 {tab==='budget'&&<div className="view costview"><div className="sectiontitle"><h3>Trip-wide allowances</h3><span>USD · all travelers</span></div><div className="stacked" role="img" aria-label="Breakdown of estimated spending">{Object.entries(plan.breakdown).filter(([,v])=>v>0).map(([k,v])=><div key={k} title={costNames[k]+': '+dollars(v)} style={{background:colors[k],width:(v/plan.total_cents*100)+'%'}}/>)}</div>{Object.entries(plan.breakdown).map(([k,v])=><div className="costrow" key={k}><i style={{background:colors[k]}}/><span>{costNames[k]}</span><strong>{dollars(v)}</strong></div>)}<div className="costtotal"><strong>Total estimated party cost</strong><strong>{dollars(plan.total_cents)}</strong></div><div className="sectiontitle"><h3>Planning assumptions</h3></div><ul className="limitations">{plan.limitations.map(x=><li key={x}>{x}</li>)}</ul></div>}
 {tab==='workflow'&&<div className="view"><div className="sectiontitle"><h3>LangGraph execution trace</h3><span>{plan.mode_used==='ai'?'AI ranking':plan.mode_used==='fallback'?'Fallback ranking':'Offline ranking'}</span></div><p className="workflowNote">{plan.ranking_note}</p><ol className="trace">{plan.trace.map((n,i)=><li key={i}><div className="traceNum">{i+1}</div><div><strong>{({estimate:'Estimate fixed costs',rank:'Rank catalog activities',draft:'Build itinerary draft',validate:'Validate budget',revise:'Revise activity selection',finish:'Return result'})[n.node]}</strong><p>{n.detail}</p></div></li>)}</ol></div>}
 </>}
 </section>
 </div><footer>Local portfolio demonstration · All travel allowances are fictional · No booking integration</footer></main></>}
createRoot(document.getElementById('root')).render(<App/>)
