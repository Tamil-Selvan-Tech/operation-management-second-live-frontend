import { useEffect, useMemo, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Clock3, Phone, Search, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { LinkExistingLeadPopup } from '../components/CallingExperience'
import '../styles/SaveForLaterPage.css'

const STORAGE_KEY = 'cispro.sales-crm.saved-calls.v1'
const PAGE_SIZE = 5

function readSavedCalls() {
  try { const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]'); return Array.isArray(value) ? value : [] } catch { return [] }
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

function formatDuration(seconds) {
  const value = Number(seconds) || 0
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`
}

function SavedCallDetails({ call, onClose, onAddLead, onAddExistingLead }) {
  return <div className="saved-call-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className="saved-call-modal" role="dialog" aria-modal="true" aria-labelledby="saved-call-details-title">
      <button type="button" className="saved-call-modal-close" onClick={onClose} aria-label="Close"><X size={18} /></button>
      <p className="eyebrow">SAVED CALL · NEW LEAD</p><h2 id="saved-call-details-title">{call.name || 'Unknown Caller'}</h2>
      <div className="saved-call-detail-grid"><div><span>Phone Number</span><strong>{call.phone}</strong></div><div><span>Call Direction</span><strong>{call.direction} Call</strong></div><div><span>Call Date</span><strong>{formatDate(call.callDate)}</strong></div><div><span>Call Time</span><strong>{call.callTime || '—'}</strong></div><div><span>Call Duration</span><strong>{formatDuration(call.duration)}</strong></div><div><span>Lead Type</span><strong>New Lead</strong></div></div>
      <div className="saved-call-summary"><span>Call Summary</span><p>{call.summary || 'No call summary available.'}</p></div>
      <div className="saved-call-recording"><Phone size={17} /><span><strong>Call Recording</strong>{call.recording ? 'Available' : 'No Recording Available'}</span></div>
      <div className="saved-call-detail-actions"><button type="button" className="saved-call-primary-button" onClick={onAddLead}>Add Lead</button><button type="button" className="saved-call-secondary-button" onClick={onAddExistingLead}>Add Existing Lead</button></div>
    </section>
  </div>
}

function SavedExistingLeadDetails({ lead, call, onClose, onAddFollowUp }) {
  return <div className="saved-call-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className="saved-call-modal" role="dialog" aria-modal="true" aria-labelledby="saved-existing-lead-title">
      <button type="button" className="saved-call-modal-close" onClick={onClose} aria-label="Close"><X size={18} /></button>
      <p className="eyebrow">EXISTING LEAD · SELECTED LEAD</p><h2 id="saved-existing-lead-title">{lead.studentName}</h2><p className="saved-call-modal-subtitle">{lead.leadId} · {lead.phoneNumber}</p>
      <div className="saved-call-detail-grid"><div><span>Lead Name</span><strong>{lead.studentName}</strong></div><div><span>Lead ID</span><strong>{lead.leadId}</strong></div><div><span>Phone Number</span><strong>{lead.phoneNumber}</strong></div><div><span>Course Name</span><strong>{lead.course?.name || '—'}</strong></div><div><span>Lead Priority</span><strong>{lead.stage === 'HOT' ? 'High' : 'Normal'}</strong></div><div><span>Current Status</span><strong>{String(lead.status || '—').replaceAll('_', ' ')}</strong></div><div><span>Last Call Date</span><strong>{formatDate(call.callDate)}</strong></div><div><span>Last Call Time</span><strong>{call.callTime || '—'}</strong></div><div><span>Last Call Duration</span><strong>{formatDuration(call.duration)}</strong></div></div>
      <div className="saved-call-summary"><span>Previous Call Summary</span><p>{call.summary || 'No previous call summary available.'}</p></div><div className="saved-call-recording"><Phone size={17} /><span><strong>Previous Call Recording</strong>No Recording Available</span></div>
      <div className="saved-call-detail-actions"><button type="button" className="saved-call-primary-button" onClick={() => onAddFollowUp(lead)}>Add Follow-up</button><button type="button" className="saved-call-secondary-button" onClick={onClose}>Close</button></div>
    </section>
  </div>
}

export function SaveForLaterPage() {
  const navigate = useNavigate()
  const [calls, setCalls] = useState(readSavedCalls)
  const [search, setSearch] = useState('')
  const [direction, setDirection] = useState('ALL')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const [selectedCall, setSelectedCall] = useState(null)
  const [linkLeadOpen, setLinkLeadOpen] = useState(false)
  const [linkScenario, setLinkScenario] = useState(null)
  const [selectedExistingLead, setSelectedExistingLead] = useState(null)
  const [selectedExistingCall, setSelectedExistingCall] = useState(null)

  useEffect(() => { const onStorage = () => setCalls(readSavedCalls()); window.addEventListener('storage', onStorage); return () => window.removeEventListener('storage', onStorage) }, [])
  const filteredCalls = useMemo(() => calls.filter((call) => {
    const term = search.trim().toLowerCase()
    const matchesSearch = !term || [call.name, call.phone, call.leadType, call.direction].some((value) => String(value || '').toLowerCase().includes(term))
    const matchesDirection = direction === 'ALL' || call.direction.toUpperCase() === direction
    const matchesFrom = !fromDate || String(call.callDate || '') >= fromDate
    const matchesTo = !toDate || String(call.callDate || '') <= toDate
    return matchesSearch && matchesDirection && matchesFrom && matchesTo
  }), [calls, direction, fromDate, search, toDate])
  const totalPages = Math.max(1, Math.ceil(filteredCalls.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const visibleCalls = filteredCalls.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
  const updateFilter = (setter, value) => { setter(value); setPage(1) }
  const openAddLead = () => { setSelectedCall(null); navigate('/dashboard/sales-admin/leads', { state: { openCreate: true } }) }
  const openAddExistingLead = () => { setSelectedExistingLead(null); setSelectedExistingCall(null); setLinkScenario(selectedCall); setSelectedCall(null); setLinkLeadOpen(true) }
  const openFollowUp = (lead) => { setLinkLeadOpen(false); setLinkScenario(null); setSelectedExistingLead(null); setSelectedExistingCall(null); navigate('/dashboard/sales-admin/leads', { state: { openFollowUp: true, lead } }) }

  return <section className="save-later-page">
    <header className="save-later-header"><div><button type="button" className="save-later-back" onClick={() => navigate('/dashboard/sales-admin/leads')}><ChevronLeft size={17} /> Back to Lead Management</button><p className="eyebrow">SALES CRM · CALL QUEUE</p><h1>Save for Later</h1><p>Review new-lead calls that were intentionally saved for a later action.</p></div><span className="save-later-count">{filteredCalls.length} saved call{filteredCalls.length === 1 ? '' : 's'}</span></header>
    <section className="save-later-filters" aria-label="Saved call filters"><label className="save-later-search"><Search size={17} /><input value={search} onChange={(event) => updateFilter(setSearch, event.target.value)} placeholder="Search caller or phone number" aria-label="Search saved calls" /></label><label><span>Direction</span><select value={direction} onChange={(event) => updateFilter(setDirection, event.target.value)}><option value="ALL">All Directions</option><option value="INCOMING">Incoming</option><option value="OUTGOING">Outgoing</option></select></label><label><span>From date</span><div className="save-later-date-input"><CalendarDays size={15} /><input type="date" value={fromDate} onChange={(event) => updateFilter(setFromDate, event.target.value)} /></div></label><label><span>To date</span><div className="save-later-date-input"><CalendarDays size={15} /><input type="date" value={toDate} onChange={(event) => updateFilter(setToDate, event.target.value)} /></div></label></section>
    <section className="save-later-table-card"><div className="save-later-table-scroll"><table className="save-later-table"><thead><tr><th>Caller</th><th>Phone Number</th><th>Lead Type</th><th>Direction</th><th>Call Date</th><th>Call Time</th><th>Duration</th><th>Action</th></tr></thead><tbody>{visibleCalls.length ? visibleCalls.map((call) => <tr key={call.id}><td><strong>{call.name || 'Unknown Caller'}</strong></td><td>{call.phone}</td><td><span className="save-later-lead-badge">New Lead</span></td><td><span className={`save-later-direction-badge ${call.direction.toLowerCase()}`}>{call.direction === 'Incoming' ? <ArrowDownLeft size={14} /> : <ArrowUpRight size={14} />}{call.direction}</span></td><td>{formatDate(call.callDate)}</td><td>{call.callTime || '—'}</td><td><span className="save-later-duration"><Clock3 size={14} />{formatDuration(call.duration)}</span></td><td><button type="button" className="save-later-view-button" onClick={() => setSelectedCall(call)}>View Details</button></td></tr>) : <tr><td colSpan="8" className="save-later-empty">No saved calls match the selected filters.</td></tr>}</tbody></table></div><div className="save-later-pagination"><span>Showing {filteredCalls.length ? (safePage - 1) * PAGE_SIZE + 1 : 0}-{Math.min(safePage * PAGE_SIZE, filteredCalls.length)} of {filteredCalls.length}</span><div><button type="button" disabled={safePage <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}><ChevronLeft size={15} /></button><strong>Page {safePage} of {totalPages}</strong><button type="button" disabled={safePage >= totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))}><ChevronRight size={15} /></button></div></div></section>
    {selectedCall ? <SavedCallDetails call={selectedCall} onClose={() => setSelectedCall(null)} onAddLead={openAddLead} onAddExistingLead={openAddExistingLead} /> : null}
    {linkLeadOpen && linkScenario ? <LinkExistingLeadPopup scenario={linkScenario} duration={linkScenario.duration} onClose={() => { setLinkLeadOpen(false); setLinkScenario(null) }} onSelect={(lead) => { setSelectedExistingCall(linkScenario); setLinkLeadOpen(false); setLinkScenario(null); setSelectedExistingLead(lead) }} /> : null}
    {selectedExistingLead && selectedExistingCall ? <SavedExistingLeadDetails lead={selectedExistingLead} call={selectedExistingCall} onClose={() => { setSelectedExistingLead(null); setSelectedExistingCall(null) }} onAddFollowUp={openFollowUp} /> : null}
  </section>
}

