import { useEffect, useRef, useState } from 'react'
import { AlertCircle, ArrowUpRight, BarChart3, CheckCheck, ChevronDown, CircleDot, Clock3, FileSpreadsheet, Flame, RefreshCw, Search, Users, X } from 'lucide-react'
import { request, requestBlob } from '../services/apiClient'
import { loadSession } from '../lib/session'
import { useSuperAdminModuleRefresh } from '../realtime/useSuperAdminModuleRefresh'
import { useSalesAdminRealtimeRefresh } from '../realtime/useSalesAdminRealtimeRefresh'
import { SUPER_ADMIN_MODULE_EVENTS } from '../realtime/dashboardEvents'
import { listReportBranches } from '../services/reportService'
import { SalesCrmReportSubmissionModal } from '../components/SalesCrmReportSubmissionModal'

const REPORT_TIMEZONE = 'Asia/Kolkata'
const currentReportParts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: REPORT_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).filter((part) => part.type !== 'literal').map((part) => [part.type, part.value]))
const STAGES = [['COLD', 'Cold', 'cold'], ['WARM', 'Warm', 'warm'], ['HOT', 'Hot', 'hot'], ['CLOSED', 'Closed', 'closed'], ['OTHER', 'Other', 'other']]
const STATUSES = [['', 'All statuses'], ['DRAFT', 'Draft'], ['ACTIVE', 'Active'], ['FOLLOW_UP', 'Follow up'], ['NOT_ANSWERING', 'Not answering'], ['CONTACTED', 'Contacted'], ['INTERESTED', 'Interested'], ['DEMO_SCHEDULED', 'Demo scheduled'], ['DEMO_ATTENDED', 'Demo attended'], ['ADMISSION_CONFIRMED', 'Admission confirmed'], ['ENROLLED', 'Enrolled'], ['LOST_LEAD', 'Lost lead'], ['SWITCHED_OFF', 'Switched off'], ['OUT_OF_SERVICE', 'Out of service'], ['INCOMING_CALL_BLOCK', 'Incoming call block'], ['DND', 'Do not disturb'], ['NOT_REACHABLE', 'Not reachable'], ['CALL_WAITING', 'Call waiting'], ['CALL_LATER', 'Call later'], ['UNAVAILABLE_COURSE', 'Unavailable course'], ['NOT_INTERESTED', 'Not interested'], ['WRONG_NO', 'Wrong number'], ['CURRENTLY_NO_IDEA', 'Currently no idea'], ['FORWARD_TO_HR_TEAM', 'Forward to HR team'], ['MAY_BE_IN_FUTURE', 'May be in future'], ['JOINED_IN_ANOTHER_INSTITUTION', 'Joined another institution'], ['CONVERTED', 'Converted'], ['CLOSED', 'Closed'], ['OTHER', 'Other']]
const defaultFilters = {
  scope: 'all',
  period: 'month',
  month: currentReportParts.month,
  year: currentReportParts.year,
  fromDate: `${currentReportParts.year}-${currentReportParts.month}-01`,
  toDate: `${currentReportParts.year}-${currentReportParts.month}-${String(new Date(Date.UTC(Number(currentReportParts.year), Number(currentReportParts.month), 0)).getUTCDate()).padStart(2, '0')}`,
  branchId: '',
  assignedToId: '',
  stage: '',
  status: '',
}

const readable = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value).replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase())
}

