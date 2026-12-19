import { useMemo, useState } from 'react'
import { CheckCircle2, Clock3, Download, FileAudio, Headphones, Minus, Pause, PhoneIncoming, PhoneOutgoing, Play, Plus, Search, Sparkles } from 'lucide-react'

const DEMO_RECORDINGS = [
  {
    id: 'CALL-9084', leadId: 'CISLEAVN117', student: 'Nilan Sample', phone: '+91 90000 01015', agent: 'Vinoth', type: 'Outgoing', date: '03 Dec 2026', time: '10:42 AM', duration: '08m 34s', seconds: 514, status: 'Ready', outcome: 'Follow-up Required', sentiment: 'Positive', nextFollowUp: '05 Dec 2026', summary: 'Student is interested in the MERN stack weekend batch and asked for the fee plan and next available start date.', highlights: ['Weekend batch preferred', 'Requested fee plan', 'Follow-up scheduled for 05 Dec'], transcript: [['00:12', 'Vinoth', 'Hello Nilan, I am calling from Cispro Training.'], ['01:28', 'Nilan Sample', 'I would like to know about the weekend MERN batch.'], ['05:46', 'Vinoth', 'I will share the fee plan and call you on Friday.']],
  },
  {
    id: 'CALL-9081', leadId: 'CISLEAVN116', student: 'Meera Sample', phone: '+91 90000 01014', agent: 'Vinoth', type: 'Incoming', date: '02 Dec 2026', time: '03:18 PM', duration: '05m 12s', seconds: 312, status: 'Ready', outcome: 'Interested', sentiment: 'Very Positive', nextFollowUp: '06 Dec 2026', summary: 'Incoming call from Meera about UI UX Design Fundamentals. She requested a counsellor callback and syllabus details.', highlights: ['Asked for syllabus', 'Requested counsellor callback', 'High purchase intent'], transcript: [['00:08', 'Meera Sample', 'Can you send the complete syllabus today?'], ['02:10', 'Vinoth', 'Yes, I will send it and arrange a counsellor callback.']],
  },
  {
    id: 'CALL-9079', leadId: 'CISLEAVN117', student: 'Nilan Sample', phone: '+91 90000 01015', agent: 'Vinoth', type: 'Outgoing', date: '02 Dec 2026', time: '01:06 PM', duration: '04m 02s', seconds: 242, status: 'Ready', outcome: 'Connected', sentiment: 'Positive', nextFollowUp: '05 Dec 2026', summary: 'First conversation with Nilan. The student confirmed interest and asked for a callback after discussing the schedule at home.', highlights: ['Initial counselling call', 'Asked about timings'], transcript: [['00:18', 'Vinoth', 'Is this a good time to discuss the course?'], ['02:42', 'Nilan Sample', 'Yes, please send me the schedule.']],
  },
  {
    id: 'CALL-9077', leadId: 'CISLEAVN115', student: 'Kevin Sample', phone: '+91 90000 01013', agent: 'Janani', type: 'Outgoing', date: '01 Dec 2026', time: '11:05 AM', duration: '—', seconds: 0, status: 'Processing', outcome: 'Processing', sentiment: '—', nextFollowUp: '—', summary: 'The call recording is being processed. Analysis will be available shortly.', highlights: [], transcript: [],
  },
  {
    id: 'CALL-9068', leadId: 'CISLEAVN109', student: 'Lakshmi Menon', phone: '+91 91000 00009', agent: 'Janani', type: 'Incoming', date: '29 Nov 2026', time: '04:26 PM', duration: '—', seconds: 0, status: 'Unavailable', outcome: 'Missed Call', sentiment: '—', nextFollowUp: '30 Nov 2026', summary: 'No recording was captured for this missed call. A follow-up task is still available from the lead record.', highlights: [], transcript: [],
  },
]

const formatDuration = (seconds) => seconds ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : '0:00'

