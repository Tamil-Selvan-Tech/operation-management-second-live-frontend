import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, ArrowUpRight, BarChart3, Bell, BookOpen, CalendarClock, CalendarDays, CheckCircle2, CircleX, Clock3, FileSpreadsheet, Flame, GraduationCap, Home, LayoutGrid, LogOut, Mail, PanelLeftClose, PanelLeftOpen, Percent, RefreshCw, Shield, UserRound, UserRoundCheck, UserRoundX, UsersRound, X } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { request, setImpersonateBranchId, setImpersonateSalesAdminId } from '../services/apiClient'
import { clearPersistedSuperAdminEmbeddedView } from '../lib/superAdminEmbeddedView'
import { useAuth } from '../auth/useAuth'
import { LeadManagementPage } from './LeadManagementPage'
import { SalesCrmReportPage } from './SalesCrmReportPage'
import { NotificationBell } from '../components/NotificationBell'
import { SalesAdminWorkClock } from '../components/SalesAdminWorkClock'
import { logoutSalesAdminWebsite, logoutSalesAdminWorkClock } from '../services/salesAdminWorkClockService'
import { SalesAdminNotificationsPage } from './SalesAdminNotificationsPage'
import { SalesAdminAdmissionsPage } from './SalesAdminAdmissionsPage'
import { SalesAdminProfilePage } from './SalesAdminProfilePage'
import SalesAdminBranchContext from '../components/SalesAdminBranchContext'
import { SalesAdminUploadsPage } from './SalesAdminUploadsPage'
import SalesAdminLeaveManagementPage from './SalesAdminLeaveManagementPageV13'
import SalesAdminCalendarPage from './SalesAdminCalendarPage'
import { UploadProgressIndicator } from '../components/UploadProgressIndicator'
import { CallAnalytics } from '../components/CallAnalytics'
import { positionCollapsedSidebarOverlays } from '../utils/sidebarLayout'
import { useSalesAdminRealtimeRefresh } from '../realtime/useSalesAdminRealtimeRefresh'
import { SUPER_ADMIN_MODULE_EVENTS } from '../realtime/dashboardEvents'
import '../styles/SuperAdminDashboardPage.css'
import '../styles/SalesAdminDashboardPage.css'
import '../styles/SalesAdminUploadsPage.css'
function DashboardSelect({ value, options, onChange, ariaLabel, className = '' }) {
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef(null)
  const selected = options.find((option) => String(option.value) === String(value)) || options[0]
  useEffect(() => {
    if (!open) return undefined
    const close = (event) => { if (!wrapperRef.current?.contains(event.target)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])
  return <div ref={wrapperRef} className={'dashboard-custom-select ' + (open ? 'is-open ' : '') + className}><button type="button" className="dashboard-custom-select-trigger" aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((current) => !current)}><span>{selected?.label || 'Select'}</span><span className="dashboard-custom-select-arrow" aria-hidden="true" /></button>{open ? <div className="dashboard-custom-select-menu" role="listbox" aria-label={ariaLabel}>{options.map((option) => <button key={String(option.value)} type="button" role="option" aria-selected={String(option.value) === String(value)} className={String(option.value) === String(value) ? 'is-selected' : ''} onClick={() => { onChange(option.value); setOpen(false) }}>{option.label}</button>)}</div> : null}</div>}

const DASHBOARD_METRICS = [
  { key: 'newLeads', label: 'New leads', hint: 'Overall', icon: UsersRound, accent: 'blue' },
  { key: 'totalLeads', label: 'Total leads', hint: 'Overall', icon: BarChart3, accent: 'slate' },
  { key: 'hotLeads', label: 'HOT leads', hint: 'Overall', icon: Flame, accent: 'orange' },
  { key: 'warmLeads', label: 'WARM leads', hint: 'Overall', icon: UserRoundCheck, accent: 'amber' },
  { key: 'coldLeads', label: 'COLD leads', hint: 'Overall', icon: UserRoundX, accent: 'violet' },
  { key: 'closedLeads', label: 'CLOSED leads', hint: 'Overall', icon: CircleX, accent: 'slate' },
  { key: 'admissionsCompleted', label: 'Admissions completed', hint: 'Overall', icon: GraduationCap, accent: 'green' },
  { key: 'followUpsDueToday', label: 'Follow-ups scheduled', hint: 'Overall', icon: CalendarClock, accent: 'blue' },
  { key: 'overdueFollowUps', label: 'Overdue follow-ups', hint: 'Overall', icon: AlertTriangle, accent: 'orange' },
  { key: 'pendingAdmissions', label: 'Pending admissions', hint: 'Overall HOT leads', icon: BookOpen, accent: 'amber' },
  { key: 'conversionRate', label: 'Conversion rate', hint: 'Overall leads', icon: Percent, accent: 'green', percent: true },
]

function formatDashboardDate(value) {
  const datePart = String(value || '').slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return 'Date unavailable'
  return new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${datePart}T00:00:00.000Z`))
}

function formatUpcomingFollowUpDate(value) {
  const dateKey = String(value || '').slice(0, 10)
  const today = new Date()
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)
  if (dateKey === toDateInputValue(today)) return `Today Â· ${formatDashboardDate(value)}`
  if (dateKey === toDateInputValue(tomorrow)) return `Tomorrow Â· ${formatDashboardDate(value)}`
  return formatDashboardDate(value)
}

function formatLeadStage(value) {
  const stage = String(value || '').toLowerCase()
  return stage ? `${stage[0].toUpperCase()}${stage.slice(1)}` : 'Stage unavailable'
}

function toDateInputValue(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function dateRangeForPreset(preset, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (preset === 'OVERALL') return { from: '1970-01-01', to: toDateInputValue(today) }
  if (preset === 'TODAY') return { from: toDateInputValue(today), to: toDateInputValue(today) }
  if (preset === 'THIS_WEEK') {
    const from = new Date(today)
    from.setDate(from.getDate() - ((from.getDay() + 6) % 7))
    return { from: toDateInputValue(from), to: toDateInputValue(today) }
  }
  if (preset === 'THIS_YEAR') return { from: `${now.getFullYear()}-01-01`, to: toDateInputValue(today) }
  if (preset === 'CUSTOM') return { from: toDateInputValue(new Date(now.getFullYear(), now.getMonth(), 1)), to: toDateInputValue(today) }
  return { from: toDateInputValue(new Date(now.getFullYear(), now.getMonth(), 1)), to: toDateInputValue(today) }
}

function currentWeekDateKeys(now = new Date()) {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday)
    date.setDate(monday.getDate() + index)
    return toDateInputValue(date)
  })
}

function chartDateKeys(period, now = new Date(), range = {}) {
  const anchorValue = range?.to && /^\d{4}-\d{2}-\d{2}$/.test(String(range.to)) ? `${range.to}T00:00:00` : now
  const anchor = anchorValue instanceof Date ? anchorValue : new Date(anchorValue)
  const safeAnchor = Number.isNaN(anchor.getTime()) ? now : anchor
  if (period === 'THIS_YEAR') return Array.from({ length: 12 }, (_, index) => `${safeAnchor.getFullYear()}-${String(index + 1).padStart(2, '0')}`)
  if (period === 'THIS_MONTH') {
    const days = new Date(safeAnchor.getFullYear(), safeAnchor.getMonth() + 1, 0).getDate()
    return Array.from({ length: days }, (_, index) => toDateInputValue(new Date(safeAnchor.getFullYear(), safeAnchor.getMonth(), index + 1)))
  }
  return currentWeekDateKeys(safeAnchor)
}

function formatChartDate(value) {
  if (/^\d{4}-\d{2}$/.test(String(value))) return new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${String(value)}-01T00:00:00.000Z`))
  return new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', timeZone: 'UTC' }).format(new Date(`${String(value).slice(0, 10)}T00:00:00.000Z`))
}

