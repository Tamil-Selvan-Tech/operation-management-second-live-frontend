import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { getSalesAdminCalendarSummary } from '../services/salesAdminCalendarService'
import { englishHolidayName } from './BranchCalendarPage'
import '../styles/SalesAdminCalendarPage.css'
import { useSalesAdminRealtimeRefresh } from '../realtime/useSalesAdminRealtimeRefresh'
import { SUPER_ADMIN_MODULE_EVENTS } from '../realtime/dashboardEvents'

const TYPES = { ATTENDANCE: 'Attendance', GOVERNMENT_HOLIDAY: 'Government Holiday', INSTITUTE_LEAVE: 'Institute Holiday', PERMISSION: 'Permission', HALF_DAY: 'Half Day Leave', FULL_DAY: 'Full Day Leave' }
const pad = (value) => String(value).padStart(2, '0')
const keyOf = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
const timeLabel = (value) => { if (!value) return '-'; const [hours, minutes] = String(value).split(':').map(Number); return `${String(hours % 12 || 12).padStart(2, '0')}:${pad(minutes)} ${hours >= 12 ? 'PM' : 'AM'}` }
const dateTimeLabel = (value) => value ? new Date(value).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) : '-'
const typeLabel = (value) => TYPES[value] || value

function eventsForDate(summary, dateKey) {
  const events = []
  const attendance = (summary.attendance || []).find((item) => item.date === dateKey)
  if (attendance) events.push({ type: 'ATTENDANCE', label: `Login ${dateTimeLabel(attendance.firstLoginAt)}\n${attendance.finalLogoutAt ? `${attendance.lastLogoutType === 'WEBSITE_LOGOUT_FALLBACK' ? 'Website Logout' : 'Logout'} ${dateTimeLabel(attendance.finalLogoutAt)}` : 'Currently Active'}`, data: attendance })
  ;(summary.holidays || []).filter((item) => item.date === dateKey).forEach((item) => events.push({ type: item.type, label: englishHolidayName(item.name, item.date), data: item }))
  ;(summary.instituteLeaves || []).filter((item) => item.date === dateKey).forEach((item) => events.push({ type: 'INSTITUTE_LEAVE', label: item.name, data: item }))
  ;(summary.leaves || []).filter((item) => item.startDate <= dateKey && item.endDate >= dateKey).forEach((item) => events.push({ type: item.leaveType, label: `${typeLabel(item.leaveType)} · ${item.status}`, data: item }))
  return events
}

function CalendarSkeleton() {
  return <div className="sales-admin-calendar-loading" role="status" aria-label="Loading calendar">
    <span className="sales-admin-calendar-loading-spinner" aria-hidden="true" />
    <strong>Loading calendar...</strong>
    <div className="sales-admin-calendar-loading-grid">{Array.from({ length: 42 }, (_, index) => <i key={index} />)}</div>
  </div>
}