const formatDateOnly = (value) => {
  if (!value) return '—'
  const raw = String(value).slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return '—'
  return new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${raw}T00:00:00.000Z`))
}

const formatDateTime = (value) => value ? new Intl.DateTimeFormat('en-IN', { timeZone: REPORT_TIMEZONE, day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }).format(new Date(value)) : '—'

const buildQuery = (filters, extra = {}) => {
  const params = new URLSearchParams({ scope: filters.scope, period: filters.period, ...extra })
  if (filters.period === 'month') {
    params.set('month', filters.month)
    params.set('year', filters.year)
  } else if (filters.period === 'year') {
    params.set('year', filters.year)
  } else {
    params.set('fromDate', filters.fromDate)
    params.set('toDate', filters.toDate)
  }
  if (filters.branchId) params.set('branchId', filters.branchId)
  if (filters.assignedToId) params.set('assignedToId', filters.assignedToId)
  if (filters.stage) params.set('stage', filters.stage)
  if (filters.status) params.set('status', filters.status)
  return params
}

const scopeLabel = (scope) => scope === 'admissions' ? 'Admission Students' : 'All Leads'
const reportMonthOptions = Array.from({ length: 12 }, (_, index) => [String(index + 1).padStart(2, '0'), new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, index, 1)))])
const reportYearOptions = Array.from({ length: 9 }, (_, index) => String(new Date().getFullYear() - 4 + index))
const monthDateRange = (month, year) => {
  const normalizedMonth = String(month).padStart(2, '0')
  const normalizedYear = String(year)
  const lastDay = new Date(Date.UTC(Number(normalizedYear), Number(normalizedMonth), 0)).getUTCDate()
  return {
    fromDate: `${normalizedYear}-${normalizedMonth}-01`,
    toDate: `${normalizedYear}-${normalizedMonth}-${String(lastDay).padStart(2, '0')}`,
  }
}
const monthYearLabel = (month, year) => {
  const monthOption = reportMonthOptions.find(([value]) => value === String(month).padStart(2, '0'))
  return `${monthOption?.[1] || 'Selected month'} ${year}`
}
const reportDateLabel = (value) => value ? new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(String(value) + 'T00:00:00.000Z')) : '—'
const defaultExportFilters = { scope: 'all', period: 'month', month: defaultFilters.month, year: defaultFilters.year, fromDate: defaultFilters.fromDate, toDate: defaultFilters.toDate }

function ReportDownloadSelect({ value, options, onChange, ariaLabel }) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)
  const selectedOption = options.find((option) => String(option.value) === String(value)) || options[0]
  useEffect(() => {
    if (!isOpen) return undefined
    const closeOnOutsideClick = (event) => { if (!containerRef.current?.contains(event.target)) setIsOpen(false) }
    const closeOnEscape = (event) => { if (event.key === 'Escape') setIsOpen(false) }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => { document.removeEventListener('pointerdown', closeOnOutsideClick); document.removeEventListener('keydown', closeOnEscape) }
  }, [isOpen])
  return <div ref={containerRef} className={'sales-crm-report-select ' + (isOpen ? 'is-open' : '')}><button type="button" className="sales-crm-report-select-trigger" aria-label={ariaLabel} aria-expanded={isOpen} onClick={() => setIsOpen((current) => !current)}><span>{selectedOption?.label || 'Select'}</span><ChevronDown size={16} strokeWidth={2.2} aria-hidden="true" /></button>{isOpen ? <div className="sales-crm-report-select-menu" role="listbox" aria-label={ariaLabel}>{options.map((option) => <button key={option.value} type="button" role="option" aria-selected={String(option.value) === String(value)} className={'sales-crm-report-select-option ' + (String(option.value) === String(value) ? 'is-selected' : '')} onClick={() => { onChange(option.value); setIsOpen(false) }}>{option.label}</button>)}</div> : null}</div>
}

function ReportSkeleton() {
  return <div className="sales-crm-report-skeleton" role="status" aria-label="Loading Monthly Reports" aria-live="polite">
    <div className="sales-crm-report-skeleton-context"><span /><span /></div>
    <div className="sales-crm-report-skeleton-metrics">{[1, 2, 3, 4, 5].map((item) => <div className="sales-crm-report-skeleton-card" key={item}><span className="is-icon" /><span className="is-label" /><span className="is-value" /><span className="is-helper" /></div>)}</div>
    <section className="sales-crm-report-skeleton-panel"><div className="sales-crm-report-skeleton-heading"><span className="is-title" /><span className="is-copy" /></div><div className="sales-crm-report-skeleton-stage-grid">{[1, 2, 3, 4, 5].map((item) => <div className="sales-crm-report-skeleton-stage" key={item}><span className="is-stage-label" /><span className="is-stage-value" /><span className="is-track" /></div>)}</div></section>
    <section className="sales-crm-report-skeleton-panel is-table"><div className="sales-crm-report-skeleton-heading"><span className="is-title" /><span className="is-search" /></div><div className="sales-crm-report-skeleton-table">{[1, 2, 3, 4, 5].map((item) => <div className="sales-crm-report-skeleton-row" key={item}>{[1, 2, 3, 4, 5, 6].map((cell) => <span key={cell} />)}</div>)}</div></section>
  </div>
}

function MetricCard({ icon: Icon, label, value, helper, accent, percent = false, onClick, active = false }) {
  return <button type="button" className={`sales-crm-report-metric is-${accent} ${onClick ? 'is-clickable' : ''} ${active ? 'is-selected' : ''}`} onClick={onClick} aria-pressed={active} title={`View ${label} records`}>
    <span className="sales-crm-report-metric-icon"><Icon size={18} strokeWidth={2.1} /></span>
    <span className="sales-crm-report-metric-label">{label}</span>
    <strong>{percent ? `${Number(value || 0)}%` : Number(value || 0).toLocaleString('en-IN')}</strong>
    <small>{helper}</small>
    <span className="sales-crm-report-metric-link">View details <ArrowUpRight size={13} strokeWidth={2.2} aria-hidden="true" /></span>
  </button>
}
export function SalesCrmReportPage({ readOnlySalesAdmin = false, branchScoped = false, hideSendReport = false, branchId = "", branchName = "", branchAdminId = "", branchAdminName = "Branch Admin", salesAdminId = "" }) {
  const [report, setReport] = useState(null)
  const [draftFilters, setDraftFilters] = useState(defaultFilters)
  const [appliedFilters, setAppliedFilters] = useState(defaultFilters)
  const [error, setError] = useState('')
  const [filterError, setFilterError] = useState('')
  const [downloadError, setDownloadError] = useState('')
  const [downloadNotice, setDownloadNotice] = useState('')
  const [downloading, setDownloading] = useState(false)
  const [downloadOpen, setDownloadOpen] = useState(false)
  const [sendReportOpen, setSendReportOpen] = useState(false)
  const [reportDownloadFilters, setReportDownloadFilters] = useState({ ...defaultExportFilters })
  const [loading, setLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(1)
  useSuperAdminModuleRefresh(readOnlySalesAdmin || branchScoped ? [] : [
    SUPER_ADMIN_MODULE_EVENTS.REPORT_GENERATION_UPDATED,
    SUPER_ADMIN_MODULE_EVENTS.REPORT_DOWNLOAD_UPDATED,
    SUPER_ADMIN_MODULE_EVENTS.LEAD_UPDATED,
    SUPER_ADMIN_MODULE_EVENTS.ADMISSION_UPDATED,
    SUPER_ADMIN_MODULE_EVENTS.ADMISSION_PAYMENT_UPDATED,
  ], () => setReloadKey((value) => value + 1), { reconnect: !(readOnlySalesAdmin || branchScoped) })
  useSalesAdminRealtimeRefresh([SUPER_ADMIN_MODULE_EVENTS.LEAD_UPDATED, SUPER_ADMIN_MODULE_EVENTS.ADMISSION_UPDATED, SUPER_ADMIN_MODULE_EVENTS.REPORT_GENERATION_UPDATED], () => setReloadKey((value) => value + 1))
  const [periodPickerOpen, setPeriodPickerOpen] = useState(false)
  const [periodDraft, setPeriodDraft] = useState({ month: defaultFilters.month, year: defaultFilters.year })
  const periodPickerRef = useRef(null)
  const [search, setSearch] = useState('')
  const [selectedMetric, setSelectedMetric] = useState('')
  const [tablePage, setTablePage] = useState(1)
  const [reportBranches, setReportBranches] = useState([])
  const [reportSalesAdmins, setReportSalesAdmins] = useState([])
  const reportAssigneeOptions = [...(branchAdminId ? [{ userId: branchAdminId, id: `branch-admin-${branchAdminId}`, name: `${branchAdminName || "Branch Admin"} (Branch Admin)` }] : []), ...reportSalesAdmins]
  const visibleReportSalesAdmins = draftFilters.branchId
    ? reportSalesAdmins.filter((admin) => (admin.branchIds || []).some((assignedBranchId) => String(assignedBranchId) === String(draftFilters.branchId)))
    : reportSalesAdmins
  const [readOnly, setReadOnly] = useState(() => readOnlySalesAdmin || String(loadSession()?.user?.status || '').toUpperCase() === 'INACTIVE' || loadSession()?.user?.active === false)

  const effectiveAppliedFilters = { ...(branchScoped ? { ...appliedFilters, branchId } : appliedFilters), ...(salesAdminId ? { assignedToId: salesAdminId } : {}) }
  const effectiveDraftFilters = { ...(branchScoped ? { ...draftFilters, branchId } : draftFilters), ...(salesAdminId ? { assignedToId: salesAdminId } : {}) }
  const defaultDraftFilters = branchScoped ? { ...defaultFilters, branchId } : defaultFilters
  const filtersChanged = Object.keys(defaultDraftFilters).some((key) => String(draftFilters[key] || '') !== String(defaultDraftFilters[key] || ''))
  const reportQueryParams = new URLSearchParams({ month: String(Number(effectiveAppliedFilters.month)), year: String(Number(effectiveAppliedFilters.year)) })
  if (effectiveAppliedFilters.branchId) reportQueryParams.set('branchId', effectiveAppliedFilters.branchId)
  if (effectiveAppliedFilters.assignedToId) reportQueryParams.set('assignedToId', effectiveAppliedFilters.assignedToId)
  if (effectiveAppliedFilters.stage) reportQueryParams.set('stage', effectiveAppliedFilters.stage)
  if (effectiveAppliedFilters.status) reportQueryParams.set('status', effectiveAppliedFilters.status)
  const reportQuery = reportQueryParams.toString()
  const effectiveDownloadFilters = { ...(branchScoped ? { ...reportDownloadFilters, branchId } : reportDownloadFilters), ...(salesAdminId ? { assignedToId: salesAdminId } : {}) }
  const blockInactiveAction = () => {
    if (!readOnly) return false
    window.dispatchEvent(new CustomEvent('cispro:inactive-account-action-blocked', { detail: { message: 'Your account is currently inactive. You have view-only access. Please contact the Super Admin to reactivate your account.' } }))
    return true
  }

  useEffect(() => {
    if (branchScoped) return undefined
    request('/sales-admins/me').then((response) => {
      const user = response?.data || response?.user || response
      setReadOnly(readOnlySalesAdmin || String(user?.status || '').toUpperCase() === 'INACTIVE' || user?.active === false)
      if (Array.isArray(user?.branches) && user.branches.length) setReportBranches(user.branches)
    }).catch(() => {})
  }, [branchScoped, readOnlySalesAdmin])

  useEffect(() => {
    if (branchScoped && !branchId) return undefined
    if (reloadKey === 0) return undefined
    let active = true
    setLoading(true)
    setError('')
    setReport(null)
    request(`/sales-admins/reports?${reportQuery}`)
      .then((response) => { if (active) { setReport(response?.data || null); setError('') } })
      .catch((reason) => { if (active) { setReport(null); setError(reason?.message || 'Unable to load Sales CRM report') } })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [branchId, branchScoped, reloadKey, reportQuery])

  useEffect(() => {
    if (branchScoped) return undefined
    let active = true
    listReportBranches().then((items) => { if (active && Array.isArray(items) && items.length) setReportBranches(items) }).catch(() => {})
    return () => { active = false }
  }, [branchScoped])

  useEffect(() => {
    if (!branchScoped) return undefined
    let active = true
    request('/branches/me/sales-admins').then((response) => {
      const result = response?.data || response || {}
      if (active) setReportSalesAdmins(Array.isArray(result.salesAdmins) ? result.salesAdmins : [])
    }).catch(() => { if (active) setReportSalesAdmins([]) })
    return () => { active = false }
  }, [branchScoped, branchId])

  useEffect(() => {
    if (branchScoped) return undefined
    let active = true
    request('/leads/options?view=monthly').then((response) => {
      if (!active) return
      const options = response?.data || {}
      setReportSalesAdmins((Array.isArray(options.assignees) ? options.assignees : []).map((admin) => ({
        userId: admin.id,
        name: admin.fullName,
        branchIds: admin.branchIds || [],
      })))
    }).catch((reason) => {
      if (active) setFilterError(reason?.message || 'Unable to load Sales Admin options')
    })
    return () => { active = false }
  }, [branchScoped])

  useEffect(() => {
    if (!branchScoped || !branchId) return
    setDraftFilters((current) => ({ ...current, branchId }))
    setAppliedFilters((current) => ({ ...current, branchId }))
    setReportDownloadFilters((current) => ({ ...current, branchId }))
  }, [branchId, branchScoped])

  const updateDraft = (key, value) => {
    setDraftFilters((current) => ({ ...current, [key]: value }))
    setFilterError('')
  }

  useEffect(() => {
    const actions = document.querySelector('.sales-crm-report-filter-actions')
    actions?.classList.toggle('is-hidden', !filtersChanged)
  }, [filtersChanged])

  const applyStageStatusFilter = (key, value) => {
    setDraftFilters((current) => ({ ...current, [key]: value }))
    setFilterError('')
    setError('')
    setSearch('')
    setSelectedMetric('')
    setTablePage(1)
  }

  const updateBranchSalesAdmin = (value) => {
    setDraftFilters((current) => ({ ...current, assignedToId: value }))
    setFilterError('')
    setError('')
    setSearch('')
    setSelectedMetric('')
    setTablePage(1)
  }

  const updateSalesAdminBranch = (value) => {
    setDraftFilters((current) => {
      const nextAssignee = reportSalesAdmins.some((admin) => String(admin.userId) === String(current.assignedToId)
        && (!value || (admin.branchIds || []).some((assignedBranchId) => String(assignedBranchId) === String(value))))
        ? current.assignedToId
        : ''
      return { ...current, branchId: value, assignedToId: nextAssignee }
    })
    setFilterError('')
    setError('')
    setSearch('')
    setSelectedMetric('')
    setTablePage(1)
  }

  useEffect(() => {
    if (!periodPickerOpen) return undefined
    const closeOnOutsideClick = (event) => { if (!periodPickerRef.current?.contains(event.target)) setPeriodPickerOpen(false) }
    const closeOnEscape = (event) => { if (event.key === 'Escape') setPeriodPickerOpen(false) }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => { document.removeEventListener('pointerdown', closeOnOutsideClick); document.removeEventListener('keydown', closeOnEscape) }
  }, [periodPickerOpen])

  const openPeriodPicker = () => {
    if (periodPickerOpen) {
      setPeriodPickerOpen(false)
      return
    }
    setPeriodDraft({ month: appliedFilters.month, year: appliedFilters.year })
    setPeriodPickerOpen(true)
  }

  const applyReportPeriod = () => {
    const nextPeriod = { period: 'month', month: periodDraft.month, year: periodDraft.year, ...monthDateRange(periodDraft.month, periodDraft.year) }
    setDraftFilters((current) => ({ ...current, ...nextPeriod }))
    setAppliedFilters((current) => ({ ...current, ...nextPeriod }))
    setPeriodPickerOpen(false)
    setError('')
    setDownloadError('')
    setDownloadNotice('')
    setSearch('')
    setSelectedMetric('')
    setTablePage(1)
  }
  const applyFilters = () => {
    if (draftFilters.period === 'custom' && (!draftFilters.fromDate || !draftFilters.toDate)) {
      setFilterError('Select both From Date and To Date.')
      return
    }
    if (draftFilters.period === 'custom' && draftFilters.fromDate > draftFilters.toDate) {
      setFilterError('From Date must not be later than To Date.')
      return
    }
    setFilterError('')
    setDownloadError('')
    setDownloadNotice('')
    setError('')
    setSearch('')
    setSelectedMetric('')
    setTablePage(1)
    const nextFilters = { ...effectiveDraftFilters }
    setLoading(true)
    setAppliedFilters(nextFilters)
    setReloadKey((value) => value + 1)
  }

  const resetFilters = () => {
    setDraftFilters(branchScoped ? { ...defaultFilters, branchId } : { ...defaultFilters })
    setAppliedFilters(branchScoped ? { ...defaultFilters, branchId } : { ...defaultFilters })
    setFilterError('')
    setDownloadError('')
    setDownloadNotice('')
    setSearch('')
    setSelectedMetric('')
    setTablePage(1)
    setPeriodPickerOpen(false)
    setReport(null)
    setLoading(true)
    setReloadKey((value) => value + 1)
  }

  const refreshReport = () => {
    setError('')
    setDownloadError('')
    setDownloadNotice('')
    setLoading(true)
    setReloadKey((value) => value + 1)
  }
  const openDownloadReport = () => {
    if (blockInactiveAction()) return
    setDownloadError('')
    setDownloadNotice('')
    setDownloadOpen(true)
  }

  const openSendReport = () => {
    if (blockInactiveAction()) return
    setSendReportOpen(true)
  }

  const closeDownloadReport = () => {
    if (!downloading) {
      setDownloadOpen(false)
      setDownloadError('')
    }
  }

  const exportPeriodLabel = () => {
    const filters = effectiveDownloadFilters
    if (filters.period === 'month') {
      const monthStart = String(filters.year) + '-' + String(filters.month) + '-01'
      const monthEnd = new Date(Date.UTC(Number(filters.year), Number(filters.month), 0)).toISOString().slice(0, 10)
      return reportDateLabel(monthStart) + ' to ' + reportDateLabel(monthEnd)
    }
    if (filters.period === 'year') return reportDateLabel(String(filters.year) + '-01-01') + ' to ' + reportDateLabel(String(filters.year) + '-12-31')
    return reportDateLabel(filters.fromDate) + ' to ' + reportDateLabel(filters.toDate)
  }

  const downloadReport = async (event) => {
    event.preventDefault()
    if (blockInactiveAction()) return
    const filters = effectiveDownloadFilters
    if (filters.period === 'custom' && (!filters.fromDate || !filters.toDate)) {
      setDownloadError('Select both From Date and To Date.')
      return
    }
    if (filters.period === 'custom' && filters.fromDate > filters.toDate) {
      setDownloadError('From Date must not be later than To Date.')
      return
    }
    setDownloading(true)
    setDownloadError('')
    try {
      const result = await requestBlob('/leads/report/export?' + buildQuery(filters).toString())
      if (!result?.blob) throw new Error('The report file could not be created.')
      const url = URL.createObjectURL(result.blob)
      const link = document.createElement('a')
      link.href = url
      link.download = result.fileName || scopeLabel(filters.scope).replace(/\s+/g, '_') + '_' + filters.period + '.xlsx'
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setDownloadNotice(scopeLabel(filters.scope) + ' report downloaded for ' + exportPeriodLabel() + '.')
      setDownloadOpen(false)
    } catch (reason) {
      setDownloadError(reason?.body?.message || reason?.body?.error || reason?.message || 'Unable to download the report.')
    } finally {
      setDownloading(false)
    }
  }

  const period = report?.range || {}
  const reportPeriodLabel = appliedFilters.period === 'month'
    ? monthYearLabel(appliedFilters.month, appliedFilters.year)
    : period.label || 'Loading report'
  const summary = report?.summary || {}
  const stageSnapshot = report?.stageSnapshot || {}
  const stageBreakdown = { COLD: stageSnapshot.cold || 0, WARM: stageSnapshot.warm || 0, HOT: stageSnapshot.hot || 0, CLOSED: stageSnapshot.closed || 0, OTHER: stageSnapshot.other || 0 }
  const recordKeyByMetric = { totalRecords: 'totalLeads', convertedLeads: 'admissions', pendingCompletionLeads: 'freshLeads', activeLeads: 'activeLeads', hotLeads: 'hotLeads', missingLeads: 'missingLeads', overdueFollowUps: 'nextFollowUps', pendingFollowUps: 'pendingFollowUps' }
  const selectedRecordKey = recordKeyByMetric[selectedMetric] || 'totalLeads'
  const selectedRecords = Array.isArray(report?.recordSets?.[selectedRecordKey]) ? report.recordSets[selectedRecordKey] : []
  const leadRows = selectedRecords.map((lead) => ({
    ...lead,
    leadDate: lead.leadDate || lead.createdAt || lead.admissionDate,
    branch: lead.branch || lead.branchName,
    course: lead.course || lead.courseName,
    isPendingCompletion: selectedRecordKey === 'freshLeads',
  }))
  const reportTableRows = leadRows.filter((lead) => {
    if (appliedFilters.stage && String(lead.stage || '').toUpperCase() !== String(appliedFilters.stage).toUpperCase()) return false
    if (appliedFilters.status && String(lead.status || '').toUpperCase() !== String(appliedFilters.status).toUpperCase()) return false
    return true
  })
  const isOpenLead = (lead) => !lead.isPendingCompletion && !['CLOSED', 'CONVERTED', 'LOST_LEAD'].includes(String(lead.status || '').toUpperCase()) && String(lead.stage || '').toUpperCase() !== 'CLOSED'
  const missingLeads = Number(summary.missingLeads || 0)
  const metricRows = reportTableRows
  const normalizedSearch = search.trim().toLowerCase()
  const filteredRows = metricRows.filter((lead) => {
    if (!normalizedSearch) return true
    return [lead.leadId, lead.studentName, lead.assignedTo, lead.branch, lead.stage, lead.status, lead.phoneNumber].some((value) => String(value || '').toLowerCase().includes(normalizedSearch))
  })
  const pageSize = 5
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize))
  const currentPage = Math.min(tablePage, totalPages)
  const visibleRows = filteredRows.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const totalStageLeads = STAGES.reduce((total, [key]) => total + Number(stageBreakdown[key] || 0), 0)
  const pendingCompletionCount = Number(summary.freshLeads || 0)
  const stageSnapshotTotal = totalStageLeads
  const snapshotStages = STAGES.map(([key, label, accent]) => ({ key, label, accent, count: Number(stageBreakdown[key] || 0) }))
  const metrics = [
    { key: 'totalRecords', label: 'Total Leads', icon: Users, accent: 'blue', helper: 'Matching selected month' },
    { key: 'convertedLeads', label: 'Admissions', icon: CheckCheck, accent: 'emerald', helper: 'Completed during selected month' },
    { key: 'pendingCompletionLeads', label: 'Fresh Leads', icon: Users, accent: 'green', helper: 'Fresh leads in selected month' },
    { key: 'activeLeads', label: 'Active Leads', icon: CircleDot, accent: 'purple', helper: 'Still in sales pipeline' },
    { key: 'hotLeads', label: 'HOT Leads', icon: Flame, accent: 'orange', helper: 'Currently in HOT stage' },
    { key: 'missingLeads', label: 'Missing Leads', icon: AlertCircle, accent: 'red', helper: 'Open leads without a next follow-up date' },
    { key: 'overdueFollowUps', label: 'Open Follow-ups', icon: Clock3, accent: 'amber', helper: 'Scheduled during selected month' },
    { key: 'pendingFollowUps', label: 'Pending Follow-ups', icon: AlertCircle, accent: 'red', helper: 'Incomplete scheduled follow-ups' },
  ]

  const selectedMetricLabel = metrics.find((metric) => metric.key === selectedMetric)?.label || ''
  const breakdownHeading = selectedMetricLabel || 'Total Leads'
  const selectMetric = (key) => {
    setSelectedMetric(key === 'totalRecords' ? '' : key)
    setDraftFilters((current) => ({ ...current, stage: '', status: '' }))
    setAppliedFilters((current) => ({ ...current, stage: '', status: '' }))
    setSearch('')
    setTablePage(1)
    window.requestAnimationFrame(() => document.getElementById('sales-crm-report-lead-breakdown')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  return <section className="sales-crm-report-page">
    <header className="sales-crm-report-header">
      <div className="sales-crm-report-title">
        <p className="eyebrow">SALES CRM INSIGHTS</p>
        <h1>Monthly Reports</h1>
        <p>Review lead movement, follow-up activity, and admission conversion for the selected period.</p>
      </div>
      <div className="sales-crm-report-header-actions">
        <div ref={periodPickerRef} className={'sales-crm-report-period-picker ' + (periodPickerOpen ? 'is-open' : '')}>
  <button type="button" className="sales-crm-report-period" onClick={openPeriodPicker} aria-haspopup="dialog" aria-expanded={periodPickerOpen} aria-label="Choose reporting month and year">
    <span>REPORTING PERIOD</span>
    <strong>{reportPeriodLabel}</strong>
    <ChevronDown className="sales-crm-report-period-chevron" size={16} strokeWidth={2.2} aria-hidden="true" />
  </button>
  {periodPickerOpen ? <div className="sales-crm-report-period-popover" role="dialog" aria-label="Choose reporting period">
    <div className="sales-crm-report-period-popover-heading"><strong>Select reporting period</strong><span>Only records from this month will be shown.</span></div>
    <label className="sales-crm-report-period-field">Month<ReportDownloadSelect value={periodDraft.month} ariaLabel="Report month" options={reportMonthOptions.map(([value, name]) => ({ value, label: name }))} onChange={(value) => setPeriodDraft((current) => ({ ...current, month: value }))} /></label>
    <label className="sales-crm-report-period-field">Year<ReportDownloadSelect value={periodDraft.year} ariaLabel="Report year" options={reportYearOptions.map((year) => ({ value: year, label: year }))} onChange={(value) => setPeriodDraft((current) => ({ ...current, year: value }))} /></label>
    <div className="sales-crm-report-period-actions"><button type="button" className="sales-crm-report-period-cancel" onClick={() => setPeriodPickerOpen(false)}>Cancel</button><button type="button" className="sales-crm-report-period-apply" onClick={applyReportPeriod}>Apply period</button></div>
  </div> : null}
</div>
        {!branchScoped && !hideSendReport ? <button type="button" className="sales-crm-report-send-button" onClick={openSendReport} disabled={downloading} aria-label="Open send report"><FileSpreadsheet size={16} />Send Report</button> : null}
        <button type="button" className="sales-crm-report-download-button" onClick={openDownloadReport} disabled={downloading} aria-label="Open download report"><FileSpreadsheet size={16} />Download Report</button>
        <button type="button" className="sales-crm-report-icon-button" onClick={refreshReport} disabled={loading || downloading} aria-label="Refresh report" title="Refresh report"><RefreshCw size={17} className={loading ? 'is-spinning' : ''} /></button>
      </div>
    </header>

    <SalesCrmReportSubmissionModal isOpen={sendReportOpen} onClose={() => setSendReportOpen(false)} branches={reportBranches} initialFromDate={appliedFilters.fromDate} initialToDate={appliedFilters.toDate} onSubmitted={(result) => { setSendReportOpen(false); setDownloadNotice(result?.recipientRole === 'BRANCH_ADMIN' ? 'Report sent to Branch Admin' + (result?.branchName ? ' (' + result.branchName + ')' : '') + ' successfully.' : 'Report sent to Super Admin successfully.'); setReloadKey((value) => value + 1) }} />

    {downloadOpen ? <div className="sales-crm-report-download-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDownloadReport() }}><form className="sales-crm-report-download-modal" onSubmit={downloadReport} role="dialog" aria-modal="true" aria-labelledby="sales-crm-download-title">
      <header className="sales-crm-report-download-modal-header"><div><p className="eyebrow">REPORT DOWNLOAD</p><h2 id="sales-crm-download-title">Download Report</h2><p>Choose the branch and period for the Excel export.</p></div><button type="button" className="sales-crm-report-download-close" onClick={closeDownloadReport} disabled={downloading} aria-label="Close"><X size={17} /></button></header>
      <div className="sales-crm-report-download-form">
        <div className="sales-crm-report-download-controls"><label className="sales-crm-report-download-field">Report Type<ReportDownloadSelect value={reportDownloadFilters.scope} ariaLabel="Download report type" options={[{ value: 'all', label: 'ALL LEADS' }, { value: 'admissions', label: 'ADMISSION STUDENTS' }]} onChange={(value) => setReportDownloadFilters((current) => ({ ...current, scope: value }))} /></label>{branchScoped ? <label className="sales-crm-report-download-field">Sales Admin<ReportDownloadSelect value={reportDownloadFilters.assignedToId} ariaLabel="Download Sales Admin" options={[{ value: '', label: 'ALL SALES ADMINS' }, ...reportAssigneeOptions.map((admin) => ({ value: admin.userId, label: admin.name || admin.id }))]} onChange={(value) => setReportDownloadFilters((current) => ({ ...current, assignedToId: value }))} /></label> : <label className="sales-crm-report-download-field">Branch<ReportDownloadSelect value={reportDownloadFilters.branchId} ariaLabel="Download branch" options={[{ value: '', label: 'ALL BRANCHES' }, ...reportBranches.map((branch) => ({ value: branch.id, label: branch.branchName || branch.branchId }))]} onChange={(value) => setReportDownloadFilters((current) => ({ ...current, branchId: value }))} /></label>}</div>
        <div className="sales-crm-report-download-controls"><label className="sales-crm-report-download-field">Period type<ReportDownloadSelect value={reportDownloadFilters.period} ariaLabel="Download period type" options={[{ value: 'month', label: 'Month' }, { value: 'year', label: 'Year' }, { value: 'custom', label: 'Custom date range' }]} onChange={(value) => setReportDownloadFilters((current) => ({ ...current, period: value }))} /></label></div>
        {reportDownloadFilters.period === 'month' ? <div className="sales-crm-report-download-period-card"><label>Month<ReportDownloadSelect value={reportDownloadFilters.month} ariaLabel="Download month" options={reportMonthOptions.map(([value, name]) => ({ value, label: name }))} onChange={(value) => setReportDownloadFilters((current) => ({ ...current, month: value }))} /></label><label>Year<ReportDownloadSelect value={reportDownloadFilters.year} ariaLabel="Download year" options={reportYearOptions.map((year) => ({ value: year, label: year }))} onChange={(value) => setReportDownloadFilters((current) => ({ ...current, year: value }))} /></label></div> : reportDownloadFilters.period === 'year' ? <div className="sales-crm-report-download-period-card sales-crm-report-download-year-card"><label>Year<ReportDownloadSelect value={reportDownloadFilters.year} ariaLabel="Download year" options={reportYearOptions.map((year) => ({ value: year, label: year }))} onChange={(value) => setReportDownloadFilters((current) => ({ ...current, year: value }))} /></label></div> : <div className="sales-crm-report-download-period-card"><label>From date<input type="date" value={reportDownloadFilters.fromDate} onChange={(event) => setReportDownloadFilters((current) => ({ ...current, fromDate: event.target.value }))} /></label><label>To date<input type="date" min={reportDownloadFilters.fromDate || undefined} value={reportDownloadFilters.toDate} onChange={(event) => setReportDownloadFilters((current) => ({ ...current, toDate: event.target.value }))} /></label></div>}
        <div className="sales-crm-report-download-summary"><span>Selected scope</span><strong>{effectiveDownloadFilters.branchId ? reportBranches.find((branch) => String(branch.id) === String(effectiveDownloadFilters.branchId))?.branchName || branchName || 'Selected branch' : 'All branches'}</strong><small>{scopeLabel(reportDownloadFilters.scope)} · {exportPeriodLabel()}</small></div>
        {downloadError ? <div className="sales-crm-report-download-inline-error" role="alert"><AlertCircle size={15} />{downloadError}</div> : null}
      </div>
      <footer className="sales-crm-report-download-actions"><button type="button" className="sales-crm-report-download-cancel" onClick={closeDownloadReport} disabled={downloading}>Cancel</button><button type="submit" className="sales-crm-report-download-submit" disabled={downloading}>{downloading ? 'Generating…' : <><FileSpreadsheet size={15} />Download Excel</>}</button></footer>
    </form></div> : null}

    <section className="sales-crm-report-filter-card" aria-label="Report filters">
      <div className="sales-crm-report-filter-heading"><div><span className="sales-crm-report-filter-icon"><FileSpreadsheet size={18} /></span><div><h2>Report filters</h2><p>Choose the report scope and optional stage or status filters.</p></div></div><span className="sales-crm-report-scope-pill">{scopeLabel(appliedFilters.scope)}</span></div>
            <div className="sales-crm-report-filter-grid sales-crm-report-compact-filters">
        <label>Report Type<ReportDownloadSelect value={draftFilters.scope} ariaLabel="Report Type" options={[{ value: 'all', label: 'ALL LEADS' }, { value: 'admissions', label: 'ADMISSION STUDENTS' }]} onChange={(value) => updateDraft('scope', value)} /></label>
        {branchScoped ? <label>Sales Admin<ReportDownloadSelect value={draftFilters.assignedToId} ariaLabel="Sales Admin" options={[{ value: '', label: 'All Sales Admin' }, ...reportAssigneeOptions.map((admin) => ({ value: admin.userId, label: admin.name || admin.id }))]} onChange={updateBranchSalesAdmin} /></label> : <>
          <label>Branch<ReportDownloadSelect value={draftFilters.branchId} ariaLabel="Branch" options={[{ value: '', label: 'All Branches' }, ...reportBranches.map((branch) => ({ value: branch.id, label: branch.branchName || branch.branchId }))]} onChange={updateSalesAdminBranch} /></label>
          <label>Sales Admin<ReportDownloadSelect value={draftFilters.assignedToId} ariaLabel="Sales Admin" options={[{ value: '', label: 'All Sales Admin' }, ...visibleReportSalesAdmins.map((admin) => ({ value: admin.userId, label: admin.name || admin.userId }))]} onChange={updateBranchSalesAdmin} /></label>
        </>}
        <label>Stage<ReportDownloadSelect value={draftFilters.stage} ariaLabel="Stage" options={[{ value: '', label: 'All stages' }, ...STAGES.map(([key, label]) => ({ value: key, label }))]} onChange={(value) => applyStageStatusFilter('stage', value)} /></label>
        <label>Status<ReportDownloadSelect value={draftFilters.status} ariaLabel="Status" options={STATUSES.map(([value, label]) => ({ value, label }))} onChange={(value) => applyStageStatusFilter('status', value)} /></label>
        <div className="sales-crm-report-filter-actions"><button type="button" className="sales-crm-report-reset-button" onClick={resetFilters}>Reset</button><button type="button" className="sales-crm-report-apply-button" onClick={applyFilters}>Apply filters</button></div>
      </div>

      {filterError ? <p className="sales-crm-report-inline-error" role="alert">{filterError}</p> : null}
    </section>

    {downloadNotice ? <div className="sales-crm-report-download-success" role="status"><CheckCheck size={16} /><span>{downloadNotice}</span><button type="button" onClick={() => setDownloadNotice('')} aria-label="Dismiss download success"><X size={15} /></button></div> : null}

    {loading ? <ReportSkeleton /> : error ? <div className="sales-crm-report-error" role="alert"><AlertCircle size={20} /><span>{error}</span><button type="button" onClick={refreshReport}><RefreshCw size={15} /> Retry</button></div> : report ? <>

      <div className="sales-crm-report-context-line"><span><strong>{scopeLabel(appliedFilters.scope)}</strong></span><span>{monthYearLabel(appliedFilters.month, appliedFilters.year)} · {Number(summary.totalLeads || 0).toLocaleString('en-IN')} leads</span></div>
      <section className="sales-crm-report-cards" aria-label="Sales report metrics">{metrics.map((metric) => <MetricCard key={metric.key} {...metric} value={metric.key === 'totalRecords' ? summary.totalLeads : metric.key === 'convertedLeads' ? summary.admissions : metric.key === 'pendingCompletionLeads' ? summary.freshLeads : metric.key === 'hotLeads' ? summary.hotLeads : metric.key === 'missingLeads' ? summary.missingLeads : metric.key === 'activeLeads' ? summary.activeLeads : metric.key === 'pendingFollowUps' ? summary.pendingFollowUps : summary.nextFollowUps} onClick={() => selectMetric(metric.key)} active={metric.key === (selectedMetric || 'totalRecords')} />)}</section>
      <section className="sales-crm-report-section sales-crm-report-stage-card"><div className="sales-crm-report-section-heading"><div><h2>Lead stage snapshot</h2><p>Current stages of leads in this report, with Fresh Leads shown separately.</p></div><span className="sales-crm-report-section-count">{totalStageLeads.toLocaleString('en-IN')} leads · {pendingCompletionCount.toLocaleString('en-IN')} Fresh Leads</span></div><div className="sales-crm-report-stage-grid">{snapshotStages.map(({ key, label, accent, count }) => { const width = stageSnapshotTotal ? Math.max((count / stageSnapshotTotal) * 100, count ? 4 : 0) : 0; return <article className={`sales-crm-report-stage is-${accent}`} key={key}><div className="sales-crm-report-stage-top"><span className="sales-crm-report-stage-name">{label}</span><strong>{count.toLocaleString('en-IN')}</strong></div><div className="sales-crm-report-stage-track"><span style={{ width: `${width}%` }} /></div><small>{stageSnapshotTotal ? `${Math.round((count / stageSnapshotTotal) * 100)}% of report records` : 'No records'}</small></article> })}</div></section>
      <section id="sales-crm-report-lead-breakdown" className="sales-crm-report-section sales-crm-report-table-card"><div className="sales-crm-report-section-heading"><div><h2>{breakdownHeading}</h2><p className="sales-crm-report-results-summary" aria-live="polite"><strong className="sales-crm-report-results-count">{filteredRows.length.toLocaleString('en-IN')}</strong>{selectedMetric ? <span className="sales-crm-report-results-category">{selectedMetricLabel}</span> : null}<span className="sales-crm-report-results-copy">{filteredRows.length === 1 ? 'result' : 'results'} found</span></p></div><label className="sales-crm-report-table-search"><Search size={16} /><input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setTablePage(1) }} placeholder="Search lead, student, branch, or owner" aria-label="Search report records" />{search ? <button type="button" onClick={() => { setSearch(''); setTablePage(1) }} aria-label="Clear search"><X size={14} /></button> : null}</label></div>{!filteredRows.length ? <div className="sales-crm-report-empty"><span><Users size={20} /></span><strong>{search ? 'No matching records' : 'No report data'}</strong><p>{search ? 'Try a different search term.' : `There are no ${breakdownHeading.toLowerCase()} records for ${monthYearLabel(appliedFilters.month, appliedFilters.year)}.`}</p></div> : <><div className="sales-crm-report-table-scroll"><table className="sales-crm-report-table"><thead><tr><th>Lead ID</th><th>Student</th><th>Lead Date</th><th>Branch</th><th>Assigned To</th><th>Stage</th><th>Status</th><th>Next Follow-up</th><th>Follow-ups</th></tr></thead><tbody>{visibleRows.map((lead) => <tr key={lead.id || lead.leadId || lead.studentId}><td>{lead.isPendingCompletion ? <span className="sales-crm-report-fresh-lead-text">Fresh Lead</span> : <strong className="sales-crm-report-lead-id">{lead.leadId || '—'}</strong>}{lead.studentId ? <small className="sales-crm-report-sub-cell">{lead.studentId}</small> : null}</td><td className="sales-crm-report-student">{lead.isPendingCompletion ? <span className="sales-crm-report-fresh-lead-text">{lead.studentName || 'Fresh Lead'}</span> : lead.studentName || '—'}</td><td>{formatDateOnly(lead.leadDate)}</td><td>{lead.branch || '—'}</td><td>{lead.assignedTo || '—'}</td><td>{lead.isPendingCompletion ? '—' : <span className={`sales-crm-report-badge is-stage-${String(lead.stage || '').toLowerCase()}`}>{readable(lead.stage)}</span>}</td><td>{lead.isPendingCompletion ? <span className="sales-crm-report-badge is-status-pending">Fresh Leads</span> : <span className={`sales-crm-report-badge is-status-${String(lead.status || '').toLowerCase().replaceAll('_', '-')}`}>{readable(lead.status)}</span>}</td><td>{lead.nextFollowUpDate ? `${formatDateOnly(lead.nextFollowUpDate)}${lead.nextFollowUpTime ? ` · ${lead.nextFollowUpTime}` : ''}` : selectedMetric === 'missingLeads' ? 'Not scheduled' : '—'}</td><td>{Number(lead.periodFollowUpCount || 0).toLocaleString('en-IN')}</td></tr>)}</tbody></table></div><div className="sales-crm-report-pagination"><span>Showing {((currentPage - 1) * pageSize) + 1}-{Math.min(currentPage * pageSize, filteredRows.length)} of {filteredRows.length}</span><div><button type="button" disabled={currentPage <= 1} onClick={() => setTablePage((page) => Math.max(1, page - 1))}>Previous</button><strong>Page {currentPage} of {totalPages}</strong><button type="button" disabled={currentPage >= totalPages} onClick={() => setTablePage((page) => Math.min(totalPages, page + 1))}>Next</button></div></div></>}</section>
    </> : null}
  </section>
}