export function MonthlyReportCallRecordings() {
  const [type, setType] = useState('All')
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState(null)
  const [selectedHistoryId, setSelectedHistoryId] = useState(null)
  const [playing, setPlaying] = useState(null)
  const [downloaded, setDownloaded] = useState([])

  const visible = useMemo(() => DEMO_RECORDINGS.filter((recording) => {
    const matchesType = type === 'All' || recording.type === type
    const needle = query.trim().toLowerCase()
    const matchesSearch = !needle || [recording.id, recording.leadId, recording.student, recording.agent, recording.phone].some((value) => value.toLowerCase().includes(needle))
    return matchesType && matchesSearch
  }), [query, type])

  const ready = visible.filter((item) => item.status === 'Ready')
  const totalSeconds = ready.reduce((sum, item) => sum + item.seconds, 0)

  const toggleDownload = (id) => setDownloaded((current) => current.includes(id) ? current : [...current, id])

  return <section className="monthly-call-recordings" aria-labelledby="monthly-call-recordings-title">
    {!selectedHistoryId ? <div className="monthly-call-recordings-heading">
      <div><p className="eyebrow">CALL INTELLIGENCE</p><h2 id="monthly-call-recordings-title">Call recordings &amp; history</h2><p>Review dummy call audio, outcomes, sentiment and conversation notes alongside this month&apos;s lead report.</p></div>
      <span className="monthly-call-recordings-demo"><Sparkles size={15} /> Demo data</span>
    </div> : null}

    {!selectedHistoryId ? <div className="monthly-call-recording-metrics">
      <article><span className="monthly-call-recording-metric-icon is-blue"><FileAudio size={18} /></span><div><small>Total recordings</small><strong>{visible.length}</strong><em>In selected view</em></div></article>
      <article><span className="monthly-call-recording-metric-icon is-purple"><Clock3 size={18} /></span><div><small>Total duration</small><strong>{Math.floor(totalSeconds / 60)}m {totalSeconds % 60}s</strong><em>Ready recordings</em></div></article>
      <article><span className="monthly-call-recording-metric-icon is-green"><CheckCircle2 size={18} /></span><div><small>Connected calls</small><strong>{ready.length}</strong><em>{ready.length ? Math.round((ready.length / Math.max(visible.length, 1)) * 100) : 0}% of selected calls</em></div></article>
      <article><span className="monthly-call-recording-metric-icon is-amber"><PhoneIncoming size={18} /></span><div><small>Incoming calls</small><strong>{visible.filter((item) => item.type === 'Incoming').length}</strong><em>From all channels</em></div></article>
      <article><span className="monthly-call-recording-metric-icon is-red"><Headphones size={18} /></span><div><small>Needs review</small><strong>{visible.filter((item) => item.status !== 'Ready').length}</strong><em>Processing or unavailable</em></div></article>
    </div> : null}

    {!selectedHistoryId ? <div className="monthly-call-recording-filters">
      <div className="monthly-call-recording-filter-pills" role="tablist" aria-label="Call type filter">{['All', 'Incoming', 'Outgoing'].map((option) => <button key={option} type="button" className={type === option ? 'is-active' : ''} onClick={() => setType(option)} role="tab" aria-selected={type === option}>{option === 'Incoming' ? <PhoneIncoming size={15} /> : option === 'Outgoing' ? <PhoneOutgoing size={15} /> : <FileAudio size={15} />}{option} <span>{option === 'All' ? DEMO_RECORDINGS.length : DEMO_RECORDINGS.filter((item) => item.type === option).length}</span></button>)}</div>
      <label className="monthly-call-recording-search"><Search size={16} /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search call ID or lead" aria-label="Search call recordings" /></label>
    </div> : null}

    {selectedHistoryId ? <div className="monthly-call-recording-detail-heading"><button type="button" onClick={() => { setSelectedHistoryId(null); setExpanded(null); setPlaying(null) }}>← Back</button></div> : null}
    <div className={`monthly-call-recording-list ${selectedHistoryId ? 'has-selection' : 'is-history-hidden'}`}>{(selectedHistoryId ? visible.filter((item) => item.leadId === visible.find((entry) => entry.id === selectedHistoryId)?.leadId) : []).map((recording) => {
      const isExpanded = expanded === recording.id
      const isPlaying = playing === recording.id
      const isReady = recording.status === 'Ready'
      return <article id={`monthly-call-${recording.id}`} className={`monthly-call-recording-card is-detail-card is-${recording.status.toLowerCase()} ${selectedHistoryId === recording.id ? 'is-history-selected' : ''}`} key={recording.id}>
        <div className="monthly-call-recording-card-top"><div className="monthly-call-recording-identity"><span className={`monthly-call-recording-type is-${recording.type.toLowerCase()}`}>{recording.type === 'Incoming' ? <PhoneIncoming size={14} /> : <PhoneOutgoing size={14} />}{recording.type}</span><strong>{recording.id}</strong><span className="monthly-call-recording-status">{isReady ? <CheckCircle2 size={14} /> : <Clock3 size={14} />}{recording.status}</span></div><span className="monthly-call-recording-date">{recording.date} · {recording.time}</span></div>
        <div className="monthly-call-recording-main"><div className="monthly-call-recording-person"><div className="monthly-call-recording-avatar">{recording.student.slice(0, 1)}</div><div><h3>{recording.student}</h3><p>{recording.leadId} · {recording.phone}</p><small>Assigned to {recording.agent}</small></div></div><div className="monthly-call-recording-meta"><span>Duration<strong>{recording.duration}</strong></span><span>Outcome<strong>{recording.outcome}</strong></span><span>Sentiment<strong className={recording.sentiment === 'Very Positive' ? 'is-positive' : ''}>{recording.sentiment}</strong></span></div></div>
        {isReady ? <div className="monthly-call-recording-player"><button type="button" className="monthly-call-recording-play" onClick={() => setPlaying(isPlaying ? null : recording.id)} aria-label={isPlaying ? `Pause ${recording.id}` : `Play ${recording.id}`}>{isPlaying ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}</button><div className="monthly-call-recording-wave" aria-hidden="true">{Array.from({ length: 42 }, (_, index) => <i key={index} style={{ height: `${18 + ((index * 17) % 28)}%` }} className={isPlaying && index < 18 ? 'is-played' : ''} />)}</div><span className="monthly-call-recording-time">{isPlaying ? '02:18' : '00:00'} / {formatDuration(recording.seconds)}</span><button type="button" className="monthly-call-recording-download" onClick={() => toggleDownload(recording.id)}><Download size={15} />{downloaded.includes(recording.id) ? 'Downloaded' : 'Download'}</button></div> : <div className="monthly-call-recording-unavailable"><Clock3 size={17} /><span>{recording.status === 'Processing' ? 'Audio processing in progress. Analysis will appear here automatically.' : 'No recording is available for this call.'}</span></div>}
        <div className="monthly-call-recording-footer"><div className="monthly-call-recording-tags">{recording.highlights.slice(0, 2).map((highlight) => <span key={highlight}>{highlight}</span>)}</div><button type="button" className="monthly-call-recording-expand" onClick={() => setExpanded(isExpanded ? null : recording.id)}>{isExpanded ? <>Hide analysis <Minus size={16} /></> : <>View analysis <Plus size={16} /></>}</button></div>
        {isExpanded ? <div className="monthly-call-recording-details"><div><h4>Call summary</h4><p>{recording.summary}</p><h4>Conversation highlights</h4><ul>{(recording.highlights.length ? recording.highlights : ['No highlights available yet.']).map((highlight) => <li key={highlight}>{highlight}</li>)}</ul></div><div><h4>Transcript preview</h4>{recording.transcript.length ? <div className="monthly-call-recording-transcript">{recording.transcript.map(([stamp, speaker, text]) => <p key={stamp}><time>{stamp}</time><strong>{speaker}</strong><span>{text}</span></p>)}</div> : <p className="monthly-call-recording-muted">Transcript will be available when processing is complete.</p>}</div></div> : null}
      </article>
    })}</div>
    {!visible.length ? <div className="monthly-call-recordings-empty"><FileAudio size={22} /><strong>No recordings found</strong><span>Try a different call type or search term.</span></div> : null}
    {!selectedHistoryId ? <div className="monthly-call-recording-history"><div><h3>Recent call history</h3><p>Click any call to open its recording, analysis and transcript.</p></div><div className="monthly-call-history-table-wrap"><table><thead><tr><th>Call ID</th><th>Lead</th><th>Type</th><th>Date &amp; time</th><th>Duration</th><th>Status</th></tr></thead><tbody>{visible.map((recording) => { const leadCallCount = visible.filter((item) => item.leadId === recording.leadId).length; return <tr key={recording.id} tabIndex={0} onClick={() => { setSelectedHistoryId(recording.id); setExpanded(recording.id); window.requestAnimationFrame(() => document.getElementById(`monthly-call-${recording.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })) }} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedHistoryId(recording.id); setExpanded(recording.id) } }}><td><strong>{recording.id}</strong><small>Open recording</small></td><td>{recording.student}<small>{recording.leadId} · {leadCallCount} {leadCallCount === 1 ? 'call' : 'calls'}</small></td><td><span className={`monthly-call-history-type is-${recording.type.toLowerCase()}`}>{recording.type}</span></td><td>{recording.date}<small>{recording.time}</small></td><td>{recording.duration}</td><td><span className={`monthly-call-history-status is-${recording.status.toLowerCase()}`}>{recording.status}</span></td></tr> })}</tbody></table></div></div> : null}
  </section>
}
