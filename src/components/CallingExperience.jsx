import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowDownLeft, ArrowUpRight, Check, Clock3, Link2, Phone, PhoneCall, Save, UserRound, X } from 'lucide-react'

const MOCK_EXISTING_LEAD = {
  id: 'calling-demo-lead-0418',
  isCallingDemo: true,
  leadId: 'LD-2026-0418',
  studentName: 'Ananya Sharma',
  phoneNumber: '+91 98450 11234',
  course: { name: 'CISPRO Professional Program' },
  stage: 'HOT',
  status: 'INTERESTED',
  branch: { branchName: 'Coimbatore Main Branch' },
}

const SCENARIOS = [
  { id: 'new-incoming', type: 'New Lead', direction: 'Incoming', name: 'New Caller', phone: '+91 98765 43210', summary: 'A new caller enquired about the next available CISPRO Professional Program batch.' },
  { id: 'new-outgoing', type: 'New Lead', direction: 'Outgoing', name: 'New Contact', phone: '+91 91234 56789', summary: 'New contact reached from the outbound enquiry list. Interested in course details and fees.' },
  { id: 'existing-incoming', type: 'Existing Lead', direction: 'Incoming', ...MOCK_EXISTING_LEAD, summary: 'Ananya confirmed continued interest and asked for a callback after reviewing the course schedule.' },
  { id: 'existing-outgoing', type: 'Existing Lead', direction: 'Outgoing', ...MOCK_EXISTING_LEAD, summary: 'Follow-up call connected. Ananya is comparing weekend and weekday training options.' },
]

