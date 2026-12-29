import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import { getCitiesOfState, getCountries, getStatesOfCountry } from '@countrystatecity/countries-browser'
import html2pdf from 'html2pdf.js'
import {
  BadgeCheck,
  Bell,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CircleUserRound,
  CheckCircle2,
  Mail,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  MoreVertical,
  ChevronRight,
  MapPin,
  Phone,
  Menu,
  X,
  Shield,
  UserRound,
  Users,
  ChevronDown,
  PanelLeftOpen,
  PanelLeftClose,
  ShieldCheck,
  UserPlus,
} from 'lucide-react'

import { useAuth } from '../auth/useAuth'
import { createBranch, deleteBranch, listBranches, resendBranchInvitation, updateBranch } from '../services/branchService'
import {
  addBranchLoginNotification,
  hasBranchNotification,
} from '../lib/notificationStore'
import { PaginationBar } from '../components/PaginationBar'
import { clearPersistedSuperAdminEmbeddedView, SUPER_ADMIN_EMBEDDED_VIEW_STORAGE_KEY } from '../lib/superAdminEmbeddedView'
import { SuperAdminNotificationBell } from '../components/SuperAdminNotificationBell'
import { UploadProgressIndicator } from '../components/UploadProgressIndicator'
import { BranchAttendanceReportModal } from '../components/BranchAttendanceReportModal'
import { getBranchAdminAttendanceStatusForSuperAdmin, getBranchFacultyAttendanceStatus } from '../services/attendanceService'
import { listAllBranchCourses } from '../services/branchCourseService'
import { listBranchBatches } from '../services/branchBatchService'
import { listFacultyTodayWorkEntries } from '../lib/facultyTodayWorkStore'
import { BranchDashboardPage } from './BranchDashboardPage'
import { SalesAdminDashboardPage } from './SalesAdminDashboardPage'
import { Student360Page } from './Student360Page'
import StudentCalendarPage from './StudentCalendarPage'
import { request, setImpersonateBranchId, setImpersonateSalesAdminId } from '../services/apiClient'
import { assignBranchAccess, listBranchAccessUsers } from '../services/userRoleManagementService'
import { SuperAdminOverallDashboard } from '../components/SuperAdminOverallDashboard'
import { SuperAdminMetricDetailPage } from '../components/SuperAdminMetricDetailPage'
import { SuperAdminSidebarNav } from '../components/SuperAdminSidebarNav'
import { SuperAdminDiscontinuationPage } from './SuperAdminDiscontinuationPage'
import { UserRoleManagementPage } from './UserRoleManagementPage'
import { HelpdeskSupportPanel } from '../components/HelpdeskSupportPanel'
import { AccountSettingsPanel } from '../components/AccountSettingsPanel'
import { SuperAdminProfilePanel } from '../components/SuperAdminProfilePanel'
import { BranchReportsAnalyticsPage } from './BranchReportsAnalyticsPage'
import { SalesCrmReportPage } from './SalesCrmReportPage'
import { SuperAdminSalesCrmPanel } from '../components/SuperAdminSalesCrmPanel'
import { SuperAdminInstituteLeavePanel } from '../components/SuperAdminInstituteLeavePanel'
import SuperAdminSalesAdminLeavePage from './SuperAdminSalesAdminLeavePage'
import SuperAdminPaymentsPage from './SuperAdminPaymentsPage'
import SuperAdminCoursesPage from './SuperAdminCoursesPage'
import SuperAdminAcademicTestReportPage from './SuperAdminAcademicTestReportPage'
import { CompletedStudentsPage } from './CompletedStudentsPage'
import { loadBranchStudents } from '../lib/branchStudentStore'
import { loadBranchPaymentHistoryEntries } from '../lib/branchPaymentHistoryStore'
import { buildModernPaymentReceiptHtml } from '../components/payments/RecordPayment'
import '../styles/SuperAdminDashboardPage.css'
import { useSocket } from '../realtime/socketContext'
import { SUPER_ADMIN_CONNECTION_READY_EVENT, SUPER_ADMIN_DASHBOARD_EVENTS, SUPER_ADMIN_MODULE_EVENTS } from '../realtime/dashboardEvents'

function normalizeSuperAdminMatch(value) {
  return String(value || '').trim().toLowerCase()
}

function getSuperAdminFacultyBatches(faculty = {}, batchGroups = []) {
  const facultyIds = [faculty.id, faculty.facultyId].map(normalizeSuperAdminMatch).filter(Boolean)
  const facultyName = normalizeSuperAdminMatch(faculty.name || faculty.facultyName)
  return (Array.isArray(batchGroups) ? batchGroups : [])
    .filter((group) => {
      const groupIds = [group.facultyId, group.branchFacultyId, group.facultyUserId].map(normalizeSuperAdminMatch).filter(Boolean)
      const groupName = normalizeSuperAdminMatch(group.facultyName || group.branchFacultyName)
      return facultyIds.some((id) => groupIds.includes(id)) || Boolean(facultyName && facultyName === groupName)
    })
    .flatMap((group) => {
      const rows = Array.isArray(group.batches) && group.batches.length ? group.batches : [group]
      return rows.map((batch) => ({
        group,
        batch,
        batchId: batch.batchId || batch.id || group.batchId || group.id || '',
        batchName: batch.batchName || group.batchName || batch.batchId || group.batchId || 'Unnamed batch',
        timing: batch.batchTiming || [batch.startTime && `${batch.startTime} ${batch.startPeriod || ''}`, batch.endTime && `${batch.endTime} ${batch.endPeriod || ''}`].filter(Boolean).join(' - ') || '-',
      }))
    })
}

function facultyWorkLogStatusLabel(status) {
  return {
    LOGGED_IN: 'Logged In',
    WEBSITE_LOGGED_OUT_WORKLOG_ACTIVE: 'Logged In',
    WORKLOG_COMPLETED: 'Logged Out',
    AUTO_CLOSED: 'Logged Out',
    NOT_LOGGED_IN: 'Not Logged In',
  }[String(status || '').toUpperCase()] || 'Not Logged In'
}

function facultyWorkLogTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true }).format(date)
}

function facultyWorkLogDuration(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0))
  return [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60].map((part) => String(part).padStart(2, '0')).join(':')
}

function liveFacultyWorkSeconds(status, now) {
  const base = Math.max(0, Math.floor(Number(status?.workingSeconds) || 0))
  if (!['LOGGED_IN', 'WEBSITE_LOGGED_OUT_WORKLOG_ACTIVE'].includes(String(status?.status || '').toUpperCase())) return base
  const serverTime = new Date(status?.currentServerTime || '').getTime()
  return Number.isFinite(serverTime) ? base + Math.max(0, Math.floor((now - serverTime) / 1000)) : base
}

function SuperAdminFacultyDetailsDrawer({ faculty, batchGroups, onClose }) {
  const [activeTab, setActiveTab] = useState('details')
  const [attendanceStatus, setAttendanceStatus] = useState(null)
  const [attendanceNow, setAttendanceNow] = useState(() => Date.now())
  const assignedBatches = useMemo(() => getSuperAdminFacultyBatches(faculty, batchGroups), [batchGroups, faculty])

  useEffect(() => {
    let active = true
    queueMicrotask(() => { if (active) setAttendanceStatus(null) })
    getBranchFacultyAttendanceStatus(faculty?.id || faculty?.facultyId)
      .then((next) => { if (active) setAttendanceStatus(next || null) })
      .catch(() => { if (active) setAttendanceStatus(null) })
    return () => { active = false }
  }, [faculty?.id, faculty?.facultyId])

  useEffect(() => {
    if (!attendanceStatus) return undefined
    const timerId = window.setInterval(() => setAttendanceNow(Date.now()), 1000)
    return () => window.clearInterval(timerId)
  }, [attendanceStatus])

  return (
    <div className="super-admin-faculty-drawer-backdrop" role="presentation" onClick={onClose}>
      <aside className="super-admin-faculty-drawer" role="dialog" aria-modal="true" aria-labelledby="super-admin-faculty-title" onClick={(event) => event.stopPropagation()}>
        <header className="super-admin-faculty-drawer-header">
          <div><p className="branch-management-kicker">FACULTY DETAILS</p><h2 id="super-admin-faculty-title">{faculty.name || faculty.facultyName || '-'}</h2><span>{faculty.facultyId || '-'}</span></div>
          <button type="button" onClick={onClose} aria-label="Close faculty details"><X size={22} /></button>
        </header>
        <section className="super-admin-faculty-work-log">
          <div className="super-admin-faculty-work-log-heading"><h3>Today's Work Log</h3></div>
          <div className="super-admin-faculty-work-log-grid">
            <div><span>Status</span><strong className={`is-${String(attendanceStatus?.status || 'NOT_LOGGED_IN').toLowerCase().replaceAll('_', '-')}`}>{facultyWorkLogStatusLabel(attendanceStatus?.status)}</strong></div>
            <div><span>Login Time</span><strong>{facultyWorkLogTime(attendanceStatus?.firstLoginAt)}</strong></div>
            <div><span>Logout Time</span><strong>{facultyWorkLogTime(attendanceStatus?.finalLogoutAt)}</strong></div>
            <div><span>Total Duration</span><strong>{facultyWorkLogDuration(liveFacultyWorkSeconds(attendanceStatus, attendanceNow))}</strong></div>
          </div>
        </section>
        <div className="super-admin-faculty-drawer-tabs" role="tablist" aria-label="Faculty detail tabs">
          <button type="button" className={activeTab === 'details' ? 'is-active' : ''} onClick={() => setActiveTab('details')}>DETAILS</button>
          <button type="button" className={activeTab === 'batches' ? 'is-active' : ''} onClick={() => setActiveTab('batches')}>BATCHES &amp; STUDENTS <span>{assignedBatches.length}</span></button>
        </div>
        <div className="super-admin-faculty-drawer-body">
          {activeTab === 'details' ? (
            <>
            <div className="super-admin-faculty-info-table">
              {[
                ['Faculty ID', faculty.facultyId],
                ['Faculty Name', faculty.name || faculty.facultyName],
                ['Email Address', faculty.email],
                ['Phone Number', faculty.phone || faculty.mobile],
                ['Country', faculty.country],
                ['State', faculty.state],
                ['City', faculty.city],
                ['Faculty Weekly Off Days', faculty.weeklyOffDay],
                ['Address', faculty.address],
              ].map(([label, value]) => <div className="super-admin-faculty-info-row" key={label}><span>{label}</span><strong>{value || '-'}</strong></div>)}
            </div>
            </>
          ) : (
            <section className="super-admin-faculty-batches-panel">
              <div className="super-admin-faculty-batches-heading"><div><h3>Assigned batches</h3></div><strong>{assignedBatches.length} batch{assignedBatches.length === 1 ? '' : 'es'}</strong></div>
              {assignedBatches.length ? <div className="super-admin-faculty-batches-table-wrap"><table><thead><tr><th>Course Name</th><th>Batch Name</th><th>Timing</th></tr></thead><tbody>{assignedBatches.map((item) => <tr key={`${item.group.id || item.batchId}-${item.batchId}`}><td>{item.group.courseName || '-'}</td><td><strong>{item.batchName}</strong><small>{item.batchId}</small></td><td>{item.timing}</td></tr>)}</tbody></table></div> : <p className="super-admin-faculty-empty">No batches assigned to this faculty.</p>}
            </section>
          )}
        </div>
      </aside>
    </div>
  )
}

function AvatarBadge() {
  return (
    <span className="super-admin-avatar" aria-hidden="true">
      <span className="super-admin-avatar-mark">
        <Shield size={18} strokeWidth={2.2} />
      </span>
    </span>
  )
}

function SidebarUserAvatar() {
  return (
    <span className="super-admin-sidebar-user-avatar" aria-hidden="true">
      <CircleUserRound size={28} strokeWidth={1.9} />
      <span className="super-admin-sidebar-user-status" />
    </span>
  )
}

function SuperAdminLogoutModal({ isOpen, onCancel, onConfirm }) {
  if (!isOpen) return null

  return (
    <div className="branch-modal-backdrop" role="presentation">
      <div className="super-admin-logout-modal" role="dialog" aria-modal="true" aria-labelledby="super-admin-calendar-logout-title">
        <h2 id="super-admin-calendar-logout-title">Are you sure you want to logout?</h2>
        <div className="super-admin-logout-actions">
          <button type="button" className="super-admin-logout-cancel" onClick={onCancel}>Cancel</button>
          <button type="button" className="super-admin-logout-submit" onClick={onConfirm}>Logout</button>
        </div>
      </div>
    </div>
  )
}

function formatToday() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDisplayDate(value) {
  const text = String(value || '').trim()
  if (!text) return '-'

  const date = new Date(`${text}T00:00:00`)
  if (Number.isNaN(date.getTime())) return text

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function formatBranchWorkLogTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date)
}

function formatBranchWorkLogDuration(seconds) {
  const total = Math.max(0, Number(seconds) || 0)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  return hours ? `${hours}h ${String(minutes).padStart(2, '0')}m` : `${minutes}m`
}

function branchWorkLogStatusLabel(value) {
  return {
    LOGGED_IN: 'Logged In',
    // A website logout keeps the attendance work log open. From the
    // read-only Super Admin view the admin is still considered logged in.
    WEBSITE_LOGGED_OUT_WORKLOG_ACTIVE: 'Logged In',
    WORKLOG_COMPLETED: 'Work Log Completed',
    AUTO_CLOSED: 'Auto Closed',
    NOT_LOGGED_IN: 'Not Logged In',
  }[String(value || '').trim().toUpperCase()] || 'Not Logged In'
}

function getResendMailStatus(branch) {
  const status = String(branch?.resendMailStatus || (branch?.welcomeMailSent ? 'Active' : 'Inactive'))
    .trim()
    .toLowerCase()

  return status === 'active' ? 'Active' : 'Inactive'
}

function isResendMailActive(branch) {
  return getResendMailStatus(branch) === 'Active'
}

function getNormalizedBranchStatus(branch = {}) {
  return String(branch?.status || '').trim().toLowerCase() === 'active' ? 'Active' : 'Inactive'
}

function getNormalizedResendMailStatus(branch = {}) {
  return getResendMailStatus(branch)
}

function pickFirstNonEmpty(...values) {
  for (const value of values) {
    const text = String(value || '').trim()
    if (text) return text
  }

  return ''
}

function getBranchFilterWidth(value, branches = []) {
  if (value === 'all') return 175
  const selectedBranch = branches.find((branch) => String(branch.id || branch.branchId) === String(value))
  const labelLength = String(selectedBranch?.branchName || selectedBranch?.branchId || '').length
  return Math.min(320, Math.max(175, Math.round(labelLength * 7.4 + 58)))
}

function BranchFilterSelect({ value, branches, onChange, ariaLabel }) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)
  const selectedBranch = branches.find((branch) => String(branch.id || branch.branchId) === String(value))
  const selectedLabel = value === 'all' ? 'All branches' : (selectedBranch?.branchName || selectedBranch?.branchId || 'Select branch')

  useEffect(() => {
    if (!isOpen) return undefined
    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [isOpen])

  return (
    <div ref={containerRef} className={`super-admin-branch-filter ${isOpen ? 'is-open' : ''}`.trim()} style={{ width: `${getBranchFilterWidth(value, branches)}px` }}>
      <button type="button" className="super-admin-branch-filter-trigger" aria-label={ariaLabel} aria-expanded={isOpen} onClick={() => setIsOpen((current) => !current)}>
        <span>{selectedLabel}</span>
        <ChevronDown size={15} strokeWidth={2.2} aria-hidden="true" />
      </button>
      {isOpen ? (
        <div className="super-admin-branch-filter-menu" role="listbox" aria-label={ariaLabel}>
          <button type="button" role="option" aria-selected={value === 'all'} className={`super-admin-branch-filter-option ${value === 'all' ? 'is-selected' : ''}`.trim()} onClick={() => { onChange('all'); setIsOpen(false) }}>All branches</button>
          {branches.map((branch) => {
            const branchValue = branch.id || branch.branchId
            const isSelected = String(branchValue) === String(value)
            return <button key={branchValue} type="button" role="option" aria-selected={isSelected} className={`super-admin-branch-filter-option ${isSelected ? 'is-selected' : ''}`.trim()} onClick={() => { onChange(String(branchValue)); setIsOpen(false) }}>{branch.branchName || branch.branchId || 'Unnamed branch'}</button>
          })}
        </div>
      ) : null}
    </div>
  )
}

function formatReceiptDate(value) {
  const raw = String(value || '').trim()
  if (!raw) return formatDisplayDate(formatToday())
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) return raw
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function getGlobalStudentCourseRows(student = {}) {
  const enrollments = Array.isArray(student.courseEnrollments)
    ? student.courseEnrollments.filter(Boolean)
    : []
  if (enrollments.length) return enrollments
  return [{
    courseId: student.courseId,
    courseName: student.courseName || student.courseInterested || student.course?.name,
    batchId: student.batchId,
    batchName: student.batchName,
    courseCompletion: student.courseCompletion,
    courseCompletionStatus: student.courseCompletionStatus,
  }]
}

function getGlobalCourseCompletionLabel(course = {}, student = {}) {
  const completionByCourse = student.courseCompletionByCourse || {}
  const mappedCourseStatus = course.courseId ? completionByCourse[course.courseId] : ''
  const status = String(course.courseCompletionStatus || course.courseCompletion || mappedCourseStatus || student.courseCompletionStatus || student.courseCompletion || '').trim().toUpperCase()
  const courseProgress = Number(course.courseProgress ?? course.courseCompletionPercentage ?? course.progress)
  // Branch Admin derives completion from the effective course progress when
  // the stored enrollment status is stale. Keep the Super Admin table aligned.
  if (status !== 'DISCONTINUED' && Number.isFinite(courseProgress) && courseProgress >= 100) return 'Course Completed'
  if (status === 'COMPLETED') return 'Course Completed'
  if (status === 'DISCONTINUED') return 'Discontinued'
  if (status === 'ACTIVE') return 'Active'
  return 'In Progress'
}