function monthKeysBetween(range = {}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(range.from || '')) || !/^\d{4}-\d{2}-\d{2}$/.test(String(range.to || ''))) return []
  const start = new Date(`${range.from}T00:00:00`); const end = new Date(`${range.to}T00:00:00`); const months = []
  let cursor = new Date(start.getFullYear(), start.getMonth(), 1)
  while (cursor <= end && months.length < 24) { months.push(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`); cursor.setMonth(cursor.getMonth() + 1) }
  return months
}

function calendarWeeksForMonth(monthKey) {
  if (!/^\d{4}-\d{2}$/.test(String(monthKey || ''))) return []
  const [year, month] = monthKey.split('-').map(Number); const first = new Date(year, month - 1, 1); const last = new Date(year, month, 0); const weeks = []
  const cursor = new Date(first); cursor.setDate(cursor.getDate() - ((cursor.getDay() + 6) % 7))
  while (cursor <= last && weeks.length < 6) { const weekStart = new Date(cursor); const weekEnd = new Date(cursor); weekEnd.setDate(weekEnd.getDate() + 6); const from = toDateInputValue(weekStart); const to = toDateInputValue(weekEnd); weeks.push({ value: `${from}_${to}`, from, to, label: `Week ${weeks.length + 1} · ${formatChartDate(from)} – ${formatChartDate(to)}` }); cursor.setDate(cursor.getDate() + 7) }
  return weeks
}

function formatChartMonth(value) {
  return new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${String(value)}-01T00:00:00.000Z`))
}