function formatDuration(seconds) {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

function ScenarioIcon({ direction }) {
  return direction === 'Incoming' ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />
}

function Field({ label, value }) {
  return <div className="calling-field"><span>{label}</span><strong>{value || '—'}</strong></div>
}

function LeadDetailPopup({ lead, incomingNumber, summary, duration, onClose, onAddFollowUp, onSave }) {
  const [saved, setSaved] = useState(false)
  const handleAddFollowUp = () => {
    onClose()
    window.setTimeout(() => onAddFollowUp(lead), 0)
  }
  return <div className="calling-popup-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className="calling-popup" role="dialog" aria-modal="true" aria-labelledby="calling-lead-popup-title">
      <button type="button" className="calling-popup-close" onClick={onClose} aria-label="Close"><X size={18} /></button>
      <p className="eyebrow">EXISTING LEAD · CALL RECORD</p><h3 id="calling-lead-popup-title">{lead.studentName}</h3><p className="calling-popup-subtitle">{lead.leadId} · {lead.phoneNumber}</p>
      <div className="calling-popup-grid"><Field label="Lead ID" value={lead.leadId} /><Field label="Customer Name" value={lead.studentName} /><Field label="Course" value={lead.course?.name} /><Field label="Priority" value={lead.stage === 'HOT' ? 'High' : 'Normal'} /><Field label="Status" value={lead.status?.replaceAll('_', ' ')} /><Field label="Existing Phone Number" value={lead.phoneNumber} /><Field label="Incoming Caller Number" value={incomingNumber} /><Field label="Call Duration" value={formatDuration(duration)} /></div>
      <div className="calling-popup-summary"><span>Last Call Summary</span><p>{summary}</p></div>
      <div className="calling-recording-state"><PhoneCall size={16} /><span><strong>Recording</strong>No Recording Available</span></div>
      <div className="calling-popup-actions"><button type="button" className="calling-primary-button" onClick={handleAddFollowUp}><PhoneCall size={16} /> Add Follow-up</button><button type="button" className="calling-secondary-button" onClick={() => { setSaved(true); onSave() }}><Save size={16} /> Save Call Record</button></div>
      {saved ? <p className="calling-saved-status"><Check size={15} /> Call Record Saved</p> : null}
    </section>
  </div>
}

export function LinkExistingLeadPopup({ scenario, duration, onClose, onSelect }) {
  const [query, setQuery] = useState(scenario.phone || scenario.phoneNumber || '')
  const normalized = query.trim().toLowerCase()
  const matches = !normalized || normalized === String(scenario.phone || scenario.phoneNumber || '').toLowerCase() || MOCK_EXISTING_LEAD.leadId.toLowerCase().includes(normalized) || MOCK_EXISTING_LEAD.phoneNumber.toLowerCase().includes(normalized) || MOCK_EXISTING_LEAD.studentName.toLowerCase().includes(normalized) ? [MOCK_EXISTING_LEAD] : []
  return <div className="calling-popup-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className="calling-popup calling-search-popup" role="dialog" aria-modal="true" aria-labelledby="calling-search-title">
      <button type="button" className="calling-popup-close" onClick={onClose} aria-label="Close"><X size={18} /></button>
      <p className="eyebrow">NEW LEAD · LINK EXISTING LEAD</p><h3 id="calling-search-title">Search existing lead</h3><p className="calling-popup-subtitle">Search by Lead ID, lead name or phone number. The caller number is prefilled.</p>
      <label className="calling-search-label">Lead ID, Name or Phone Number<input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search Lead ID, name or phone" /></label>
      <div className="calling-search-results">{matches.length ? matches.map((lead) => <button type="button" className="calling-search-result" key={lead.id} onClick={() => onSelect(lead)}><span className="calling-search-avatar">{lead.studentName.slice(0, 1)}</span><span><strong>{lead.studentName}</strong><small>{lead.leadId} · {lead.phoneNumber}</small></span><Link2 size={16} /></button>) : <p className="calling-search-empty">No matching lead found. Try Lead ID, name or phone number.</p>}</div>
      <div className="calling-search-footer"><span>Call duration: {formatDuration(duration)}</span><button type="button" className="calling-quiet-button" onClick={onClose}>Cancel</button></div>
    </section>
  </div>
}

function CallSummary({ scenario, duration, onAddLead, onLinkLead, onSave }) {
  return <div className="calling-summary">
    <div className="calling-summary-heading"><span className="calling-ended-icon"><Check size={17} /></span><div><strong>Call Ended</strong><span>Call activity is ready to be reviewed</span></div></div>
    <div className="calling-summary-grid"><Field label="Customer" value={scenario.name} /><Field label="Phone Number" value={scenario.phone} /><Field label="Call Direction" value={scenario.direction} /><Field label="Total Call Duration" value={formatDuration(duration)} /></div>
    <div className="calling-ai-summary"><span>AI call summary</span><p>{scenario.summary}</p></div>
    <div className="calling-actions">
      {scenario.type === 'Existing Lead' ? <><button type="button" className="calling-primary-button" onClick={onLinkLead}><UserRound size={16} /> View Details</button><button type="button" className="calling-secondary-button" onClick={onAddLead}><PhoneCall size={16} /> Add Follow-up</button></> : <><button type="button" className="calling-primary-button" onClick={onAddLead}><UserRound size={16} /> Add New Lead</button><button type="button" className="calling-secondary-button" onClick={onLinkLead}><Link2 size={16} /> Link Existing Lead</button></>}
      <button type="button" className="calling-quiet-button" onClick={onSave}><Save size={16} /> Save {scenario.type === 'Existing Lead' ? 'Call Summary' : 'for Later'}</button>
    </div>
  </div>
}

function ScenarioCard({ scenario, onAddLead, onAddFollowUp }) {
  const navigate = useNavigate()
  const [ended, setEnded] = useState(false)
  const [duration, setDuration] = useState(0)
  const [saved, setSaved] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkedLead, setLinkedLead] = useState(null)

  useEffect(() => {
    if (ended) return undefined
    const timer = window.setInterval(() => setDuration((value) => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [ended])

  const save = () => {
    if (scenario.type !== 'New Lead') { setSaved(true); return }
    const now = new Date()
    const savedCall = { ...scenario, id: `saved-call-${Date.now()}`, name: 'Unknown Caller', duration, callDate: now.toISOString().slice(0, 10), callTime: now.toTimeString().slice(0, 5), recording: null }
    const existing = JSON.parse(window.localStorage.getItem('cispro.sales-crm.saved-calls.v1') || '[]')
    window.localStorage.setItem('cispro.sales-crm.saved-calls.v1', JSON.stringify([savedCall, ...existing]))
    navigate('/dashboard/sales-admin/save-for-later')
  }
  const action = scenario.type === 'Existing Lead' ? () => setDetailsOpen(true) : onAddLead
  const popupLead = linkedLead || scenario
  const openFollowUp = (lead) => onAddFollowUp(lead)

  return <article className={`calling-card ${ended ? 'is-ended' : 'is-live'}`}>
    <div className="calling-card-top"><div className="calling-card-label"><span className={`calling-direction-icon ${scenario.type === 'Existing Lead' ? 'existing' : 'new'} ${scenario.direction.toLowerCase()}`}><UserRound size={27} /></span><div className="calling-person-copy"><div className="calling-card-identity"><span className={`calling-eyebrow calling-lead-badge ${scenario.type === 'Existing Lead' ? 'existing' : 'new'}`}>{scenario.type}</span>{scenario.type === 'Existing Lead' ? <span className="calling-lead-id">{scenario.leadId}</span> : null}</div><h3>{scenario.type === 'New Lead' ? 'Unknown Caller' : (scenario.name || scenario.studentName)}</h3><p className="calling-phone-number"><Phone size={17} />{scenario.phone || scenario.phoneNumber}</p></div></div><div className="calling-status-stack"><span className={`calling-direction-badge ${scenario.direction.toLowerCase()}`}><ScenarioIcon direction={scenario.direction} />{scenario.direction} Call</span><span className="calling-status-pill"><i />Connected</span></div></div>
    {scenario.type === 'Existing Lead' ? <div className="calling-lead-details"><span className="calling-course-badge">{scenario.course?.name}</span><span className="calling-priority-badge">{scenario.stage === 'HOT' ? 'High priority' : 'Normal priority'}</span><span className="calling-status-badge">{scenario.status?.replaceAll('_', ' ')}</span></div> : null}
    {!ended ? <div className="calling-live-row"><span><i className="calling-live-dot" />Call in Progress</span><strong><Clock3 size={15} /> {formatDuration(duration)}</strong></div> : <CallSummary scenario={scenario} duration={duration} onAddLead={scenario.type === 'Existing Lead' ? () => openFollowUp(scenario) : onAddLead} onLinkLead={scenario.type === 'Existing Lead' ? action : () => setLinkOpen(true)} onSave={save} />}
    {!ended ? <div className="calling-card-actions">{scenario.type === 'Existing Lead' ? <button type="button" className="calling-secondary-button" onClick={() => setDetailsOpen(true)}>View details</button> : <button type="button" className="calling-secondary-button" onClick={onAddLead}><UserRound size={18} /> Save as lead</button>}<button type="button" className="calling-end-button" onClick={() => setEnded(true)}><Phone size={18} /> End call</button></div> : <div className="calling-ended-footer">{saved ? <span><Check size={15} /> Call activity saved locally for this prototype.</span> : <span>Call ended successfully. Choose an action above.</span>}<button type="button" className="calling-reset-button" onClick={() => { setEnded(false); setDuration(0); setSaved(false); setDetailsOpen(false); setLinkOpen(false); setLinkedLead(null) }}><X size={14} /> Reset demo</button></div>}
    {detailsOpen ? <LeadDetailPopup lead={popupLead} incomingNumber={scenario.phone} summary={scenario.summary} duration={duration} onClose={() => setDetailsOpen(false)} onAddFollowUp={openFollowUp} onSave={() => setSaved(true)} /> : null}
    {linkOpen ? <LinkExistingLeadPopup scenario={scenario} duration={duration} onClose={() => setLinkOpen(false)} onSelect={(lead) => { setLinkedLead(lead); setLinkOpen(false); setDetailsOpen(true) }} /> : null}
  </article>
}

export function CallingExperience({ onAddLead, onViewDetails, onAddFollowUp }) {
  const [selectedId, setSelectedId] = useState(SCENARIOS[0].id)
  const selectedScenario = SCENARIOS.find((scenario) => scenario.id === selectedId) || SCENARIOS[0]
  return <section className="calling-experience" aria-labelledby="calling-experience-title">
    <div className="calling-experience-header"><div><p className="eyebrow">CALLING WORKSPACE · FRONTEND DEMO</p><h2 id="calling-experience-title">Calling UI testing mode</h2><p>Select a scenario to preview the reusable live call experience.</p></div><span className="calling-demo-badge"><span /> Simulated call states</span></div>
    <div className="calling-scenario-picker" role="group" aria-label="Calling UI test scenarios">{SCENARIOS.map((scenario) => <button key={scenario.id} type="button" className={`calling-scenario-button ${selectedId === scenario.id ? 'is-selected' : ''}`} onClick={() => setSelectedId(scenario.id)} aria-pressed={selectedId === scenario.id}><ScenarioIcon direction={scenario.direction} /><span>{scenario.type}<small>{scenario.direction} Call</small></span></button>)}</div>
    <ScenarioCard key={selectedScenario.id} scenario={selectedScenario} onAddLead={onAddLead} onViewDetails={onViewDetails} onAddFollowUp={onAddFollowUp} />
  </section>
}