export default function SalesAdminCalendarPage() {
  const today = new Date(); const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1)); const [summary, setSummary] = useState({}); const [selected, setSelected] = useState(null); const [loading, setLoading] = useState(true); const [detailLoading, setDetailLoading] = useState(false); const [error, setError] = useState(''); const [filters, setFilters] = useState(() => new Set(Object.keys(TYPES))); const [reloadKey, setReloadKey] = useState(0); const requestId = useRef(0)
  useSalesAdminRealtimeRefresh([SUPER_ADMIN_MODULE_EVENTS.SALES_ADMIN_LEAVE_UPDATED, SUPER_ADMIN_MODULE_EVENTS.INSTITUTE_LEAVE_UPDATED], () => setReloadKey((value) => value + 1))
  useEffect(() => { const currentRequest = ++requestId.current; setLoading(true); setSelected(null); let active = true; getSalesAdminCalendarSummary(cursor.getFullYear(), cursor.getMonth() + 1).then((next) => { if (active && currentRequest === requestId.current) { setSummary(next); setError('') } }).catch((reason) => { if (active && currentRequest === requestId.current) setError(reason?.body?.message || reason?.message || 'Unable to load calendar.') }).finally(() => { if (active && currentRequest === requestId.current) setLoading(false) }); return () => { active = false } }, [cursor, reloadKey])
  const days = useMemo(() => { const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1); const start = new Date(first); start.setDate(first.getDate() - first.getDay()); return Array.from({ length: 42 }, (_, index) => { const date = new Date(start); date.setDate(start.getDate() + index); return date }) }, [cursor])
  const shownEvents = (date) => eventsForDate(summary, keyOf(date)).filter((event) => filters.has(event.type) || (event.type === 'ATTENDANCE' && filters.has('ATTENDANCE')))
  useEffect(() => {
    const page = document.querySelector('.sales-admin-calendar-page')
    if (!page || !loading) return undefined
    const overlay = document.createElement('div'); overlay.className = 'sales-admin-calendar-loading'; overlay.setAttribute('role', 'status'); overlay.setAttribute('aria-label', 'Loading calendar')
    const header = document.createElement('div'); header.className = 'sales-admin-calendar-loading-header'; ['title', 'subtitle', 'controls'].forEach((part) => { const bar = document.createElement('i'); bar.className = `is-${part}`; header.append(bar) })
    const weekdays = document.createElement('div'); weekdays.className = 'sales-admin-calendar-loading-weekdays'; ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(() => weekdays.append(document.createElement('i')))
    const grid = document.createElement('div'); grid.className = 'sales-admin-calendar-loading-grid'; Array.from({ length: 42 }, (_, index) => { const cell = document.createElement('div'); cell.className = 'sales-admin-calendar-loading-cell'; const date = document.createElement('i'); date.className = 'is-date'; const event = document.createElement('i'); event.className = index % 3 === 0 ? 'is-event' : 'is-event is-short'; cell.append(date, event); grid.append(cell) })
    overlay.append(header, weekdays, grid); page.append(overlay)
    return () => overlay.remove()
  }, [loading])
  useEffect(() => {
    const page = document.querySelector('.sales-admin-calendar-page')
    if (!page) return undefined
    page.querySelectorAll('.sales-admin-calendar-cell').forEach((cell, index) => { if (days[index]) cell.dataset.calendarDate = keyOf(days[index]) })
    const handleDateClick = (event) => { const cell = event.target.closest('.sales-admin-calendar-cell'); if (!cell) return; const date = new Date(`${cell.dataset.calendarDate}T00:00:00`); if (Number.isNaN(date.getTime())) return; event.preventDefault(); event.stopPropagation(); selectDate(date, shownEvents(date)) }
    page.addEventListener('click', handleDateClick, true)
    return () => page.removeEventListener('click', handleDateClick, true)
  })
  const selectDate = (date, events) => { const currentRequest = ++requestId.current; setDetailLoading(true); setSelected({ date, events, loading: true }); window.setTimeout(() => { if (currentRequest === requestId.current) { setDetailLoading(false); setSelected((current) => current?.date?.getTime() === date.getTime() ? { ...current, loading: false } : current) } }, 0) }
  useEffect(() => {
    const page = document.querySelector('.sales-admin-calendar-page')
    if (!page || !detailLoading) return undefined
    const indicator = document.createElement('div'); indicator.className = 'sales-admin-calendar-detail-loading'; indicator.setAttribute('role', 'status')
    const spinner = document.createElement('span'); spinner.className = 'sales-admin-calendar-loading-spinner'; const message = document.createElement('strong'); message.textContent = 'Loading festival details...'; indicator.append(spinner, message); page.append(indicator)
    return () => indicator.remove()
  }, [detailLoading])
  const move = (amount) => { setLoading(true); setCursor((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1)) }
  const toggle = (type) => setFilters((current) => { const next = new Set(current); next.has(type) ? next.delete(type) : next.add(type); return next })
  return <section className="sales-admin-calendar-page"><header className="sales-admin-calendar-header"><div><p className="sales-admin-calendar-eyebrow">ATTENDANCE &amp; TIME OFF</p><h2>My Calendar</h2><p>View your Work Log, leave, and branch holiday activity.</p></div><div className="sales-admin-calendar-controls"><button type="button" onClick={() => move(-1)} aria-label="Previous month"><ChevronLeft size={17} /></button><strong>{cursor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</strong><button type="button" onClick={() => move(1)} aria-label="Next month"><ChevronRight size={17} /></button><button type="button" onClick={() => setCursor(new Date(today.getFullYear(), today.getMonth(), 1))}>Today</button></div></header><div className="sales-admin-calendar-filters">{Object.entries(TYPES).map(([type, label]) => <button type="button" key={type} className={filters.has(type) ? `is-${type.toLowerCase()}` : 'is-muted'} onClick={() => toggle(type)}><i />{label}</button>)}</div>{error ? <div className="sales-admin-calendar-error">{error}</div> : null}<div className="sales-admin-calendar-weekdays">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <span key={day}>{day}</span>)}</div><div className="sales-admin-calendar-grid" aria-busy={loading}>{days.map((date) => { const dateKey = keyOf(date); const events = shownEvents(date); const isToday = dateKey === keyOf(today); const inMonth = date.getMonth() === cursor.getMonth(); return <button type="button" key={dateKey} className={`sales-admin-calendar-cell${inMonth ? '' : ' is-adjacent'}${isToday ? ' is-today' : ''}`} onClick={() => setSelected({ date, events })}><span className="sales-admin-calendar-date">{date.getDate()}</span>{events.slice(0, 3).map((event, index) => <span className={`sales-admin-calendar-event is-${event.type.toLowerCase()}`} key={`${event.type}-${index}`} title={event.label}>{event.label}</span>)}{events.length > 3 ? <small>+{events.length - 3} more</small> : null}</button> })}</div>{selected ? <aside className="sales-admin-calendar-detail" role="dialog" aria-modal="true"><header><div><span>DAILY ACTIVITY DETAILS</span><h3>{selected.date.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}</h3></div><button type="button" onClick={() => setSelected(null)} aria-label="Close details"><X size={18} /></button></header>{selected.events.length ? selected.events.map((event, index) => <article key={`${event.type}-${index}`}><strong>{typeLabel(event.type)}</strong><h4>{event.label}</h4>{event.type === 'ATTENDANCE' ? <><p>First Login: {event.data.firstLoginAt ? new Date(event.data.firstLoginAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) : '-'}</p><p>Sessions: {event.data.sessions?.length || 0}</p></> : event.data.startTime ? <p>{timeLabel(event.data.startTime)} - {timeLabel(event.data.endTime)}</p> : <p>{event.data.reason || event.data.name || event.label}</p>}</article>) : <p className="sales-admin-calendar-empty">No events for this date.</p>}</aside> : null}</section>
}