export function SalesAdminDashboardPage({ embeddedBranchAdmin = false, embeddedSuperAdmin = false, salesBranchId = '', readOnlySalesAdmin = false, embeddedSalesAdmin = null, onSwitchDashboard }) {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [embeddedSection, setEmbeddedSection] = useState('dashboard')
  const [embeddedPendingTab, setEmbeddedPendingTab] = useState(false)
  const isLeadManagement = embeddedSuperAdmin ? embeddedSection === 'leads' : location.pathname.endsWith('/leads')
  const isReports = embeddedSuperAdmin ? embeddedSection === 'reports' : location.pathname.endsWith('/reports')
  const isNotifications = embeddedSuperAdmin ? embeddedSection === 'notifications' : location.pathname.endsWith('/notifications')
  const isAdmissions = embeddedSuperAdmin ? embeddedSection === 'admissions' : location.pathname.includes('/admissions')
  const isProfile = embeddedSuperAdmin ? embeddedSection === 'profile' : location.pathname.endsWith('/profile')
  const isUploads = embeddedSuperAdmin ? embeddedSection === 'uploads' : location.pathname.endsWith('/uploads')
  const isLeaveManagement = embeddedSuperAdmin ? embeddedSection === 'leave-management' : location.pathname.endsWith('/leave-management')
  const isCalendar = embeddedSuperAdmin ? embeddedSection === 'calendar' : location.pathname.endsWith('/calendar')
  const isDashboard = !isLeadManagement && !isReports && !isNotifications && !isAdmissions && !isProfile && !isUploads && !isLeaveManagement && !isCalendar
  const [dashboard, setDashboard] = useState(null)
  const [dashboardLoading, setDashboardLoading] = useState(true)
  const [dashboardReloadKey, setDashboardReloadKey] = useState(0)
  const [chartTooltip, setChartTooltip] = useState(null)
  const [chartPeriod, setChartPeriod] = useState('THIS_WEEK')
  const [chartMonth, setChartMonth] = useState('')
  const [chartWeek, setChartWeek] = useState('ALL')
  const [datePreset, setDatePreset] = useState('OVERALL')
  const [dateRange, setDateRange] = useState(() => dateRangeForPreset('OVERALL')); const [customDraftRange, setCustomDraftRange] = useState(() => dateRangeForPreset('CUSTOM'))
  const [selectedBranchId, setSelectedBranchId] = useState('')
  const [branchContextVersion, setBranchContextVersion] = useState(0)
  const [error, setError] = useState('')
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false)
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false)
  const [logoutLoading, setLogoutLoading] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const [embeddedWorkLog, setEmbeddedWorkLog] = useState(null)
  const chartMonths = monthKeysBetween(dateRange)
  const chartWeeks = calendarWeeksForMonth(chartMonth)
  const selectedChartWeek = chartWeeks.find((week) => week.value === chartWeek)
  const chartSelectionRange = selectedChartWeek || (chartMonth ? { from: `${chartMonth}-01`, to: toDateInputValue(new Date(Number(chartMonth.slice(0, 4)), Number(chartMonth.slice(5, 7)), 0)) } : null)

  useEffect(() => {
    if (chartMonths.length > 1 && !chartMonths.includes(chartMonth)) { setChartMonth(chartMonths[0]); setChartWeek('ALL'); setChartPeriod('THIS_MONTH') }
  }, [chartMonths.join(','), chartMonth])

  useEffect(() => {
    if (!embeddedSuperAdmin || !embeddedSalesAdmin?.salesAdminId) return undefined
    let active = true

    const refreshEmbeddedWorkLog = () => {
      request('/branches/me/sales-admins', { impersonateSalesAdminId: null })
        .then((response) => {
          const admins = response?.data?.salesAdmins || response?.salesAdmins || []
          const target = admins.find((item) => String(item.userId || '') === String(embeddedSalesAdmin.salesAdminId) || String(item.id || '') === String(embeddedSalesAdmin.salesAdminCode || embeddedSalesAdmin.userCode))
          if (active) setEmbeddedWorkLog(target?.workClock || embeddedSalesAdmin.workClock || null)
        })
        .catch(() => { if (active) setEmbeddedWorkLog(embeddedSalesAdmin.workClock || null) })
    }

    refreshEmbeddedWorkLog()
    const refreshId = window.setInterval(refreshEmbeddedWorkLog, 15000)
    return () => { active = false; window.clearInterval(refreshId) }
  }, [embeddedSuperAdmin, embeddedSalesAdmin])

  useEffect(() => {
    if (!isDashboard) return undefined
    if (!dateRange.from || !dateRange.to || dateRange.from > dateRange.to) {
      let active = true
      queueMicrotask(() => { if (active) setDashboardLoading(false) })
      return () => { active = false }
    }
    let active = true
    queueMicrotask(() => {
      if (active) {
        setDashboardLoading(true)
        setError('')
      }
    })
    const params = new URLSearchParams({ from: dateRange.from, to: dateRange.to, chartPeriod }); if (datePreset === 'OVERALL') params.set('scope', 'overall')
    if (chartSelectionRange) { params.set('chartFrom', chartSelectionRange.from); params.set('chartTo', chartSelectionRange.to) }
    if (selectedBranchId) params.set('branchId', selectedBranchId)
    if (salesBranchId) params.set('salesBranchId', salesBranchId)
    request(`/sales-admins/dashboard?${params.toString()}`)
      .then((response) => { if (active) setDashboard(response?.data || null) })
      .catch((reason) => { if (active) setError(reason?.message || 'Unable to load dashboard') })
      .finally(() => { if (active) setDashboardLoading(false) })
    return () => { active = false }
  }, [isDashboard, dashboardReloadKey, datePreset, dateRange.from, dateRange.to, chartPeriod, chartSelectionRange?.from, chartSelectionRange?.to, selectedBranchId, salesBranchId])

  useEffect(() => {
    if (!isDashboard || salesBranchId) return undefined
    let active = true
    request('/sales-admins/admissions/pending-reminder')
      .then((response) => {
        if (active && (response?.data?.notificationCreated || response?.data?.notificationUpdated || response?.data?.notificationRemoved)) window.dispatchEvent(new Event('lead-notification-updated'))
      })
      .catch((reason) => console.warn('Unable to refresh the pending HOT admission reminder:', reason?.message || reason))
    return () => { active = false }
  }, [isDashboard, salesBranchId])

  const cards = dashboard?.cards || {}
  const assignedBranches = dashboard?.profile?.branches || []
  const upcomingFollowUps = dashboard?.followUps?.upcoming || []
  const chartDataByDate = new Map((dashboard?.chart || []).map((row) => [String(row.date).slice(0, 10), row]))
  const chartRows = chartDateKeys(chartPeriod, new Date(), chartSelectionRange || dateRange).map((date) => ({ date, leads: 0, admissions: 0, ...chartDataByDate.get(date) }))
  const statusChart = dashboard?.leadStatusChart || []
  const conversionDetails = dashboard?.conversionDetails || {}
  const followUpSummary = dashboard?.followUps || {}
  const branchOverview = dashboard?.branchOverview || []
  const chartMaximum = Math.max(1, ...chartRows.flatMap((row) => [Number(row.leads) || 0, Number(row.admissions) || 0]))
  const statusTotal = statusChart.reduce((sum, row) => sum + (Number(row.count) || 0), 0)
  const statusSlices = statusChart.reduce((state, row) => {
    const value = Number(row.count) || 0
    const start = state.total
    state.total += statusTotal ? (value / statusTotal) * 100 : 0
    const color = row.stage === 'HOT' ? '#ee7b32' : row.stage === 'WARM' ? '#d49a16' : row.stage === 'CLOSED' ? '#64748b' : '#3979e8'
    state.parts.push(`${color} ${start}% ${state.total}%`)
    return state
  }, { total: 0, parts: [] })
  const closeMobileSidebar = () => setIsMobileSidebarOpen(false)
  const openSalesSection = (section, path) => {
    if (embeddedSuperAdmin) { setEmbeddedSection(section); if (section === 'leads') setEmbeddedPendingTab(false) }
    else navigate(path)
    closeMobileSidebar()
  }
  const refreshDashboard = () => setDashboardReloadKey((current) => current + 1)
  useSalesAdminRealtimeRefresh(Object.values(SUPER_ADMIN_MODULE_EVENTS), refreshDashboard)
  const chooseDatePreset = (preset) => { setDatePreset(preset); if (preset === 'CUSTOM') setCustomDraftRange(datePreset === 'OVERALL' ? dateRangeForPreset('CUSTOM') : dateRange); else setDateRange(dateRangeForPreset(preset)) }
  const openMetric = (key) => {
    const params = new URLSearchParams()
    if (key === 'newLeads') params.set('status', 'DRAFT')
    else if (['hotLeads', 'warmLeads', 'coldLeads', 'closedLeads'].includes(key)) params.set('stage', key.replace('Leads', '').toUpperCase())
    else if (key === 'admissionsCompleted' || key === 'convertedLeads') params.set('status', 'CONVERTED')
    if (selectedBranchId) params.set('branchId', selectedBranchId)
    const target = '/dashboard/sales-admin/leads' + (params.toString() ? '?' + params.toString() : '')
    if (embeddedSuperAdmin) openSalesSection('leads', target)
    else navigate(target)
  }
  const applyCustomRange = () => {
    if (!customDraftRange.from || !customDraftRange.to || customDraftRange.from > customDraftRange.to) return
    setDateRange(customDraftRange)
  }
  const updateChartTooltip = (event, row) => {
    const wrapper = event.currentTarget.closest('.sales-admin-dashboard-chart-wrap')
    if (!wrapper) return
    const bounds = wrapper.getBoundingClientRect()
    const target = event.type === 'focus' ? event.currentTarget.getBoundingClientRect() : null
    const pointerX = target ? target.left + target.width / 2 - bounds.left : event.clientX - bounds.left
    const pointerY = target ? target.top - bounds.top : event.clientY - bounds.top
    setChartTooltip({ row, left: Math.max(8, Math.min(bounds.width - 174, pointerX + 12)), top: Math.max(8, Math.min(bounds.height - 78, pointerY - 58)) })
  }

  const handleConfirmLogout = async (mode) => {
    if (logoutLoading) return
    setLogoutLoading(true)
    setLogoutError('')
    try {
      if (embeddedSuperAdmin) {
        clearPersistedSuperAdminEmbeddedView()
        setImpersonateBranchId(null)
        setImpersonateSalesAdminId(null)
      } else {
        if (mode === 'return') await logoutSalesAdminWebsite()
        else {
          try {
            await logoutSalesAdminWorkClock()
          } catch (reason) {
            const message = String(reason?.body?.message || reason?.message || '')
            if (!/already closed|no active sales admin work log/i.test(message)) throw reason
          }
        }
      }
      await signOut()
      navigate('/login')
    } catch (reason) {
      setLogoutError(reason?.body?.message || reason?.message || 'Unable to complete logout. Please try again.')
    } finally {
      setLogoutLoading(false)
    }
  }

  return (
    <section className={`super-admin-page sales-admin-shell ${isSidebarCollapsed ? 'is-sidebar-collapsed' : ''} ${embeddedBranchAdmin ? 'is-embedded-branch-admin' : ''} ${embeddedSuperAdmin ? 'is-embedded-super-admin' : ''}`}>
      <div className="super-admin-shell">
        {isMobileSidebarOpen ? <button type="button" className="super-admin-sidebar-backdrop" aria-label="Close navigation menu" onClick={closeMobileSidebar} /> : null}
        <aside className={`super-admin-sidebar ${isSidebarCollapsed ? 'is-sidebar-collapsed' : ''} ${isMobileSidebarOpen ? 'is-open' : ''}`} aria-label="Sales admin navigation">
          <div className="super-admin-sidebar-brand">
            <img className="super-admin-sidebar-brand-logo" src="/logo1.png" alt="Cispro logo" />
            <button type="button" className="super-admin-sidebar-collapse-toggle" aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setIsSidebarCollapsed((current) => !current)}>
              {isSidebarCollapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
            </button>
            <button type="button" className="super-admin-sidebar-close" aria-label="Close navigation menu" onClick={closeMobileSidebar}><X size={18} /></button>
          </div>
          <nav className="super-admin-sidebar-nav" onPointerOver={(event) => positionCollapsedSidebarOverlays(event, isSidebarCollapsed)} onFocusCapture={(event) => positionCollapsedSidebarOverlays(event, isSidebarCollapsed)}>
            <div className="super-admin-sidebar-section"><button type="button" className={`super-admin-sidebar-item ${isDashboard ? 'is-active' : ''}`} data-tooltip="Dashboard" onClick={() => { if (!embeddedBranchAdmin) openSalesSection('dashboard', '/dashboard/sales-admin') }}><span className="super-admin-sidebar-icon"><Home size={18} /></span><span>Dashboard</span></button></div>
            {!embeddedBranchAdmin ? <>
              <div className="super-admin-sidebar-section"><button type="button" className={`super-admin-sidebar-item ${isLeadManagement ? 'is-active' : ''}`} data-tooltip="Lead Management" onClick={() => openSalesSection('leads', '/dashboard/sales-admin/leads')}><span className="super-admin-sidebar-icon"><LayoutGrid size={18} /></span><span>Lead Management</span></button></div>
              <div className="super-admin-sidebar-section"><button type="button" className={`super-admin-sidebar-item ${isAdmissions ? 'is-active' : ''}`} data-tooltip="Student Admission" onClick={() => openSalesSection('admissions', '/dashboard/sales-admin/admissions')}><span className="super-admin-sidebar-icon"><GraduationCap size={18} /></span><span>Student Admission</span></button></div>
              <div className="super-admin-sidebar-section"><button type="button" className={`super-admin-sidebar-item ${isReports ? 'is-active' : ''}`} data-tooltip="Monthly Reports" onClick={() => openSalesSection('reports', '/dashboard/sales-admin/reports')}><span className="super-admin-sidebar-icon"><LayoutGrid size={18} /></span><span>Monthly Reports</span></button></div>
              <div className="super-admin-sidebar-section"><button type="button" className={`super-admin-sidebar-item ${isUploads ? 'is-active' : ''}`} data-tooltip="Uploads" onClick={() => openSalesSection('uploads', '/dashboard/sales-admin/uploads')}><span className="super-admin-sidebar-icon"><FileSpreadsheet size={18} /></span><span>Uploads</span></button></div>
              <div className="super-admin-sidebar-section"><button type="button" className={`super-admin-sidebar-item ${isLeaveManagement ? 'is-active' : ''}`} data-tooltip="Leave Management" onClick={() => openSalesSection('leave-management', '/dashboard/sales-admin/leave-management')}><span className="super-admin-sidebar-icon"><CalendarDays size={18} /></span><span>Leave Management</span></button></div>
              <div className="super-admin-sidebar-section"><button type="button" className={`super-admin-sidebar-item ${isCalendar ? 'is-active' : ''}`} data-tooltip="Calendar" onClick={() => openSalesSection('calendar', '/dashboard/sales-admin/calendar')}><span className="super-admin-sidebar-icon"><CalendarClock size={18} /></span><span>Calendar</span></button></div>
              <div className="super-admin-sidebar-section"><button type="button" className={`super-admin-sidebar-item ${isNotifications ? 'is-active' : ''}`} data-tooltip="Notifications" onClick={() => openSalesSection('notifications', '/dashboard/sales-admin/notifications')}><span className="super-admin-sidebar-icon"><Bell size={18} /></span><span>Notifications</span></button></div>
              <div className="super-admin-sidebar-section"><button type="button" className={`super-admin-sidebar-item ${isProfile ? 'is-active' : ''}`} data-tooltip="My Profile" onClick={() => openSalesSection('profile', '/dashboard/sales-admin/profile')}><span className="super-admin-sidebar-icon"><UserRound size={18} /></span><span>My Profile</span></button></div>
            </> : null}
          </nav>
          <div className="sales-admin-sidebar-account"><span className="sales-admin-sidebar-account-copy"><strong>{user?.name || 'Sales Admin'}</strong><small>{user?.email || 'salesadmin@cispro.com'}</small></span>{!embeddedBranchAdmin ? <button type="button" className="sales-admin-sidebar-account-logout" aria-label="Logout" onClick={() => setIsLogoutConfirmOpen(true)}><LogOut size={20} /></button> : null}</div>
        </aside>

        <div className="super-admin-main">
          <header className="super-admin-topbar">
            <div className="super-admin-topbar-left"><button type="button" className="super-admin-sidebar-toggle is-desktop-expand-toggle" aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Open navigation menu'} onClick={() => { if (isSidebarCollapsed) setIsSidebarCollapsed(false); else setIsMobileSidebarOpen(true) }}>{isSidebarCollapsed ? <PanelLeftOpen size={19} /> : <LayoutGrid size={19} />}</button><h1 className="super-admin-header-title">{isLeadManagement ? 'Lead Management' : isUploads ? 'Uploads' : isReports ? 'Monthly Reports' : isNotifications ? 'Notifications' : isAdmissions ? 'Student Admission' : isProfile ? 'My Profile' : isLeaveManagement ? 'Leave Management' : isCalendar ? 'Calendar' : 'Sales Admin Dashboard'}</h1></div>
            <div className="super-admin-topbar-right"><UploadProgressIndicator />{!embeddedBranchAdmin ? <SalesAdminWorkClock name={embeddedSuperAdmin ? (embeddedSalesAdmin?.fullName || embeddedSalesAdmin?.name || 'Sales Admin') : (user?.name || 'Sales Admin')} salesAdminId={embeddedSuperAdmin ? (embeddedSalesAdmin?.salesAdminCode || embeddedSalesAdmin?.userCode || embeddedSalesAdmin?.salesAdminId || '') : (user?.userCode || user?.salesAdminId || '')} readOnly={embeddedSuperAdmin} readOnlyStatus={embeddedSuperAdmin ? (embeddedWorkLog || embeddedSalesAdmin?.workClock) : null} /> : null}{!embeddedBranchAdmin ? <NotificationBell targetUserId={embeddedSuperAdmin ? embeddedSalesAdmin?.salesAdminId : ''} readOnlyView={embeddedSuperAdmin} onViewAll={embeddedSuperAdmin ? () => openSalesSection('notifications', '/dashboard/sales-admin/notifications') : undefined} /> : null}{!embeddedSuperAdmin ? <div className="super-admin-profile">
              <button type="button" className="super-admin-profile-trigger" onClick={() => setIsProfileMenuOpen((current) => !current)} aria-haspopup="dialog" aria-expanded={isProfileMenuOpen}>
                <span className="super-admin-avatar"><span className="super-admin-avatar-mark"><UserRound size={19} /></span></span>
                <div className="super-admin-profile-copy"><strong>{user?.name || 'Sales Admin'}</strong><span>{user?.email || 'salesadmin@cispro.com'}</span></div>
              </button>
              {isProfileMenuOpen ? <>
                <button type="button" className="super-admin-profile-backdrop" aria-label="Close profile popup" onClick={() => setIsProfileMenuOpen(false)} />
                <div className="super-admin-profile-dropdown">
                  <button type="button" className="super-admin-profile-close" aria-label="Close profile" onClick={() => setIsProfileMenuOpen(false)}><X size={18} strokeWidth={2.4} /></button>
                  <div className="super-admin-profile-dropdown-header"><span className="super-admin-avatar"><span className="super-admin-avatar-mark"><UserRound size={19} /></span></span><div><strong>{user?.name || 'Sales Admin'}</strong><span>Sales Admin</span></div></div>
                  <div className="super-admin-profile-details"><div className="super-admin-profile-detail"><Mail size={16} strokeWidth={2} /><div><span>Email</span><strong>{user?.email || 'salesadmin@cispro.com'}</strong></div></div><div className="super-admin-profile-detail"><Shield size={16} strokeWidth={2} /><div><span>Role</span><strong>Sales Admin</strong></div></div></div>
                  <div className="super-admin-profile-dropdown-actions"><button type="button" onClick={() => { setIsProfileMenuOpen(false); setIsLogoutConfirmOpen(true) }}><LogOut size={16} strokeWidth={2.2} />Logout</button></div>
                </div>
              </> : null}
            </div> : null}</div>
          </header>

          <main className="super-admin-content">
            <SalesAdminBranchContext key={embeddedSalesAdmin?.salesAdminId || 'self'} enabled={!embeddedBranchAdmin} onChanged={() => { setSelectedBranchId(''); setDashboardReloadKey((key) => key + 1); setBranchContextVersion((key) => key + 1) }} />
            {isCalendar ? <SalesAdminCalendarPage /> : isLeaveManagement ? <SalesAdminLeaveManagementPage /> : isLeadManagement ? <LeadManagementPage key={branchContextVersion} salesAdminReadOnly={readOnlySalesAdmin} salesAdminId={embeddedSuperAdmin ? embeddedSalesAdmin?.salesAdminId : ''} superAdminView={embeddedSuperAdmin} salesAdminView initialPendingTab={embeddedSuperAdmin && embeddedPendingTab} /> : isUploads ? <SalesAdminUploadsPage key={branchContextVersion} salesAdminId={embeddedSuperAdmin ? (embeddedSalesAdmin?.salesAdminId || '') : ''} /> : isReports ? <SalesCrmReportPage key={branchContextVersion} readOnlySalesAdmin={readOnlySalesAdmin} salesAdminId={embeddedSuperAdmin ? embeddedSalesAdmin?.salesAdminId : ''} onOpenPending={embeddedSuperAdmin ? () => { setEmbeddedPendingTab(true); setEmbeddedSection('leads') } : undefined} /> : isNotifications ? <SalesAdminNotificationsPage embeddedSalesAdmin={embeddedSalesAdmin} /> : isAdmissions ? <SalesAdminAdmissionsPage key={location.search + branchContextVersion} readOnlySalesAdmin={readOnlySalesAdmin} salesAdminId={embeddedSuperAdmin ? embeddedSalesAdmin?.salesAdminId : ''} /> : isProfile ? <SalesAdminProfilePage key={branchContextVersion} embeddedProfile={embeddedSalesAdmin} readOnly={Boolean(embeddedSuperAdmin)} /> : (
              <section className="sales-admin-dashboard-home">
                <header className="sales-admin-dashboard-header">
                  <div className="sales-admin-dashboard-intro">
                    <p className="eyebrow">SALES CRM</p>
                    <h2>Dashboard</h2>
                    <p>Monitor lead movement and admission performance across your assigned branches.</p>
                  </div>
                  <div className="sales-admin-dashboard-header-actions">
                    {embeddedBranchAdmin ? <button type="button" className="sales-admin-dashboard-refresh sales-admin-dashboard-switch-mode" onClick={onSwitchDashboard}><Home size={16} /><span>Switch Branch Admin</span></button> : null}
                    <button type="button" className="sales-admin-dashboard-refresh" onClick={refreshDashboard} disabled={dashboardLoading}>
                      <RefreshCw size={16} className={dashboardLoading ? 'is-spinning' : ''} />
                      <span>{dashboardLoading ? 'Refreshing' : 'Refresh'}</span>
                    </button>
                  </div>
                </header>

                <section className="sales-admin-dashboard-date-filter" aria-label="Dashboard date filter">
                  <div className="sales-admin-dashboard-date-filter-title"><CalendarDays size={16} /><span>Report period</span></div>
                  <DashboardSelect ariaLabel="Select report period" value={datePreset} onChange={chooseDatePreset} options={[{ value: 'OVERALL', label: 'Overall' }, { value: 'TODAY', label: 'Today' }, { value: 'THIS_WEEK', label: 'This week' }, { value: 'THIS_MONTH', label: 'This month' }, { value: 'THIS_YEAR', label: 'This year' }, { value: 'CUSTOM', label: 'Custom date range' }]} />
                  <label className="sales-admin-dashboard-branch-filter"><span>Branch</span><DashboardSelect ariaLabel="Filter dashboard by branch" value={selectedBranchId} onChange={setSelectedBranchId} options={[{ value: '', label: 'All branches' }, ...assignedBranches.map((branch) => ({ value: branch.id, label: branch.branchName }))]} /></label>
                  {datePreset === 'CUSTOM' ? <><div className="sales-admin-dashboard-date-inputs"><label>From<input aria-label="Report start date" type="date" value={customDraftRange.from} onChange={(event) => setCustomDraftRange((current) => ({ ...current, from: event.target.value }))} /></label><span>to</span><label>To<input aria-label="Report end date" type="date" value={customDraftRange.to} onChange={(event) => setCustomDraftRange((current) => ({ ...current, to: event.target.value }))} /></label></div><button type="button" className="sales-admin-dashboard-date-apply" onClick={applyCustomRange} disabled={!customDraftRange.from || !customDraftRange.to || customDraftRange.from > customDraftRange.to}>Apply</button></> : null}
                  <span className="sales-admin-dashboard-date-range-label">{datePreset === 'OVERALL' ? 'All time' : `${formatDashboardDate(dateRange.from)} – ${formatDashboardDate(dateRange.to)}`}</span>
                  {datePreset === 'CUSTOM' && (!customDraftRange.from || !customDraftRange.to || customDraftRange.from > customDraftRange.to) ? <small className="sales-admin-dashboard-range-error">Choose a valid start and end date.</small> : null}
                </section>

                {error ? <div className="sales-admin-dashboard-error" role="alert"><span>{error}</span><button type="button" onClick={refreshDashboard}>Try again</button></div> : null}

                <section className="sales-admin-dashboard-cards" aria-label="Sales dashboard metrics">
                  {DASHBOARD_METRICS.map(({ key, label, hint, icon: Icon, accent, percent }) => (
                    <button type="button" className={`sales-admin-dashboard-metric is-${accent}`} key={key} onClick={() => openMetric(key)} disabled={dashboardLoading} title={`Open ${label}`}>
                      <div className="sales-admin-dashboard-metric-top">
                        <span className="sales-admin-dashboard-metric-icon"><Icon size={18} strokeWidth={2.2} /></span>
                        <span className="sales-admin-dashboard-metric-trend" aria-hidden="true"><ArrowUpRight size={14} /></span>
                      </div>
                      <span className="sales-admin-dashboard-metric-label">{label}</span>
                      <strong>{dashboardLoading ? <span className="sales-admin-dashboard-value-skeleton" aria-label="Loading" /> : cards[key] == null && key === 'closedLeads' ? '0' : cards[key] == null || !Number.isFinite(Number(cards[key])) ? 'â€”' : `${Number(cards[key]).toLocaleString('en-IN')}${percent ? '%' : ''}`}</strong>
                      <small>{hint}</small>
                    </button>
                  ))}
                </section>

                <section className="sales-admin-dashboard-analytics" aria-label="Sales overview charts">
                  <article className="sales-admin-dashboard-panel sales-admin-dashboard-chart-panel">
                    <header className="sales-admin-dashboard-panel-header"><div><span className="sales-admin-dashboard-panel-icon is-blue"><BarChart3 size={17} /></span><div><h2>Sales overview</h2><p>{chartPeriod === 'THIS_YEAR' ? 'Monthly lead and admission counts' : 'Daily lead and admission counts'}</p></div></div><div className="sales-admin-dashboard-chart-filters"><label className="sales-admin-dashboard-chart-filter"><span className="sr-only">Sales overview period</span><DashboardSelect ariaLabel="Sales overview period" value={chartPeriod} onChange={setChartPeriod} options={[{ value: 'THIS_WEEK', label: 'This week' }, { value: 'THIS_MONTH', label: 'This month' }, { value: 'THIS_YEAR', label: 'This year' }]} /></label>{chartMonths.length > 1 ? <><DashboardSelect ariaLabel="Chart month" value={chartMonth} onChange={(value) => { setChartMonth(value); setChartWeek('ALL'); setChartPeriod('THIS_MONTH') }} options={chartMonths.map((month) => ({ value: month, label: formatChartMonth(month) }))} /><DashboardSelect ariaLabel="Chart week" value={chartWeek} onChange={(value) => { setChartWeek(value); setChartPeriod('THIS_WEEK') }} options={[{ value: 'ALL', label: 'All weeks' }, ...chartWeeks]} /></> : null}</div></header>
                    {dashboardLoading ? <div className="sales-admin-dashboard-chart-skeleton" /> : chartRows.length ? <>
                      <div className="sales-admin-dashboard-chart-legend"><span><i className="is-leads" />Leads</span><span><i className="is-admissions" />Admissions</span></div>
                      <div className="sales-admin-dashboard-chart-wrap">
                        <svg className="sales-admin-dashboard-bar-chart" viewBox="0 0 640 190" preserveAspectRatio="none" role="img" aria-label="Sales overview bar chart comparing leads and completed admissions">
                          {[20, 60, 100, 140].map((y) => <line key={y} x1="30" x2="630" y1={y} y2={y} />)}
                          {chartRows.map((row, index) => {
                            const slot = 600 / chartRows.length
                            const barWidth = Math.max(3, Math.min(12, slot * 0.28))
                            const center = 30 + slot * index + slot / 2
                            const leadHeight = (Number(row.leads || 0) / chartMaximum) * 112
                            const admissionHeight = (Number(row.admissions || 0) / chartMaximum) * 112
                            return <g key={row.date} className="sales-admin-dashboard-chart-point" role="group" tabIndex="0" aria-label={`${formatChartDate(row.date)}: ${Number(row.leads || 0)} leads, ${Number(row.admissions || 0)} admissions`} onMouseEnter={(event) => updateChartTooltip(event, row)} onMouseMove={(event) => updateChartTooltip(event, row)} onMouseLeave={() => setChartTooltip(null)} onFocus={(event) => updateChartTooltip(event, row)} onBlur={() => setChartTooltip(null)}><rect className="is-leads" x={center - barWidth - 1} y={140 - leadHeight} width={barWidth} height={Math.max(leadHeight, row.leads ? 2 : 0)} rx="2" /><rect className="is-admissions" x={center + 1} y={140 - admissionHeight} width={barWidth} height={Math.max(admissionHeight, row.admissions ? 2 : 0)} rx="2" />{chartRows.length <= 14 ? <><text className="data-label is-leads" x={center - barWidth / 2 - 1} y={Math.max(13, 137 - leadHeight)} textAnchor="middle">{Number(row.leads || 0)}</text><text className="data-label is-admissions" x={center + barWidth / 2 + 1} y={Math.max(13, 137 - admissionHeight)} textAnchor="middle">{Number(row.admissions || 0)}</text></> : null}</g>
                          })}
                          {chartRows.filter((_, index) => chartRows.length <= 8 || index === 0 || index === chartRows.length - 1 || index % Math.max(1, Math.ceil(chartRows.length / 6)) === 0).map((row) => {
                            const index = chartRows.indexOf(row)
                            const slot = 600 / chartRows.length
                            return <text key={`label-${row.date}`} x={30 + slot * index + slot / 2} y="166" textAnchor="middle">{formatChartDate(row.date)}</text>
                          })}
                        </svg>
                        {chartTooltip ? <div className="sales-admin-dashboard-chart-tooltip" style={{ left: `${chartTooltip.left}px`, top: `${chartTooltip.top}px` }}><strong>{formatDashboardDate(chartTooltip.row.date)}</strong><div><span><i className="is-leads" />Leads</span><b>{Number(chartTooltip.row.leads || 0).toLocaleString('en-IN')}</b></div><div><span><i className="is-admissions" />Admissions</span><b>{Number(chartTooltip.row.admissions || 0).toLocaleString('en-IN')}</b></div></div> : null}
                      </div>
                    </> : <div className="sales-admin-dashboard-empty"><BarChart3 size={18} /><span>No leads or completed admissions in this period.</span></div>}
                  </article>

                  <article className="sales-admin-dashboard-panel sales-admin-dashboard-status-panel">
                    <header className="sales-admin-dashboard-panel-header"><div><span className="sales-admin-dashboard-panel-icon is-violet"><UsersRound size={17} /></span><div><h2>Lead status</h2><p>Current stage of leads created in the selected range</p></div></div></header>
                    {dashboardLoading ? <div className="sales-admin-dashboard-chart-skeleton" /> : <div className="sales-admin-dashboard-status-content">
                      <div className={`sales-admin-dashboard-status-ring ${statusTotal ? '' : 'is-empty'}`} style={statusTotal ? { background: `conic-gradient(${statusSlices.parts.join(', ')})` } : undefined}><div><strong>{statusTotal.toLocaleString('en-IN')}</strong><span>Leads</span></div></div>
                      <div className="sales-admin-dashboard-status-legend">{statusChart.map((row) => <div key={row.stage}><span><i className={`is-${String(row.stage).toLowerCase()}`} />{formatLeadStage(row.stage)}</span><strong>{Number(row.count).toLocaleString('en-IN')}</strong></div>)}</div>
                    </div>}
                  </article>
                </section>

                <section className="sales-admin-dashboard-detail-grid" aria-label="Admission conversion and follow-up summary">
                  <article className="sales-admin-dashboard-panel sales-admin-dashboard-conversion-panel">
                    <header className="sales-admin-dashboard-panel-header"><div><span className="sales-admin-dashboard-panel-icon is-green"><CheckCircle2 size={17} /></span><div><h2>Admission conversion</h2><p>Conversions among leads created in the selected range</p></div></div><strong className="sales-admin-dashboard-conversion-rate">{dashboardLoading ? <span className="sales-admin-dashboard-inline-skeleton is-rate" aria-label="Loading conversion rate" /> : String(Number(conversionDetails.conversionRate ?? cards.conversionRate ?? 0).toLocaleString('en-IN')) + '%'}</strong></header>
                    <div className={"sales-admin-dashboard-conversion-bar" + (dashboardLoading ? ' is-loading' : '')}>{dashboardLoading ? <span /> : <span style={{ width: String(Math.min(100, Number(conversionDetails.conversionRate ?? cards.conversionRate ?? 0))) + '%' }} />}</div>
                    <div className="sales-admin-dashboard-conversion-stats">{dashboardLoading ? Array.from({ length: 4 }, (_, index) => <div key={"conversion-skeleton-" + index} className="is-loading"><i /></div>) : <><div><span>Total leads</span><strong>{Number(conversionDetails.totalLeads ?? cards.totalLeads ?? 0).toLocaleString('en-IN')}</strong></div><div><span>Converted</span><strong>{Number(conversionDetails.convertedLeads ?? cards.convertedLeads ?? 0).toLocaleString('en-IN')}</strong></div><div><span>Expected</span><strong>{Number(conversionDetails.expectedAdmissions ?? cards.expectedAdmissions ?? 0).toLocaleString('en-IN')}</strong></div><div><span>Not converted</span><strong>{Number(conversionDetails.notConvertedLeads ?? 0).toLocaleString('en-IN')}</strong></div></>}</div>
                  </article>

                  <article className="sales-admin-dashboard-panel sales-admin-dashboard-followup-summary-panel">
                    <header className="sales-admin-dashboard-panel-header"><div><span className="sales-admin-dashboard-panel-icon is-orange"><Clock3 size={17} /></span><div><h2>Follow-up activities</h2><p>For leads and follow-up dates in the selected range</p></div></div></header>
                    <div className="sales-admin-dashboard-followup-summary">{dashboardLoading ? Array.from({ length: 4 }, (_, index) => <div key={"followup-summary-skeleton-" + index} className="is-loading"><i /></div>) : <><div className="is-today"><span>Scheduled in range</span><strong>{Number(followUpSummary.dueToday || 0).toLocaleString('en-IN')}</strong></div><div className="is-overdue"><span>Overdue in range</span><strong>{Number(followUpSummary.overdue || 0).toLocaleString('en-IN')}</strong></div><div className="is-upcoming"><span>Upcoming in range</span><strong>{Number(followUpSummary.nextSevenDays || 0).toLocaleString('en-IN')}</strong></div><div className="is-unscheduled"><span>No date set</span><strong>{Number(followUpSummary.withoutSchedule || 0).toLocaleString('en-IN')}</strong></div></>}</div>
                  </article>
                </section>

                <section className="sales-admin-dashboard-detail-grid sales-admin-dashboard-branch-followup" aria-label="Branch sales and upcoming follow-ups">
                  <article className="sales-admin-dashboard-panel sales-admin-dashboard-branch-panel">
                    <header className="sales-admin-dashboard-panel-header"><div><span className="sales-admin-dashboard-panel-icon is-violet"><BarChart3 size={17} /></span><div><h2>Branch-wise sales overview</h2><p>Leads created in the selected date range</p></div></div></header>
                    {dashboardLoading ? <div className="sales-admin-dashboard-list-skeleton"><i /><i /><i /></div> : branchOverview.length ? <div className="sales-admin-dashboard-branch-table-wrap"><table className="sales-admin-dashboard-branch-table"><thead><tr><th>Branch</th><th>Leads</th><th>HOT</th><th>Admissions</th><th>Rate</th></tr></thead><tbody>{branchOverview.map((branch) => <tr key={branch.branchId}><td><strong>{branch.branchName}</strong></td><td>{Number(branch.totalLeads).toLocaleString('en-IN')}</td><td>{Number(branch.hotLeads).toLocaleString('en-IN')}</td><td>{Number(branch.admissionsCompleted).toLocaleString('en-IN')}</td><td>{Number(branch.conversionRate).toLocaleString('en-IN')}%</td></tr>)}</tbody></table></div> : <div className="sales-admin-dashboard-empty"><BarChart3 size={18} /><span>No assigned branches found.</span></div>}
                  </article>

                  <article className="sales-admin-dashboard-panel sales-admin-dashboard-followups">
                    <header className="sales-admin-dashboard-panel-header">
                      <div><span className="sales-admin-dashboard-panel-icon is-blue"><CalendarClock size={17} /></span><div><h2>Upcoming follow-ups</h2><p>Scheduled across your assigned branches</p></div></div>
                      {!embeddedBranchAdmin ? <button type="button" onClick={() => navigate('/dashboard/sales-admin/leads')}>View leads <ArrowUpRight size={14} /></button> : null}
                    </header>
                    {dashboardLoading ? <div className="sales-admin-dashboard-list-skeleton" aria-label="Loading follow-ups"><i /><i /><i /></div> : upcomingFollowUps.length ? (
                      <div className="sales-admin-dashboard-followup-list">
                        {upcomingFollowUps.map((lead) => (
                          <article className="sales-admin-dashboard-followup-row" key={lead.id}>
                            <span className={`sales-admin-dashboard-stage-dot is-${String(lead.stage || '').toLowerCase()}`} aria-hidden="true" />
                            <div className="sales-admin-dashboard-followup-person"><strong>{lead.studentName || 'Unnamed lead'}</strong><span>{[lead.leadId, lead.branch?.branchName, lead.course?.name].filter(Boolean).join(' Â· ') || 'Lead details unavailable'}</span></div>
                            <span className={`sales-admin-dashboard-followup-stage is-${String(lead.stage || '').toLowerCase()}`}>{formatLeadStage(lead.stage)}</span>
                            <time dateTime={lead.nextFollowUpDate}>{formatUpcomingFollowUpDate(lead.nextFollowUpDate)}{lead.nextFollowUpTimeLabel ? ` Â· ${lead.nextFollowUpTimeLabel}` : ''}</time>
                          </article>
                        ))}
                      </div>
                    ) : <div className="sales-admin-dashboard-empty"><CalendarClock size={18} /><span>No upcoming follow-ups in the next 7 days.</span></div>}
                  </article>

                </section>
                <CallAnalytics />
              </section>
            )}
          </main>
        </div>
      </div>
      {isLogoutConfirmOpen ? <div className="sales-admin-modal-backdrop"><div className="sales-admin-confirm-modal sales-admin-logout-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="sales-admin-logout-title"><button type="button" className="sales-admin-logout-confirm-close" aria-label="Close logout confirmation" onClick={() => setIsLogoutConfirmOpen(false)} disabled={logoutLoading}>&times;</button><h2 id="sales-admin-logout-title">Confirm Logout</h2><p>Are you leaving for the day, or will you return to continue your work?</p>{logoutError ? <div className="sales-admin-dashboard-error" role="alert">{logoutError}</div> : null}<div><button type="button" onClick={() => void handleConfirmLogout('return')} disabled={logoutLoading}>{logoutLoading ? 'Saving...' : 'Yes, Iâ€™ll Return'}</button><button type="button" className="is-logout-confirm" onClick={() => void handleConfirmLogout('done')} disabled={logoutLoading}>{logoutLoading ? 'Saving...' : 'No, Iâ€™m Done for Today'}</button></div></div></div> : null}
    </section>
  )
}