async function downloadSuperAdminPaymentReceipt(payment = {}, student = {}) {
  const receiptElement = document.createElement('div')
  const amount = Number(payment.amount ?? payment.paidAmount ?? payment.amountPaid ?? payment.credit ?? 0)
  const totalFee = Number(student.finalFee ?? student.courseAmount ?? student.totalAmount ?? student.afterDiscount ?? 0)
  const totalPaid = Number(student.totalPaid ?? student.paidAmount ?? student.amountPaid ?? amount)
  const paymentDate = payment.dateRaw || payment.date || payment.paymentDate || payment.paymentDateRaw || payment.paidDate || payment.createdAt || formatToday()
  const receiptNumber = String(payment.receiptNumber || payment.receiptNo || payment.id || `receipt-${Date.now()}`)
  const branch = student.branch || {}

  try {
    receiptElement.innerHTML = buildModernPaymentReceiptHtml({
      logoUrl: `${window.location.origin}/logo.png`,
      instituteName: student.instituteName || student.organizationName || 'CISPRO',
      branchName: student.branchName || branch.branchName || branch.name || student.branchCode || '-',
      branchAddress: student.branchAddress || branch.branchAddress || branch.address || '-',
      branchPhone: student.branchPhone || branch.branchPhone || branch.phone || '-',
      branchEmail: student.branchEmail || branch.branchEmail || branch.email || '-',
      studentName: student.studentName || student.name || 'Student',
      studentId: student.studentId || student.id || '-',
      studentEmail: student.emailAddress || student.email || '-',
      studentPhone: student.mobileNumber || student.phone || '-',
      studentAddress: student.address || student.fullAddress || student.location || '-',
      courseName: student.courseName || student.courseInterested || student.course?.name || student.course || '-',
      courseCode: student.courseCode || student.course?.code || '-',
      courseType: student.courseType || student.course?.type || '-',
      courseStartDate: student.courseStartDate || '-',
      batchName: student.batchName || student.batch || student.batchId || '-',
      facultyName: student.facultyName || student.faculty?.name || '-',
      receiptNumber,
      receiptDate: formatReceiptDate(paymentDate),
      paymentDate: formatReceiptDate(paymentDate),
      paymentTime: new Date(paymentDate).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      paymentFor: payment.payAgainst || payment.description || 'Payment',
      paymentMode: payment.paymentMode || payment.mode || payment.paymentMethod || '-',
      transactionReference: payment.transactionReference || payment.referenceId || '-',
      collectedBy: payment.collectedBy || payment.collectedByName || payment.createdByName || student.branchAdminName || '-',
      notes: payment.notes || '-',
      paymentStatus: payment.status || 'Paid',
      totalCourseFee: totalFee,
      previouslyPaid: Math.max(totalPaid - amount, 0),
      currentPayment: amount,
      totalPaid,
      balance: Math.max(totalFee - totalPaid, 0),
      installments: Array.isArray(student.installmentSchedule) ? student.installmentSchedule : [],
      paymentAlreadyApplied: true,
      compactReceipt: true,
    })
    receiptElement.style.position = 'fixed'
    receiptElement.style.left = '-10000px'
    receiptElement.style.top = '0'
    document.body.appendChild(receiptElement)
    const receiptPage = receiptElement.querySelector('.receipt-page')
    if (!receiptPage) throw new Error('Receipt template could not be rendered')

    await html2pdf().set({
      margin: 0,
      filename: `Payment_Receipt_${receiptNumber.replace(/[^a-z0-9_-]/gi, '-')}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
      pagebreak: { mode: ['css', 'legacy'], avoid: ['.card', '.meta-grid', '.amount-box', '.payment-status', '.next-payment', '.receipt-footer', 'tr'] },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    }).from(receiptPage).save()
  } catch (error) {
    console.error('Failed to generate Super Admin payment receipt:', error)
    window.alert('Unable to download payment receipt. Please try again.')
  } finally {
    receiptElement.remove()
  }
}

function SuperAdminOptionSelect({ value, options, onChange, ariaLabel, width = 128 }) {
  const containerRef = useRef(null)
  const [isOpen, setIsOpen] = useState(false)
  const selectedOption = options.find((option) => String(option.value) === String(value)) || options[0]

  useEffect(() => {
    if (!isOpen) return undefined

    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [isOpen])

  return (
    <div
      ref={containerRef}
      className={`super-admin-branch-filter super-admin-option-select ${isOpen ? 'is-open' : ''}`.trim()}
      style={{ width: `${width}px` }}
    >
      <button
        type="button"
        className="super-admin-branch-filter-trigger"
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((current) => !current)}
      >
        <span>{selectedOption?.label || ''}</span>
        <ChevronDown size={15} strokeWidth={2.2} aria-hidden="true" />
      </button>
      {isOpen ? (
        <div className="super-admin-branch-filter-menu" role="listbox" aria-label={ariaLabel}>
          {options.map((option) => {
            const isSelected = String(option.value) === String(value)
            return (
              <button
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`super-admin-branch-filter-option ${isSelected ? 'is-selected' : ''}`.trim()}
                key={option.value}
                onClick={() => {
                  onChange(option.value)
                  setIsOpen(false)
                }}
              >
                {option.label}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

function SuperAdminStudentTableSkeleton() {
  return (
    <div className="super-admin-student-table-skeleton" role="status" aria-label="Loading students">
      {Array.from({ length: 5 }, (_, index) => (
        <div className="super-admin-student-skeleton-row" key={index}>
          {Array.from({ length: 7 }, (_, cellIndex) => <span key={cellIndex} />)}
        </div>
      ))}
    </div>
  )
}

function SuperAdminTableSkeleton({ columns = 6, label = 'Loading records' }) {
  return (
    <div className="super-admin-table-skeleton" role="status" aria-label={label}>
      {Array.from({ length: 5 }, (_, rowIndex) => (
        <div className="super-admin-table-skeleton-row" key={rowIndex}>
          {Array.from({ length: columns }, (_, cellIndex) => <span key={cellIndex} />)}
        </div>
      ))}
    </div>
  )
}

function SuperAdminSectionSkeleton({ section = 'dashboard' }) {
  const isTableSection = ['branches', 'sales-admin', 'branch-admin', 'faculty', 'students', 'exams-results', 'faculty-leave', 'sales-admin-leave', 'leave-management', 'discontinuations', 'reports'].includes(section)
  const title = section === 'dashboard' ? 'Loading dashboard' : 'Loading page'
  return (
    <section className="super-admin-section-skeleton" role="status" aria-label={title}>
      <div className="super-admin-section-skeleton-heading"><span /><span /><span /></div>
      <div className="super-admin-section-skeleton-summary">{Array.from({ length: 4 }, (_, index) => <article key={index}><span /><strong /></article>)}</div>
      {isTableSection ? <SuperAdminTableSkeleton columns={section === 'sales-admin' ? 8 : 6} label={title} /> : <div className="super-admin-section-skeleton-panels"><span /><span /></div>}
    </section>
  )
}

const DEFAULT_BRANCH_COUNTRY_NAME = 'India'
const DEFAULT_BRANCH_STATE_NAME = 'Tamil Nadu'

function getDefaultBranchCountry(countryOptions = []) {
  return (Array.isArray(countryOptions) ? countryOptions : []).find((item) => {
    const name = String(item?.name || '').trim().toLowerCase()
    const iso2 = String(item?.iso2 || '').trim().toUpperCase()
    return name === DEFAULT_BRANCH_COUNTRY_NAME.toLowerCase() || iso2 === 'IN'
  })
}

function getDefaultBranchState(stateOptions = []) {
  return (Array.isArray(stateOptions) ? stateOptions : []).find((item) => {
    const name = String(item?.name || '').trim().toLowerCase()
    const iso2 = String(item?.iso2 || '').trim().toUpperCase()
    return name === DEFAULT_BRANCH_STATE_NAME.toLowerCase() || iso2 === 'TN'
  })
}

function validateBranchField(field, value) {
  const text = String(value || '').trim()

  switch (field) {
    case 'branchId':
      if (!text) return 'Branch ID is required'
      if (!/^(?:CIS)?[A-Z]{2,12}\d{3}$/.test(text)) return 'Enter a branch code such as SAI001'
      return ''
    case 'branchName':
      if (!text) return 'Branch name is required'
      if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(text)) return 'Branch name must contain letters only'
      return ''
    case 'branchAdminName':
      if (!text) return 'Branch admin name is required'
      if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(text)) return 'Branch admin name must contain letters only'
      return ''
    case 'branchEmail':
      if (!text) return 'Email is required'
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return 'Enter a valid email address'
      return ''
    case 'branchPhone':
      if (!text) return 'Phone number is required'
      if (!/^\d{10}$/.test(text)) return 'Phone number must be exactly 10 digits'
      return ''
    case 'branchCountry':
      if (!text) return 'Country is required'
      return ''
    case 'branchState':
      if (!text) return 'State is required'
      return ''
    case 'branchDistrict':
      if (!text) return 'City is required'
      return ''
    case 'branchAddress':
      if (!text) return 'Address is required'
      return ''
    default:
      return ''
  }
}

function getDuplicateBranchEmailError(branchEmail, existingBranches = [], ignoreBranchId = null) {
  const normalizedEmail = String(branchEmail || '').trim().toLowerCase()
  if (!normalizedEmail) return ''

  const normalizedIgnoreBranchId = ignoreBranchId == null ? null : String(ignoreBranchId).trim().toLowerCase()
  const branchesList = (Array.isArray(existingBranches) ? existingBranches : []).filter(
    (branch) => String(branch?.id || '').trim().toLowerCase() !== normalizedIgnoreBranchId,
  )

  const emailExists = branchesList.some(
    (branch) => String(branch?.branchEmail || '').trim().toLowerCase() === normalizedEmail,
  )

  return emailExists ? 'Email already exists' : ''
}

function getDuplicateBranchPhoneError(branchPhone, existingBranches = [], ignoreBranchId = null) {
  const normalizedPhone = String(branchPhone || '').trim().replace(/\D+/g, '')
  if (!normalizedPhone) return ''

  const normalizedIgnoreBranchId = ignoreBranchId == null ? null : String(ignoreBranchId).trim().toLowerCase()
  const branchesList = (Array.isArray(existingBranches) ? existingBranches : []).filter(
    (branch) => String(branch?.id || '').trim().toLowerCase() !== normalizedIgnoreBranchId,
  )

  const phoneExists = branchesList.some(
    (branch) => String(branch?.branchPhone || '').trim().replace(/\D+/g, '') === normalizedPhone,
  )

  return phoneExists ? 'Branch phone number already exists' : ''
}

function validateBranchForm(form, existingBranches = [], ignoreBranchId = null) {
  const normalizedBranchId = String(form.branchId || '').trim().toLowerCase()
  const normalizedIgnoreBranchId = ignoreBranchId == null ? null : String(ignoreBranchId).trim().toLowerCase()
  const branchesList = (Array.isArray(existingBranches) ? existingBranches : []).filter(
    (branch) => String(branch?.id || '').trim().toLowerCase() !== normalizedIgnoreBranchId,
  )
  const branchIdExists = branchesList.some(
    (branch) => String(branch?.branchId || '').trim().toLowerCase() === normalizedBranchId,
  )
  const duplicateEmailError = getDuplicateBranchEmailError(form.branchEmail, existingBranches, ignoreBranchId)
  const duplicatePhoneError = getDuplicateBranchPhoneError(form.branchPhone, existingBranches, ignoreBranchId)

  return {
    branchId:
      validateBranchField('branchId', form.branchId) ||
      (normalizedBranchId && branchIdExists ? 'Branch ID already exists' : ''),
    branchName: validateBranchField('branchName', form.branchName),
    branchAdminName: validateBranchField('branchAdminName', form.branchAdminName),
    branchEmail: validateBranchField('branchEmail', form.branchEmail) || duplicateEmailError,
    branchPhone: validateBranchField('branchPhone', form.branchPhone) || duplicatePhoneError,
    branchCountry: validateBranchField('branchCountry', form.branchCountry),
    branchState: validateBranchField('branchState', form.branchState),
    branchDistrict: validateBranchField('branchDistrict', form.branchDistrict),
    branchAddress: validateBranchField('branchAddress', form.branchAddress),
  }
}

function getInitialSuperAdminSection(search = '') {
  const params = new URLSearchParams(search)
  const section = params.get('section')
  return ['branches', 'branch-admin', 'faculty', 'sales-admin', 'user-role', 'students', 'completed-students', 'course-management', 'payments', 'exams-results', 'academic-tests', 'leave-management', 'faculty-leave', 'sales-admin-leave', 'discontinuations', 'helpdesk', 'settings', 'profile', 'reports', 'metric-branches', 'metric-students', 'metric-admissions', 'metric-total-payment', 'metric-month-payment', 'metric-outstanding', 'metric-month-due', 'metric-today-due', 'metric-overdue', 'metric-due-students', 'metric-today-collection'].includes(section) ? section : 'dashboard'
}

function readPersistedEmbeddedView() {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(SUPER_ADMIN_EMBEDDED_VIEW_STORAGE_KEY)
    if (!raw) return null
    const stored = JSON.parse(raw)
    const mode = stored?.mode === 'sales' ? 'sales' : stored?.mode === 'branch' ? 'branch' : ''
    const target = mode === 'sales' ? stored?.salesAdmin : stored?.branch
    if (!mode || !target || !(target.id || target.branchId)) {
      window.sessionStorage.removeItem(SUPER_ADMIN_EMBEDDED_VIEW_STORAGE_KEY)
      return null
    }
    const branchId = target.id || target.branchId || null
    const salesAdminId = mode === 'sales' ? (target.salesAdminId || null) : null
    setImpersonateBranchId(branchId)
    setImpersonateSalesAdminId(salesAdminId)
    return { mode, branch: mode === 'branch' ? target : null, salesAdmin: mode === 'sales' ? target : null }
  } catch {
    try { window.sessionStorage.removeItem(SUPER_ADMIN_EMBEDDED_VIEW_STORAGE_KEY) } catch { /* ignore storage failures */ }
    return null
  }
}

function persistEmbeddedView(mode, target) {
  if (typeof window === 'undefined' || !target) return
  try {
    window.sessionStorage.setItem(SUPER_ADMIN_EMBEDDED_VIEW_STORAGE_KEY, JSON.stringify({
      mode,
      branch: mode === 'branch' ? target : null,
      salesAdmin: mode === 'sales' ? target : null,
    }))
  } catch { /* ignore storage failures */ }
}

export function SuperAdminDashboardPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { signOut, user } = useAuth()
  const { subscribeEvent } = useSocket()
  const [persistedEmbeddedView] = useState(() => readPersistedEmbeddedView())
  const [activeSection, setActiveSection] = useState(() => getInitialSuperAdminSection(location.search))
  const [isSectionLoading, setIsSectionLoading] = useState(true)
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    try { return window.localStorage.getItem('cispro.super-admin-sidebar-collapsed') === 'true' } catch { return false }
  })
  const [isBranchesExpanded, setIsBranchesExpanded] = useState(false)
  const [branches, setBranches] = useState([])
  const [isBranchesLoading, setIsBranchesLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [allBranchStudents, setAllBranchStudents] = useState([])
  const [allBranchFaculty, setAllBranchFaculty] = useState([])
  const [allBranchBatches, setAllBranchBatches] = useState([])
  const [allBranchLeaves, setAllBranchLeaves] = useState([])
  const [allInstituteLeaves, setAllInstituteLeaves] = useState([])
  const [globalFacultyPage, setGlobalFacultyPage] = useState(1)
  const [globalStudentPage, setGlobalStudentPage] = useState(1)
  const [globalLeavePage, setGlobalLeavePage] = useState(1)
  const [globalFacultyBranchFilter, setGlobalFacultyBranchFilter] = useState('all')
  const [globalFacultyStatusFilter, setGlobalFacultyStatusFilter] = useState('all')
  const [globalStudentBranchFilter, setGlobalStudentBranchFilter] = useState('all')
  const [globalFacultySearch, setGlobalFacultySearch] = useState('')
  const [globalFacultySort, setGlobalFacultySort] = useState('createdAt')
  const [globalStudentSearch, setGlobalStudentSearch] = useState('')
  const [globalStudentSort, setGlobalStudentSort] = useState('createdAt')
  const [globalLeaveSearch, setGlobalLeaveSearch] = useState('')
  const [globalLeaveStatusFilter, setGlobalLeaveStatusFilter] = useState('all')
  const [globalLeaveSort, setGlobalLeaveSort] = useState('createdAt')
  const [globalStudentRefreshKey, setGlobalStudentRefreshKey] = useState(0)
  const [globalManagementRefreshKey, setGlobalManagementRefreshKey] = useState(0)
  const [isGlobalStudentsLoading, setIsGlobalStudentsLoading] = useState(true)
  const [isGlobalManagementLoading, setIsGlobalManagementLoading] = useState(false)
  const [globalManagementError, setGlobalManagementError] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [isStatusFilterOpen, setIsStatusFilterOpen] = useState(false)
  const statusFilterRef = useRef(null)
  const [isBranchManagementExpanded, setIsBranchManagementExpanded] = useState(false)
  const [isUserRoleManagementExpanded, setIsUserRoleManagementExpanded] = useState(true)
  const [isAcademicOperationsExpanded, setIsAcademicOperationsExpanded] = useState(true)
  const [isSidebarFlyoutDismissed, setIsSidebarFlyoutDismissed] = useState(false)
  const [countryOptions, setCountryOptions] = useState([])
  const [stateOptions, setStateOptions] = useState([])
  const [cityOptions, setCityOptions] = useState([])
  const [isAddBranchOpen, setIsAddBranchOpen] = useState(false)
  const [isSuccessOpen, setIsSuccessOpen] = useState(false)
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false)
  const [statusChangeTarget, setStatusChangeTarget] = useState(null)
  const [isStatusChanging, setIsStatusChanging] = useState(false)
  const [isResendConfirmOpen, setIsResendConfirmOpen] = useState(false)
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false)
  const [isSuperAdminProfileOpen, setIsSuperAdminProfileOpen] = useState(false)
  const [viewTargetBranch, setViewTargetBranch] = useState(null)
  const [branchAttendanceStatus, setBranchAttendanceStatus] = useState(null)
  const [branchAttendanceLoading, setBranchAttendanceLoading] = useState(false)
  
  // Immersive Dashboard viewing states
  const [viewDashboardBranch, setViewDashboardBranch] = useState(null)
  const [viewDashboardMode, setViewDashboardMode] = useState('branch')
  const [isViewDashboardConfirmOpen, setIsViewDashboardConfirmOpen] = useState(false)
  const [embeddedBranch, setEmbeddedBranch] = useState(() => persistedEmbeddedView?.mode === 'branch' ? persistedEmbeddedView.branch : null)
  const [embeddedSalesAdmin, setEmbeddedSalesAdmin] = useState(() => persistedEmbeddedView?.mode === 'sales' ? persistedEmbeddedView.salesAdmin : null)
  const [embeddedStudentEditId, setEmbeddedStudentEditId] = useState('')
  const [superAdminStudentView, setSuperAdminStudentView] = useState(null)
  const [superAdminStudentCourseData, setSuperAdminStudentCourseData] = useState({ courses: [], batches: [], facultyWork: [] })
  const [superAdminStudentCalendarView, setSuperAdminStudentCalendarView] = useState(null)
  const [superAdminAttendanceReportTarget, setSuperAdminAttendanceReportTarget] = useState(null)
  const [isExitDashboardConfirmOpen, setIsExitDashboardConfirmOpen] = useState(false)
  const [viewTargetFaculty, setViewTargetFaculty] = useState(null)

  const [editingBranchId, setEditingBranchId] = useState(null)
  const [deleteTargetBranch, setDeleteTargetBranch] = useState(null)
  const [resendTargetBranch, setResendTargetBranch] = useState(null)
  const [actionMenuBranchId, setActionMenuBranchId] = useState(null)
  const [actionMenuPosition, setActionMenuPosition] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [successMessage, setSuccessMessage] = useState('')
  const [successTitle, setSuccessTitle] = useState('Action completed successfully')
  const [branchErrors, setBranchErrors] = useState({})
  const [actionError, setActionError] = useState('')
  const [branchAccessTarget, setBranchAccessTarget] = useState(null)
  const [branchAccessUsers, setBranchAccessUsers] = useState([])
  const [branchAccessLoading, setBranchAccessLoading] = useState(false)
  const [branchAccessSaving, setBranchAccessSaving] = useState(false)
  const [branchAccessUserId, setBranchAccessUserId] = useState('')
  const [branchAccessRole, setBranchAccessRole] = useState('BRANCH_ADMIN_ONLY')
  const [branchAccessError, setBranchAccessError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const previousBranchSnapshotRef = useRef(null)
  const actionMenuCloseTimerRef = useRef(null)
  const [form, setForm] = useState({
    branchId: '',
    branchName: '',
    status: 'Active',
    branchAdminName: '',
    branchEmail: '',
    branchPhone: '',
    branchCountryCode: '',
    branchCountry: '',
    branchStateCode: '',
    branchState: '',
    branchDistrict: '',
    branchAddress: '',
    roleAccess: 'BRANCH_ADMIN_ONLY',
  })
  const loadBranches = useCallback(async () => {
    setIsBranchesLoading(true)
    try {
      const result = await listBranches({
        page: 1,
        limit: 100,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      })
      const nextBranches = Array.isArray(result?.data) ? result.data : []
      const previousSnapshot = previousBranchSnapshotRef.current

      if (previousSnapshot) {
        nextBranches.forEach((branch) => {
          const previousBranch = previousSnapshot.get(String(branch.id))
          if (!previousBranch) return

          const nextStatus = getNormalizedBranchStatus(branch)
          const previousStatus = previousBranch.status
          if (previousStatus !== 'Active' && nextStatus === 'Active') {
            addBranchLoginNotification(branch)
          }

        })
      }

      nextBranches.forEach((branch) => {
        const hasRecentLoginStamp = Boolean(String(branch?.lastLoginAt || '').trim())
        if (!hasRecentLoginStamp) return

        if (getNormalizedBranchStatus(branch) === 'Active' && !hasBranchNotification('branch-login', branch)) {
          addBranchLoginNotification(branch)
        }

      })

      previousBranchSnapshotRef.current = new Map(
        nextBranches.map((branch) => [
          String(branch.id),
          {
            status: getNormalizedBranchStatus(branch),
            resendMailStatus: getNormalizedResendMailStatus(branch),
          },
        ]),
      )

      setBranches(nextBranches)
    } catch {
      setBranches([])
    } finally {
      setIsBranchesLoading(false)
    }
  }, [])
  const isOverlayOpen =
    isAddBranchOpen ||
    isSuccessOpen ||
    isDeleteConfirmOpen ||
    Boolean(statusChangeTarget) ||
    isResendConfirmOpen ||
    isLogoutConfirmOpen ||
    Boolean(viewTargetBranch) ||
    isViewDashboardConfirmOpen ||
    isExitDashboardConfirmOpen ||
    isMobileSidebarOpen

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void loadBranches()
    }, 0)

    return () => window.clearTimeout(timerId)
  }, [loadBranches])

  useEffect(() => {
    const adminUserId = String(viewTargetBranch?.adminUserId || '').trim()
    if (!viewTargetBranch || !adminUserId) {
      setBranchAttendanceStatus(null)
      setBranchAttendanceLoading(false)
      return undefined
    }

    let active = true
    setBranchAttendanceStatus(null)
    setBranchAttendanceLoading(true)

    getBranchAdminAttendanceStatusForSuperAdmin(adminUserId)
      .then((attendance) => {
        if (active) setBranchAttendanceStatus(attendance || null)
      })
      .catch(() => {
        if (active) setBranchAttendanceStatus(null)
      })
      .finally(() => {
        if (active) setBranchAttendanceLoading(false)
      })

    return () => {
      active = false
    }
  }, [viewTargetBranch?.adminUserId])

  useEffect(() => {
    const refreshBranches = () => { void loadBranches() }
    window.addEventListener('cispro:branches-changed', refreshBranches)
    return () => window.removeEventListener('cispro:branches-changed', refreshBranches)
  }, [loadBranches])

  useEffect(() => {
    if (!superAdminStudentView) return undefined

    const branchId = String(superAdminStudentView.branch?.id || superAdminStudentView.branch?.branchId || '').trim()
    if (!branchId) return undefined

    let cancelled = false
    setImpersonateBranchId(branchId)
    Promise.allSettled([
      listAllBranchCourses({ branchId, sortBy: 'createdAt', sortOrder: 'desc' }),
      listBranchBatches({ branchId, page: 1, limit: 100, sortBy: 'createdAt', sortOrder: 'desc' }),
      listFacultyTodayWorkEntries(),
    ]).then(([courseResult, batchResult, workResult]) => {
      if (cancelled) return
      const facultyWork = workResult.status === 'fulfilled' && Array.isArray(workResult.value)
        ? workResult.value.filter((entry) => !entry?.branchId || String(entry.branchId) === branchId)
        : []
      setSuperAdminStudentCourseData({
        courses: courseResult.status === 'fulfilled' && Array.isArray(courseResult.value?.data) ? courseResult.value.data : [],
        batches: batchResult.status === 'fulfilled' && Array.isArray(batchResult.value?.data) ? batchResult.value.data : [],
        facultyWork,
      })
    })

    return () => { cancelled = true }
  }, [superAdminStudentView])

  useEffect(() => {
    const isAdmissionsView = activeSection === 'sales-admin' && new URLSearchParams(location.search).get('view') === 'admissions'
    const isPaymentsView = activeSection === 'payments'
    const isReportDownloadsView = activeSection === 'reports' && new URLSearchParams(location.search).get('view') === 'downloads'
    if ((activeSection !== 'students' && !isAdmissionsView && !isPaymentsView && !isReportDownloadsView) || !branches.length) {
      setIsGlobalStudentsLoading(false)
      setAllBranchStudents([])
      return undefined
    }

    let cancelled = false
    setIsGlobalStudentsLoading(true)
    const loadStudents = async () => {
      try {
        const rows = []
        let page = 1
        let totalPages = 1
        do {
          const response = await request(`/branch-students?page=${page}&limit=100&summary=1&includeProgress=0&sortBy=createdAt&sortOrder=desc`)
          const payload = response?.data ?? response
          const pageRows = Array.isArray(payload)
            ? payload
            : Array.isArray(payload?.data)
              ? payload.data
              : Array.isArray(payload?.items)
                ? payload.items
                : Array.isArray(payload?.records)
                  ? payload.records
                  : []
          rows.push(...pageRows)
          const meta = response?.meta || payload?.meta || payload?.pagination || payload?.pageInfo
          totalPages = Math.min(100, Math.max(1, Number(meta?.totalPages || 1)))
          page += 1
          if (!pageRows.length) break
        } while (page <= totalPages)

        const results = [rows.map((student) => ({
          ...student,
          branchRecord: branches.find((branch) => {
            const branchKeys = [branch.id, branch.branchId, branch.branchCode].map((value) => String(value || '').trim().toLowerCase()).filter(Boolean)
            const studentKeys = [student.branchId, student.branchCode, student.branch?.id, student.branch?.branchId, student.branch?.branchCode].map((value) => String(value || '').trim().toLowerCase()).filter(Boolean)
            return studentKeys.some((key) => branchKeys.includes(key))
          }) || null,
        }))]

        if (!cancelled) {
          setAllBranchStudents(results.flat())
          setIsGlobalStudentsLoading(false)
        }
      } catch {
        if (!cancelled) {
          setAllBranchStudents([])
          setIsGlobalStudentsLoading(false)
        }
      }
    }

    void loadStudents()
    return () => {
      cancelled = true
    }
  }, [activeSection, branches, globalStudentRefreshKey, location.search])

  useEffect(() => {
    const refreshStudents = () => setGlobalStudentRefreshKey((current) => current + 1)
    window.addEventListener('cispro:branch-students-changed', refreshStudents)
    window.addEventListener('cispro:students-changed', refreshStudents)
    return () => {
      window.removeEventListener('cispro:branch-students-changed', refreshStudents)
      window.removeEventListener('cispro:students-changed', refreshStudents)
    }
  }, [])

  useEffect(() => {
    let timerId = null
    const refreshDashboardData = () => {
      if (timerId) window.clearTimeout(timerId)
      timerId = window.setTimeout(() => {
        timerId = null
        void loadBranches()
        setGlobalStudentRefreshKey((current) => current + 1)
        setGlobalManagementRefreshKey((current) => current + 1)
      }, 50)
    }
    const unsubscribeManagement = subscribeEvent(SUPER_ADMIN_DASHBOARD_EVENTS.MANAGEMENT_INVALIDATED, refreshDashboardData)
    const unsubscribeReady = subscribeEvent(SUPER_ADMIN_CONNECTION_READY_EVENT, refreshDashboardData)
    return () => {
      if (timerId) window.clearTimeout(timerId)
      unsubscribeManagement?.()
      unsubscribeReady?.()
    }
  }, [loadBranches, subscribeEvent])

  useEffect(() => {
    let timerId = null
    const refreshModuleData = () => {
      if (timerId) window.clearTimeout(timerId)
      timerId = window.setTimeout(() => {
        timerId = null
        setGlobalStudentRefreshKey((current) => current + 1)
        setGlobalManagementRefreshKey((current) => current + 1)
      }, 50)
    }
    const eventNames = [
      SUPER_ADMIN_MODULE_EVENTS.STUDENT_UPDATED,
      SUPER_ADMIN_MODULE_EVENTS.STUDENT_COMPLETED,
      SUPER_ADMIN_MODULE_EVENTS.PAYMENT_CREATED,
      SUPER_ADMIN_MODULE_EVENTS.PAYMENT_UPDATED,
      SUPER_ADMIN_MODULE_EVENTS.INSTALLMENT_UPDATED,
      SUPER_ADMIN_MODULE_EVENTS.LEAD_UPDATED,
      SUPER_ADMIN_MODULE_EVENTS.ADMISSION_UPDATED,
      SUPER_ADMIN_MODULE_EVENTS.FACULTY_UPDATED,
      SUPER_ADMIN_MODULE_EVENTS.COURSE_UPDATED,
      SUPER_ADMIN_MODULE_EVENTS.COURSE_ASSIGNED,
    ]
    const unsubscribe = eventNames.map((eventName) => subscribeEvent(eventName, refreshModuleData))
    return () => {
      if (timerId) window.clearTimeout(timerId)
      unsubscribe.forEach((remove) => remove?.())
    }
  }, [subscribeEvent])

  useEffect(() => {
    const view = new URLSearchParams(location.search).get('view')
    const needsFaculty = activeSection === 'faculty'
    const needsBatches = activeSection === 'faculty' || activeSection === 'reports'
    const needsFacultyLeaves = ['leave-management', 'faculty-leave'].includes(activeSection) && view !== 'institute'
    const needsInstituteLeaves = activeSection === 'leave-management' && view === 'institute'
    const needsManagementData = needsFaculty || needsBatches || needsFacultyLeaves || needsInstituteLeaves

    if (!branches.length || !needsManagementData) {
      setIsGlobalManagementLoading(false)
      setGlobalManagementError('')
      return undefined
    }

    let cancelled = false
    const loadGlobalManagementData = async () => {
      setIsGlobalManagementLoading(true)
      setGlobalManagementError('')
      try {
        const facultyPromise = needsFaculty
          ? request('/branch-faculty?page=1&limit=1000&sortBy=createdAt&sortOrder=desc')
          : Promise.resolve(null)
        const batchPromise = needsBatches
          ? Promise.all(branches.map(async (branch) => {
              const branchId = branch.id || branch.branchId
              if (!branchId) return []
              try {
                const response = await listBranchBatches({ branchId, impersonateBranchId: branchId, page: 1, limit: 100, sortBy: 'createdAt', sortOrder: 'desc' })
                return (Array.isArray(response?.data) ? response.data : []).map((item) => ({ ...item, branchRecord: branch }))
              } catch {
                return []
              }
            }))
          : Promise.resolve([])
        const facultyLeavePromise = needsFacultyLeaves
          ? Promise.all(branches.map(async (branch) => {
              const branchId = branch.id || branch.branchId
              if (!branchId) return []
              try {
                const facultyLeaveResponse = await request('/faculty-leave-requests/branch', { impersonateBranchId: branchId })
                const facultyLeaves = facultyLeaveResponse?.data?.requests || facultyLeaveResponse?.requests || []
                return facultyLeaves.map((item) => ({ ...item, leaveCategory: 'Faculty Leave Request', branchRecord: branch }))
              } catch {
                return []
              }
            }))
          : Promise.resolve([])
        const instituteLeavePromise = needsInstituteLeaves
          ? Promise.all(branches.map(async (branch) => {
              const branchId = branch.id || branch.branchId
              if (!branchId) return []
              try {
                const response = await request('/institute-leaves', { impersonateBranchId: branchId })
                const payload = response?.data ?? response
                return (Array.isArray(payload?.leaves) ? payload.leaves : []).map((item) => ({ ...item, branchId, branchRecord: branch }))
              } catch {
                return []
              }
            }))
          : Promise.resolve([])

        const [facultyResult, batchResults, leaveResults, instituteLeaveResults] = await Promise.all([facultyPromise, batchPromise, facultyLeavePromise, instituteLeavePromise])
        if (cancelled) return

        if (needsFaculty) {
          const facultyPayload = facultyResult?.data ?? facultyResult
          const facultyRows = Array.isArray(facultyPayload)
            ? facultyPayload
            : Array.isArray(facultyPayload?.data) ? facultyPayload.data : []
          setAllBranchFaculty(facultyRows.map((item) => ({
            ...item,
            branchRecord: branches.find((branch) => [branch.id, branch.branchId, branch.branchCode]
              .map((value) => String(value || '').trim().toLowerCase())
              .includes(String(item.branchId || item.branchCode || item.branch?.id || item.branch?.branchId || '').trim().toLowerCase())) || null,
          })))
        }
        if (needsBatches) setAllBranchBatches(batchResults.flat())
        if (needsFacultyLeaves) setAllBranchLeaves(leaveResults.flat())
        if (needsInstituteLeaves) setAllInstituteLeaves(instituteLeaveResults.flat())
      } catch (error) {
        if (!cancelled) setGlobalManagementError(error?.message || 'Unable to load global management data.')
      } finally {
        if (!cancelled) setIsGlobalManagementLoading(false)
      }
    }

    void loadGlobalManagementData()
    return () => { cancelled = true }
  }, [activeSection, branches, globalManagementRefreshKey, location.search])

useEffect(() => {
  if (!isStatusFilterOpen) return undefined

  const handleOutsideClick = (event) => {
    const target = event.target

    if (!(target instanceof Element)) return

    if (!statusFilterRef.current?.contains(target)) {
      setIsStatusFilterOpen(false)
    }
  }

  document.addEventListener('pointerdown', handleOutsideClick)

  return () => {
    document.removeEventListener('pointerdown', handleOutsideClick)
  }
}, [isStatusFilterOpen])

  useEffect(() => {
    let cancelled = false

    getCountries()
      .then((items) => {
        if (cancelled) return

        const nextCountries = Array.isArray(items)
          ? [...items].sort((left, right) => String(left?.name || '').localeCompare(String(right?.name || '')))
          : []

        setCountryOptions(nextCountries)
      })
      .catch(() => {
        if (!cancelled) {
          setCountryOptions([])
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!form.branchCountryCode) {
      queueMicrotask(() => {
        setStateOptions([])
        setCityOptions([])
      })
      return undefined
    }

    let cancelled = false

    getStatesOfCountry(form.branchCountryCode)
      .then((items) => {
        if (cancelled) return

        const nextStates = Array.isArray(items)
          ? [...items].sort((left, right) => String(left?.name || '').localeCompare(String(right?.name || '')))
          : []

        setStateOptions(nextStates)
      })
      .catch(() => {
        if (!cancelled) {
          setStateOptions([])
        }
      })

    return () => {
      cancelled = true
    }
  }, [form.branchCountryCode])

  useEffect(() => {
    if (!form.branchCountryCode || !form.branchStateCode) {
      queueMicrotask(() => {
        setCityOptions([])
      })
      return undefined
    }

    let cancelled = false

    getCitiesOfState(form.branchCountryCode, form.branchStateCode)
      .then((items) => {
        if (cancelled) return

        const nextCities = Array.isArray(items)
          ? [...items].sort((left, right) => String(left?.name || '').localeCompare(String(right?.name || '')))
          : []

        setCityOptions(nextCities)
      })
      .catch(() => {
        if (!cancelled) {
          setCityOptions([])
        }
      })

    return () => {
      cancelled = true
    }
  }, [form.branchCountryCode, form.branchStateCode])

  useEffect(() => {
    if (!isAddBranchOpen || editingBranchId !== null || form.branchCountryCode || !countryOptions.length) return undefined

    const defaultCountry = getDefaultBranchCountry(countryOptions)
    if (!defaultCountry) return undefined

    queueMicrotask(() => {
      setForm((current) => {
        if (current.branchCountryCode) return current
        return {
          ...current,
          branchCountryCode: defaultCountry.iso2 || '',
          branchCountry: defaultCountry.name || DEFAULT_BRANCH_COUNTRY_NAME,
        }
      })
    })

    return undefined
  }, [countryOptions, editingBranchId, form.branchCountryCode, isAddBranchOpen])

  useEffect(() => {
    if (
      !isAddBranchOpen ||
      editingBranchId !== null ||
      !form.branchCountryCode ||
      form.branchStateCode ||
      !stateOptions.length
    ) {
      return undefined
    }

    if (String(form.branchCountryCode || '').trim().toUpperCase() !== 'IN') return undefined

    const defaultState = getDefaultBranchState(stateOptions)
    if (!defaultState) return undefined

    queueMicrotask(() => {
      setForm((current) => {
        if (current.branchStateCode) return current
        return {
          ...current,
          branchStateCode: defaultState.iso2 || '',
          branchState: defaultState.name || DEFAULT_BRANCH_STATE_NAME,
        }
      })
    })

    return undefined
  }, [editingBranchId, form.branchCountryCode, form.branchStateCode, isAddBranchOpen, stateOptions])

  useEffect(() => {
    if (form.branchCountryCode || !form.branchCountry || !countryOptions.length) return undefined

    const matchedCountry = countryOptions.find((item) => String(item?.name || '') === String(form.branchCountry || ''))
    if (!matchedCountry) return undefined

    queueMicrotask(() => {
      setForm((current) => ({
        ...current,
        branchCountryCode: matchedCountry.iso2 || '',
      }))
    })
    return undefined
  }, [countryOptions, form.branchCountry, form.branchCountryCode])

  useEffect(() => {
    if (!form.branchCountryCode || form.branchCountry || !countryOptions.length) return undefined

    const matchedCountry = countryOptions.find((item) => String(item?.iso2 || '') === String(form.branchCountryCode || ''))
    if (!matchedCountry) return undefined

    queueMicrotask(() => {
      setForm((current) => ({
        ...current,
        branchCountry: matchedCountry.name || '',
      }))
    })
    return undefined
  }, [countryOptions, form.branchCountry, form.branchCountryCode])

  useEffect(() => {
    if (form.branchStateCode || !form.branchState || !stateOptions.length) return undefined

    const matchedState = stateOptions.find((item) => String(item?.name || '') === String(form.branchState || ''))
    if (!matchedState) return undefined

    queueMicrotask(() => {
      setForm((current) => ({
        ...current,
        branchStateCode: matchedState.iso2 || '',
      }))
    })
    return undefined
  }, [stateOptions, form.branchState, form.branchStateCode])

  useEffect(() => {
    if (!form.branchStateCode || form.branchState || !stateOptions.length) return undefined

    const matchedState = stateOptions.find((item) => String(item?.iso2 || '') === String(form.branchStateCode || ''))
    if (!matchedState) return undefined

    queueMicrotask(() => {
      setForm((current) => ({
        ...current,
        branchState: matchedState.name || '',
      }))
    })
    return undefined
  }, [stateOptions, form.branchState, form.branchStateCode])

  useEffect(() => {
    if (
      !isAddBranchOpen &&
      !isSuccessOpen &&
      !isDeleteConfirmOpen &&
      !isResendConfirmOpen &&
      !isLogoutConfirmOpen &&
      !viewTargetBranch &&
      !isMobileSidebarOpen
    ) {
      return undefined
    }

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsAddBranchOpen(false)
        setIsSuccessOpen(false)
        setIsDeleteConfirmOpen(false)
        setIsResendConfirmOpen(false)
        setIsLogoutConfirmOpen(false)
        setViewTargetBranch(null)
        setDeleteTargetBranch(null)
        setResendTargetBranch(null)
        setEditingBranchId(null)
        setIsMobileSidebarOpen(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    isAddBranchOpen,
    isSuccessOpen,
    isDeleteConfirmOpen,
    isResendConfirmOpen,
    isLogoutConfirmOpen,
    viewTargetBranch,
    isMobileSidebarOpen,
  ])

  useEffect(() => {
    document.body.classList.toggle('super-admin-sidebar-open', isMobileSidebarOpen)

    return () => {
      document.body.classList.remove('super-admin-sidebar-open')
    }
  }, [isMobileSidebarOpen])

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      setActiveSection(getInitialSuperAdminSection(location.search))
    }, 0)

    return () => window.clearTimeout(timerId)
  }, [location.search])

  useEffect(() => {
    setIsSectionLoading(true)
    const timerId = window.setTimeout(() => setIsSectionLoading(false), 380)
    return () => window.clearTimeout(timerId)
  }, [activeSection, location.pathname, new URLSearchParams(location.search).get('view')])

  useEffect(() => {
    if (!isOverlayOpen) {
      document.body.style.overflow = ''
      document.body.style.paddingRight = ''
      return undefined
    }

    const scrollBarWidth = window.innerWidth - document.documentElement.clientWidth
    const previousOverflow = document.body.style.overflow
    const previousPaddingRight = document.body.style.paddingRight

    document.body.style.overflow = 'hidden'
    document.body.style.paddingRight = scrollBarWidth > 0 ? `${scrollBarWidth}px` : previousPaddingRight

    return () => {
      document.body.style.overflow = previousOverflow
      document.body.style.paddingRight = previousPaddingRight
    }
  }, [isOverlayOpen])

  useEffect(() => {
    if (!actionMenuBranchId) return undefined

    const onPointerDown = (event) => {
      const target = event.target
      if (!(target instanceof Element)) return
      if (target.closest('.branch-actions-wrap, .branch-actions-menu')) return
      setActionMenuBranchId(null)
      setActionMenuPosition(null)
    }

    window.addEventListener('pointerdown', onPointerDown)
    return () => window.removeEventListener('pointerdown', onPointerDown)
  }, [actionMenuBranchId])

 

  const rowsPerPage = 5
  const branchManagementBranches = useMemo(() => branches.filter((branch) => String(branch?.branchAdminName || '').trim() && String(branch?.branchAdminName || '').trim().toLowerCase() !== 'unassigned'), [branches])
  const totalBranches = branchManagementBranches.length
  const activeBranches = branchManagementBranches.filter((branch) => String(branch?.status || '').trim().toLowerCase() === 'active').length

const filteredBranches = useMemo(() => {
  const query = searchTerm.trim().toLowerCase()

  return branchManagementBranches.filter((branch) => {
    const matchesSearch =
      !query ||
      [branch.branchId, branch.branchName, branch.branchAdminName].some((value) =>
        String(value || '').toLowerCase().includes(query),
      )

    const branchStatus = getNormalizedBranchStatus(branch)

    const matchesStatus =
      statusFilter === 'All' || branchStatus === statusFilter

    return matchesSearch && matchesStatus
  })
}, [branchManagementBranches, searchTerm, statusFilter])

  const globalRowsPerPage = 10
  const globalFacultyRowsPerPage = 5
  const globalStudentRowsPerPage = 5
  const globalBranchFilterOptions = useMemo(() => (
    [...branches].sort((first, second) => String(first.branchName || first.branchId || '').localeCompare(String(second.branchName || second.branchId || '')))
  ), [branches])
  const filteredGlobalFaculty = useMemo(() => {
    const query = globalFacultySearch.trim().toLowerCase()
    const selectedBranchKey = String(globalFacultyBranchFilter).trim().toLowerCase()
    const selectedStatus = String(globalFacultyStatusFilter).trim().toLowerCase()
    const filtered = allBranchFaculty.filter((faculty) => {
      const matchesBranch = globalFacultyBranchFilter === 'all' || [
        faculty.branchId,
        faculty.branchCode,
        faculty.branch?.id,
        faculty.branch?.branchId,
        faculty.branchRecord?.id,
        faculty.branchRecord?.branchId,
        faculty.branchRecord?.branchCode,
      ].map((value) => String(value || '').trim().toLowerCase()).includes(selectedBranchKey)
      const searchableText = [
        faculty.name,
        faculty.facultyName,
        faculty.facultyId,
        faculty.email,
        faculty.phone,
        faculty.branch?.branchName,
        faculty.branchRecord?.branchName,
        faculty.branchAdminName,
      ].map((value) => String(value || '').trim().toLowerCase()).join(' ')
      const matchesStatus = selectedStatus === 'all' || String(faculty.status || '').trim().toLowerCase() === selectedStatus
      return matchesBranch && matchesStatus && (!query || searchableText.includes(query))
    })

    return [...filtered].sort((first, second) => {
      if (globalFacultySort === 'name') return String(first.name || first.facultyName || '').localeCompare(String(second.name || second.facultyName || ''))
      if (globalFacultySort === 'branch') return String(first.branchRecord?.branchName || first.branchName || '').localeCompare(String(second.branchRecord?.branchName || second.branchName || ''))
      if (globalFacultySort === 'status') return String(first.status || '').localeCompare(String(second.status || ''))
      return new Date(second.createdAt || 0).getTime() - new Date(first.createdAt || 0).getTime()
    })
  }, [allBranchFaculty, globalFacultyBranchFilter, globalFacultySearch, globalFacultySort, globalFacultyStatusFilter])
  const filteredGlobalStudents = useMemo(() => {
    const query = globalStudentSearch.trim().toLowerCase()
    const selectedBranchKey = String(globalStudentBranchFilter).trim().toLowerCase()
    const filtered = allBranchStudents.filter((student) => {
      const matchesBranch = globalStudentBranchFilter === 'all' || [
      student.branchId,
      student.branchCode,
      student.branch?.id,
      student.branch?.branchId,
      student.branchRecord?.id,
      student.branchRecord?.branchId,
      student.branchRecord?.branchCode,
      ].map((value) => String(value || '').trim().toLowerCase()).includes(selectedBranchKey)
      const courseRows = getGlobalStudentCourseRows(student)
      const searchableText = [student.studentName, student.name, student.studentId, student.studentCode, student.emailAddress, student.email, student.courseName, student.courseInterested, student.batchName, ...courseRows.flatMap((course) => [course.courseName, course.courseInterested, course.batchName, course.batchId])]
        .map((value) => String(value || '').trim().toLowerCase())
        .join(' ')
      return matchesBranch && (!query || searchableText.includes(query))
    })

    return [...filtered].sort((first, second) => {
      if (globalStudentSort === 'name') return String(first.studentName || first.name || '').localeCompare(String(second.studentName || second.name || ''))
      if (globalStudentSort === 'branch') return String(first.branchRecord?.branchName || first.branchName || '').localeCompare(String(second.branchRecord?.branchName || second.branchName || ''))
      return new Date(second.createdAt || 0).getTime() - new Date(first.createdAt || 0).getTime()
    })
  }, [allBranchStudents, globalStudentBranchFilter, globalStudentSearch, globalStudentSort])
  const filteredGlobalLeaves = useMemo(() => {
    const query = globalLeaveSearch.trim().toLowerCase()
    const filtered = allBranchLeaves.filter((leave) => {
      const status = String(leave.status || '').trim().toLowerCase()
      const matchesStatus = globalLeaveStatusFilter === 'all' || status === globalLeaveStatusFilter
      const searchableText = [
        leave.facultyName,
        leave.facultyId,
        leave.reason,
        leave.leaveCategory,
        leave.leaveDate,
        leave.fromDate,
        leave.toDate,
        leave.branchRecord?.branchName,
        leave.branchRecord?.branchId,
      ].map((value) => String(value || '').trim().toLowerCase()).join(' ')
      return matchesStatus && (!query || searchableText.includes(query))
    })

    return [...filtered].sort((first, second) => {
      if (globalLeaveSort === 'person') return String(first.facultyName || '').localeCompare(String(second.facultyName || ''))
      if (globalLeaveSort === 'status') return String(first.status || '').localeCompare(String(second.status || ''))
      const firstDate = new Date(first.leaveDate || first.fromDate || first.createdAt || 0).getTime()
      const secondDate = new Date(second.leaveDate || second.fromDate || second.createdAt || 0).getTime()
      return globalLeaveSort === 'oldest' ? firstDate - secondDate : secondDate - firstDate
    })
  }, [allBranchLeaves, globalLeaveSearch, globalLeaveSort, globalLeaveStatusFilter])
  const globalFacultyTotalPages = Math.max(1, Math.ceil(filteredGlobalFaculty.length / globalFacultyRowsPerPage))
  const globalStudentTotalPages = Math.max(1, Math.ceil(filteredGlobalStudents.length / globalStudentRowsPerPage))
  const globalLeaveTotalPages = Math.max(1, Math.ceil(filteredGlobalLeaves.length / globalRowsPerPage))
  const safeGlobalFacultyPage = Math.min(globalFacultyPage, globalFacultyTotalPages)
  const safeGlobalStudentPage = Math.min(globalStudentPage, globalStudentTotalPages)
  const safeGlobalLeavePage = Math.min(globalLeavePage, globalLeaveTotalPages)
  const paginatedGlobalFaculty = filteredGlobalFaculty.slice((safeGlobalFacultyPage - 1) * globalFacultyRowsPerPage, safeGlobalFacultyPage * globalFacultyRowsPerPage)
  const paginatedGlobalStudents = filteredGlobalStudents.slice((safeGlobalStudentPage - 1) * globalStudentRowsPerPage, safeGlobalStudentPage * globalStudentRowsPerPage)
  const paginatedGlobalLeaves = filteredGlobalLeaves.slice((safeGlobalLeavePage - 1) * globalRowsPerPage, safeGlobalLeavePage * globalRowsPerPage)

  useEffect(() => {
    setGlobalFacultyPage(1)
  }, [globalFacultyBranchFilter, globalFacultySearch, globalFacultySort, globalFacultyStatusFilter])

  useEffect(() => {
    setGlobalLeavePage(1)
  }, [globalLeaveSearch, globalLeaveStatusFilter, globalLeaveSort])

  const totalPages = Math.max(1, Math.ceil(filteredBranches.length / rowsPerPage))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const paginatedBranches = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * rowsPerPage
    return filteredBranches.slice(startIndex, startIndex + rowsPerPage)
  }, [filteredBranches, rowsPerPage, safeCurrentPage])

  const openActionMenu = (branchId, target) => {
    if (actionMenuCloseTimerRef.current) {
      clearTimeout(actionMenuCloseTimerRef.current)
    }

    // Wrapper and trigger mouse events can fire back-to-back. Keep the first
    // anchor for the active row so the portaled menu never jumps while the
    // pointer travels from the trigger to the menu item.
    if (actionMenuBranchId === branchId && actionMenuPosition) return

    const trigger = target?.matches?.('.branch-actions-trigger')
      ? target
      : target?.querySelector?.('.branch-actions-trigger') || target
    const measuredRect = trigger?.getBoundingClientRect?.()
    const menuWidth = 132
    // The menu contains one or two compact actions.  Keeping this close to
    // the real rendered height prevents middle rows from being pushed to the
    // top of the viewport unnecessarily.
    const menuHeight = 88
    const gap = 8
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight
    const rect = measuredRect && measuredRect.width > 0 && measuredRect.height > 0 ? measuredRect : {
      top: viewportHeight / 2,
      bottom: viewportHeight / 2,
      right: viewportWidth - 16,
    }
    const fitsBelow = rect.bottom + menuHeight + gap <= viewportHeight - 8
    const top = fitsBelow
      ? Math.min(viewportHeight - menuHeight - 8, rect.bottom + gap)
      : Math.max(8, rect.top - menuHeight - gap)
    const left = Math.min(
      Math.max(8, rect.right - menuWidth),
      Math.max(8, viewportWidth - menuWidth - 8),
    )

    setActionMenuPosition({ top, left })
    setActionMenuBranchId(branchId)
  }

  const openAddBranch = () => {
    setBranchErrors({})
    setEditingBranchId(null)
    setActionMenuBranchId(null)
    setIsMobileSidebarOpen(false)
    setSuccessTitle('Create branch invitation sent')
    setSuccessMessage('')
    setActionError('')
    const defaultCountry = getDefaultBranchCountry(countryOptions)
    setForm({
      branchId: '',
      branchName: '',
      status: 'Active',
      branchAdminName: '',
      branchEmail: '',
      branchPhone: '',
      branchCountryCode: defaultCountry?.iso2 || '',
      branchCountry: defaultCountry?.name || '',
      branchStateCode: '',
      branchState: '',
      branchDistrict: '',
      branchAddress: '',
      roleAccess: 'BRANCH_ADMIN_ONLY',
    })
    setIsAddBranchOpen(true)
  }

  const openEditBranch = (branch) => {
    setBranchErrors({})
    setEditingBranchId(branch.id)
    setActionMenuBranchId(null)
    setIsMobileSidebarOpen(false)
    setActionError('')
    setForm({
      branchId: branch.branchId || '',
      branchName: branch.branchName || '',
      status: branch.status ? getNormalizedBranchStatus(branch) : 'Active',
      branchAdminName: branch.branchAdminName || '',
      branchEmail: branch.branchEmail || '',
      branchPhone: String(branch.branchPhone || '').replace(/\D+/g, '').slice(0, 10),
      branchCountryCode: branch.branchCountryCode || '',
      branchCountry: branch.branchCountry || '',
      branchStateCode: branch.branchStateCode || '',
      branchState: branch.branchState || '',
      branchDistrict: branch.branchCity || branch.branchDistrict || '',
      branchAddress: branch.branchAddress || '',
      roleAccess: branch.roleAccess || 'BRANCH_ADMIN_ONLY',
    })
    setIsAddBranchOpen(true)
  }

  const openViewBranch = (branch) => {
    setViewTargetBranch(branch)
    setActionMenuBranchId(null)
    setActionMenuPosition(null)
    setIsMobileSidebarOpen(false)
  }

  const openBranchAccess = async (branch) => {
    setActionMenuBranchId(null)
    setIsMobileSidebarOpen(false)
    setBranchAccessTarget(branch)
    setBranchAccessUserId('')
    setBranchAccessRole(branch.roleAccess || 'BRANCH_ADMIN_ONLY')
    setBranchAccessError('')
    setBranchAccessLoading(true)
    try {
      const users = await listBranchAccessUsers()
      setBranchAccessUsers(users)
    } catch (reason) {
      setBranchAccessError(String(reason?.message || 'Unable to load user accounts.'))
    } finally {
      setBranchAccessLoading(false)
    }
  }

  const closeBranchAccess = () => {
    setBranchAccessTarget(null)
    setBranchAccessUsers([])
    setBranchAccessUserId('')
    setBranchAccessError('')
  }

  const handleAssignBranchAccess = async () => {
    if (!branchAccessTarget || !branchAccessUserId) {
      setBranchAccessError('Select a user account before saving branch access.')
      return
    }
    setBranchAccessSaving(true)
    setBranchAccessError('')
    try {
      const result = await assignBranchAccess(branchAccessTarget.id, { userId: branchAccessUserId, roleAccess: branchAccessRole })
      const updatedBranch = result?.branch
      setBranches((current) => current.map((item) => {
        if (item.id !== branchAccessTarget.id) return item
        if (result?.accessType === 'SALES_ADMIN') return item
        return { ...item, ...(updatedBranch || {}), branchAdminName: result?.user?.fullName || item.branchAdminName, adminUserId: updatedBranch?.adminUserId || item.adminUserId }
      }))
      setSuccessTitle('Branch access updated')
      setSuccessMessage(`${result?.user?.fullName || 'The selected account'} can now access ${branchAccessTarget.branchName}.`)
      closeBranchAccess()
      setIsSuccessOpen(true)
    } catch (reason) {
      setBranchAccessError(String(reason?.message || 'Unable to update branch access.'))
    } finally {
      setBranchAccessSaving(false)
    }
  }

  const closeBranchModal = () => {
    setIsAddBranchOpen(false)
    setEditingBranchId(null)
    setBranchErrors({})
    setActionError('')
  }

  const openDeleteConfirm = (branch) => {
    setDeleteTargetBranch(branch)
    setIsDeleteConfirmOpen(true)
    setActionMenuBranchId(null)
    setIsMobileSidebarOpen(false)
  }

  const openResendMail = (branch) => {
    setActionMenuBranchId(null)
    setResendTargetBranch(branch)
    setIsResendConfirmOpen(true)
    setIsMobileSidebarOpen(false)
  }

  const closeDeleteConfirm = () => {
    setIsDeleteConfirmOpen(false)
    setDeleteTargetBranch(null)
  }

  const openStatusChangeConfirm = (branch) => {
    setStatusChangeTarget(branch)
    setActionMenuBranchId(null)
  }

  const closeStatusChangeConfirm = () => {
    if (isStatusChanging) return
    setStatusChangeTarget(null)
  }

  const handleStatusChangeConfirm = async () => {
    if (!statusChangeTarget) return

    const nextStatus = getNormalizedBranchStatus(statusChangeTarget) === 'Active' ? 'Inactive' : 'Active'
    try {
      setIsStatusChanging(true)
      const updatedBranch = await updateBranch(statusChangeTarget.id, { status: nextStatus })
      setBranches((current) => current.map((branch) => (
        branch.id === statusChangeTarget.id ? updatedBranch : branch
      )))
      setViewTargetBranch((current) => (
        current?.id === statusChangeTarget.id ? updatedBranch : current
      ))
      setStatusChangeTarget(null)
      setSuccessTitle(`Branch ${nextStatus.toLowerCase()} successfully`)
      setSuccessMessage(`${updatedBranch.branchName || statusChangeTarget.branchName} is now ${nextStatus.toLowerCase()}.`)
      setIsSuccessOpen(true)
    } catch (error) {
      setStatusChangeTarget(null)
      setSuccessTitle('Status update failed')
      setSuccessMessage(error?.body?.message || error?.message || 'Unable to update branch status right now.')
      setIsSuccessOpen(true)
    } finally {
      setIsStatusChanging(false)
    }
  }

  const closeResendConfirm = () => {
    setIsResendConfirmOpen(false)
    setResendTargetBranch(null)
  }

  const closeLogoutConfirm = () => {
    setIsLogoutConfirmOpen(false)
  }

  const closeViewBranch = () => {
    setViewTargetBranch(null)
  }

  // View Dashboard Handlers
  const openViewDashboardConfirm = (branch) => {
    setViewDashboardBranch(branch)
    setViewDashboardMode(activeSection === 'sales-admin' ? 'sales' : 'branch')
    setIsViewDashboardConfirmOpen(true)
    setActionMenuBranchId(null)
  }

  const handleActiveBranchView = (branch) => {
    setActiveSection('branch-admin')
    setIsMobileSidebarOpen(false)
    openViewDashboardConfirm(branch)
  }

  const handleConfirmViewDashboard = () => {
    const mode = viewDashboardMode === 'sales' ? 'sales' : 'branch'
    persistEmbeddedView(mode, viewDashboardBranch)
    if (mode === 'sales') setEmbeddedSalesAdmin(viewDashboardBranch)
    else setEmbeddedBranch(viewDashboardBranch)
    setImpersonateBranchId(viewDashboardBranch?.id || viewDashboardBranch?.branchId || null)
    setImpersonateSalesAdminId(viewDashboardBranch?.salesAdminId || null)
    setIsViewDashboardConfirmOpen(false)
    setViewDashboardBranch(null)
  }

  const closeViewDashboardConfirm = () => {
    setIsViewDashboardConfirmOpen(false)
    setViewDashboardBranch(null)
  }

  const handleExitDashboardClick = () => {
    setIsExitDashboardConfirmOpen(true)
  }

  const handleConfirmExitDashboard = () => {
    clearPersistedSuperAdminEmbeddedView()
    setEmbeddedBranch(null)
    setEmbeddedSalesAdmin(null)
    setEmbeddedStudentEditId('')
    setImpersonateBranchId(null)
    setImpersonateSalesAdminId(null)
    setIsExitDashboardConfirmOpen(false)
  }

  const closeExitDashboardConfirm = () => {
    setIsExitDashboardConfirmOpen(false)
  }

  const openSuperAdminStudent360 = ({ student, branch }) => {
    if (!student) return
    const studentId = String(student.studentId || student.studentCode || student.id || student._id || '').trim()
    if (!studentId) return
    const studentBranchKey = String(student.branchId || student.branchCode || '').trim().toLowerCase()
    const targetBranch = branch || branches.find((item) => (
      [item?.id, item?.branchId, item?.branchCode].some((value) => String(value || '').trim().toLowerCase() === studentBranchKey)
    )) || {
      id: student.branchId || '',
      branchId: student.branchCode || student.branchId || '',
      branchName: student.branchName || student.branchRecord?.branchName || '',
    }
    setSuperAdminStudentCalendarView(null)
    setSuperAdminStudentView({ student, branch: targetBranch })
    setSuperAdminStudentCourseData({ courses: [], batches: [], facultyWork: [] })
    setEmbeddedStudentEditId('')
    setEmbeddedBranch(null)
    setImpersonateBranchId(targetBranch.id || targetBranch.branchId || null)
    navigate(`/dashboard/super-admin?section=student-360&student=${encodeURIComponent(studentId)}`)
  }

  const openSuperAdminStudentEdit = (student) => {
    const studentBranchKey = String(student?.branchId || student?.branchCode || '').trim().toLowerCase()
    const targetBranch = superAdminStudentView?.branch || branches.find((item) => (
      [item?.id, item?.branchId].some((value) => String(value || '').trim().toLowerCase() === studentBranchKey)
    ))
    if (!targetBranch) return
    const studentKey = String(student?.studentId || student?.studentCode || student?.id || student?._id || '').trim()
    setEmbeddedStudentEditId(studentKey)
    setImpersonateBranchId(targetBranch.id || targetBranch.branchId || null)
    setEmbeddedBranch(targetBranch)
  }

  const openSuperAdminStudentCalendar = (student) => {
    if (!student) return

    const studentId = String(student.studentId || student.studentCode || student.id || student._id || '').trim()
    if (!studentId) return

    setSuperAdminStudentCalendarView({
      student,
      studentId,
    })
  }

  const handleDeleteBranch = async () => {
    if (!deleteTargetBranch) return

    try {
      setIsDeleting(true)
      await deleteBranch(deleteTargetBranch.id)
      setBranches((current) => current.filter((branch) => branch.id !== deleteTargetBranch.id))
      setDeleteTargetBranch(null)
      setIsDeleteConfirmOpen(false)
    } catch (error) {
      setActionError(error?.body?.message || error?.message || 'Unable to delete branch right now.')
      setIsDeleteConfirmOpen(false)
      setDeleteTargetBranch(null)
      setIsSuccessOpen(true)
      setSuccessTitle('Delete failed')
      setSuccessMessage(error?.body?.message || error?.message || 'Unable to delete branch right now.')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleSendMail = async () => {
    if (!resendTargetBranch) return

    try {
      const result = await resendBranchInvitation(resendTargetBranch.id)
      if (result?.branch?.id) {
        setBranches((current) => current.map((branch) => (branch.id === result.branch.id ? result.branch : branch)))
        previousBranchSnapshotRef.current = new Map(
          (previousBranchSnapshotRef.current || new Map()).entries(),
        )
        previousBranchSnapshotRef.current.set(String(result.branch.id), {
          status: getNormalizedBranchStatus(result.branch),
          resendMailStatus: getNormalizedResendMailStatus(result.branch),
        })
      }
      setIsResendConfirmOpen(false)
      setSuccessTitle('Mail sent successfully')
      setSuccessMessage(`Invitation mail has been sent to ${resendTargetBranch.branchEmail}.`)
      setIsSuccessOpen(true)
    } catch (error) {
      setIsResendConfirmOpen(false)
      setSuccessTitle('Mail sending failed')
      setSuccessMessage(error?.body?.message || error?.message || 'Unable to send invitation mail right now.')
      setIsSuccessOpen(true)
    } finally {
      setResendTargetBranch(null)
    }
  }

  const handleSearchChange = (event) => {
    const value = event.target.value
    setSearchTerm(value)
    setCurrentPage(1)
  }

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    setBranchErrors((current) => ({ ...current, [field]: '' }))
  }

  const updateBranchName = (value) => {
    const nextValue = value.replace(/[^A-Za-z ]+/g, '')
    updateField('branchName', nextValue)
  }

  const updateBranchAdminName = (value) => {
    const nextValue = value.replace(/[^A-Za-z ]+/g, '')
    updateField('branchAdminName', nextValue)
  }

  const updateBranchEmail = (value) => {
    const nextValue = String(value || '')
    setForm((current) => ({ ...current, branchEmail: nextValue }))
    setBranchErrors((current) => ({
      ...current,
      branchEmail:
        validateBranchField('branchEmail', nextValue) ||
        getDuplicateBranchEmailError(nextValue, branches, editingBranchId),
    }))
  }

  const updateBranchPhone = (value) => {
    const rawText = String(value || '')
    const nextValue = rawText.replace(/\D+/g, '').slice(0, 10)
    setForm((current) => ({ ...current, branchPhone: nextValue }))
    setBranchErrors((current) => ({
      ...current,
      branchPhone:
        validateBranchField('branchPhone', nextValue) ||
        getDuplicateBranchPhoneError(nextValue, branches, editingBranchId),
    }))
  }

  const updateBranchCountry = (countryCode) => {
    const nextCountryCode = String(countryCode || '').trim()
    const country = countryOptions.find((item) => String(item?.iso2 || '') === nextCountryCode)
    setForm((current) => ({
      ...current,
      branchCountryCode: nextCountryCode,
      branchCountry: country?.name || '',
      branchState: '',
      branchStateCode: '',
      branchDistrict: '',
    }))
    setBranchErrors((current) => ({
      ...current,
      branchCountry: '',
      branchState: '',
      branchDistrict: '',
    }))
  }

  const updateBranchState = (stateCode) => {
    const nextStateCode = String(stateCode || '').trim()
    const state = stateOptions.find((item) => String(item?.iso2 || '') === nextStateCode)
    setForm((current) => ({
      ...current,
      branchStateCode: nextStateCode,
      branchState: state?.name || '',
      branchDistrict: '',
    }))
    setBranchErrors((current) => ({
      ...current,
      branchState: '',
      branchDistrict: '',
    }))
  }

  const updateBranchDistrict = (value) => {
    const district = String(value || '').trim()
    setForm((current) => ({
      ...current,
      branchDistrict: district,
    }))
    setBranchErrors((current) => ({
      ...current,
      branchDistrict: '',
    }))
  }

  const handleAddBranch = async (event) => {
    event.preventDefault()

    const branchId = String(form.branchId || '').trim().toUpperCase()
    const nextForm = {
      ...form,
      branchId,
    }
    const nextErrors = validateBranchForm(nextForm, branches, editingBranchId)
    setBranchErrors(nextErrors)
    setActionError('')

    if (Object.values(nextErrors).some(Boolean)) {
      return
    }

    const cleanedPhone = String(nextForm.branchPhone || '').trim()
    const nextBranchData = {
      branchId,
      branchName: nextForm.branchName.trim(),
      status: nextForm.status === 'Inactive' ? 'Inactive' : 'Active',
      branchAdminName: nextForm.branchAdminName.trim(),
      branchEmail: nextForm.branchEmail.trim(),
      branchPhone: cleanedPhone,
      branchCountryCode: nextForm.branchCountryCode.trim(),
      branchCountry: nextForm.branchCountry.trim(),
      country: nextForm.branchCountry.trim(),
      branchStateCode: nextForm.branchStateCode.trim(),
      branchState: nextForm.branchState.trim(),
      state: nextForm.branchState.trim(),
      branchCity: nextForm.branchDistrict.trim(),
      city: nextForm.branchDistrict.trim(),
      branchDistrict: nextForm.branchDistrict.trim(),
      district: nextForm.branchDistrict.trim(),
      branchAddress: nextForm.branchAddress.trim(),
      roleAccess: nextForm.roleAccess || 'BRANCH_ADMIN_ONLY',
    }

    try {
      setIsSubmitting(true)

      if (editingBranchId !== null) {
        const updatedBranch = await updateBranch(editingBranchId, nextBranchData)
        setBranches((current) => current.map((item) => (item.id === editingBranchId ? updatedBranch : item)))
        setIsAddBranchOpen(false)
        setEditingBranchId(null)
        setSuccessTitle('Branch updated successfully')
        setSuccessMessage(`${updatedBranch.branchName} has been updated in the table.`)
        setIsSuccessOpen(true)
        return
      }

      const nextBranch = await createBranch({
        ...nextBranchData,
        createdAt: formatToday(),
      })

      setBranches((current) => [nextBranch, ...current])
      setIsAddBranchOpen(false)
      setEditingBranchId(null)
      setSuccessTitle('Invitation email sent')
      setSuccessMessage('Login credentials have been sent to the registered email.')
      setIsSuccessOpen(true)
    } catch (error) {
      const errorMessage = String(error?.body?.message || error?.message || 'Unable to save branch right now.')
      if (/phone/i.test(errorMessage) && /exist|duplicate|already/i.test(errorMessage)) {
        setBranchErrors((current) => ({
          ...current,
          branchPhone: errorMessage,
        }))
        setActionError('')
        return
      }

      setActionError(errorMessage)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleConfirmLogout = async () => {
    clearPersistedSuperAdminEmbeddedView()
    setImpersonateBranchId(null)
    setImpersonateSalesAdminId(null)
    closeLogoutConfirm()
    try {
      await signOut()
    } finally {
      navigate('/login', { replace: true })
    }
  }

  const profileEmail = user?.email || 'superadmin.manager@cispro.com'
  const selectedBranch = viewTargetBranch
  const closeMobileSidebar = () => setIsMobileSidebarOpen(false)
  const openSuperAdminForgotPassword = () => {
    setIsSuperAdminProfileOpen(false)
    const suffix = profileEmail ? `?email=${encodeURIComponent(profileEmail)}` : ''
    navigate(`/forgot-password${suffix}`)
  }

  useEffect(() => {
    try { window.localStorage.setItem('cispro.super-admin-sidebar-collapsed', String(isSidebarCollapsed)) } catch { /* ignore storage failures */ }
  }, [isSidebarCollapsed])

  if (embeddedBranch) {
    return (
      <div className="sa-embedded-wrapper">
        <div className="sa-embedded-banner">
          <button type="button" className="sa-embedded-exit-btn" onClick={handleExitDashboardClick}>
            <LogOut size={16} strokeWidth={2.3} />
            Exit Dashboard
          </button>
        </div>

        <BranchDashboardPage
          key={`${embeddedBranch.id || embeddedBranch.branchId || 'branch'}:${embeddedStudentEditId || 'dashboard'}`}
          embeddedMode={true}
          branchData={embeddedBranch}
          initialSection={embeddedStudentEditId ? 'students' : new URLSearchParams(location.search).get('section') === 'course-management' ? 'courses' : 'dashboard'}
          initialStudentEditId={embeddedStudentEditId}
          onEmbeddedStudentSaved={(updatedStudent) => {
            const studentId = String(updatedStudent?.studentId || updatedStudent?.studentCode || embeddedStudentEditId || new URLSearchParams(location.search).get('student') || '').trim()
            if (superAdminStudentView) {
              if (updatedStudent) {
                setSuperAdminStudentView((current) => current ? { ...current, student: { ...current.student, ...updatedStudent } } : current)
              }
              setEmbeddedBranch(null)
              setImpersonateBranchId(superAdminStudentView.branch?.id || superAdminStudentView.branch?.branchId || null)
              if (studentId) navigate(`/dashboard/super-admin?section=student-360&student=${encodeURIComponent(studentId)}`)
            }
            setEmbeddedStudentEditId('')
          }}
          onEmbeddedStudent360Back={() => {
            clearPersistedSuperAdminEmbeddedView()
            setEmbeddedBranch(null)
            setEmbeddedStudentEditId('')
            setImpersonateBranchId(null)
            navigate('/dashboard/super-admin')
          }}
        />


        {isExitDashboardConfirmOpen ? (
          <div className="branch-modal-backdrop" role="presentation" style={{ zIndex: 9999 }}>
            <div
              className="branch-delete-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="exit-dashboard-title"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="branch-delete-header">
                <div className="branch-delete-icon" aria-hidden="true">
                  <LogOut size={24} strokeWidth={2.1} />
                </div>
                <h2 id="exit-dashboard-title">Exit Dashboard</h2>
              </div>
              
              <p>
                Are you sure you want to leave <strong>{embeddedBranch.branchName}</strong>'s dashboard and return to the Super Admin panel?
              </p>

              <div className="branch-delete-actions">
                <button type="button" className="branch-delete-cancel" onClick={closeExitDashboardConfirm}>
                  Cancel
                </button>
                <button type="button" className="sa-view-dashboard-btn" onClick={handleConfirmExitDashboard} style={{ background: '#0f4fb8', color: '#fff', border: 'none' }}>
                  Exit Dashboard
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    )
  }

  if (embeddedSalesAdmin) {
    return (
      <div className="sa-embedded-wrapper">
        <div className="sa-embedded-banner">
          <button type="button" className="sa-embedded-exit-btn" onClick={handleExitDashboardClick}>
            <LogOut size={16} strokeWidth={2.3} />
            Exit Dashboard
          </button>
        </div>
        <SalesAdminDashboardPage
          embeddedSuperAdmin
          salesBranchId={embeddedSalesAdmin.id || embeddedSalesAdmin.branchId || ''}
          readOnlySalesAdmin={String(embeddedSalesAdmin.salesAdminStatus || embeddedSalesAdmin.status || '').toUpperCase() === 'INACTIVE' || embeddedSalesAdmin.salesAdminActive === false || embeddedSalesAdmin.active === false}
          embeddedSalesAdmin={embeddedSalesAdmin}
          onSwitchDashboard={handleExitDashboardClick}
        />
        {isExitDashboardConfirmOpen ? (
          <div className="branch-modal-backdrop" role="presentation" style={{ zIndex: 9999 }}>
            <div className="branch-delete-modal" role="dialog" aria-modal="true" aria-labelledby="exit-sales-dashboard-title" onClick={(event) => event.stopPropagation()}>
              <div className="branch-delete-header"><div className="branch-delete-icon" aria-hidden="true"><LogOut size={24} strokeWidth={2.1} /></div><h2 id="exit-sales-dashboard-title">Exit Dashboard</h2></div>
              <p>Are you sure you want to leave the Sales Admin dashboard and return to the Super Admin panel?</p>
              <div className="branch-delete-actions"><button type="button" className="branch-delete-cancel" onClick={closeExitDashboardConfirm}>Cancel</button><button type="button" className="sa-view-dashboard-btn" onClick={handleConfirmExitDashboard} style={{ background: '#0f4fb8', color: '#fff', border: 'none' }}>Exit Dashboard</button></div>
            </div>
          </div>
        ) : null}
      </div>
    )
  }

  if (superAdminStudentCalendarView) {
    return (
      <section className={`super-admin-page ${isSidebarCollapsed ? 'is-sidebar-collapsed' : ''}`.trim()}>
        <div className="super-admin-shell">
          {isMobileSidebarOpen ? <button type="button" className="super-admin-sidebar-backdrop" aria-label="Close navigation menu" onClick={() => setIsMobileSidebarOpen(false)} /> : null}
          <aside className={`super-admin-sidebar ${isMobileSidebarOpen ? 'is-open' : ''}`.trim()} aria-label="Super admin navigation">
            <div className="super-admin-sidebar-brand">
              <img className="super-admin-sidebar-brand-logo" src="/logo1.png" alt="Elite Admin logo" />
              <button type="button" className="super-admin-sidebar-collapse-toggle" data-tooltip={isSidebarCollapsed ? 'Expand menu' : 'Collapse menu'} aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setIsSidebarCollapsed((current) => !current)}>
                {isSidebarCollapsed ? <PanelLeftOpen size={19} strokeWidth={2.3} /> : <PanelLeftClose size={19} strokeWidth={2.3} />}
              </button>
              <button type="button" className="super-admin-sidebar-close" aria-label="Close navigation menu" onClick={() => setIsMobileSidebarOpen(false)}><X size={18} strokeWidth={2.6} /></button>
            </div>
            <SuperAdminSidebarNav
              branches={branches}
              isSidebarCollapsed={isSidebarCollapsed}
              onCloseMobile={() => setIsMobileSidebarOpen(false)}
              onNavigate={() => setSuperAdminStudentCalendarView(null)}
              onOpenBranch={(branch) => { setSuperAdminStudentCalendarView(null); handleActiveBranchView(branch) }}
            />
            <div className="super-admin-sidebar-footer">
              <div className="super-admin-sidebar-profile-card">
                <SidebarUserAvatar />
                <div className="super-admin-sidebar-profile-copy"><span>{profileEmail}</span></div>
                <button type="button" className="super-admin-sidebar-logout-button" aria-label="Logout" onClick={() => { setIsLogoutConfirmOpen(true); setIsMobileSidebarOpen(false) }}>
                  <LogOut size={22} strokeWidth={2.15} />
                </button>
              </div>
            </div>
          </aside>
          <main className="super-admin-main">
            <header className="super-admin-topbar">
              <div className="super-admin-topbar-left">
                <button type="button" className={`super-admin-sidebar-toggle ${isSidebarCollapsed ? 'is-desktop-expand-toggle' : ''}`.trim()} aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Open navigation menu'} onClick={() => { if (isSidebarCollapsed) setIsSidebarCollapsed(false); else setIsMobileSidebarOpen(true) }}>
                  {isSidebarCollapsed ? <PanelLeftOpen size={18} strokeWidth={2.3} /> : <Menu size={20} strokeWidth={2.4} />}
                </button>
                <h1 className="super-admin-header-title">Super Admin Dashboard</h1>
              </div>
              <div className="super-admin-topbar-right"><UploadProgressIndicator />
                <SuperAdminNotificationBell
                  onOpenBranches={() => { setSuperAdminStudentCalendarView(null); setActiveSection('branches'); navigate('/dashboard/super-admin?section=branches') }}
                  onViewActivity={() => { setSuperAdminStudentCalendarView(null); navigate('/dashboard/super-admin/notifications') }}
                />
                <div className="super-admin-profile">
                  <div className="super-admin-profile-trigger" aria-label="Super Admin profile">
                    <AvatarBadge />
                    <div className="super-admin-profile-copy"><strong>Super Admin</strong><span>{profileEmail}</span></div>
                  </div>
                </div>
              </div>
            </header>
            <div className="super-admin-content super-admin-student-calendar-content">
              <StudentCalendarPage
                student={superAdminStudentCalendarView.student}
                studentId={superAdminStudentCalendarView.studentId}
                backLabel="Back to Student 360"
                onBack={() => setSuperAdminStudentCalendarView(null)}
              />
            </div>
          </main>
        </div>
        <SuperAdminLogoutModal isOpen={isLogoutConfirmOpen} onCancel={() => setIsLogoutConfirmOpen(false)} onConfirm={handleConfirmLogout} />
      </section>
    )
  }

  if (superAdminStudentView) {
    return (
      <section className={`super-admin-page ${isSidebarCollapsed ? 'is-sidebar-collapsed' : ''}`.trim()}>
        <div className="super-admin-shell">
          {isMobileSidebarOpen ? (
            <button
              type="button"
              className="super-admin-sidebar-backdrop"
              aria-label="Close navigation menu"
              onClick={closeMobileSidebar}
            />
          ) : null}
          <aside className={`super-admin-sidebar ${isMobileSidebarOpen ? 'is-open' : ''}`.trim()} aria-label="Super admin navigation">
            <div className="super-admin-sidebar-brand">
              <img className="super-admin-sidebar-brand-logo" src="/logo1.png" alt="Elite Admin logo" />
              <button type="button" className="super-admin-sidebar-collapse-toggle" data-tooltip={isSidebarCollapsed ? 'Expand menu' : 'Collapse menu'} aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setIsSidebarCollapsed((current) => !current)}>
                {isSidebarCollapsed ? <PanelLeftOpen size={19} strokeWidth={2.3} /> : <PanelLeftClose size={19} strokeWidth={2.3} />}
              </button>
              <button type="button" className="super-admin-sidebar-close" aria-label="Close navigation menu" onClick={closeMobileSidebar}>
                <X size={18} strokeWidth={2.6} />
              </button>
            </div>
            <SuperAdminSidebarNav
              branches={branches}
              isSidebarCollapsed={isSidebarCollapsed}
              onCloseMobile={closeMobileSidebar}
              onNavigate={() => setSuperAdminStudentView(null)}
              onOpenBranch={(branch) => { setSuperAdminStudentView(null); handleActiveBranchView(branch) }}
            />
            <div className="super-admin-sidebar-footer">
              <div className="super-admin-sidebar-profile-card">
                <SidebarUserAvatar />
                <div className="super-admin-sidebar-profile-copy"><span>{profileEmail}</span></div>
                <button type="button" className="super-admin-sidebar-logout-button" aria-label="Logout" onClick={() => { setIsLogoutConfirmOpen(true); setIsMobileSidebarOpen(false) }}>
                  <LogOut size={22} strokeWidth={2.15} />
                </button>
              </div>
            </div>
          </aside>
          <main className="super-admin-main">
            <header className="super-admin-topbar">
              <div className="super-admin-topbar-left">
                <button type="button" className={`super-admin-sidebar-toggle ${isSidebarCollapsed ? 'is-desktop-expand-toggle' : ''}`.trim()} aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Open navigation menu'} onClick={() => { if (isSidebarCollapsed) setIsSidebarCollapsed(false); else setIsMobileSidebarOpen(true) }}>
                  {isSidebarCollapsed ? <PanelLeftOpen size={18} strokeWidth={2.3} /> : <Menu size={20} strokeWidth={2.4} />}
                </button>
                <h1 className="super-admin-header-title">Super Admin Dashboard</h1>
              </div>
              <div className="super-admin-topbar-right"><UploadProgressIndicator />
                <SuperAdminNotificationBell onOpenBranches={() => { setSuperAdminStudentView(null); setActiveSection('branches'); navigate('/dashboard/super-admin?section=branches') }} onViewActivity={() => { setSuperAdminStudentView(null); navigate('/dashboard/super-admin/notifications') }} />
                <div className="super-admin-profile">
                  <button
                    type="button"
                    className="super-admin-profile-trigger"
                    onClick={() => setIsSuperAdminProfileOpen((current) => !current)}
                    aria-haspopup="dialog"
                    aria-expanded={isSuperAdminProfileOpen}
                  >
                    <AvatarBadge />
                    <div className="super-admin-profile-copy">
                      <strong>Super Admin</strong>
                      <span>{profileEmail}</span>
                    </div>
                  </button>
                  {isSuperAdminProfileOpen ? (
                    <>
                    <button type="button" className="super-admin-profile-backdrop" aria-label="Close profile popup" onClick={() => setIsSuperAdminProfileOpen(false)} />
                    <div className="super-admin-profile-dropdown">
                      <button type="button" className="super-admin-profile-close" aria-label="Close profile" onClick={() => setIsSuperAdminProfileOpen(false)}>
                        <X size={18} strokeWidth={2.4} />
                      </button>
                      <div className="super-admin-profile-dropdown-header">
                        <AvatarBadge />
                        <div><strong>Super Admin</strong><span>Administrator</span></div>
                      </div>
                      <div className="super-admin-profile-details">
                        <div className="super-admin-profile-detail"><Mail size={16} strokeWidth={2} /><div><span>Email</span><strong>{profileEmail}</strong></div></div>
                        <div className="super-admin-profile-detail"><Shield size={16} strokeWidth={2} /><div><span>Role</span><strong>Super Admin</strong></div></div>
                      </div>
                      <div className="super-admin-profile-dropdown-actions">
                        <button type="button" onClick={() => { setIsSuperAdminProfileOpen(false); setIsLogoutConfirmOpen(true) }}><LogOut size={16} strokeWidth={2.2} />Logout</button>
                      </div>
                    </div>
                    </>
                  ) : null}
                </div>
              </div>
            </header>
            <div className="super-admin-content">
              <Student360Page
                student={superAdminStudentView.student}
                facultyTodayWorkEntries={superAdminStudentCourseData.facultyWork}
                branchCourseCards={superAdminStudentCourseData.courses}
                branchBatchGroups={superAdminStudentCourseData.batches}
                branch={superAdminStudentView.branch}
                paymentHistory={loadBranchPaymentHistoryEntries([
                  superAdminStudentView.student?.branchId,
                  superAdminStudentView.student?.branchCode,
                  superAdminStudentView.branch,
                ])}
                backLabel="Back to Dashboard"
                onBack={() => {
                  setSuperAdminStudentView(null)
                  navigate('/dashboard/super-admin')
                }}
                onEdit={openSuperAdminStudentEdit}
                onViewCalendar={openSuperAdminStudentCalendar}
                onDownloadAttendance={(student) => setSuperAdminAttendanceReportTarget(student)}
                onDownloadPaymentReceipt={downloadSuperAdminPaymentReceipt}
              />
            </div>
          </main>
        </div>
        <BranchAttendanceReportModal
          isOpen={Boolean(superAdminAttendanceReportTarget)}
          mode="student"
          record={superAdminAttendanceReportTarget}
          branchId={superAdminStudentView?.branch?.id || superAdminStudentView?.branch?.branchId || superAdminAttendanceReportTarget?.branchId || ''}
          onClose={() => setSuperAdminAttendanceReportTarget(null)}
        />
        <SuperAdminLogoutModal isOpen={isLogoutConfirmOpen} onCancel={() => setIsLogoutConfirmOpen(false)} onConfirm={handleConfirmLogout} />
      </section>
    )
  }

  return (
    <section className={`super-admin-page ${isSidebarCollapsed ? 'is-sidebar-collapsed' : ''}`.trim()}>
      <div className="super-admin-shell">
        {isMobileSidebarOpen ? (
          <button
            type="button"
            className="super-admin-sidebar-backdrop"
            aria-label="Close navigation menu"
            onClick={closeMobileSidebar}
          />
        ) : null}

        <aside
          className={`super-admin-sidebar ${isMobileSidebarOpen ? 'is-open' : ''}`.trim()}
          aria-label="Super admin navigation"
        >
          <div className="super-admin-sidebar-brand">
            <img className="super-admin-sidebar-brand-logo" src="/logo1.png" alt="Elite Admin logo" />
            <button type="button" className="super-admin-sidebar-collapse-toggle" data-tooltip={isSidebarCollapsed ? 'Expand menu' : 'Collapse menu'} aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setIsSidebarCollapsed((current) => !current)}>
              {isSidebarCollapsed ? <PanelLeftOpen size={19} strokeWidth={2.3} /> : <PanelLeftClose size={19} strokeWidth={2.3} />}
            </button>
            <button
              type="button"
              className="super-admin-sidebar-close"
              aria-label="Close navigation menu"
              onClick={() => setIsMobileSidebarOpen(false)}
            >
              <X size={18} strokeWidth={2.6} aria-hidden="true" focusable="false" />
            </button>
          </div>

          <SuperAdminSidebarNav branches={branches} isSidebarCollapsed={isSidebarCollapsed} onCloseMobile={() => setIsMobileSidebarOpen(false)} onOpenBranch={handleActiveBranchView} />
          <nav className="super-admin-sidebar-nav super-admin-sidebar-nav-legacy">
            <div className="super-admin-sidebar-section">
              <button
                type="button"
                className={`super-admin-sidebar-item ${activeSection === 'dashboard' ? 'is-active' : ''}`.trim()}
                data-tooltip="Dashboard"
                onClick={() => {
                  setActiveSection('dashboard')
                  setIsMobileSidebarOpen(false)
                }}
              >
                <span className="super-admin-sidebar-icon" aria-hidden="true">
                  <LayoutDashboard size={18} strokeWidth={2.2} />
                </span>
                <span>Dashboard</span>
              </button>
            </div>

            <div className="super-admin-sidebar-section">
              <div
                className={`super-admin-sidebar-branch-nav ${isSidebarFlyoutDismissed ? 'is-flyout-dismissed' : ''}`.trim()}
                onMouseLeave={() => setIsSidebarFlyoutDismissed(false)}
              >
                <div className={`super-admin-sidebar-item ${activeSection === 'branches' ? 'is-active' : ''}`.trim()} data-tooltip="Branch Management">
                  <button
                    type="button"
                    className="super-admin-sidebar-branch-link"
                    onClick={() => {
                      if (activeSection !== 'branches') {
                        setActiveSection('branches')
                        setIsBranchManagementExpanded(false)
                      } else {
                        setIsBranchManagementExpanded((current) => !current)
                      }
                      setIsMobileSidebarOpen(false)
                    }}
                  >
                    <span className="super-admin-sidebar-icon" aria-hidden="true"><Shield size={18} strokeWidth={2.2} /></span>
                    <span>Branch Management</span>
                  </button>
                  <button type="button" className="super-admin-sidebar-branch-toggle" aria-label={`${isBranchManagementExpanded ? 'Collapse' : 'Expand'} branch management`} aria-expanded={isBranchManagementExpanded} onClick={() => setIsBranchManagementExpanded((current) => !current)}>
                    <ChevronDown size={16} strokeWidth={2.3} className={isBranchManagementExpanded ? 'is-expanded' : ''} aria-hidden="true" />
                  </button>
                </div>
                {(isBranchManagementExpanded || isSidebarCollapsed) ? (
                  <div className="super-admin-sidebar-branch-list" aria-label="Active branches">
                    <div className="super-admin-sidebar-branch-list-title">Branch Management</div>
                    {branches.filter((branch) => getNormalizedBranchStatus(branch) === 'Active').map((branch) => (
                      <button key={branch.id || branch.branchId} type="button" className="super-admin-sidebar-branch-name" onClick={() => { setIsSidebarFlyoutDismissed(true); handleActiveBranchView(branch) }}>
                        <span className="super-admin-sidebar-branch-dot" aria-hidden="true" />
                        <span>{branch.branchName || branch.branchId || 'Active branch'}</span>
                      </button>
                    ))}
                    {!branches.some((branch) => getNormalizedBranchStatus(branch) === 'Active') ? <span className="super-admin-sidebar-branch-empty">No active branches</span> : null}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="super-admin-sidebar-section super-admin-sidebar-section-user-role">
              <div
                className={`super-admin-sidebar-collapsed-group ${isSidebarFlyoutDismissed ? 'is-flyout-dismissed' : ''}`.trim()}
                onMouseEnter={() => setIsSidebarFlyoutDismissed(false)}
                onMouseLeave={() => setIsSidebarFlyoutDismissed(true)}
              >
                <button
                  type="button"
                  className="super-admin-sidebar-collapsed-group-trigger"
                  data-tooltip="User & Role Management"
                  aria-label="User & Role Management"
                >
                  <Users size={18} strokeWidth={2.2} aria-hidden="true" />
                </button>
                <div className="super-admin-sidebar-collapsed-group-flyout">
                  <div className="super-admin-sidebar-collapsed-group-title">User &amp; Role Management</div>
                  <button type="button" className="super-admin-sidebar-subitem" onClick={() => { setIsSidebarFlyoutDismissed(true); setIsBranchManagementExpanded(false); setActiveSection('branch-admin'); setIsMobileSidebarOpen(false) }}>
                    <span className="super-admin-sidebar-subitem-icon" aria-hidden="true"><Shield size={15} strokeWidth={2.1} /></span>
                    <span>Branch Admin</span>
                  </button>
                  <button type="button" className="super-admin-sidebar-subitem" onClick={() => { setIsSidebarFlyoutDismissed(true); setIsBranchManagementExpanded(false); setActiveSection('sales-admin'); setIsMobileSidebarOpen(false) }}>
                    <span className="super-admin-sidebar-subitem-icon" aria-hidden="true"><BriefcaseBusiness size={15} strokeWidth={2.1} /></span>
                    <span>Sales Admin</span>
                  </button>
                  <button type="button" className="super-admin-sidebar-subitem" onClick={() => { setIsSidebarFlyoutDismissed(true); setIsBranchManagementExpanded(false); setActiveSection('faculty'); setIsMobileSidebarOpen(false) }}>
                    <span className="super-admin-sidebar-subitem-icon" aria-hidden="true"><UserRound size={15} strokeWidth={2.1} /></span>
                    <span>Faculty Management</span>
                  </button>
                </div>
              </div>
              <button
                type="button"
                className={`super-admin-sidebar-section-toggle ${['branch-admin', 'sales-admin', 'faculty'].includes(activeSection) ? 'is-active' : ''}`.trim()}
                aria-expanded={isUserRoleManagementExpanded}
                onClick={() => setIsUserRoleManagementExpanded((current) => !current)}
              >
                <span className="super-admin-sidebar-section-toggle-label"><Users size={16} strokeWidth={2.2} aria-hidden="true" /><span>User &amp; Role Management</span></span>
                <ChevronDown size={15} strokeWidth={2.4} className={isUserRoleManagementExpanded ? 'is-expanded' : ''} aria-hidden="true" />
              </button>
              {(isUserRoleManagementExpanded || isSidebarCollapsed) ? (
                <>
                  <div
                    className={`super-admin-sidebar-branch-nav super-admin-sidebar-branch-admin-nav ${isSidebarFlyoutDismissed ? 'is-flyout-dismissed' : ''}`.trim()}
                    onMouseLeave={() => setIsSidebarFlyoutDismissed(false)}
                  >
                  <div className={`super-admin-sidebar-item ${activeSection === 'branch-admin' ? 'is-active' : ''}`.trim()} data-tooltip="Branch Admin">
                  <button
                    type="button"
                    className="super-admin-sidebar-branch-link"
                    onClick={() => { setActiveSection('branch-admin'); setIsBranchManagementExpanded(false); setIsMobileSidebarOpen(false) }}
                  >
                    <span className="super-admin-sidebar-icon" aria-hidden="true"><Shield size={18} strokeWidth={2.2} /></span>
                    <span>Branch Admin</span>
                  </button>
                  <button
                    type="button"
                    className={`super-admin-sidebar-item ${activeSection === 'sales-admin' ? 'is-active' : ''}`.trim()}
                    data-tooltip="Sales Admin"
                    onClick={() => { setIsSidebarFlyoutDismissed(true); setIsBranchManagementExpanded(false); setActiveSection('sales-admin'); setIsMobileSidebarOpen(false) }}
                  >
                    <span className="super-admin-sidebar-icon" aria-hidden="true"><BriefcaseBusiness size={18} strokeWidth={2.2} /></span>
                    <span>Sales Admin</span>
                  </button>
                  <button
                    type="button"
                    className="super-admin-sidebar-branch-toggle"
                    aria-label={`${isBranchManagementExpanded ? 'Collapse' : 'Expand'} branch management`}
                    aria-expanded={isBranchManagementExpanded}
                    onClick={() => setIsBranchManagementExpanded((current) => !current)}
                  >
                    <ChevronDown size={16} strokeWidth={2.3} className={isBranchManagementExpanded ? 'is-expanded' : ''} aria-hidden="true" />
                  </button>
                </div>
                {(isBranchManagementExpanded || isSidebarCollapsed) ? (
                  <div className="super-admin-sidebar-branch-list" aria-label="Active branches">
                    <div className="super-admin-sidebar-branch-list-title">Branch Management</div>
                    {branches.filter((branch) => getNormalizedBranchStatus(branch) === 'Active').map((branch) => (
                      <button
                        key={branch.id || branch.branchId}
                        type="button"
                        className="super-admin-sidebar-branch-name"
                        onClick={() => { setIsSidebarFlyoutDismissed(true); handleActiveBranchView(branch) }}
                      >
                        <span className="super-admin-sidebar-branch-dot" aria-hidden="true" />
                        <span>{branch.branchName || branch.branchId || 'Active branch'}</span>
                      </button>
                    ))}
                    {!branches.some((branch) => getNormalizedBranchStatus(branch) === 'Active') ? (
                      <span className="super-admin-sidebar-branch-empty">No active branches</span>
                    ) : null}
                  </div>
                ) : null}
                  </div>
                  <button
                    type="button"
                    className={`super-admin-sidebar-item super-admin-sidebar-user-role-faculty ${activeSection === 'faculty' ? 'is-active' : ''}`.trim()}
                    data-tooltip="Faculty Management"
                    onClick={() => { setIsSidebarFlyoutDismissed(true); setIsBranchManagementExpanded(false); setActiveSection('faculty'); setIsMobileSidebarOpen(false) }}
                  >
                    <span className="super-admin-sidebar-icon" aria-hidden="true"><UserRound size={18} strokeWidth={2.2} /></span>
                    <span>Faculty Management</span>
                  </button>
                </>
              ) : null}
            </div>

            <div className="super-admin-sidebar-section super-admin-sidebar-section-academic">
              <div
                className={`super-admin-sidebar-collapsed-group ${isSidebarFlyoutDismissed ? 'is-flyout-dismissed' : ''}`.trim()}
                onMouseEnter={() => setIsSidebarFlyoutDismissed(false)}
                onMouseLeave={() => setIsSidebarFlyoutDismissed(true)}
              >
                <button
                  type="button"
                  className="super-admin-sidebar-collapsed-group-trigger"
                  data-tooltip="Academic Operations"
                  aria-label="Academic Operations"
                >
                  <LayoutGrid size={18} strokeWidth={2.2} aria-hidden="true" />
                </button>
                <div className="super-admin-sidebar-collapsed-group-flyout">
                  <div className="super-admin-sidebar-collapsed-group-title">Academic Operations</div>
                  <button type="button" className="super-admin-sidebar-subitem" onClick={() => { setIsSidebarFlyoutDismissed(true); setActiveSection('students'); setIsMobileSidebarOpen(false) }}>
                    <span className="super-admin-sidebar-subitem-icon" aria-hidden="true"><Users size={15} strokeWidth={2.1} /></span>
                    <span>Student Management</span>
                  </button>
                  <button type="button" className="super-admin-sidebar-subitem" onClick={() => { setIsSidebarFlyoutDismissed(true); setActiveSection('completed-students'); setIsMobileSidebarOpen(false) }}>
                    <span className="super-admin-sidebar-subitem-icon" aria-hidden="true"><CheckCircle2 size={15} strokeWidth={2.1} /></span>
                    <span>Completed Students</span>
                  </button>
                  <div className="super-admin-sidebar-collapsed-group-nested">
                    <button
                      type="button"
                      className="super-admin-sidebar-subitem super-admin-sidebar-collapsed-group-nested-toggle"
                      aria-expanded={isBranchesExpanded}
                      onClick={() => {
                        setIsBranchesExpanded((current) => !current)
                      }}
                    >
                      <span className="super-admin-sidebar-subitem-icon" aria-hidden="true"><CalendarDays size={15} strokeWidth={2.1} /></span>
                      <span>Leave Management</span>
                      <ChevronDown size={14} className={isBranchesExpanded ? 'is-expanded' : ''} aria-hidden="true" />
                    </button>
                    {isBranchesExpanded ? (
                      <div className="super-admin-sidebar-collapsed-group-nested-items">
                        <button type="button" className="super-admin-sidebar-branch-name" onClick={() => { setIsSidebarFlyoutDismissed(true); setActiveSection('faculty-leave'); setIsMobileSidebarOpen(false) }}>
                          <span className="super-admin-sidebar-branch-dot" aria-hidden="true" />
                          <span>Faculty Leave Request</span>
                        </button>
                        <button type="button" className="super-admin-sidebar-branch-name" onClick={() => { setIsSidebarFlyoutDismissed(true); setActiveSection('sales-admin-leave'); setIsMobileSidebarOpen(false) }}>
                          <span className="super-admin-sidebar-branch-dot" aria-hidden="true" />
                          <span>Sales Admin Leave</span>
                        </button>
                        <button type="button" className="super-admin-sidebar-branch-name" onClick={() => { setIsSidebarFlyoutDismissed(true); setActiveSection('discontinuations'); setIsMobileSidebarOpen(false) }}>
                          <span className="super-admin-sidebar-branch-dot" aria-hidden="true" />
                          <span>Student Discontinuation</span>
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className={`super-admin-sidebar-section-toggle ${['students', 'completed-students', 'leave-management', 'faculty-leave', 'sales-admin-leave', 'discontinuations'].includes(activeSection) ? 'is-active' : ''}`.trim()}
                aria-expanded={isAcademicOperationsExpanded}
                onClick={() => setIsAcademicOperationsExpanded((current) => !current)}
              >
                <span className="super-admin-sidebar-section-toggle-label"><LayoutGrid size={16} strokeWidth={2.2} aria-hidden="true" /><span>Academic Operations</span></span>
                <ChevronDown size={15} strokeWidth={2.4} className={isAcademicOperationsExpanded ? 'is-expanded' : ''} aria-hidden="true" />
              </button>
              {(isAcademicOperationsExpanded || isSidebarCollapsed) ? <>
              <button
                type="button"
                className={`super-admin-sidebar-item super-admin-sidebar-academic-students ${activeSection === 'students' ? 'is-active' : ''}`.trim()}
                data-tooltip="Student Management"
                onClick={() => { setActiveSection('students'); setIsMobileSidebarOpen(false) }}
              >
                <span className="super-admin-sidebar-icon" aria-hidden="true"><Users size={18} strokeWidth={2.2} /></span>
                <span>Student Management</span>
              </button>
              <button
                type="button"
                className={`super-admin-sidebar-item ${activeSection === 'completed-students' ? 'is-active' : ''}`.trim()}
                data-tooltip="Completed Students"
                onClick={() => { setActiveSection('completed-students'); setIsMobileSidebarOpen(false) }}
              >
                <span className="super-admin-sidebar-icon" aria-hidden="true"><CheckCircle2 size={18} strokeWidth={2.2} /></span>
                <span>Completed Students</span>
              </button>
              <div
                className={`super-admin-sidebar-branch-nav super-admin-sidebar-academic-leave ${isSidebarFlyoutDismissed ? 'is-flyout-dismissed' : ''}`.trim()}
                onMouseLeave={() => setIsSidebarFlyoutDismissed(false)}
              >
                <div className={`super-admin-sidebar-item ${['leave-management', 'faculty-leave', 'sales-admin-leave', 'discontinuations'].includes(activeSection) ? 'is-active' : ''}`.trim()} data-tooltip="Leave Management">
                  <button
                    type="button"
                    className="super-admin-sidebar-branch-link"
                    onClick={() => setIsBranchesExpanded((current) => !current)}
                  >
                    <span className="super-admin-sidebar-icon" aria-hidden="true"><CalendarDays size={18} strokeWidth={2.2} /></span>
                    <span>Leave Management</span>
                  </button>
                  <button
                    type="button"
                    className="super-admin-sidebar-branch-toggle"
                    aria-label={`${isBranchesExpanded ? 'Collapse' : 'Expand'} leave management`}
                    aria-expanded={isBranchesExpanded}
                    onClick={() => setIsBranchesExpanded((current) => !current)}
                  >
                    <ChevronDown size={16} strokeWidth={2.3} className={isBranchesExpanded ? 'is-expanded' : ''} aria-hidden="true" />
                  </button>
                </div>
                {(isBranchesExpanded || isSidebarCollapsed) ? (
                  <div className="super-admin-sidebar-branch-list" aria-label="Leave management">
                    <div className="super-admin-sidebar-branch-list-title">Leave Management</div>
                    <button type="button" className="super-admin-sidebar-branch-name" onClick={() => { setIsSidebarFlyoutDismissed(true); setActiveSection('faculty-leave'); setIsMobileSidebarOpen(false) }}>
                      <span className="super-admin-sidebar-branch-dot" aria-hidden="true" /><span>Faculty Leave Request</span>
                    </button>
                    <button type="button" className="super-admin-sidebar-branch-name" onClick={() => { setIsSidebarFlyoutDismissed(true); setActiveSection('sales-admin-leave'); setIsMobileSidebarOpen(false) }}>
                      <span className="super-admin-sidebar-branch-dot" aria-hidden="true" /><span>Sales Admin Leave</span>
                    </button>
                    <button type="button" className="super-admin-sidebar-branch-name" onClick={() => { setIsSidebarFlyoutDismissed(true); setActiveSection('discontinuations'); setIsMobileSidebarOpen(false) }}>
                      <span className="super-admin-sidebar-branch-dot" aria-hidden="true" /><span>Student Discontinuation</span>
                    </button>
                  </div>
                ) : null}
              </div>
              </> : null}
            </div>

            <div className="super-admin-sidebar-section">
              <button
                type="button"
                className="super-admin-sidebar-item"
                data-tooltip="Notifications"
                onClick={() => { setIsMobileSidebarOpen(false); navigate('/dashboard/super-admin/notifications') }}
              >
                <span className="super-admin-sidebar-icon" aria-hidden="true"><Bell size={18} strokeWidth={2.2} /></span>
                <span>Notifications</span>
              </button>
            </div>
          </nav>

          <div className="super-admin-sidebar-footer">
            <div className="super-admin-sidebar-profile-card">
              <SidebarUserAvatar />

              <div className="super-admin-sidebar-profile-copy">
                <span>{profileEmail}</span>
              </div>

              <button
                type="button"
                className="super-admin-sidebar-logout-button"
                aria-label="Logout"
                onClick={() => {
                  setIsLogoutConfirmOpen(true)
                  setIsMobileSidebarOpen(false)
                }}
              >
                <LogOut size={22} strokeWidth={2.15} />
              </button>
            </div>
          </div>
        </aside>

        <div className="super-admin-main">
          <header className="super-admin-topbar">
            <div className="super-admin-topbar-left">
                <button
                  type="button"
                  className={`super-admin-sidebar-toggle ${isSidebarCollapsed ? 'is-desktop-expand-toggle' : ''}`.trim()}
                  aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Open navigation menu'}
                  aria-expanded={isSidebarCollapsed ? !isSidebarCollapsed : isMobileSidebarOpen}
                  onClick={() => {
                    if (isSidebarCollapsed) {
                      setIsSidebarCollapsed(false)
                    } else {
                      setIsMobileSidebarOpen(true)
                    }
                  }}
                >
                  {isSidebarCollapsed ? <PanelLeftOpen size={18} strokeWidth={2.3} aria-hidden="true" focusable="false" /> : <Menu size={20} strokeWidth={2.4} aria-hidden="true" focusable="false" />}
                </button>
              <h1 className="super-admin-header-title">Super Admin Dashboard</h1>
            </div>

            <div className="super-admin-topbar-right"><UploadProgressIndicator />
             <SuperAdminNotificationBell
  onOpenBranches={() => { setActiveSection('branches'); navigate('/dashboard/super-admin?section=branches') }}
  onViewActivity={() => navigate('/dashboard/super-admin/notifications')}
  onOpenBranch={(branchId) => {
    setActiveSection('branches')

    const branch = branches.find(
      (item) => String(item.id) === String(branchId)
    )

    if (branch) {
      setViewTargetBranch(branch)
    }
  }}
/>

             <div className="super-admin-profile">
  <button
    type="button"
    className="super-admin-profile-trigger"
    onClick={() => setIsSuperAdminProfileOpen((current) => !current)}
    aria-haspopup="dialog"
    aria-expanded={isSuperAdminProfileOpen}
  >
    <AvatarBadge />

    <div className="super-admin-profile-copy">
      <strong>Super Admin</strong>
      <span>{profileEmail}</span>
    </div>
  </button>

  {isSuperAdminProfileOpen ? (
    <>
    <button type="button" className="super-admin-profile-backdrop" aria-label="Close profile popup" onClick={() => setIsSuperAdminProfileOpen(false)} />
    <div className="super-admin-profile-dropdown">
      <button
  type="button"
  className="super-admin-profile-close"
  aria-label="Close profile"
  onClick={() => setIsSuperAdminProfileOpen(false)}
>
  <X size={18} strokeWidth={2.4} />
</button>
      <div className="super-admin-profile-dropdown-header">
        <AvatarBadge />

        <div>
          <strong>Super Admin</strong>
          <span>Administrator</span>
        </div>
      </div>

      <div className="super-admin-profile-details">
        <div className="super-admin-profile-detail">
          <Mail size={16} strokeWidth={2} />
          <div>
            <span>Email</span>
            <strong>{profileEmail}</strong>
          </div>
        </div>

        <div className="super-admin-profile-detail">
          <Shield size={16} strokeWidth={2} />
          <div>
            <span>Role</span>
            <strong>Super Admin</strong>
          </div>
        </div>
      </div>

      <div className="super-admin-profile-dropdown-actions">
        <button
          type="button"
          onClick={() => {
            setIsSuperAdminProfileOpen(false)
            setIsLogoutConfirmOpen(true)
          }}
        >
          <LogOut size={16} strokeWidth={2.2} />
          Logout
        </button>
      </div>
    </div>
    </>
  ) : null}
</div>
            </div>
          </header>

          <main className="super-admin-content">
            {isSectionLoading && !['course-management', 'exams-results', 'sales-admin-leave'].includes(activeSection) && !(activeSection === 'reports' && new URLSearchParams(location.search).get('view') === 'lead-monthly') ? <SuperAdminSectionSkeleton section={activeSection} /> : activeSection.startsWith('metric-') ? (
              <SuperAdminMetricDetailPage
                metric={activeSection.replace('metric-', '')}
                students={allBranchStudents}
                branches={branches}
                branchId={new URLSearchParams(location.search).get('branchId') || ''}
                startDate={new URLSearchParams(location.search).get('startDate') || ''}
                endDate={new URLSearchParams(location.search).get('endDate') || ''}
                isLoading={isGlobalStudentsLoading || isGlobalManagementLoading}
                onBack={() => navigate('/dashboard/super-admin')}
              />
            ) : activeSection === 'branches' ? (
              <section className="branch-management-panel">
                <div className="branch-management-header">
                  <div className="branch-management-title-block">
                    <p className="branch-management-kicker">Dashboard</p>
                    <h1>Branch Management</h1>
                  </div>

                  <div className="branch-management-actions">
                    <p className="branch-management-subtitle">
                      Total branches: {isBranchesLoading ? <span aria-label="Loading branch count">Loading…</span> : <strong>{totalBranches}</strong>}
                    </p>
                  </div>
                </div>
                {/* search */}
<div className="branch-management-toolbar">
  <div className="branch-toolbar-left">

    <div className="branch-search-wrap">
    <div className="branch-search">
      

      <input
        type="text"
        value={searchTerm}
        onChange={handleSearchChange}
        placeholder="Search branch name, ID or admin name"
        aria-label="Search branch name, ID or admin name"
      />

    </div>
    </div>

    <div
  ref={statusFilterRef}
  className={`branch-status-filter ${isStatusFilterOpen ? 'is-open' : ''}`}
>
      <button
        type="button"
        className="branch-status-filter-trigger"
        onClick={() => setIsStatusFilterOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={isStatusFilterOpen}
      >
        <span>{statusFilter}</span>

        <ChevronRight
          size={16}
          strokeWidth={2.2}
          className="branch-status-filter-chevron"
        />
      </button>

      {isStatusFilterOpen ? (
        <div className="branch-status-filter-menu" role="menu">
          {['All', 'Active', 'Inactive'].map((status) => (
            <button
              key={status}
              type="button"
              role="menuitem"
              className={`branch-status-filter-option ${
                statusFilter === status ? 'is-selected' : ''
              }`}
              onClick={() => {
                setStatusFilter(status)
                setCurrentPage(1)
                setIsStatusFilterOpen(false)
              }}
            >
              {status}
            </button>
          ))}
        </div>
      ) : null}
    </div>

  </div>
</div>

                <div className="branch-table-shell">
                  {isBranchesLoading ? <div className="branch-management-loading" role="status" aria-label="Loading branches"><span className="branch-management-spinner" aria-hidden="true" /> <span>Loading branches…</span></div> : null}
                  {!isBranchesLoading ? <>
                  <table className="branch-table">
                    <thead>
                      <tr>
                        <th className="branch-table-col-index">S.No</th>
                        <th className="branch-table-col-id">Branch ID</th>
                        <th className="branch-table-col-name">Branch Name</th>
                        <th className="branch-table-col-admin">Branch Admin Name</th>
                        <th style={{ textAlign: 'center' }}>Students</th>
                              <th className="branch-table-col-dashboard" style={{ textAlign: 'center' }}>View Branch</th>
                        <th className="branch-table-col-actions" style={{ textAlign: 'center' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedBranches.map((branch, index) => {
                        const isUpwardMenu = index >= paginatedBranches.length - 2
                        const resendMailStatus = getResendMailStatus(branch)
                        const isResendMailActiveBranch = resendMailStatus === 'Active'
                        const branchStatus = getNormalizedBranchStatus(branch)
                        const isBranchActive = branchStatus === 'Active'
                        const openBranchDetails = () => openViewBranch(branch)

                        return (
                          <tr
                            key={branch.id}
                            className={`branch-table-row ${actionMenuBranchId === branch.id ? 'is-actions-open' : ''}`.trim()}
                            role="button"
                            tabIndex={0}
                            aria-label={`View details for branch ${branch.branchName || branch.branchId || ''}`.trim()}
                            onClick={openBranchDetails}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault()
                                openBranchDetails()
                              }
                            }}
                          >
                            <td className="branch-table-col-index">{(safeCurrentPage - 1) * rowsPerPage + index + 1}</td>
                            <td className="branch-table-col-id">
                              <div className="branch-inline-view-cell">
                                <span
                                  className={`branch-status-badge ${isBranchActive ? 'is-active' : 'is-inactive'}`.trim()}
                                  aria-label={`Branch status ${branchStatus}`}
                                  role="img"
                                >
                                  <span className="branch-status-dot" aria-hidden="true" />
                                  <span
                                    className={`branch-status-tooltip ${isBranchActive ? 'is-active' : 'is-inactive'}`.trim()}
                                    aria-hidden="true"
                                  >
                                    {branchStatus}
                                  </span>
                                </span>
                                <strong>{branch.branchId}</strong>
                              </div>
                            </td>
                            <td className="branch-table-col-name">
                              <strong>{branch.branchName}</strong>
                            </td>
                            <td className="branch-table-col-admin">
                              <div className="branch-table-detail-cell">
                                <strong>{branch.branchAdminName || 'Branch admin not set'}</strong>
                              </div>
                            </td>
                            <td style={{ textAlign: 'center' }}>
                              <strong>{branch.studentCount ?? 0}</strong>
                            </td>
                            <td className="branch-table-col-dashboard" style={{ textAlign: 'center' }}>
                              <button 
                                type="button" 
                                className="sa-view-dashboard-btn"
                                onClick={(event) => {
                                  event.stopPropagation()
                                  openViewDashboardConfirm(branch)
                                }}
                              >
                                <LayoutDashboard size={14} strokeWidth={2.3} />
                                View
                              </button>
                            </td>
                            <td
                              className="branch-table-col-actions"
                              style={{ textAlign: 'center' }}
                              onClick={(event) => event.stopPropagation()}
                              onKeyDown={(event) => event.stopPropagation()}
                            >
                              <div
                                className={`branch-actions branch-actions-wrap ${isUpwardMenu ? 'is-upward' : ''} ${actionMenuBranchId === branch.id ? 'is-open' : ''}`.trim()}
                                onMouseEnter={(event) => openActionMenu(branch.id, event.currentTarget)}
                                onMouseLeave={() => {
                                  actionMenuCloseTimerRef.current = setTimeout(() => {
                                    setActionMenuBranchId(null)
                                    setActionMenuPosition(null)
                                  }, 350)
                                }}
                              >
                                <button
                                  type="button"
                                  className="branch-actions-trigger"
                                  aria-label={`Open actions for ${branch.branchName}`}
                                  aria-haspopup="menu"
                                  aria-expanded={actionMenuBranchId === branch.id}
                                  onMouseEnter={(event) => openActionMenu(branch.id, event.currentTarget)}
                                  onClick={(event) => openActionMenu(branch.id, event.currentTarget)}
                                >
                                  <MoreVertical size={18} strokeWidth={2.3} />
                                </button>

                                {actionMenuBranchId === branch.id && actionMenuPosition ? createPortal(<div
                                  className="branch-actions-menu is-floating"
                                  role="menu"
                                  aria-label={`${branch.branchName} actions`}
                                  onMouseEnter={() => {
                                    if (actionMenuCloseTimerRef.current) clearTimeout(actionMenuCloseTimerRef.current)
                                  }}
                                  onMouseDown={(event) => event.stopPropagation()}
                                  onMouseLeave={() => {
                                    actionMenuCloseTimerRef.current = setTimeout(() => {
                                      setActionMenuBranchId(null)
                                      setActionMenuPosition(null)
                                    }, 350)
                                  }}
                                  style={{
                                    position: 'fixed',
                                    top: `${actionMenuPosition.top}px`,
                                    left: `${actionMenuPosition.left}px`,
                                    right: 'auto',
                                    bottom: 'auto',
                                    zIndex: 1000,
                                  }}
                                >
                                  <button type="button" role="menuitem" onClick={() => openViewBranch(branch)}>
                                    View Details
                                  </button>
                                  {!isResendMailActiveBranch ? (
                                    <button type="button" role="menuitem" className="is-warning" onClick={() => openResendMail(branch)}>
                                      Resend Mail
                                    </button>
                                  ) : null}
                                </div>, document.body) : null}
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>

                  <div className="branch-card-list" aria-label="Branch cards">
                    {paginatedBranches.map((branch, index) => {
                      const isUpwardMenu = index >= paginatedBranches.length - 2

                      return (
                        <article className="branch-card" key={branch.id}>
                          <div className="branch-card-header">
                            <div className="branch-card-title">
                              <span className="branch-card-kicker">Branch {branch.branchId || '-'}</span>
                              <h3>{branch.branchName || 'Untitled branch'}</h3>
                            </div>

                            <div className="branch-card-header-actions">
                              <span className={`branch-status-pill ${String(branch.status || '').trim().toLowerCase() === 'active' ? 'is-active' : ''}`.trim()}>
                                {branch.status || 'Unknown'}
                              </span>

                              <div
                                className={`branch-actions branch-actions-wrap ${isUpwardMenu ? 'is-upward' : ''} ${actionMenuBranchId === branch.id ? 'is-open' : ''}`.trim()}
                                onMouseEnter={(event) => openActionMenu(branch.id, event.currentTarget)}
                                onMouseLeave={() => {
                                  actionMenuCloseTimerRef.current = setTimeout(() => {
                                    setActionMenuBranchId(null)
                                    setActionMenuPosition(null)
                                  }, 350)
                                }}
                              >
                                <button
                                  type="button"
                                  className="branch-actions-trigger"
                                  aria-label={`Open actions for ${branch.branchName}`}
                                  aria-haspopup="menu"
                                  aria-expanded={actionMenuBranchId === branch.id}
                                  onMouseEnter={(event) => openActionMenu(branch.id, event.currentTarget)}
                                  onClick={(event) => openActionMenu(branch.id, event.currentTarget)}
                                >
                                  <MoreVertical size={18} strokeWidth={2.3} />
                                </button>

                                {actionMenuBranchId === branch.id && actionMenuPosition ? createPortal(<div
                                  className="branch-actions-menu is-floating"
                                  role="menu"
                                  aria-label={`${branch.branchName} actions`}
                                  onMouseEnter={() => {
                                    if (actionMenuCloseTimerRef.current) clearTimeout(actionMenuCloseTimerRef.current)
                                  }}
                                  onMouseLeave={() => {
                                    actionMenuCloseTimerRef.current = setTimeout(() => {
                                      setActionMenuBranchId(null)
                                      setActionMenuPosition(null)
                                    }, 350)
                                  }}
                                  style={{
                                    position: 'fixed',
                                    top: `${actionMenuPosition.top}px`,
                                    left: `${actionMenuPosition.left}px`,
                                    right: 'auto',
                                    bottom: 'auto',
                                    zIndex: 1000,
                                  }}
                                >
                                  <button type="button" role="menuitem" onClick={() => openViewBranch(branch)}>
                                    View
                                  </button>
                                </div>, document.body) : null}
                              </div>
                            </div>
                          </div>

                          <dl className="branch-card-details">
                            <div>
                              <dt>Admin</dt>
                              <dd>{branch.branchAdminName || 'Branch admin not set'}</dd>
                            </div>
                            <div>
                              <dt>Location</dt>
                              <dd>{branch.branchAddress || '-'}</dd>
                            </div>
                            <div>
                              <dt>Contact</dt>
                              <dd>
                                <span>{branch.branchEmail || '-'}</span>
                                <span>{branch.branchPhone || '-'}</span>
                              </dd>
                            </div>
                            <div>
                              <dt>Dashboard</dt>
                              <dd>
                                {getNormalizedBranchStatus(branch) === 'Active' ? (
                                  <button 
                                    type="button" 
                                    className="sa-view-dashboard-btn"
                                    onClick={(event) => {
                                      event.stopPropagation()
                                      openViewDashboardConfirm(branch)
                                    }}
                                  >
                                    <LayoutDashboard size={14} strokeWidth={2.3} />
                                    View
                                  </button>
                                ) : (
                                  <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Inactive</span>
                                )}
                              </dd>
                            </div>
                          </dl>

                          <div className="branch-card-actions">
                            <button
                              type="button"
                              className="branch-inline-view-arrow"
                              onClick={() => openViewBranch(branch)}
                              aria-label={`View details for branch ID ${branch.branchId || ''}`.trim()}
                              title="View details"
                            >
                              <ChevronRight size={16} strokeWidth={2.4} />
                            </button>
                            <div className="branch-resend-inline-cell">
                              {isResendMailActive(branch) ? (
                                <span className="branch-mail-status-pill is-active">Active</span>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    className="branch-resend-inline-button"
                                    onClick={() => openResendMail(branch)}
                                  >
                                    Resend Mail
                                  </button>
                                  <span className="branch-mail-status-pill">Inactive</span>
                                </>
                              )}
                            </div>
                          </div>
                        </article>
                      )
                    })}
                  </div>

                  <div className="branch-table-footer">
                    <span className="branch-table-footer-summary">
                      Showing {filteredBranches.length === 0 ? 0 : (safeCurrentPage - 1) * rowsPerPage + 1}
                      {' '}to{' '}
                      {Math.min(safeCurrentPage * rowsPerPage, filteredBranches.length)}
                      {' '}of {filteredBranches.length} branches
                    </span>

                    <PaginationBar
                      className="super-admin-pagination"
                      currentPage={safeCurrentPage}
                      totalPages={totalPages}
                      onPageChange={setCurrentPage}
                      label="Branch pagination"
                      previousLabel="Prev"
                      nextLabel="Next"
                      showSummary={false}
                    />
                  </div>
                  </> : null}
                </div>
              </section>
            ) : activeSection === 'user-role' ? (
              <UserRoleManagementPage pageType="branch" onViewDashboard={openViewDashboardConfirm} />
            ) : activeSection === 'payments' ? (
              <SuperAdminPaymentsPage students={allBranchStudents} studentsLoading={isGlobalStudentsLoading || isBranchesLoading} branches={globalBranchFilterOptions} />
            ) : activeSection === 'completed-students' ? (
              <CompletedStudentsPage allBranches branches={globalBranchFilterOptions} completedStudents={[]} completedStudentsLoading={false} />
            ) : activeSection === 'exams-results' ? (
              <SuperAdminAcademicTestReportPage />
            ) : activeSection === 'course-management' ? (
              <SuperAdminCoursesPage branches={globalBranchFilterOptions} onManageBranch={(branch) => { setEmbeddedBranch(branch); setImpersonateBranchId(branch.id || branch.branchId || null) }} />
            ) : activeSection === 'sales-admin' && ['leads', 'admissions'].includes(new URLSearchParams(location.search).get('view')) ? (
              <SuperAdminSalesCrmPanel view={new URLSearchParams(location.search).get('view')} students={allBranchStudents} studentsLoading={isGlobalStudentsLoading} branches={globalBranchFilterOptions} currentUser={user} />
            ) : activeSection === 'sales-admin' ? (
              <UserRoleManagementPage pageType="sales" onViewSalesDashboard={openViewDashboardConfirm} />
            ) : activeSection === 'branch-admin' ? (
              <UserRoleManagementPage pageType="branch" onViewDashboard={openViewDashboardConfirm} />
            ) : activeSection === 'faculty' ? (
              <section className="super-admin-global-panel super-admin-faculty-management-panel">
                <div className="super-admin-global-header">
                  <div><p className="branch-management-kicker">Academic Operations</p><h1>Faculty Management</h1><p>All faculty members across every active branch.</p></div>
                  <div className="super-admin-global-header-actions"><label className="super-admin-student-search"><input type="search" value={globalFacultySearch} onChange={(event) => setGlobalFacultySearch(event.target.value)} placeholder="Search faculty or ID" aria-label="Search faculty" /></label><SuperAdminOptionSelect value={globalFacultySort} onChange={setGlobalFacultySort} ariaLabel="Sort faculty" options={[{ value: 'createdAt', label: 'Newest' }, { value: 'name', label: 'Name' }, { value: 'branch', label: 'Branch' }, { value: 'status', label: 'Status' }]} width={116} /><SuperAdminOptionSelect value={globalFacultyStatusFilter} onChange={setGlobalFacultyStatusFilter} ariaLabel="Filter faculty by status" options={[{ value: 'all', label: 'All status' }, { value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} width={120} /><div className="super-admin-global-filter-field"><BranchFilterSelect value={globalFacultyBranchFilter} branches={globalBranchFilterOptions} onChange={(nextValue) => setGlobalFacultyBranchFilter(nextValue)} ariaLabel="Filter faculty by branch" /></div><span className="super-admin-global-count">{filteredGlobalFaculty.length} faculty</span></div>
                </div>
                 {isGlobalManagementLoading ? <SuperAdminTableSkeleton columns={8} label="Loading faculty records" /> : globalManagementError ? <div className="super-admin-global-state is-error">{globalManagementError}</div> : (
                  <><div className="super-admin-global-table-wrap"><table className="super-admin-global-table"><thead><tr><th>S.No</th><th>Faculty</th><th>Faculty ID</th><th>Branch</th><th>Branch Admin</th><th>Courses</th><th>Status</th><th>Actions</th></tr></thead><tbody>
                    {paginatedGlobalFaculty.map((faculty, index) => <tr key={faculty.id || `${faculty.branchId}-${faculty.facultyId}`} className="super-admin-global-table-row-action" role="button" tabIndex={0} onClick={() => setViewTargetFaculty(faculty)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setViewTargetFaculty(faculty) } }}><td>{(safeGlobalFacultyPage - 1) * globalFacultyRowsPerPage + index + 1}</td><td><strong>{faculty.name || '-'}</strong><small>{faculty.email || '-'}</small></td><td>{faculty.facultyId || '-'}</td><td><strong>{faculty.branch?.branchName || faculty.branchName || faculty.branchRecord?.branchName || '-'}</strong><small>{faculty.branch?.branchId || faculty.branchRecord?.branchId || '-'}</small></td><td>{faculty.branch?.branchAdminName || faculty.branchAdminName || faculty.branchRecord?.branchAdminName || '-'}</td><td>{(faculty.courses || []).map((course) => course.name).filter(Boolean).join(', ') || faculty.course?.name || '-'}</td><td><span className={`super-admin-global-status ${String(faculty.status || '').toLowerCase() === 'active' ? 'is-active' : 'is-inactive'}`}>{faculty.status || '-'}</span></td><td><button type="button" className="super-admin-faculty-view-button" onClick={(event) => { event.stopPropagation(); setViewTargetFaculty(faculty) }}>View</button></td></tr>)}
                    {!filteredGlobalFaculty.length ? <tr><td colSpan="8" className="super-admin-global-empty">No faculty records found for this branch.</td></tr> : null}
                  </tbody></table></div>
                  {filteredGlobalFaculty.length > globalFacultyRowsPerPage ? <PaginationBar className="super-admin-pagination" currentPage={safeGlobalFacultyPage} totalPages={globalFacultyTotalPages} onPageChange={setGlobalFacultyPage} label="Faculty pagination" previousLabel="Prev" nextLabel="Next" visiblePageCount={3} /> : null}</>
                )}
              </section>
            ) : activeSection === 'reports' ? (
              new URLSearchParams(location.search).get('view') === 'lead-monthly' ? <SalesCrmReportPage hideSendReport /> : <BranchReportsAnalyticsPage
                students={allBranchStudents}
                batchGroups={[{ batches: allBranchBatches }]}
                branchId=""
              />
            ) : activeSection === 'helpdesk' ? (
              <HelpdeskSupportPanel
                roleLabel="your Super Admin workspace"
                activeView={new URLSearchParams(location.search).get('view') || 'helpdesk'}
              />
            ) : activeSection === 'settings' ? (
              <AccountSettingsPanel
                displayName="Super Admin"
                email={profileEmail}
                roleLabel="Super Admin"
                onForgotPassword={openSuperAdminForgotPassword}
              />
            ) : activeSection === 'profile' ? (
              <SuperAdminProfilePanel
                displayName="Super Admin"
                email={profileEmail}
                roleLabel="Super Admin"
                onForgotPassword={openSuperAdminForgotPassword}
              />
             ) : activeSection === 'students' ? (
               <section className="super-admin-global-panel super-admin-student-management-panel">
                 <div className="super-admin-global-header"><div><p className="branch-management-kicker">Academic Operations</p><h1>Student Management</h1><p>All students registered across every active branch.</p></div><div className="super-admin-global-header-actions"><label className="super-admin-student-search"><input type="search" value={globalStudentSearch} onChange={(event) => { setGlobalStudentSearch(event.target.value); setGlobalStudentPage(1) }} placeholder="Search student or ID" aria-label="Search students" /></label><SuperAdminOptionSelect value={globalStudentSort} onChange={setGlobalStudentSort} ariaLabel="Sort students" options={[{ value: 'createdAt', label: 'Newest' }, { value: 'name', label: 'Name' }, { value: 'branch', label: 'Branch' }]} width={116} /><div className="super-admin-global-filter-field"><BranchFilterSelect value={globalStudentBranchFilter} branches={globalBranchFilterOptions} onChange={(nextValue) => setGlobalStudentBranchFilter(nextValue)} ariaLabel="Filter students by branch" /></div><span className="super-admin-global-count">{filteredGlobalStudents.length} students</span></div></div>
                 {isGlobalStudentsLoading ? <SuperAdminStudentTableSkeleton /> : <><div className="super-admin-global-table-wrap"><table className="super-admin-global-table"><thead><tr><th>S.No</th><th>Student</th><th>Branch</th><th>Course</th><th>Batch</th><th>Course Completion</th><th>Student Status</th></tr></thead><tbody>
                   {paginatedGlobalStudents.map((student, index) => { const courseRows = getGlobalStudentCourseRows(student); return <tr key={student.id || `${student.branchId}-${student.studentId}`} role="button" tabIndex={0} className="super-admin-global-table-row-action" aria-label={`View ${student.studentName || student.name || student.studentId || 'student'} 360 degree profile`} onClick={() => openSuperAdminStudent360({ student, branch: student.branchRecord })} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openSuperAdminStudent360({ student, branch: student.branchRecord }) } }}><td>{(safeGlobalStudentPage - 1) * globalStudentRowsPerPage + index + 1}</td><td><strong>{student.studentName || student.name || '-'}</strong><small>{student.studentId || student.studentCode || '-'}</small></td><td className="super-admin-student-branch-cell"><strong>{student.branchRecord?.branchName || student.branchName || '-'}</strong><small>{student.branchRecord?.branchId || student.branchId || '-'}</small></td><td><div className="super-admin-student-course-list">{courseRows.map((course, courseIndex) => <span key={`${course.courseId || course.courseName || 'course'}-${courseIndex}`}><strong>{course.courseName || course.course?.name || course.courseInterested || '-'}</strong></span>)}</div></td><td><div className="super-admin-student-course-list">{courseRows.map((course, courseIndex) => <span key={`${course.batchId || course.batchName || 'batch'}-${courseIndex}`}><strong>{course.batchName || course.batchId || '-'}</strong></span>)}</div></td><td><div className="super-admin-student-course-list super-admin-student-course-status-list">{courseRows.map((course, courseIndex) => { const label = getGlobalCourseCompletionLabel(course, student); const statusClass = label === 'Course Completed' ? 'is-completed' : label === 'Discontinued' ? 'is-inactive' : 'is-active'; return <span key={`${course.courseId || course.courseName || 'status'}-${courseIndex}`}><span className={`super-admin-global-status ${statusClass}`}>{label}</span></span> })}</div></td><td><span className={`super-admin-global-status ${String(student.recordStatus || student.currentStatus || '').toLowerCase() === 'active' ? 'is-active' : 'is-inactive'}`}>{student.recordStatus || student.currentStatus || '-'}</span></td></tr> })}
                   {!filteredGlobalStudents.length ? <tr><td colSpan="7" className="super-admin-global-empty">No student records found for this branch.</td></tr> : null}
                 </tbody></table></div>
                 {filteredGlobalStudents.length > globalStudentRowsPerPage ? <PaginationBar className="super-admin-pagination" currentPage={safeGlobalStudentPage} totalPages={globalStudentTotalPages} onPageChange={setGlobalStudentPage} label="Student pagination" previousLabel="Prev" nextLabel="Next" visiblePageCount={3} /> : null}</>}
               </section>
            ) : activeSection === 'discontinuations' ? (
              <SuperAdminDiscontinuationPage />
            ) : activeSection === 'leave-management' && new URLSearchParams(location.search).get('view') === 'institute' ? (
              <SuperAdminInstituteLeavePanel leaves={allInstituteLeaves} branches={globalBranchFilterOptions} loading={isGlobalManagementLoading} />
            ) : activeSection === 'sales-admin-leave' ? (
              <SuperAdminSalesAdminLeavePage />
            ) : ['leave-management', 'faculty-leave'].includes(activeSection) ? (
              <section className="super-admin-global-panel">
                <div className="super-admin-global-header"><div><p className="branch-management-kicker">Academic Operations</p><h1>Faculty Leave Management</h1><p>Faculty leave requests across every active branch.</p></div><div className="super-admin-global-header-actions"><label className="super-admin-student-search"><input type="search" value={globalLeaveSearch} onChange={(event) => setGlobalLeaveSearch(event.target.value)} placeholder="Search faculty, reason or branch" aria-label="Search faculty leave requests" /></label><SuperAdminOptionSelect value={globalLeaveSort} onChange={setGlobalLeaveSort} ariaLabel="Sort faculty leave requests" options={[{ value: 'createdAt', label: 'Newest' }, { value: 'oldest', label: 'Oldest' }, { value: 'person', label: 'Faculty' }, { value: 'status', label: 'Status' }]} width={116} /><SuperAdminOptionSelect value={globalLeaveStatusFilter} onChange={setGlobalLeaveStatusFilter} ariaLabel="Filter faculty leave request status" options={[{ value: 'all', label: 'All status' }, { value: 'pending', label: 'Pending' }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }]} width={128} /><span className="super-admin-global-count">{filteredGlobalLeaves.length} requests</span></div></div>
                 {isGlobalManagementLoading ? <SuperAdminTableSkeleton columns={6} label="Loading faculty leave records" /> : globalManagementError ? <div className="super-admin-global-state is-error">{globalManagementError}</div> : <><div className="super-admin-global-table-wrap"><table className="super-admin-global-table"><thead><tr><th>S.No</th><th>Type</th><th>Person / Reason</th><th>Branch</th><th>Date</th><th>Status</th></tr></thead><tbody>
                   {paginatedGlobalLeaves.map((item, index) => <tr key={item.id || `${item.leaveCategory}-${index}`}><td>{(safeGlobalLeavePage - 1) * globalRowsPerPage + index + 1}</td><td><strong>{item.leaveCategory}</strong></td><td><strong>{item.facultyName || item.reason || 'Leave'}</strong><small>{item.facultyId || item.leaveDate || item.fromDate || '-'}</small></td><td><strong>{item.branchRecord?.branchName || '-'}</strong><small>{item.branchRecord?.branchId || '-'}</small></td><td>{item.leaveDate || item.fromDate || '-'}{item.toDate && item.toDate !== item.fromDate ? ` to ${item.toDate}` : ''}</td><td><span className={`super-admin-global-status ${String(item.status || '').toLowerCase()}`}>{item.status || '-'}</span></td></tr>)}
                   {!filteredGlobalLeaves.length ? <tr><td colSpan="6" className="super-admin-global-empty">{globalLeaveSearch || globalLeaveStatusFilter !== 'all' ? 'No matching leave records found.' : 'No leave records found.'}</td></tr> : null}
                 </tbody></table></div>
                 {filteredGlobalLeaves.length > globalRowsPerPage ? <PaginationBar className="super-admin-pagination" currentPage={safeGlobalLeavePage} totalPages={globalLeaveTotalPages} onPageChange={setGlobalLeavePage} label="Faculty leave pagination" previousLabel="Prev" nextLabel="Next" visiblePageCount={3} /> : null}</>}
              </section>
            ) : (
              <>
              <SuperAdminOverallDashboard branches={branches} userKey={user?.id || user?.email || 'super-admin'} onOpenStudent360={openSuperAdminStudent360} />
              {/* Legacy branch summary intentionally replaced by the consolidated overview. */}
              {branches.length < 0 && <div className="super-admin-dashboard-overview">
                <div className="super-admin-dashboard-intro">
                  <h1>Dashboard</h1>
                  <p>Welcome back! Here’s an overview of your operations and today’s activities.</p>
                </div>

                <div className="super-admin-stats-grid" aria-label="Dashboard branch summary">
                  <article
                    className="super-admin-stat-card"
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setActiveSection('branches')
                      setStatusFilter('All')
                      setCurrentPage(1)
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        setActiveSection('branches')
                        setStatusFilter('All')
                        setCurrentPage(1)
                      }
                    }}
                    aria-label="View all branches"
                  >
                    <span className="super-admin-stat-icon" aria-hidden="true">
                      <Building2 size={20} strokeWidth={2.1} />
                    </span>
                    <div className="super-admin-stat-copy">
                      <span className="super-admin-stat-label">Total branches</span>
                      <strong className="super-admin-stat-value">{totalBranches}</strong>
                      <span className="super-admin-stat-note">All branches</span>
                    </div>
                  </article>

                  <article
                    className="super-admin-stat-card"
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setActiveSection('branches')
                      setStatusFilter('Active')
                      setCurrentPage(1)
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        setActiveSection('branches')
                        setStatusFilter('Active')
                        setCurrentPage(1)
                      }
                    }}
                    aria-label="View active branches"
                  >
                    <span className="super-admin-stat-icon is-success" aria-hidden="true">
                      <CheckCircle2 size={20} strokeWidth={2.1} />
                    </span>
                    <div className="super-admin-stat-copy">
                      <span className="super-admin-stat-label">Active branches</span>
                      <strong className="super-admin-stat-value">{activeBranches}</strong>
                      <span className="super-admin-stat-note">Currently active</span>
                    </div>
                  </article>
                </div>
              </div>}
              </>
            )}
          </main>
        </div>
      </div>

      {viewTargetFaculty ? (
        <SuperAdminFacultyDetailsDrawer
          faculty={viewTargetFaculty}
          batchGroups={allBranchBatches.filter((batch) => {
            const facultyBranch = viewTargetFaculty.branchRecord || viewTargetFaculty.branch
            const batchBranch = batch.branchRecord || batch.branch
            const facultyBranchKeys = [facultyBranch?.id, facultyBranch?.branchId, facultyBranch?.branchCode, viewTargetFaculty.branchId, viewTargetFaculty.branchCode].map((value) => String(value || '').trim().toLowerCase()).filter(Boolean)
            const batchBranchKeys = [batchBranch?.id, batchBranch?.branchId, batchBranch?.branchCode, batch.branchId].map((value) => String(value || '').trim().toLowerCase()).filter(Boolean)
            return facultyBranchKeys.some((key) => batchBranchKeys.includes(key))
          })}
          onClose={() => setViewTargetFaculty(null)}
        />
      ) : null}

      {selectedBranch ? (
        <div className="branch-view-drawer-backdrop" role="presentation">
          <aside
            className="branch-view-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="branch-view-title"
            aria-describedby="branch-view-description"
          >
            <div className="branch-view-drawer-header">
              <div className="branch-view-drawer-title-block">
                <h2 id="branch-view-title">BRANCH DETAILS</h2>
                <p id="branch-view-description">Complete information about this branch</p>
              </div>

              <div className="branch-view-drawer-header-actions">
                <button
                  type="button"
                  className={`branch-view-status-chip branch-view-status-action ${String(selectedBranch.status || '').trim().toLowerCase() === 'active' ? 'is-active' : 'is-inactive'}`.trim()}
                  onClick={() => openStatusChangeConfirm(selectedBranch)}
                >
                  <span>{selectedBranch.status || 'Unknown'}</span>
                  <span className="branch-status-switch-track" aria-hidden="true">
                    <span className="branch-status-switch-thumb" />
                  </span>
                </button>
                <button
  type="button"
  className="branch-view-close"
  onClick={closeViewBranch}
  aria-label="Close branch details"
>
  <X size={22} strokeWidth={2.5} aria-hidden="true" />
</button>
              </div>
            </div>

            <div className="branch-view-drawer-body">
              <section className="branch-view-work-log-card" aria-labelledby="branch-view-work-log-title">
                <div className="branch-view-work-log-heading">
                  <div className="branch-view-work-log-title-wrap">
                    <span className="branch-view-work-log-icon" aria-hidden="true">
                      <BriefcaseBusiness size={18} strokeWidth={2.2} />
                    </span>
                    <h3 id="branch-view-work-log-title">Today's Work Log</h3>
                  </div>
                  {!branchAttendanceLoading ? (() => {
                    const status = String(branchAttendanceStatus?.status || 'NOT_LOGGED_IN').trim().toLowerCase().replaceAll('_', '-')
                    return <strong className={`branch-view-work-log-status is-${status}`}>{branchWorkLogStatusLabel(branchAttendanceStatus?.status)}</strong>
                  })() : null}
                </div>
                {branchAttendanceLoading ? (
                  <p className="branch-view-work-log-state">Loading attendance status...</p>
                ) : (
                  <div className="branch-view-work-log-grid">
                    <div><span>Login Time</span><strong>{formatBranchWorkLogTime(branchAttendanceStatus?.firstLoginAt)}</strong></div>
                    <div><span>Logout Time</span><strong>{formatBranchWorkLogTime(branchAttendanceStatus?.finalLogoutAt)}</strong></div>
                    <div><span>Working Time</span><strong>{formatBranchWorkLogDuration(branchAttendanceStatus?.workingSeconds)}</strong></div>
                  </div>
                )}
              </section>

              <section className="branch-view-info-card">
                <div className="branch-view-info-card-header">
                  <span className="branch-view-info-icon" aria-hidden="true">
                    <Building2 size={18} strokeWidth={2.2} />
                  </span>
                  <h3>Branch Information</h3>
                </div>

                <div className="branch-view-info-rows">
                  {[
                    { label: 'Branch ID', icon: <BadgeCheck size={18} strokeWidth={2.1} />, value: selectedBranch.branchId || '-' },
                    { label: 'Branch Name', icon: <Building2 size={18} strokeWidth={2.1} />, value: selectedBranch.branchName || '-' },
                    { label: 'Branch Admin', icon: <CircleUserRound size={18} strokeWidth={2.1} />, value: selectedBranch.branchAdminName || '-' },
                    { label: 'Email', icon: <Mail size={18} strokeWidth={2.1} />, value: selectedBranch.branchEmail || '-' },
                    { label: 'Phone', icon: <Phone size={18} strokeWidth={2.1} />, value: selectedBranch.branchPhone || '-' },
                    { label: 'Address', icon: <MapPin size={18} strokeWidth={2.1} />, value: selectedBranch.branchAddress || '-' },
                    {
                      label: 'City',
                      icon: <MapPin size={18} strokeWidth={2.1} />,
                      value:
                        pickFirstNonEmpty(
                          selectedBranch.branchDistrict,
                          selectedBranch.branchCity,
                          selectedBranch.district,
                          selectedBranch.city,
                        ) || '-',
                    },
                    {
                      label: 'State',
                      icon: <MapPin size={18} strokeWidth={2.1} />,
                      value: pickFirstNonEmpty(selectedBranch.branchState, selectedBranch.state) || '-',
                    },
                    {
                      label: 'Country',
                      icon: <MapPin size={18} strokeWidth={2.1} />,
                      value: pickFirstNonEmpty(selectedBranch.branchCountry, selectedBranch.country) || '-',
                    },
                    { label: 'Created Date', icon: <CalendarDays size={18} strokeWidth={2.1} />, value: formatDisplayDate(selectedBranch.createdAt) },
                  ].map((item) => (
                    <div className="branch-view-info-row" key={item.label}>
                      <div className="branch-view-info-label">
                        {item.icon ? <span className="branch-view-row-icon" aria-hidden="true">{item.icon}</span> : <span className="branch-view-row-icon is-placeholder" aria-hidden="true" />}
                        <span>{item.label}</span>
                      </div>
                      <div className="branch-view-info-separator">:</div>
                      <div className="branch-view-info-value">
                        {item.label === 'Status' ? (
                          <span className={`branch-view-status-chip ${String(item.value || '').trim().toLowerCase() === 'active' ? 'is-active' : 'is-inactive'}`.trim()}>
                            {item.value}
                          </span>
                        ) : (
                          item.value
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </aside>
        </div>
      ) : null}

      {isAddBranchOpen ? (
        <div className="branch-modal-backdrop" role="presentation">
          <form className="branch-modal" role="dialog" aria-modal="true" noValidate onClick={(event) => event.stopPropagation()} onSubmit={handleAddBranch}>
           <button
  type="button"
  className="branch-modal-close"
  aria-label="Close add branch form"
  onClick={closeBranchModal}
>
  <X size={22} strokeWidth={2.5} aria-hidden="true" />
</button>

            <h2>{editingBranchId !== null ? 'Edit branch information' : 'Create Branch'}</h2>

            {actionError ? <p className="branch-field-error">{actionError}</p> : null}

            <div className="branch-form-grid">
              <label className="branch-field">
                <span>Branch ID</span>
                <input
                  type="text"
                  value={form.branchId}
                  onChange={(event) => setForm((current) => ({ ...current, branchId: event.target.value.toUpperCase() }))}
                  placeholder="SAI001"
                  maxLength={16}
                />
                {branchErrors.branchId ? <small className="branch-field-error">{branchErrors.branchId}</small> : null}
              </label>

              <label className="branch-field">
                <span>Branch Name</span>
                <input
                  type="text"
                  value={form.branchName}
                  onChange={(event) => updateBranchName(event.target.value)}
                  placeholder="Enter branch name"
                  inputMode="text"
                  maxLength={50}
                />
                {branchErrors.branchName ? <small className="branch-field-error">{branchErrors.branchName}</small> : null}
              </label>

              <label className="branch-field">
                <span>Status</span>
                <select
                  value={form.status}
                  onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}
                  className="branch-location-select"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </label>

              <label className="branch-field">
                <span>Branch Admin Name</span>
                <input
                  type="text"
                  value={form.branchAdminName}
                  onChange={(event) => updateBranchAdminName(event.target.value)}
                  placeholder="Enter branch admin name"
                  inputMode="text"
                  maxLength={50}
                />
                {branchErrors.branchAdminName ? <small className="branch-field-error">{branchErrors.branchAdminName}</small> : null}
              </label>

              <label className="branch-field">
                <span>Email</span>
                <input
                  type="email"
                  value={form.branchEmail}
                  onChange={(event) => updateBranchEmail(event.target.value)}
                  placeholder="Enter email"
                  className="branch-email-input"
                />
                {branchErrors.branchEmail ? <small className="branch-field-error">{branchErrors.branchEmail}</small> : null}
              </label>

              <label className="branch-field">
                <span>Phone Number</span>
                <input
                  type="tel"
                  value={form.branchPhone}
                  onChange={(event) => updateBranchPhone(event.target.value)}
                  placeholder="Enter phone number"
                  inputMode="numeric"
                  maxLength={10}
                />
                {branchErrors.branchPhone ? <small className="branch-field-error">{branchErrors.branchPhone}</small> : null}
              </label>

              <label className="branch-field">
                <span>Role Access</span>
                <select
                  value={form.roleAccess || 'BRANCH_ADMIN_ONLY'}
                  onChange={(event) => setForm((current) => ({ ...current, roleAccess: event.target.value }))}
                  className="branch-location-select"
                >
                  <option value="BRANCH_ADMIN_ONLY">Branch Admin Only</option>
                  <option value="BRANCH_ADMIN_SALES_ADMIN">Branch Admin + Sales Admin</option>
                </select>
              </label>

              <label className="branch-field">
                <span>Country</span>
                <select
                  value={form.branchCountryCode}
                  onChange={(event) => updateBranchCountry(event.target.value)}
                  className="branch-location-select"
                >
                  <option value="">Select Country</option>
                  {countryOptions.map((country) => (
                    <option key={country.iso2} value={country.iso2}>
                      {country.name}
                    </option>
                  ))}
                </select>
                {branchErrors.branchCountry ? <small className="branch-field-error">{branchErrors.branchCountry}</small> : null}
              </label>

              <label className="branch-field">
                <span>State</span>
                <select
                  value={form.branchStateCode}
                  onChange={(event) => updateBranchState(event.target.value)}
                  className="branch-location-select"
                  disabled={!form.branchCountryCode}
                >
                  <option value="">
                    {form.branchCountryCode ? 'Select State' : 'Select Country first'}
                  </option>
                  {stateOptions.map((state) => (
                    <option key={state.iso2} value={state.iso2}>
                      {state.name}
                    </option>
                  ))}
                  {form.branchCountryCode && stateOptions.length === 0 ? (
                    <option value="" disabled>
                      No states available
                    </option>
                  ) : null}
                </select>
                {branchErrors.branchState ? <small className="branch-field-error">{branchErrors.branchState}</small> : null}
              </label>

              <label className="branch-field">
                <span>City</span>
                <select
                  value={form.branchDistrict}
                  onChange={(event) => updateBranchDistrict(event.target.value)}
                  className="branch-location-select"
                  disabled={!form.branchStateCode}
                >
                  <option value="">
                    {form.branchStateCode ? 'Select City' : 'Select State first'}
                  </option>
                  {cityOptions.map((city) => (
                    <option key={String(city.id || city.name)} value={city.name}>
                      {city.name}
                    </option>
                  ))}
                  {form.branchStateCode && cityOptions.length === 0 ? (
                    <option value="" disabled>
                      No cities available
                    </option>
                  ) : null}
                </select>
                {branchErrors.branchDistrict ? <small className="branch-field-error">{branchErrors.branchDistrict}</small> : null}
              </label>

              <label className="branch-field">
                <span>Address</span>
                <input
                  type="text"
                  value={form.branchAddress}
                  onChange={(event) => updateField('branchAddress', event.target.value)}
                  placeholder="Enter address"
                  maxLength={160}
                />
                {branchErrors.branchAddress ? <small className="branch-field-error">{branchErrors.branchAddress}</small> : null}
              </label>
            </div>

            <div className="branch-modal-actions">
              <button type="button" className="branch-modal-cancel" onClick={closeBranchModal}>
                Cancel
              </button>
              <button type="submit" className="branch-modal-submit">
               {isSubmitting ? 'Submitting...' : editingBranchId !== null ? 'Save changes' : 'Submit'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {isSuccessOpen ? (
        <div className="branch-modal-backdrop" role="presentation" onClick={(event) => event.stopPropagation()}>
          <div className="branch-success-modal" role="dialog" aria-modal="true" aria-labelledby="branch-success-title">
           <button
  type="button"
  className="branch-success-close"
  onClick={() => setIsSuccessOpen(false)}
  aria-label="Close"
>
  <X size={22} strokeWidth={2.5} />
</button>

            <div className="branch-success-hero" aria-hidden="true">
              <span className="branch-success-hero-icon">{String.fromCharCode(10003)}</span>
              <span className="branch-success-hero-ring" />
            </div>

            <div className="branch-success-copy">
              <h2 id="branch-success-title">{successTitle}</h2>
              <p>{successMessage}</p>
            </div>

            <div className="branch-success-actions">
              <button type="button" className="branch-success-secondary" onClick={() => setIsSuccessOpen(false)}>
                Close
              </button>
              <button type="button" className="branch-success-primary" onClick={() => setIsSuccessOpen(false)}>
                OK
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {isResendConfirmOpen ? (
        <div className="branch-modal-backdrop" role="presentation" onClick={closeResendConfirm}>
          <div className="branch-delete-modal branch-resend-modal" role="dialog" aria-modal="true" aria-labelledby="resend-mail-title">
            <button
              type="button"
              className="branch-modal-close"
              aria-label="Close resend confirmation"
              onClick={closeResendConfirm}
            >
              X
            </button>

            <div className="branch-delete-icon branch-resend-icon" aria-hidden="true">
              !
            </div>

            <h2 id="resend-mail-title">Resend invitation mail?</h2>
            <p>
              {resendTargetBranch
                ? `Resend invitation mail to ${resendTargetBranch.branchEmail}?`
                : 'Resend invitation mail to this branch?'}
            </p>

            <div className="branch-delete-actions">
              <button type="button" className="branch-delete-cancel" onClick={closeResendConfirm}>
                Cancel
              </button>
              <button type="button" className="branch-delete-danger" onClick={handleSendMail}>
                Send Mail
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {isDeleteConfirmOpen ? (
        <div className="branch-modal-backdrop" role="presentation">
          <div className="branch-delete-modal" role="dialog" aria-modal="true" aria-labelledby="branch-delete-title">
          <button
  type="button"
  className="branch-modal-close"
  aria-label="Close delete confirmation"
  onClick={closeDeleteConfirm}
>
  <X size={22} strokeWidth={2.5} aria-hidden="true" />
</button>

            <div className="branch-delete-icon" aria-hidden="true">
              !
            </div>

            <h2 id="branch-delete-title">Confirm delete</h2>
            <p>
              {deleteTargetBranch
                ? `Are you sure you want to delete ${deleteTargetBranch.branchName}?`
                : 'Are you sure you want to delete this branch?'}
            </p>

            <div className="branch-delete-actions">
              <button type="button" className="branch-delete-cancel branch-account-delete-cancel" style={{ width: '120px', minWidth: '120px', maxWidth: '120px', height: '38px', minHeight: '38px', maxHeight: '38px', boxSizing: 'border-box' }} onClick={closeDeleteConfirm}>
                Cancel
              </button>
              <button type="button" className="branch-delete-danger branch-account-delete-button" style={{ width: '120px', minWidth: '120px', maxWidth: '120px', height: '38px', minHeight: '38px', maxHeight: '38px', boxSizing: 'border-box' }} onClick={handleDeleteBranch} disabled={isDeleting}>
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {statusChangeTarget ? (
        <div className="branch-modal-backdrop" role="presentation" onClick={closeStatusChangeConfirm}>
          <div
            className="branch-delete-modal branch-status-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="branch-status-confirm-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="branch-modal-close"
              aria-label="Close status confirmation"
              onClick={closeStatusChangeConfirm}
              disabled={isStatusChanging}
            >
              <X size={22} strokeWidth={2.5} aria-hidden="true" />
            </button>
            <div className="branch-status-confirm-icon" aria-hidden="true">
              <ShieldCheck size={24} strokeWidth={2.1} />
            </div>
            <h2 id="branch-status-confirm-title">
              {getNormalizedBranchStatus(statusChangeTarget) === 'Active' ? 'Make branch inactive?' : 'Activate branch?'}
            </h2>
            <p>
              {getNormalizedBranchStatus(statusChangeTarget) === 'Active'
                ? `${statusChangeTarget.branchName} will become view-only. Branch admin cannot create, edit, or delete data.`
                : `${statusChangeTarget.branchName} will be allowed to create, edit, and delete data again.`}
            </p>
            <div className="branch-delete-actions">
              <button type="button" className="branch-delete-cancel" onClick={closeStatusChangeConfirm} disabled={isStatusChanging}>
                Cancel
              </button>
              <button type="button" className="branch-status-confirm-button" onClick={handleStatusChangeConfirm} disabled={isStatusChanging}>
                {isStatusChanging ? 'Updating...' : getNormalizedBranchStatus(statusChangeTarget) === 'Active' ? 'Make Inactive' : 'Activate'}


              </button>
            </div>
          </div>
        </div>
      ) : null}

      {isLogoutConfirmOpen ? (
        <div className="branch-modal-backdrop" role="presentation">
          <div
            className="super-admin-logout-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="super-admin-logout-title"
            aria-describedby="super-admin-logout-description"
            onClick={(event) => event.stopPropagation()}
          >
           <button
  type="button"
  className="super-admin-logout-close"
  aria-label="Close logout confirmation"
  onClick={closeLogoutConfirm}
>
  <X size={22} strokeWidth={2.5} aria-hidden="true" />
</button>

            <h2 id="super-admin-logout-title">Are you sure you want to logout?</h2>

            <div className="super-admin-logout-actions">
              <button type="button" className="super-admin-logout-cancel" onClick={closeLogoutConfirm}>
                Cancel
              </button>
              <button type="button" className="super-admin-logout-submit" onClick={handleConfirmLogout}>
                Logout
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {isViewDashboardConfirmOpen && viewDashboardBranch ? (
        <div className="branch-modal-backdrop" role="presentation">
          <div
            className="branch-delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="view-dashboard-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="branch-delete-header">
              <div className="branch-delete-icon" aria-hidden="true">
                <LayoutDashboard size={24} strokeWidth={2.1} />
              </div>
              <h2 id="view-dashboard-title">View Dashboard</h2>
            </div>
            
            <p>
              Are you sure you want to view <strong>{viewDashboardBranch.branchName}</strong>'s {viewDashboardMode === 'sales' ? 'Sales Admin dashboard? You will be able to manage this branch\'s sales data.' : 'dashboard? You will be able to manage this branch\'s data.'}
            </p>

            <div className="branch-delete-actions">
              <button type="button" className="branch-delete-cancel" onClick={closeViewDashboardConfirm}>
                Cancel
              </button>
              <button type="button" className="sa-view-dashboard-btn" onClick={handleConfirmViewDashboard} style={{ background: '#0f4fb8', color: '#fff', border: 'none' }}>
                View Dashboard
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {branchAccessTarget ? (
        <div className="branch-modal-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) closeBranchAccess() }}>
          <div className="branch-access-modal" role="dialog" aria-modal="true" aria-labelledby="branch-access-title" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="branch-modal-close" aria-label="Close branch access" onClick={closeBranchAccess} disabled={branchAccessSaving}>
              <X size={22} strokeWidth={2.5} />
            </button>
            <div className="branch-access-modal-heading">
              <span className="branch-access-modal-icon"><UserPlus size={19} /></span>
              <div><p className="branch-management-kicker">BRANCH ACCESS</p><h2 id="branch-access-title">Assign access</h2><p>{branchAccessTarget.branchName} · {branchAccessTarget.branchId}</p></div>
            </div>
            <label className="branch-access-field"><span>User account</span><select value={branchAccessUserId} onChange={(event) => setBranchAccessUserId(event.target.value)} disabled={branchAccessLoading || branchAccessSaving}><option value="">Select a Branch Admin or Sales Admin</option>{branchAccessUsers.map((user) => <option key={user.id} value={user.id}>{user.fullName} · {user.role === 'SALES_ADMIN' ? 'Sales Admin' : 'Branch Admin'}{user.managedBranch ? ` · Assigned to ${user.managedBranch.branchName}` : ''}</option>)}</select></label>
            <label className="branch-access-field"><span>Branch admin access</span><select value={branchAccessRole} onChange={(event) => setBranchAccessRole(event.target.value)} disabled={branchAccessSaving}><option value="BRANCH_ADMIN_ONLY">Branch Admin</option><option value="BRANCH_ADMIN_SALES_ADMIN">Branch Admin + Sales Admin</option></select></label>
            {branchAccessLoading ? <p className="branch-access-state">Loading active user accounts...</p> : null}
            {!branchAccessLoading && !branchAccessUsers.length ? <p className="branch-access-state">No active Branch Admin or Sales Admin accounts found. Create the account first from Users.</p> : null}
            {branchAccessError ? <p className="branch-access-error" role="alert">{branchAccessError}</p> : null}
            <div className="branch-delete-actions"><button type="button" className="branch-delete-cancel" onClick={closeBranchAccess} disabled={branchAccessSaving}>Cancel</button><button type="button" className="branch-access-save" onClick={handleAssignBranchAccess} disabled={branchAccessLoading || branchAccessSaving || !branchAccessUserId}>{branchAccessSaving ? 'Saving...' : 'Save access'}</button></div>
          </div>
        </div>
      ) : null}

    </section>
  )
}
